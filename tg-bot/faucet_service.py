# -*- coding: utf-8 -*-
"""BSC Testnet (Chain ID 97 ONLY) U32 Faucet & Feedback SQLite service.
NEVER signs on mainnet. NEVER prints or logs private keys or passwords.
"""
import os
import re
import time
import sqlite3
import threading

FAUCET_CHAIN_ID = 97  # HARDCODED: BSC TESTNET ONLY
U32_CONTRACT = "0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0"
COMMUNITY_EXPECTED = "0xDCA853b0336D1a6379eE1AbBcdBdBB75768F670e"
FAUCET_AMOUNT_U32 = 1000
FAUCET_DECIMALS = 18
WINDOW_SEC = 86400
DAILY_CAP = 50
ADDR_RE = re.compile(r"^0x[0-9a-fA-F]{40}$")
ZERO_ADDR = "0x" + "0" * 40

ERC20_TRANSFER_ABI = [
    {
        "constant": False,
        "inputs": [
            {"name": "_to", "type": "address"},
            {"name": "_value", "type": "uint256"},
        ],
        "name": "transfer",
        "outputs": [{"name": "", "type": "bool"}],
        "type": "function",
    },
    {
        "constant": True,
        "inputs": [{"name": "_owner", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "balance", "type": "uint256"}],
        "type": "function",
    },
]


class BetaStore:
    def __init__(self, db_path):
        self.db_path = db_path
        self._lock = threading.Lock()
        self._init_db()

    def _conn(self):
        c = sqlite3.connect(self.db_path, timeout=15)
        c.execute("PRAGMA journal_mode=WAL")
        return c

    def _init_db(self):
        with self._lock:
            c = self._conn()
            try:
                c.execute(
                    """CREATE TABLE IF NOT EXISTS faucet_claims (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id INTEGER NOT NULL,
                        username TEXT,
                        wallet TEXT NOT NULL,
                        amount_u32 INTEGER NOT NULL,
                        tx_hash TEXT NOT NULL,
                        created_at INTEGER NOT NULL
                    )"""
                )
                c.execute("CREATE INDEX IF NOT EXISTS idx_fc_user ON faucet_claims(user_id, created_at)")
                c.execute("CREATE INDEX IF NOT EXISTS idx_fc_wallet ON faucet_claims(wallet, created_at)")
                c.execute("CREATE INDEX IF NOT EXISTS idx_fc_time ON faucet_claims(created_at)")
                c.execute(
                    """CREATE TABLE IF NOT EXISTS feedback (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        user_id INTEGER NOT NULL,
                        username TEXT,
                        chat_where TEXT,
                        text TEXT NOT NULL,
                        created_at INTEGER NOT NULL
                    )"""
                )
                c.commit()
            finally:
                c.close()

    def check_faucet_limit(self, user_id, wallet):
        """Returns (allowed: bool, reason_zh: str, reason_en: str)."""
        now = int(time.time())
        since = now - WINDOW_SEC
        wl = wallet.lower()
        with self._lock:
            c = self._conn()
            try:
                row = c.execute(
                    "SELECT created_at FROM faucet_claims WHERE user_id=? AND created_at>? ORDER BY created_at DESC LIMIT 1",
                    (int(user_id), since),
                ).fetchone()
                if row:
                    rem_h = max(1, (row[0] + WINDOW_SEC - now + 3599) // 3600)
                    return False, f"你 24 小时内已经领过一次了，请约 {rem_h} 小时后再试。", f"You already claimed within 24h. Try again in ~{rem_h}h."

                row = c.execute(
                    "SELECT created_at FROM faucet_claims WHERE wallet=? AND created_at>? ORDER BY created_at DESC LIMIT 1",
                    (wl, since),
                ).fetchone()
                if row:
                    rem_h = max(1, (row[0] + WINDOW_SEC - now + 3599) // 3600)
                    return False, f"该钱包地址 24 小时内已领过测试币，请约 {rem_h} 小时后再试。", f"This wallet already claimed within 24h. Try again in ~{rem_h}h."

                cnt = c.execute(
                    "SELECT COUNT(*) FROM faucet_claims WHERE created_at>?",
                    (since,),
                ).fetchone()[0]
                if cnt >= DAILY_CAP:
                    return False, f"今日全网水龙头额度（{DAILY_CAP} 次）已领完，请明天再来。", f"Daily global faucet cap ({DAILY_CAP} claims) reached. Please try tomorrow."

                return True, "", ""
            finally:
                c.close()

    def record_claim(self, user_id, username, wallet, amount_u32, tx_hash):
        now = int(time.time())
        with self._lock:
            c = self._conn()
            try:
                c.execute(
                    "INSERT INTO faucet_claims(user_id, username, wallet, amount_u32, tx_hash, created_at) VALUES(?,?,?,?,?,?)",
                    (int(user_id), username or "", wallet.lower(), int(amount_u32), tx_hash, now),
                )
                c.commit()
            finally:
                c.close()

    def save_feedback(self, user_id, username, chat_where, text):
        now = int(time.time())
        with self._lock:
            c = self._conn()
            try:
                cur = c.execute(
                    "INSERT INTO feedback(user_id, username, chat_where, text, created_at) VALUES(?,?,?,?,?)",
                    (int(user_id), username or "", chat_where or "", text, now),
                )
                c.commit()
                return cur.lastrowid
            finally:
                c.close()

    def counts(self):
        with self._lock:
            c = self._conn()
            try:
                fc = c.execute("SELECT COUNT(*) FROM faucet_claims").fetchone()[0]
                fb = c.execute("SELECT COUNT(*) FROM feedback").fetchone()[0]
                return fc, fb
            finally:
                c.close()


class TestnetFaucet:
    def __init__(self, base_dir, rpcs, contract=U32_CONTRACT):
        self.base_dir = base_dir
        self.rpcs = list(rpcs)
        self.contract = contract
        self._tx_lock = threading.Lock()
        self._acct = None

    def _wallet_dir(self):
        candidates = [
            os.path.join(os.path.dirname(self.base_dir), "u32-kit", "testnet-wallets"),
            r"C:\Unix32\u32-kit\testnet-wallets",
        ]
        for d in candidates:
            if os.path.exists(os.path.join(d, "u32-community")) and os.path.exists(os.path.join(d, ".password")):
                return d
        raise RuntimeError("testnet community keystore not found")

    def _load_account(self):
        if self._acct is not None:
            return self._acct
        from eth_account import Account
        wdir = self._wallet_dir()
        with open(os.path.join(wdir, ".password"), "r", encoding="utf-8") as f:
            pwd = f.read().strip()
        with open(os.path.join(wdir, "u32-community"), "r", encoding="utf-8") as f:
            ks = f.read()
        pk = Account.decrypt(ks, pwd)
        acct = Account.from_key(pk)
        if acct.address.lower() != COMMUNITY_EXPECTED.lower():
            raise RuntimeError("community wallet address mismatch")
        self._acct = acct
        return acct

    def _get_web3(self):
        from web3 import Web3
        last_err = None
        for u in self.rpcs:
            try:
                w3 = Web3(Web3.HTTPProvider(u, request_kwargs={"timeout": 15}))
                cid = w3.eth.chain_id
                if cid != FAUCET_CHAIN_ID:
                    raise RuntimeError(f"REFUSED: RPC chain_id={cid} != {FAUCET_CHAIN_ID} (BSC Testnet only)")
                return w3
            except Exception as e:
                last_err = e
        raise RuntimeError(f"BSC Testnet RPC unavailable: {type(last_err).__name__}")

    def status(self):
        acct = self._load_account()
        w3 = self._get_web3()
        from web3 import Web3
        c = w3.eth.contract(address=Web3.to_checksum_address(self.contract), abi=ERC20_TRANSFER_ABI)
        u32_bal = c.functions.balanceOf(acct.address).call() / (10 ** FAUCET_DECIMALS)
        tbnb_bal = w3.eth.get_balance(acct.address) / (10 ** 18)
        return {
            "chain_id": w3.eth.chain_id,
            "community_address": acct.address,
            "tbnb_balance": round(tbnb_bal, 6),
            "u32_balance": round(u32_bal, 2),
        }

    def send_u32(self, to_address, amount_u32=FAUCET_AMOUNT_U32):
        if not ADDR_RE.match(to_address or ""):
            raise ValueError("invalid address format")
        if to_address.lower() == ZERO_ADDR:
            raise ValueError("zero address not allowed")

        from web3 import Web3
        to_cs = Web3.to_checksum_address(to_address)
        contract_cs = Web3.to_checksum_address(self.contract)

        with self._tx_lock:
            acct = self._load_account()
            w3 = self._get_web3()
            if w3.eth.chain_id != FAUCET_CHAIN_ID:
                raise RuntimeError("REFUSED: not chain 97")
            token = w3.eth.contract(address=contract_cs, abi=ERC20_TRANSFER_ABI)
            amount_wei = int(amount_u32) * (10 ** FAUCET_DECIMALS)
            nonce = w3.eth.get_transaction_count(acct.address, "pending")
            gas_price = max(w3.eth.gas_price, w3.to_wei(1, "gwei"))
            tx = token.functions.transfer(to_cs, amount_wei).build_transaction({
                "chainId": FAUCET_CHAIN_ID,
                "from": acct.address,
                "nonce": nonce,
                "gas": 90000,
                "gasPrice": gas_price,
            })
            if tx.get("chainId") != FAUCET_CHAIN_ID:
                raise RuntimeError("REFUSED: tx chainId != 97")
            signed = acct.sign_transaction(tx)
            raw = getattr(signed, "raw_transaction", None) or getattr(signed, "rawTransaction")
            tx_hash = w3.eth.send_raw_transaction(raw)
            tx_hex = tx_hash.hex()
            if not tx_hex.startswith("0x"):
                tx_hex = "0x" + tx_hex
            try:
                rc = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=20)
                if rc.status != 1:
                    raise RuntimeError(f"faucet tx reverted: {tx_hex}")
            except Exception as e:
                if "reverted" in str(e):
                    raise
            return tx_hex
