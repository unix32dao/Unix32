# -*- coding: utf-8 -*-
"""Unix32 one-click accurate translation engine.
Glossary protection -> Google Translate (gtx) -> MyMemory fallback -> exact restore -> SQLite cache.
No secrets are used or stored here.
"""
import os, re, time, json, sqlite3, hashlib, threading
import requests

BASE = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE, "translations.db")

LANGS = {
    "zh-CN": ("🇨🇳", "中文"), "en": ("🇺🇸", "EN"), "ja": ("🇯🇵", "日本語"),
    "ko": ("🇰🇷", "한국어"), "es": ("🇪🇸", "ES"), "ru": ("🇷🇺", "RU"),
    "vi": ("🇻🇳", "VI"), "fr": ("🇫🇷", "FR"), "de": ("🇩🇪", "DE"),
    "tr": ("🇹🇷", "TR"), "id": ("🇮🇩", "ID"), "pt": ("🇵🇹", "PT"),
}
CORE = ["zh-CN", "en", "ja", "ko", "es", "ru"]
MORE = ["vi", "fr", "de", "tr", "id", "pt"]
LANG_NAMES = {"zh-CN": "简体中文", "en": "English", "ja": "日本語", "ko": "한국어", "es": "Español", "ru": "Русский",
              "vi": "Tiếng Việt", "fr": "Français", "de": "Deutsch", "tr": "Türkçe", "id": "Bahasa Indonesia", "pt": "Português"}

# Ordered: longest / most specific first.
GLOSSARY = [
    "admin@unix32.com", "@unix32founder", "@unix32bot", "@Unix32bot", "@Unix32",
    "unix32.com", "2,147,483,647", "INT32_MAX", "Code is Law", "WalletConnect",
    "BNB Chain", "BscScan", "Sourcify", "PancakeSwap", "MetaMask", "Trust Wallet", "Unix32", "$U32", "U32", "BEP-20", "ERC-20",
    "WAGMI", "HODL", "DYOR", "DeFi", "Web3", "BSC", "BNB", "DEX", "CEX", "NFA", "GM", "GN", "LP",
]
URL_RE = r"(?:https?://|www\.)[^\s<>()\[\]{}\"'，。、！？；：]+"
ADDR_RE = r"0x[a-fA-F0-9]{6,}"
EMAIL_RE = r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}"
HANDLE_RE = r"(?<![A-Za-z0-9_])@[A-Za-z0-9_]{4,32}"


def _term_pat(t):
    p = re.escape(t)
    left = r"(?<![A-Za-z0-9_$])" if t[0].isalnum() or t[0] == "$" else ""
    right = r"(?![A-Za-z0-9_])" if t[-1].isalnum() else ""
    return left + p + right


PROTECT_RE = re.compile("|".join([URL_RE, EMAIL_RE, ADDR_RE, HANDLE_RE] + [_term_pat(t) for t in GLOSSARY]))
PH_RE = re.compile(r"[\[\［【〔]\s*[\[\［【〔]?\s*U\s*32\s*T\s*E\s*R\s*M\s*(\d+)\s*[\]\］】〕]?\s*[\]\］】〕]", re.I)


def protect(text):
    terms = []

    def sub(m):
        terms.append(m.group(0))
        return "[[U32TERM%d]]" % (len(terms) - 1)
    return PROTECT_RE.sub(sub, text), terms


def restore(text, terms):
    seen = set()

    def sub(m):
        i = int(m.group(1))
        if 0 <= i < len(terms):
            seen.add(i)
            return terms[i]
        return m.group(0)
    out = PH_RE.sub(sub, text)
    return out, len(seen) == len(terms)


def is_cjk(text):
    return len(re.findall(r"[\u4e00-\u9fff]", text)) >= max(2, len(text) // 10)


_sess = requests.Session()
_sess.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) U32Translator/1.0"


def google(text, tl, sl="auto"):
    r = _sess.post("https://translate.googleapis.com/translate_a/single",
                   params={"client": "gtx", "sl": sl, "tl": tl, "dt": "t"},
                   data={"q": text}, timeout=12)
    r.raise_for_status()
    j = r.json()
    out = "".join(seg[0] for seg in (j[0] or []) if seg and seg[0])
    src = j[2] if len(j) > 2 and isinstance(j[2], str) else ""
    if not out:
        raise ValueError("empty")
    return out, src


def mymemory(text, tl, src):
    sl = src or ("zh-CN" if is_cjk(text) else "en")
    if sl.lower().startswith(tl.lower()[:2]):
        return text, sl
    parts, out = re.split(r"(\n+)", text), []
    for p in parts:
        if not p.strip() or p.startswith("\n"):
            out.append(p)
            continue
        r = _sess.get("https://api.mymemory.translated.net/get", params={"q": p[:480], "langpair": sl + "|" + tl}, timeout=12)
        r.raise_for_status()
        out.append(r.json()["responseData"]["translatedText"])
    return "".join(out), sl


def _raw_translate(text, tl):
    """Returns (translated, detected_src, engine)."""
    try:
        o, s = google(text, tl)
        return o, s, "google"
    except Exception:
        o, s = mymemory(text, tl, "")
        return o, s, "mymemory"


ZH_FIX = [("智能合同", "智能合约"), ("合同地址", "合约地址"), ("合同", "合约"), ("正在直播", "已上线"), ("跟随 @", "关注 @"),
          ("测试网络", "测试网"), ("流动性提供者", "流动性"), ("总供应量正好是", "总供应量恰好为")]


def post_fix(text, tl):
    if tl == "zh-CN":
        for a, b in ZH_FIX:
            text = text.replace(a, b)
    return text


def translate_text(text, tl):
    """Glossary-safe translation. Returns dict(text, src, engine)."""
    masked, terms = protect(text)
    out, src, eng = _raw_translate(masked, tl)
    res, ok = restore(out, terms)
    if not ok:
        # Fallback: translate only the free-text segments between protected terms.
        pieces = PROTECT_RE.split(text)
        found = PROTECT_RE.findall(text)
        buf = []
        for i, seg in enumerate(pieces):
            if seg.strip():
                lead = seg[:len(seg) - len(seg.lstrip())]
                trail = seg[len(seg.rstrip()):]
                t, s2, eng = _raw_translate(seg.strip(), tl)
                src = src or s2
                buf.append(lead + t + trail)
            else:
                buf.append(seg)
            if i < len(found):
                buf.append(found[i])
        res = "".join(buf)
        eng += "+segment"
    return {"text": post_fix(res, tl), "src": src or "", "engine": eng}


def msg_key_for(text):
    return hashlib.sha1(text.strip().encode("utf-8")).hexdigest()[:12]


class Store:
    def __init__(self, path=DB_PATH):
        self.lock = threading.Lock()
        self.db = sqlite3.connect(path, check_same_thread=False, timeout=10)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.execute("CREATE TABLE IF NOT EXISTS messages(msg_key TEXT PRIMARY KEY, chat_id TEXT, message_id INTEGER, text TEXT, created_at INTEGER)")
        self.db.execute("CREATE TABLE IF NOT EXISTS translations(msg_key TEXT, lang TEXT, translated_text TEXT, created_at INTEGER, hits INTEGER DEFAULT 0, PRIMARY KEY(msg_key, lang))")
        self.db.commit()
        self.total_translations = 0
        self.cache_hits = 0

    def index(self, text, chat_id=None, message_id=None):
        k = msg_key_for(text)
        with self.lock:
            self.db.execute("INSERT OR IGNORE INTO messages VALUES(?,?,?,?,?)", (k, str(chat_id or ""), int(message_id or 0), text, int(time.time())))
            self.db.commit()
        return k

    def get_text(self, k):
        with self.lock:
            r = self.db.execute("SELECT text FROM messages WHERE msg_key=?", (k,)).fetchone()
        return r[0] if r else None

    def totals(self):
        with self.lock:
            n, h = self.db.execute("SELECT COUNT(*), COALESCE(SUM(hits),0) FROM translations").fetchone()
        return int(n), int(h)

    def count_messages(self):
        with self.lock:
            return self.db.execute("SELECT COUNT(*) FROM messages").fetchone()[0]

    def cached(self, k, lang):
        with self.lock:
            r = self.db.execute("SELECT translated_text FROM translations WHERE msg_key=? AND lang=?", (k, lang)).fetchone()
            if r:
                self.db.execute("UPDATE translations SET hits=hits+1 WHERE msg_key=? AND lang=?", (k, lang))
                self.db.commit()
        return r[0] if r else None

    def put(self, k, lang, t):
        with self.lock:
            self.db.execute("INSERT OR REPLACE INTO translations VALUES(?,?,?,?,0)", (k, lang, t, int(time.time())))
            self.db.commit()

    def drop(self, k, lang):
        with self.lock:
            self.db.execute("DELETE FROM translations WHERE msg_key=? AND lang=?", (k, lang))
            self.db.commit()

    def translate(self, k, lang, text=None):
        """Returns (translated_text, cached:bool)."""
        c = self.cached(k, lang)
        if c is not None:
            self.cache_hits += 1
            return c, True
        text = text if text is not None else self.get_text(k)
        if text is None:
            raise KeyError("unknown message")
        r = translate_text(text, lang)
        self.put(k, lang, r["text"])
        self.total_translations += 1
        return r["text"], False
