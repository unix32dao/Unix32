# -*- coding: utf-8 -*-
r"""@unix32bot — Unix32 Telegram community bot + one-click accurate translation.
Runs on C:\Unix32\venv (Python 3.12). Long polling (getUpdates). Secrets come only from .env, never logged.
Usage:  pythonw u32_tg_bot.py            run bot
        python  u32_tg_bot.py --selftest run translation-engine self-test (no Telegram sends)
"""
import os, sys, re, time, json, html, threading, traceback
from concurrent.futures import ThreadPoolExecutor
import requests

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
import translator as TR
import faucet_service as FS

STATS = os.path.join(BASE, "stats.json")
LOGF = os.path.join(BASE, "bot.log")
OFFSET_F = os.path.join(BASE, "offset.txt")
RUN_DIR = os.path.join(os.path.dirname(BASE), "run")
PIDF = os.path.join(RUN_DIR, "tg.pid")


def load_env():
    env = {}
    p = os.path.join(BASE, ".env")
    if os.path.exists(p):
        for line in open(p, encoding="utf-8"):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip()
    for k in ("UNIX32_BOT_TOKEN", "ADMIN_NOTIFY_BOT_TOKEN", "ADMIN_CHAT_ID", "TARGET_CHANNEL", "BSC_RPC_URL", "U32_CONTRACT", "CHAIN_ID"):
        if os.environ.get(k):
            env[k] = os.environ[k]
    return env


ENV = load_env()
TOKEN = ENV.get("UNIX32_BOT_TOKEN", "")
NOTIFY_TOKEN = ENV.get("ADMIN_NOTIFY_BOT_TOKEN", "")
ADMIN_ID = int(ENV.get("ADMIN_CHAT_ID", "7529779145"))
CHANNEL = ENV.get("TARGET_CHANNEL", "@Unix32")
RPCS = [ENV.get("BSC_RPC_URL", "https://bsc-testnet-rpc.publicnode.com"), "https://bsc-testnet-dataseed.bnbchain.org"]
CONTRACT = ENV.get("U32_CONTRACT", "0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0")
CHAIN_ID = int(ENV.get("CHAIN_ID", "97"))
SCAN = "https://testnet.bscscan.com"
SOURCIFY = "https://repo.sourcify.dev/%d/%s" % (CHAIN_ID, CONTRACT)
PAIR_ADDR = "0xA0570B4aBEFB07FdF1b593812358A28bE914F128"
PANCAKE_SWAP_URL = "https://pancakeswap.finance/swap?chain=bscTestnet&outputCurrency=%s" % CONTRACT
TBNB_FAUCET_URL = "https://www.bnbchain.org/en/testnet-faucet"
WALLETS = [("流动性 LP", "LP", "0xd15AD61C7f3E2d27bA173C5A524A257A18879D17", 50),
           ("社区池", "Community", "0xDCA853b0336D1a6379eE1AbBcdBdBB75768F670e", 35),
           ("生态", "Ecosystem", "0x0ab6a405c7c97428BFa4fACa48FDe9a26bd27835", 13),
           ("运营金库", "Ops", "0x22818009936fDbF1082098b316Ad5c02709dEe9b", 2)]
SECRETS = [s for s in (TOKEN, NOTIFY_TOKEN) if s]


def scrub(s):
    s = str(s)
    for t in SECRETS:
        s = s.replace(t, "***")
    return re.sub(r"bot\d{6,}:[A-Za-z0-9_-]{20,}", "bot***", s)


_loglock = threading.Lock()


def log(msg):
    line = "%s %s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), scrub(msg))
    with _loglock:
        try:
            if os.path.exists(LOGF) and os.path.getsize(LOGF) > 2_000_000:
                os.replace(LOGF, LOGF + ".1")
            with open(LOGF, "a", encoding="utf-8") as f:
                f.write(line)
        except Exception:
            pass


# ---------------- Telegram API ----------------
_s = requests.Session()


class TgError(Exception):
    def __init__(self, code, desc):
        super().__init__("%s %s" % (code, desc))
        self.code, self.desc = code, desc


def tg(method, token=None, _timeout=20, **params):
    token = token or TOKEN
    data = {k: (json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v) for k, v in params.items() if v is not None}
    try:
        r = _s.post("https://api.telegram.org/bot%s/%s" % (token, method), data=data, timeout=_timeout)
        j = r.json()
    except Exception as e:
        raise TgError(0, type(e).__name__) from None
    if not j.get("ok"):
        raise TgError(j.get("error_code"), j.get("description", ""))
    return j["result"]


def safe(method, **p):
    try:
        return tg(method, **p)
    except TgError as e:
        log("tg %s failed: %s" % (method, e))
        return None


# ---------------- stats ----------------
STORE = None
BETA_DB = None
FAUCET = None
ST = {"running": False, "pid": os.getpid(), "bot_username": "", "bot_id": 0, "started_at": 0, "total_translations": 0,
      "cache_hits": 0, "messages_indexed": 0, "clicks": 0, "dms_sent": 0, "posts": 0, "contacts": 0, "faucet_claims": 0, "feedbacks": 0, "spam_deleted": 0,
      "welcomes": 0, "last_event_at": 0, "channel": CHANNEL, "channel_admin": None, "commands_set": False, "last_error": ""}
_stlock = threading.Lock()


def write_stats(**kw):
    with _stlock:
        ST.update(kw)
        if STORE:
            try:
                ST["total_translations"], ST["cache_hits"] = STORE.totals()
                ST["messages_indexed"] = STORE.count_messages()
            except Exception:
                pass
        if BETA_DB:
            try:
                ST["faucet_claims"], ST["feedbacks"] = BETA_DB.counts()
            except Exception:
                pass
        ST["updated_at"] = int(time.time())
        ST["uptime_s"] = int(time.time() - ST["started_at"]) if ST["started_at"] else 0
        tmp = STATS + ".tmp"
        try:
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(ST, f, ensure_ascii=False, indent=1)
            os.replace(tmp, STATS)
        except Exception:
            pass


def bump(k, n=1):
    with _stlock:
        ST[k] = ST.get(k, 0) + n
        ST["last_event_at"] = int(time.time())


# ---------------- chain (BSC testnet JSON-RPC, read-only) ----------------
def rpc(method, params):
    last = None
    for u in RPCS:
        try:
            r = _s.post(u, json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params}, timeout=10)
            j = r.json()
            if "result" in j:
                return j["result"]
            last = j.get("error")
        except Exception as e:
            last = type(e).__name__
    raise RuntimeError("rpc failed: %s" % last)


def eth_call(data):
    return int(rpc("eth_call", [{"to": CONTRACT, "data": data}, "latest"]) or "0x0", 16)


def chain():
    dec = eth_call("0x313ce567") or 18
    sup = eth_call("0x18160ddd") / 10 ** dec
    bals = [(zh, en, a, pct, eth_call("0x70a08231" + a[2:].lower().rjust(64, "0")) / 10 ** dec) for zh, en, a, pct in WALLETS]
    blk = int(rpc("eth_blockNumber", []), 16)
    return sup, bals, blk


def fmt_n(x):
    return "{:,.0f}".format(x) if abs(x - round(x)) < 1e-6 else "{:,.4f}".format(x)


# ---------------- keyboards & texts ----------------
def lang_kb(k, expanded=False):
    def b(l):
        f, n = TR.LANGS[l]
        return {"text": f + " " + n, "callback_data": "t|%s|%s" % (k, l)}
    rows = [[b(l) for l in TR.CORE[:3]], [b(l) for l in TR.CORE[3:]]]
    if expanded:
        rows += [[b(l) for l in TR.MORE[:3]], [b(l) for l in TR.MORE[3:]], [{"text": "« 收起 / Less", "callback_data": "m|%s|0" % k}]]
    else:
        rows.append([{"text": "🌍 更多 / More", "callback_data": "m|%s|1" % k}])
    return {"inline_keyboard": rows}


def menu_kb():
    return {"inline_keyboard": [
        [{"text": "💧 领测试币 U32", "callback_data": "u|faucet"}, {"text": "🐞 提建议 / 报 Bug", "callback_data": "u|feedback"}],
        [{"text": "📜 合约地址", "callback_data": "u|contract"}, {"text": "📊 实时链上数据", "callback_data": "u|supply"}],
        [{"text": "🛡️ 防骗核验", "callback_data": "u|verify"}, {"text": "🌐 官网与社群", "callback_data": "u|links"}],
        [{"text": "📩 商务联系", "callback_data": "u|contact"}]]}


BACK = [{"text": "« 返回菜单 / Menu", "callback_data": "u|menu"}]

WELCOME = ("<b>⚡ Unix32 (U32) 官方机器人 · Official Bot</b>\n\n"
           "固定总量 <code>2,147,483,647</code>（INT32_MAX · 2038）· 0 团队份额 · 无增发 无销毁 无税 无 owner\n"
           "Fixed supply <code>2,147,483,647</code> · 0% team · no mint / burn / tax / owner\n\n"
           "🌍 频道每条公告下方都有<b>一键精准翻译</b>按钮（12 种语言，币圈术语不翻错）\n"
           "One-tap accurate translation under every @Unix32 post (12 languages).\n\n"
           "当前阶段：仅 BSC 测试网（chain 97），无预售 · BSC testnet only, no presale.\n"
           "👇 选择功能 / Choose:")


def contract_text():
    return ("<b>📜 U32 合约 · Contract</b>（BSC Testnet · chain %d）\n\n<code>%s</code>\n\n"
            "🔎 BscScan: %s/token/%s\n✅ Sourcify: %s\n\n"
            "⚠️ 当前仅测试网。任何声称“主网合约/预售”的地址都不是官方的。\nTestnet only — any “mainnet/presale” address is NOT official."
            % (CHAIN_ID, CONTRACT, SCAN, CONTRACT, SOURCIFY))


def supply_text():
    try:
        sup, bals, blk = chain()
    except Exception as e:
        log("chain error %r" % e)
        return "⚠️ 链上节点暂时无法连接，请稍后再试 / RPC temporarily unavailable."
    lines = ["<b>📊 U32 实时链上数据 · Live on-chain</b>", "区块 Block <code>%s</code> · chain %d" % (format(blk, ","), CHAIN_ID), "",
             "总供应量 Total supply: <b>%s U32</b>" % fmt_n(sup), ""]
    for zh, en, a, pct, v in bals:
        real = v / sup * 100 if sup else 0
        lines.append("%s %s · %d%%\n<code>%s</code>\n  %s U32 (%.2f%%)" % ("✅" if abs(real - pct) < 0.01 else "•", zh + " / " + en, pct, a, fmt_n(v), real))
    lines += ["", "🔎 %s/token/%s" % (SCAN, CONTRACT), "✅ %s" % SOURCIFY]
    return "\n".join(lines)


VERIFY = ("<b>🛡️ 防骗核验清单 · Anti-scam checklist</b>\n\n"
          "1️⃣ 管理员<b>永远不会主动私信你</b> · Admins never DM first.\n"
          "2️⃣ 任何人索要<b>私钥 / 助记词</b>都是骗子 · Anyone asking for seed phrase / private key is a scammer.\n"
          "3️⃣ <b>没有预售、没有空投领取链接</b> · No presale, no “claim airdrop” links.\n"
          "4️⃣ 合约只认 <code>%s</code>（测试网），以 BscScan + Sourcify 为准 · Verify on BscScan + Sourcify.\n"
          "5️⃣ 官方渠道只有：unix32.com · @Unix32 · @unix32bot · X @unix32founder · admin@unix32.com\n"
          "6️⃣ 不要授权陌生合约，不要点陌生“连接钱包”链接 · Never approve unknown contracts.\n\nCode is Law." % CONTRACT)

LINKS = ("<b>🌐 官网与社群 · Official links</b>\n\n🌐 https://unix32.com\n📢 Telegram 频道: @Unix32\n🤖 机器人: @unix32bot\n"
         "𝕏 X: https://x.com/unix32founder\n✉️ admin@unix32.com")

CONTACT_HELP = ("<b>📩 商务联系 · Contact</b>\n\n发送 <code>/contact 你的留言</code>，机器人会直接转达给项目方。\n"
                "Send <code>/contact your message</code> and it will be forwarded to the team.\n也可邮件 Email: admin@unix32.com")


FAUCET_HELP = (
    "<b>💧 BSC 测试网 U32 水龙头 · Testnet Faucet (Chain 97)</b>\n\n"
    "发送 <code>/faucet 你的0x钱包地址</code>，免费领取 <b>1,000 测试 U32</b>（仅限 BSC Testnet，无真实资金价值）。\n"
    "Send <code>/faucet 0xYourWalletAddress</code> to claim <b>1,000 Test U32</b> on BSC Testnet (chain 97).\n\n"
    "📏 规则 Limits：每账号 / 每钱包每 24 小时限领 1 次（全网每日上限 50 次）。\n"
    "⛽ 领取免费 tBNB（Gas 与测试买卖）：%s\n"
    "🥞 PancakeSwap 测试网体验买卖：%s\n"
    "🔗 测试网 Pair：<code>%s</code>"
    % (TBNB_FAUCET_URL, PANCAKE_SWAP_URL, PAIR_ADDR)
)

FEEDBACK_HELP = (
    "<b>🐞 挑毛病 · 提建议 / Feedback &amp; Bug Report</b>\n\n"
    "发送 <code>/feedback 你的建议或 Bug 描述</code>（欢迎附上你的测试钱包地址，方便后续致谢与追踪）。\n"
    "Send <code>/feedback your bug report or suggestion</code> (optionally include your testnet wallet address).\n\n"
    "每条反馈都会直接汇总推送给项目方，感谢一起打磨 Unix32！"
)

SAMPLE = ("📢 Unix32 (U32) Testnet Update\n\n"
          "Total supply is fixed at exactly 2,147,483,647 U32 — INT32_MAX, the last second before the 2038 problem. "
          "0% team allocation, no mint, no burn, no tax, no owner. Code is Law.\n\n"
          "Contract (BSC testnet, chain 97): 0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0\n"
          "Verify on BscScan and Sourcify. Mobile users can now connect with WalletConnect on unix32.com.\n\n"
          "Admins will never DM you first or ask for your seed phrase. Follow @unix32founder and stay tuned on @Unix32.")

SCAM_RE = re.compile(r"(seed\s*phrase|private\s*key|recovery\s*phrase|助记词|私钥|secret\s*phrase).{0,80}|"
                     r"(claim|领取|free).{0,40}(airdrop|空投|reward|奖励).{0,80}(https?://|t\.me/)|"
                     r"(validate|sync|rectify|connect)\s+(your\s+)?wallet.{0,60}(https?://|t\.me/)", re.I | re.S)


def esc(s):
    return html.escape(s or "", quote=False)


def send(chat, text, kb=None, mode="HTML", reply_to=None, preview=False):
    return safe("sendMessage", chat_id=chat, text=text, parse_mode=mode, reply_markup=kb,
                reply_to_message_id=reply_to, disable_web_page_preview=not preview, allow_sending_without_reply=True)


def fmt_translation(lang, text):
    f, _ = TR.LANGS[lang]
    return "%s %s · Unix32 精准翻译\n\n%s\n\n— @Unix32 · Code is Law" % (f, TR.LANG_NAMES[lang], text)


# ---------------- handlers ----------------
DELETE_Q = []  # (when, chat_id, message_id)
_dq = threading.Lock()


def later_delete(chat, mid, sec):
    with _dq:
        DELETE_Q.append((time.time() + sec, chat, mid))


def deliver_dm(uid, k, lang):
    text = STORE.get_text(k)
    if text is None:
        return send(uid, "⚠️ 这条消息已过期，请回到频道重新点击翻译。 / Message expired, please tap again in the channel.")
    t, _ = STORE.translate(k, lang)
    r = safe("sendMessage", chat_id=uid, text=fmt_translation(lang, t)[:4096], disable_web_page_preview=True, reply_markup=lang_kb(k))
    if r:
        bump("dms_sent")
    return r


def on_callback(cq):
    data, cid, uid = cq.get("data", ""), cq["id"], cq["from"]["id"]
    msg = cq.get("message") or {}
    parts = data.split("|")
    try:
        if parts[0] == "t" and len(parts) == 3 and parts[2] in TR.LANGS:
            k, lang = parts[1], parts[2]
            bump("clicks")
            src = STORE.get_text(k)
            if src is None:
                src = msg.get("text") or msg.get("caption")
                if not src:
                    return safe("answerCallbackQuery", callback_query_id=cid, text="⚠️ 原文已过期 / original expired", show_alert=True)
                STORE.index(src, (msg.get("chat") or {}).get("id"), msg.get("message_id"))
                k2 = TR.msg_key_for(src)
                k = k2
            t, cached = STORE.translate(k, lang)
            f, _ = TR.LANGS[lang]
            if len(t) <= 185:
                safe("answerCallbackQuery", callback_query_id=cid, text=(f + " " + t)[:200], show_alert=True)
            else:
                try:
                    tg("sendMessage", chat_id=uid, text=fmt_translation(lang, t)[:4096], disable_web_page_preview=True)
                    bump("dms_sent")
                    if (msg.get("chat") or {}).get("id") == uid:
                        safe("answerCallbackQuery", callback_query_id=cid, text="✅ 已发送精准翻译 / sent")
                    else:
                        safe("answerCallbackQuery", callback_query_id=cid, text="✅ 已私信发送精准翻译（仅你可见）")
                except TgError as e:
                    if e.code in (400, 403):
                        safe("answerCallbackQuery", callback_query_id=cid,
                             url="https://t.me/%s?start=tr_%s_%s" % (ST["bot_username"], k, lang))
                    else:
                        raise
            write_stats()
            return
        if parts[0] == "m" and len(parts) == 3:
            safe("editMessageReplyMarkup", chat_id=msg["chat"]["id"], message_id=msg["message_id"], reply_markup=lang_kb(parts[1], parts[2] == "1"))
            return safe("answerCallbackQuery", callback_query_id=cid)
        if parts[0] == "u" and len(parts) == 2:
            v = parts[1]
            body = {"menu": WELCOME, "contract": contract_text(), "supply": None, "verify": VERIFY, "links": LINKS, "contact": CONTACT_HELP, "faucet": FAUCET_HELP, "feedback": FEEDBACK_HELP}.get(v)
            if v == "supply":
                safe("answerCallbackQuery", callback_query_id=cid, text="⏳ 正在读取链上数据…")
                body = supply_text()
            else:
                safe("answerCallbackQuery", callback_query_id=cid)
            kb = menu_kb() if v == "menu" else {"inline_keyboard": [BACK]}
            if msg:
                r = safe("editMessageText", chat_id=msg["chat"]["id"], message_id=msg["message_id"], text=body, parse_mode="HTML",
                         reply_markup=kb, disable_web_page_preview=True)
                if r is None:
                    send(msg["chat"]["id"], body, kb)
            return
        safe("answerCallbackQuery", callback_query_id=cid)
    except Exception as e:
        log("callback error %s" % traceback.format_exc())
        safe("answerCallbackQuery", callback_query_id=cid, text="⚠️ 翻译服务繁忙，请稍后再试 / busy, retry", show_alert=False)
        write_stats(last_error=scrub(repr(e))[:200])


def on_channel_post(p):
    chat = p.get("chat", {})
    uname = ("@" + chat.get("username", "")).lower()
    if uname != CHANNEL.lower() and str(chat.get("id")) != CHANNEL:
        return
    text = p.get("text") or p.get("caption")
    if not text or len(text.strip()) < 2 or p.get("reply_markup"):
        return
    k = STORE.index(text, chat["id"], p["message_id"])
    r = safe("editMessageReplyMarkup", chat_id=chat["id"], message_id=p["message_id"], reply_markup=lang_kb(k))
    log("channel post %s indexed key=%s kb=%s" % (p["message_id"], k, bool(r)))
    bump("posts")
    write_stats()


def cmd_args(text):
    sp = text.split(None, 1)
    return sp[1].strip() if len(sp) > 1 else ""


def norm_lang(a):
    a = (a or "").strip()
    m = {"zh": "zh-CN", "cn": "zh-CN", "zh-cn": "zh-CN", "中文": "zh-CN", "jp": "ja", "kr": "ko"}
    a2 = m.get(a.lower(), a)
    for l in TR.LANGS:
        if l.lower() == a2.lower():
            return l
    return None


def on_message(m):
    chat = m["chat"]
    ctype, cid = chat["type"], chat["id"]
    u = m.get("from") or {}
    uid = u.get("id")
    text = m.get("text") or ""
    bump("msgs")

    if m.get("new_chat_members"):
        for nm in m["new_chat_members"]:
            if nm.get("is_bot"):
                continue
            name = esc(nm.get("first_name", "朋友"))
            r = send(cid, ("👋 欢迎 %s 加入 <b>Unix32 (U32)</b>！Welcome!\n\n📢 公告 @Unix32 · 🤖 @unix32bot · 🌐 unix32.com\n"
                           "🛡️ 管理员不会主动私信，绝不索要私钥/助记词，无预售。Admins never DM first, never ask for seed phrases.\n"
                           "发送 /menu 查看合约与链上数据。") % name)
            if r:
                later_delete(cid, r["message_id"], 90)
                bump("welcomes")
        return

    if ctype in ("group", "supergroup") and uid != ADMIN_ID and text and SCAM_RE.search(text) and not text.startswith("/"):
        if safe("deleteMessage", chat_id=cid, message_id=m["message_id"]):
            bump("spam_deleted")
            r = send(cid, "🛡️ 已删除一条疑似诈骗消息（索要助记词/私钥或虚假空投链接）。官方永远不会这样做。\nRemoved a suspected scam message.")
            if r:
                later_delete(cid, r["message_id"], 30)
        return

    if not text.startswith("/"):
        if ctype == "private" and text.strip():
            k = STORE.index(text, cid, m["message_id"])
            send(cid, "🌍 点击语言按钮，一键精准翻译这段内容 · Tap a language to translate:", lang_kb(k), reply_to=m["message_id"])
        return

    cmd = text.split()[0].split("@")[0].lower()
    if "@" in text.split()[0] and text.split()[0].split("@")[1].lower() != ST["bot_username"].lower():
        return
    arg = cmd_args(text)

    if cmd == "/start":
        if arg.lower() == "faucet":
            return send(cid, FAUCET_HELP, {"inline_keyboard": [BACK]})
        if arg.lower() == "feedback":
            return send(cid, FEEDBACK_HELP, {"inline_keyboard": [BACK]})
        mm = re.match(r"^tr_([0-9a-f]{12})_([A-Za-z-]{2,5})$", arg)
        if mm and mm.group(2) in TR.LANGS:
            deliver_dm(cid, mm.group(1), mm.group(2))
            return
        return send(cid, WELCOME, menu_kb())
    if cmd in ("/menu", "/help"):
        return send(cid, WELCOME, menu_kb())
    if cmd == "/contract":
        return send(cid, contract_text(), {"inline_keyboard": [BACK]})
    if cmd == "/supply":
        return send(cid, supply_text(), {"inline_keyboard": [BACK]})
    if cmd == "/verify":
        return send(cid, VERIFY)
    if cmd == "/links":
        return send(cid, LINKS)
    if cmd == "/faucet":
        if not arg:
            return send(cid, FAUCET_HELP, {"inline_keyboard": [BACK]})
        addr = arg.split()[0].strip()
        if not FS.ADDR_RE.match(addr) or addr.lower() == FS.ZERO_ADDR:
            return send(cid, "⚠️ 钱包地址格式不正确，请发送以 <code>0x</code> 开头的 42 位 BSC 地址，例如：\n<code>/faucet 0x1234...abcd</code>\n\nInvalid BSC address. Please send <code>/faucet 0xYourAddress</code>.")
        ok_lim, r_zh, r_en = BETA_DB.check_faucet_limit(uid, addr)
        if not ok_lim:
            return send(cid, "⏳ %s\n%s" % (esc(r_zh), esc(r_en)))
        send(cid, "⏳ 正在 BSC 测试网（Chain 97）为你发放 <b>1,000 U32</b>，请稍候…\nSending <b>1,000 Test U32</b> on BSC Testnet (chain 97)...")
        try:
            tx_hex = FAUCET.send_u32(addr, FS.FAUCET_AMOUNT_U32)
            BETA_DB.record_claim(uid, u.get("username", ""), addr, FS.FAUCET_AMOUNT_U32, tx_hex)
            bump("faucet_claims")
            write_stats()
            tx_url = "%s/tx/%s" % (SCAN, tx_hex)
            return send(cid, (
                "✅ <b>已发放 1,000 测试 U32！Sent 1,000 Test U32!</b>\n\n"
                "👛 收款地址 To: <code>%s</code>\n"
                "🔎 交易记录 Tx: %s\n\n"
                "💡 <b>下一步怎么玩 / Next steps:</b>\n"
                "1️⃣ 领免费 tBNB（Gas 与买卖）：%s\n"
                "2️⃣ 去 PancakeSwap 测试网体验买卖：%s\n"
                "3️⃣ 发现任何问题欢迎发 <code>/feedback 你的建议</code>！"
                % (esc(addr), tx_url, TBNB_FAUCET_URL, PANCAKE_SWAP_URL)
            ))
        except Exception as e:
            log("faucet send failed: %s" % scrub(repr(e)))
            return send(cid, "⚠️ 水龙头暂时繁忙或测试网节点拥堵，请稍后再试。\nFaucet temporarily busy, please retry later.")
    if cmd == "/feedback":
        if not arg:
            return send(cid, FEEDBACK_HELP, {"inline_keyboard": [BACK]})
        who = "%s %s (@%s, id %s)" % (u.get("first_name", ""), u.get("last_name", ""), u.get("username", "-"), uid)
        where = "私聊" if ctype == "private" else "%s (%s)" % (chat.get("title", ""), cid)
        fb_id = BETA_DB.save_feedback(uid, u.get("username", ""), where, arg[:3500])
        body = (
            "🐞 Unix32 测试网新反馈 #%d\n"
            "来自: %s\n"
            "位置: %s\n"
            "时间: %s (UTC+8)\n\n"
            "%s"
            % (fb_id, who, where, time.strftime("%Y-%m-%d %H:%M"), arg[:3500])
        )
        ok = False
        if NOTIFY_TOKEN:
            try:
                tg("sendMessage", token=NOTIFY_TOKEN, chat_id=ADMIN_ID, text=body, disable_web_page_preview=True)
                ok = True
            except TgError as e:
                log("feedback notify failed %s" % e)
        if not ok:
            ok = bool(safe("sendMessage", chat_id=ADMIN_ID, text=body))
        bump("feedbacks")
        write_stats()
        return send(cid, "✅ 反馈 #%d 已收到并推送给项目方，非常感谢一起帮 Unix32 挑毛病！\nFeedback #%d received and forwarded to the team. Thank you!" % (fb_id, fb_id))
    if cmd == "/contact":
        if not arg:
            return send(cid, CONTACT_HELP)
        who = "%s %s (@%s, id %s)" % (u.get("first_name", ""), u.get("last_name", ""), u.get("username", "-"), uid)
        where = "私聊" if ctype == "private" else "%s (%s)" % (chat.get("title", ""), cid)
        body = "📩 Unix32 新商务/用户留言\n来自: %s\n位置: %s\n时间: %s (UTC+8)\n\n%s" % (who, where, time.strftime("%Y-%m-%d %H:%M"), arg[:3500])
        ok = False
        if NOTIFY_TOKEN:
            try:
                tg("sendMessage", token=NOTIFY_TOKEN, chat_id=ADMIN_ID, text=body, disable_web_page_preview=True)
                ok = True
            except TgError as e:
                log("contact notify failed %s" % e)
        if not ok:
            ok = bool(safe("sendMessage", chat_id=ADMIN_ID, text=body))
        bump("contacts")
        write_stats()
        return send(cid, "✅ 已转达项目方，我们会尽快回复。Forwarded to the team." if ok else "⚠️ 暂时无法转达，请邮件 admin@unix32.com")
    if cmd == "/tr":
        rt = m.get("reply_to_message") or {}
        src = rt.get("text") or rt.get("caption") or ""
        lang = None
        if arg:
            first = arg.split(None, 1)
            lang = norm_lang(first[0])
            if not src:
                src = first[1] if (lang and len(first) > 1) else ("" if lang else arg)
        if not src.strip():
            return send(cid, "用法 Usage: 回复一条消息发送 <code>/tr</code> 或 <code>/tr ja</code>；或 <code>/tr en 你的文字</code>", reply_to=m["message_id"])
        k = STORE.index(src, cid, rt.get("message_id") or m["message_id"])
        if not lang:
            lang = "en" if TR.is_cjk(src) else "zh-CN"
        t, _ = STORE.translate(k, lang)
        write_stats()
        return safe("sendMessage", chat_id=cid, text=fmt_translation(lang, t)[:4096], reply_markup=lang_kb(k),
                    reply_to_message_id=rt.get("message_id") or m["message_id"], allow_sending_without_reply=True, disable_web_page_preview=True)

    if uid == ADMIN_ID and ctype == "private":
        if cmd == "/post":
            if not arg:
                return send(cid, "用法：<code>/post 公告内容</code> → 发到 %s 并自动挂一键翻译按钮" % esc(CHANNEL))
            k = STORE.index(arg)
            try:
                r = tg("sendMessage", chat_id=CHANNEL, text=arg, reply_markup=lang_kb(k), disable_web_page_preview=False)
                STORE.index(arg, r["chat"]["id"], r["message_id"])
                bump("posts")
                write_stats()
                link = "https://t.me/%s/%s" % (r["chat"].get("username", CHANNEL.lstrip("@")), r["message_id"])
                return send(cid, "✅ 已发布到 %s（带 12 语一键翻译）\n%s" % (esc(CHANNEL), link))
            except TgError as e:
                return send(cid, "⚠️ 发布失败：%s" % esc(e.desc))
        if cmd == "/testpost":
            k = STORE.index(SAMPLE, cid)
            return safe("sendMessage", chat_id=cid, text=SAMPLE, reply_markup=lang_kb(k), disable_web_page_preview=True)
        if cmd == "/stats":
            write_stats()
            up = ST["uptime_s"]
            return send(cid, ("<b>📈 @%s 运行状态</b>\n运行时长: %dh %dm\n翻译调用: %d · 缓存命中: %d\n已索引消息: %d · 按钮点击: %d · 私信: %d\n"
                              "频道发布: %d · 留言: %d · 领水: %d · 反馈: %d · 欢迎: %d · 删除诈骗: %d\n频道 %s 管理员: %s")
                        % (ST["bot_username"], up // 3600, up % 3600 // 60, ST["total_translations"], ST["cache_hits"], ST["messages_indexed"],
                           ST["clicks"], ST["dms_sent"], ST["posts"], ST["contacts"], ST.get("faucet_claims", 0), ST.get("feedbacks", 0), ST["welcomes"], ST["spam_deleted"], esc(CHANNEL), ST["channel_admin"]))
    if ctype == "private" and cmd in ("/post", "/testpost", "/stats"):
        return send(cid, "⛔ 仅限项目方管理员 / admin only")


def handle(up):
    try:
        if "callback_query" in up:
            on_callback(up["callback_query"])
        elif "channel_post" in up:
            on_channel_post(up["channel_post"])
        elif "message" in up:
            on_message(up["message"])
    except Exception:
        log("handler error %s" % traceback.format_exc())


# ---------------- setup ----------------
PUBLIC_CMDS = [("menu", "菜单 / Menu"), ("faucet", "领测试币 U32 / Testnet faucet"), ("feedback", "提建议报 Bug / Feedback"),
               ("contract", "合约地址 / Contract"), ("supply", "实时链上数据 / Live supply"),
               ("verify", "防骗核验 / Anti-scam"), ("tr", "回复消息一键翻译 / Translate (reply)"), ("contact", "商务联系 / Contact team"),
               ("start", "开始 / Start")]
ADMIN_CMDS = PUBLIC_CMDS + [("post", "发布到频道(带翻译按钮)"), ("testpost", "发送测试公告到私聊"), ("stats", "机器人运行数据")]


def setup():
    me = tg("getMe")
    write_stats(bot_username=me["username"], bot_id=me["id"])
    ok = True
    for scope, cmds in (({"type": "default"}, PUBLIC_CMDS), ({"type": "chat", "chat_id": ADMIN_ID}, ADMIN_CMDS)):
        try:
            tg("setMyCommands", commands=[{"command": c, "description": d} for c, d in cmds], scope=scope)
        except TgError as e:
            ok = False
            log("setMyCommands failed %s" % e)
    try:
        tg("deleteWebhook")
    except TgError:
        pass
    adm = None
    try:
        cm = tg("getChatMember", chat_id=CHANNEL, user_id=me["id"])
        adm = cm.get("status") == "administrator" and bool(cm.get("can_post_messages")) and bool(cm.get("can_edit_messages"))
    except TgError as e:
        log("channel check failed %s" % e)
    write_stats(commands_set=ok, channel_admin=adm)
    log("setup ok @%s commands=%s channel_admin=%s" % (me["username"], ok, adm))


def single_instance():
    if os.name != "nt":
        return True
    import ctypes
    global _MUTEX
    _MUTEX = ctypes.windll.kernel32.CreateMutexW(None, False, "Global\\Unix32TgBot")
    return ctypes.windll.kernel32.GetLastError() != 183


def janitor():
    while True:
        time.sleep(5)
        now = time.time()
        with _dq:
            due = [x for x in DELETE_Q if x[0] <= now]
            for x in due:
                DELETE_Q.remove(x)
        for _, c, mid in due:
            safe("deleteMessage", chat_id=c, message_id=mid)
        write_stats()


def run():
    global STORE, BETA_DB, FAUCET
    if not TOKEN:
        log("no token in .env, exit")
        return 2
    if not single_instance():
        log("another instance is running, exit")
        return 0
    os.makedirs(RUN_DIR, exist_ok=True)
    with open(PIDF, "w") as f:
        f.write(str(os.getpid()))
    STORE = TR.Store()
    BETA_DB = FS.BetaStore(os.path.join(BASE, "beta.sqlite3"))
    FAUCET = FS.TestnetFaucet(BASE, RPCS, CONTRACT)
    write_stats(running=True, pid=os.getpid(), started_at=int(time.time()), last_error="")
    log("starting pid=%d" % os.getpid())
    while True:
        try:
            setup()
            break
        except Exception as e:
            log("setup retry: %r" % e)
            write_stats(last_error=scrub(repr(e))[:200])
            time.sleep(15)
    threading.Thread(target=janitor, daemon=True).start()
    pool = ThreadPoolExecutor(8)
    try:
        offset = int(open(OFFSET_F).read().strip())
    except Exception:
        offset = 0
    backoff = 1
    try:
        while True:
            try:
                ups = tg("getUpdates", _timeout=55, timeout=40, offset=offset, allowed_updates=["message", "channel_post", "callback_query"])
            except TgError as e:
                log("poll error %s" % e)
                write_stats(last_error=scrub(str(e))[:200])
                time.sleep(min(30, backoff))
                backoff = min(30, backoff * 2)
                continue
            backoff = 1
            for up in ups or []:
                offset = up["update_id"] + 1
                pool.submit(handle, up)
            if ups:
                with open(OFFSET_F, "w") as f:
                    f.write(str(offset))
                write_stats()
    finally:
        write_stats(running=False)
        try:
            os.remove(PIDF)
        except Exception:
            pass


def selftest():
    global STORE
    STORE = TR.Store()
    txt = ("Unix32 (U32) is live on BSC testnet. Total supply is exactly 2,147,483,647 = INT32_MAX. "
           "Contract: 0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0 — verify on BscScan and Sourcify, connect via WalletConnect. Code is Law.")
    terms = ["Unix32", "INT32_MAX", "2,147,483,647", "0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0", "BscScan", "Sourcify", "WalletConnect", "Code is Law"]
    k = STORE.index(txt, "selftest", 0)
    res = {"key": k, "langs": {}}
    for lang in ["zh-CN", "ja", "ko", "ru"]:
        STORE.drop(k, lang)
        t0 = time.perf_counter(); a, c1 = STORE.translate(k, lang); t1 = time.perf_counter(); b, c2 = STORE.translate(k, lang); t2 = time.perf_counter()
        res["langs"][lang] = {"first_ms": round((t1 - t0) * 1000, 1), "cached_ms": round((t2 - t1) * 1000, 2), "cache_hit": c2 and not c1,
                              "missing_terms": [x for x in terms if x not in a], "sample": a}
    me = tg("getMe") if TOKEN else {}
    res["getMe"] = {"username": me.get("username"), "id": me.get("id")}
    cmds = tg("getMyCommands") if TOKEN else []
    res["commands"] = [c["command"] for c in cmds]
    acmds = tg("getMyCommands", scope={"type": "chat", "chat_id": ADMIN_ID}) if TOKEN else []
    res["admin_commands"] = [c["command"] for c in acmds]
    with open(os.path.join(BASE, "selftest.json"), "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    print(json.dumps(res, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        selftest()
    else:
        try:
            sys.exit(run())
        except Exception:
            log("fatal %s" % traceback.format_exc())
            write_stats(running=False, last_error="fatal")
            raise
