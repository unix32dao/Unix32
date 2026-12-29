#!/usr/bin/env python3
"""
U32 (Unix32) event logger - BSC TESTNET / local anvil.

Follows the token's Transfer and Approval events, writes JSONL logs (timestamps in UTC+8),
keeps a per-day summary, and flags anomalies:
  - LARGE_TRANSFER        transfer >= --large-threshold whole tokens
  - BLOCKED_RECIPIENT_TX  a reverted tx to the token that tried to send to 0x0 / 0x..dEaD / the token
  - UNLIMITED_APPROVAL    approval of (near) max uint256
  - UNKNOWN_CONTRACT_APPROVAL  approval to a contract spender that is not in the allow-list
  - FAILED_TOKEN_TX       any other reverted tx sent to the token (info)
  - MINT_AFTER_DEPLOY     Transfer from 0x0 outside the deploy tx (critical - must never happen)
  - TRANSFER_TO_BLOCKED_SUCCEEDED  a successful Transfer to a blocked address (critical - must never happen)
Runs forever with retries (exponential backoff) and resumes from a state file.

Usage:
  python u32_event_logger.py --config logger.config.json
  python u32_event_logger.py --rpc http://127.0.0.1:8545 --token 0x... --from-block 0 --once
Read-only: it never signs or sends a transaction.
"""
import argparse, json, os, sys, time, traceback
from collections import Counter, defaultdict
from datetime import datetime, timezone, timedelta

from web3 import Web3
from web3.exceptions import TransactionNotFound

TZ = timezone(timedelta(hours=8), "UTC+8")
DEAD = "0x000000000000000000000000000000000000dEaD"
ZERO = "0x0000000000000000000000000000000000000000"
MAX_UINT = 2**256 - 1
TRANSFER_TOPIC = "0x" + Web3.keccak(text="Transfer(address,address,uint256)").hex().removeprefix("0x")
APPROVAL_TOPIC = "0x" + Web3.keccak(text="Approval(address,address,uint256)").hex().removeprefix("0x")
SEL_TRANSFER = "a9059cbb"       # transfer(address,uint256)
SEL_TRANSFER_FROM = "23b872dd"  # transferFrom(address,address,uint256)
SEL_APPROVE = "095ea7b3"
SEL_PERMIT = "d505accf"


def now8():
    return datetime.now(TZ).isoformat(timespec="seconds")


def ts8(unix):
    return datetime.fromtimestamp(int(unix), TZ).isoformat(timespec="seconds")


def hx(t):
    t = t.hex() if hasattr(t, "hex") else str(t)
    return t if t.startswith("0x") else "0x" + t


def topic_addr(t):
    return Web3.to_checksum_address("0x" + hx(t)[-40:])


class Logger:
    def __init__(self, cfg):
        self.cfg = cfg
        self.w3 = Web3(Web3.HTTPProvider(cfg["rpc"], request_kwargs={"timeout": 20}))
        # BSC is a POA chain (extraData > 32 bytes); web3.py rejects blocks without this middleware.
        try:
            from web3.middleware import ExtraDataToPOAMiddleware as _POA
        except ImportError:  # web3 < 7
            from web3.middleware import geth_poa_middleware as _POA
        self.w3.middleware_onion.inject(_POA, layer=0)
        self.token = Web3.to_checksum_address(cfg["token"])
        self.decimals = int(cfg.get("decimals", 18))
        self.large = int(cfg.get("large_threshold_tokens", 10_000_000)) * 10**self.decimals
        self.known = {Web3.to_checksum_address(a) for a in cfg.get("known_spenders", [])}
        self.labels = {Web3.to_checksum_address(k): v for k, v in cfg.get("labels", {}).items()}
        self.blocked = {ZERO.lower(), DEAD.lower(), self.token.lower()}
        self.out = cfg.get("out_dir", "logs")
        self.chunk = int(cfg.get("chunk_blocks", 2000))
        self.confirmations = int(cfg.get("confirmations", 0))
        self.scan_failed = bool(cfg.get("scan_failed_txs", True))
        self.poll = float(cfg.get("poll_seconds", 5))
        os.makedirs(self.out, exist_ok=True)
        self.state_path = os.path.join(self.out, "state.json")
        self.code_cache = {}
        self.block_ts = {}
        st = self._load_state()
        fb = cfg.get("from_block")
        self.next_block = st.get("next_block") if st.get("token") == self.token and fb is None else None
        self.genesis_tx = st.get("genesis_tx") if st.get("token") == self.token else None
        if self.next_block is None:
            self.next_block = int(fb) if fb is not None else max(0, self._retry(lambda: self.w3.eth.block_number) - 100)

    # ---------- infra ----------
    def _retry(self, fn, what="rpc"):
        delay = 1
        for attempt in range(1, 1000000):
            try:
                return fn()
            except Exception as e:  # network, rate-limit, range-too-large ...
                self._write("errors", {"time": now8(), "what": what, "attempt": attempt, "error": repr(e)[:500]})
                print(f"[{now8()}] {what} failed (attempt {attempt}): {e!r}; retry in {delay}s", file=sys.stderr)
                time.sleep(delay)
                delay = min(delay * 2, 60)

    def _load_state(self):
        try:
            with open(self.state_path) as f:
                return json.load(f)
        except Exception:
            return {}

    def _save_state(self):
        tmp = self.state_path + ".tmp"
        with open(tmp, "w") as f:
            json.dump({"token": self.token, "next_block": self.next_block, "genesis_tx": self.genesis_tx, "updated": now8()}, f)
        os.replace(tmp, self.state_path)

    def _day(self, iso):
        return iso[:10]

    def _write(self, kind, rec, day=None):
        day = day or now8()[:10]
        with open(os.path.join(self.out, f"{kind}-{day}.jsonl"), "a") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

    def _ts(self, bn):
        if bn not in self.block_ts:
            self.block_ts[bn] = self._retry(lambda: self.w3.eth.get_block(bn)["timestamp"], "get_block")
            if len(self.block_ts) > 5000:
                self.block_ts.pop(next(iter(self.block_ts)))
        return self.block_ts[bn]

    def _is_contract(self, a):
        if a not in self.code_cache:
            self.code_cache[a] = len(self._retry(lambda: self.w3.eth.get_code(a), "get_code")) > 0
        return self.code_cache[a]

    def _fmt(self, wei):
        return str(wei / 10**self.decimals)

    def _label(self, a):
        return self.labels.get(a)

    # ---------- processing ----------
    def anomaly(self, kind, severity, base, detail):
        rec = dict(base, anomaly=kind, severity=severity, detail=detail)
        self._write("anomalies", rec, self._day(base["time"]))
        print(f"[{base['time']}] ANOMALY {severity} {kind}: {detail}", flush=True)
        self.summary_add(self._day(base["time"]), "anomaly", kind)

    def handle_log(self, lg):
        bn = lg["blockNumber"]
        t = ts8(self._ts(bn))
        topic0 = hx(lg["topics"][0]).lower()
        value = int(hx(lg["data"]), 16) if hx(lg["data"]) != "0x" else 0
        a, b = topic_addr(lg["topics"][1]), topic_addr(lg["topics"][2])
        base = {"time": t, "logged_at": now8(), "block": bn, "tx": hx(lg["transactionHash"]), "log_index": lg["logIndex"]}
        day = self._day(t)
        if topic0 == TRANSFER_TOPIC.lower():
            rec = dict(base, event="Transfer", **{"from": a, "to": b}, value_wei=str(value), value=self._fmt(value),
                       from_label=self._label(a), to_label=self._label(b))
            self._write("events", rec, day)
            self.summary_transfer(day, a, b, value, rec)
            if a == ZERO:  # mint: only allowed once, in the deploy tx
                if self.genesis_tx is None:
                    self.genesis_tx = base["tx"]
                elif base["tx"] != self.genesis_tx:
                    self.anomaly("MINT_AFTER_DEPLOY", "critical", base, f"mint of {self._fmt(value)} U32 to {b} outside deploy tx")
            elif value >= self.large:
                self.anomaly("LARGE_TRANSFER", "warn", base, f"{self._fmt(value)} U32 {a} -> {b}")
            if b.lower() in self.blocked:  # should be impossible (contract reverts) - critical if seen
                self.anomaly("TRANSFER_TO_BLOCKED_SUCCEEDED", "critical", base, f"to {b}")
        elif topic0 == APPROVAL_TOPIC.lower():
            unlimited = value >= MAX_UINT // 2
            rec = dict(base, event="Approval", owner=a, spender=b, value_wei=str(value),
                       value="unlimited" if unlimited else self._fmt(value), unlimited=unlimited,
                       spender_label=self._label(b))
            self._write("events", rec, day)
            self.summary_add(day, "approvals", None)
            if b not in self.known and value > 0:
                if self._is_contract(b):
                    self.anomaly("UNKNOWN_CONTRACT_APPROVAL", "warn", base, f"owner {a} approved {rec['value']} U32 to unknown contract {b}")
                if unlimited:
                    self.anomaly("UNLIMITED_APPROVAL", "info", base, f"owner {a} gave unlimited allowance to {b}")

    def scan_failed_txs(self, frm, to):
        for bn in range(frm, to + 1):
            blk = self._retry(lambda: self.w3.eth.get_block(bn, full_transactions=True), "get_block_full")
            self.block_ts[bn] = blk["timestamp"]
            for tx in blk["transactions"]:
                if not tx.get("to") or Web3.to_checksum_address(tx["to"]) != self.token:
                    continue
                rcpt = self._retry(lambda: self.w3.eth.get_transaction_receipt(tx["hash"]), "get_receipt")
                if rcpt["status"] == 1:
                    continue
                data = hx(tx["input"])[2:]
                sel, args = data[:8], data[8:]
                target = None
                if sel == SEL_TRANSFER and len(args) >= 64:
                    target = "0x" + args[24:64]
                elif sel == SEL_TRANSFER_FROM and len(args) >= 128:
                    target = "0x" + args[64 + 24:128]
                base = {"time": ts8(blk["timestamp"]), "logged_at": now8(), "block": bn, "tx": hx(tx["hash"]),
                        "sender": tx["from"], "selector": "0x" + sel}
                self._write("failed_txs", base, base["time"][:10])
                if target and target.lower() in self.blocked:
                    self.anomaly("BLOCKED_RECIPIENT_TX", "warn", base,
                                 f"reverted tx from {tx['from']} tried to send U32 to blocked address {Web3.to_checksum_address(target)}")
                else:
                    self.anomaly("FAILED_TOKEN_TX", "info", base, f"reverted tx from {tx['from']} selector 0x{sel}")

    # ---------- daily summary ----------
    def _summary_path(self, day):
        return os.path.join(self.out, f"summary-{day}.json")

    def _summary(self, day):
        p = self._summary_path(day)
        try:
            with open(p) as f:
                return json.load(f)
        except Exception:
            return {"date": day, "timezone": "UTC+8", "token": self.token, "transfers": 0, "approvals": 0,
                    "volume_wei": "0", "volume": "0", "unique_addresses": [], "largest_transfer": None,
                    "anomalies": {}, "first_block": None, "last_block": None}

    def _save_summary(self, day, s):
        s["updated"] = now8()
        with open(self._summary_path(day), "w") as f:
            json.dump(s, f, ensure_ascii=False, indent=1)

    def summary_transfer(self, day, a, b, value, rec):
        s = self._summary(day)
        s["transfers"] += 1
        vol = int(s["volume_wei"]) + value
        s["volume_wei"], s["volume"] = str(vol), self._fmt(vol)
        u = set(s["unique_addresses"]); u.update([a, b]); s["unique_addresses"] = sorted(u)
        if s["largest_transfer"] is None or value > int(s["largest_transfer"]["value_wei"]):
            s["largest_transfer"] = {k: rec[k] for k in ("tx", "from", "to", "value_wei", "value", "time")}
        s["first_block"] = s["first_block"] or rec["block"]; s["last_block"] = rec["block"]
        self._save_summary(day, s)

    def summary_add(self, day, field, kind):
        s = self._summary(day)
        if field == "anomaly":
            s["anomalies"][kind] = s["anomalies"].get(kind, 0) + 1
        else:
            s[field] += 1
        self._save_summary(day, s)

    # ---------- main loop ----------
    def step(self):
        head = self._retry(lambda: self.w3.eth.block_number, "block_number") - self.confirmations
        if head < self.next_block:
            return False
        to = min(head, self.next_block + self.chunk - 1)
        logs = self._retry(lambda: self.w3.eth.get_logs({"address": self.token, "fromBlock": self.next_block, "toBlock": to,
                                                          "topics": [[TRANSFER_TOPIC, APPROVAL_TOPIC]]}), "get_logs")
        for lg in sorted(logs, key=lambda x: (x["blockNumber"], x["logIndex"])):
            self.handle_log(lg)
        if self.scan_failed:
            self.scan_failed_txs(self.next_block, to)
        print(f"[{now8()}] blocks {self.next_block}-{to}: {len(logs)} events", flush=True)
        self.next_block = to + 1
        self._save_state()
        return to < head

    def run(self, once=False):
        cid = self._retry(lambda: self.w3.eth.chain_id, "chain_id")
        if cid == 56 and not self.cfg.get("allow_mainnet_read"):
            sys.exit("chainId 56 (mainnet) - this kit is testnet-only; set allow_mainnet_read to override (read-only)")
        print(f"[{now8()}] U32 logger chain={cid} token={self.token} from block {self.next_block} -> {self.out}", flush=True)
        while True:
            try:
                more = self.step()
            except Exception:
                self._write("errors", {"time": now8(), "what": "step", "error": traceback.format_exc()[-1500:]})
                time.sleep(5)
                more = True
            if once and not more:
                return
            if not more:
                time.sleep(self.poll)


def main():
    p = argparse.ArgumentParser(description="U32 testnet event logger (read-only)")
    p.add_argument("--config")
    p.add_argument("--rpc"); p.add_argument("--token"); p.add_argument("--from-block", type=int)
    p.add_argument("--out-dir"); p.add_argument("--large-threshold", type=int, help="whole tokens")
    p.add_argument("--known-spender", action="append", default=None)
    p.add_argument("--no-failed-scan", action="store_true")
    p.add_argument("--once", action="store_true", help="catch up to head and exit")
    a = p.parse_args()
    cfg = {}
    if a.config:
        with open(a.config) as f:
            cfg = json.load(f)
    for k, v in {"rpc": a.rpc, "token": a.token, "from_block": a.from_block, "out_dir": a.out_dir,
                 "large_threshold_tokens": a.large_threshold, "known_spenders": a.known_spender}.items():
        if v is not None:
            cfg[k] = v
    if a.no_failed_scan:
        cfg["scan_failed_txs"] = False
    cfg.setdefault("rpc", "https://bsc-testnet-dataseed.bnbchain.org")
    if not cfg.get("token"):
        sys.exit("token address required (--token or config)")
    Logger(cfg).run(once=a.once)


if __name__ == "__main__":
    main()
