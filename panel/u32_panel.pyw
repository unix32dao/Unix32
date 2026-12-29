# -*- coding: utf-8 -*-
"""U32 超级管理控制面板 — native desktop window (Edge WebView2 via pywebview).
BSC TESTNET (chain 97) ONLY. Read-only on chain: never signs or sends a transaction, never reads keys.
Local backend: http://127.0.0.1:8833  (UI + /api/*)
Usage: pythonw u32_panel.pyw [--selftest SECONDS]
"""
import os, sys, time, json, glob, threading, ctypes, subprocess, webbrowser, urllib.request
from ctypes import wintypes
from decimal import Decimal
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from concurrent.futures import ThreadPoolExecutor

ROOT = r"C:\Unix32"
PANEL = os.path.join(ROOT, "panel")
KIT = os.path.join(ROOT, "u32-kit")
SITE_DIR = os.path.join(ROOT, "u32-site", "dist-demo97")
LOGDIR = os.path.join(KIT, "logs", "testnet")
RUN = os.path.join(ROOT, "run")
VENV_PYW = os.path.join(ROOT, "venv", "Scripts", "pythonw.exe")
LOGGER_PY = os.path.join(KIT, "tools", "logger", "u32_event_logger.py")
LOGGER_CFG = os.path.join(KIT, "tools", "logger", "logger.config.json")
SERVE_PY = os.path.join(PANEL, "serve_site.py")
ICON = os.path.join(PANEL, "u32.ico")
LOG = os.path.join(PANEL, "panel.log")
UI = os.path.join(PANEL, "ui", "index.html")
PORT = 8833
SITE_PORT = 8832
TITLE = "U32 超级管理控制面板"

CHAIN_ID = 97
RPCS = ["https://bsc-testnet-rpc.publicnode.com", "https://bsc-testnet-dataseed.bnbchain.org"]
TOKEN = "0x0265276Af8E3a906EB23419B919B0aE13D3d3fB0"
DEPLOY_TX = "0xdb09ef80dde318730657cc839dd9710ec8d2c0e5b0b3a71ca99cbcf201e95bd4"
DEPLOY_BLOCK = 149043285
WALLETS = [
    ("LP", "流动性 LP", "0xd15AD61C7f3E2d27bA173C5A524A257A18879D17", 50),
    ("COMMUNITY", "社区池", "0xDCA853b0336D1a6379eE1AbBcdBdBB75768F670e", 35),
    ("ECOSYSTEM", "生态", "0x0ab6a405c7c97428BFa4fACa48FDe9a26bd27835", 13),
    ("OPS", "运营金库", "0x22818009936fDbF1082098b316Ad5c02709dEe9b", 2),
]
DEPLOYER = "0x2eecF93A7C7b9AA2824c577aAcBe6a9484312E17"
SCAN = "https://testnet.bscscan.com"
LINKS = {
    "open_bscscan": SCAN + "/token/" + TOKEN,
    "open_contract": SCAN + "/address/" + TOKEN,
    "open_deploytx": SCAN + "/tx/" + DEPLOY_TX,
    "open_sourcify": "https://repo.sourcify.dev/97/" + TOKEN,
    "open_unix32": "https://unix32.com",
    "open_deployer": SCAN + "/address/" + DEPLOYER,
    "open_faucet": "https://www.bnbchain.org/en/testnet-faucet",
}
FILES = {
    "open_folder": ROOT,
    "open_kit": KIT,
    "open_logs": LOGDIR,
    "open_site_dir": os.path.join(ROOT, "u32-site"),
    "open_docs": os.path.join(ROOT, "docs"),
    "open_deploy_md": os.path.join(KIT, "DEPLOY_zh.md"),
    "open_security_md": os.path.join(KIT, "SECURITY_zh.md"),
    "open_logging_md": os.path.join(KIT, "LOGGING_zh.md"),
    "open_panel_log": LOG,
}

SELFTEST = 0
if "--selftest" in sys.argv:
    try:
        SELFTEST = int(sys.argv[sys.argv.index("--selftest") + 1])
    except Exception:
        SELFTEST = 20

os.makedirs(RUN, exist_ok=True)
os.makedirs(PANEL, exist_ok=True)
os.environ.setdefault("WEBVIEW2_USER_DATA_FOLDER", os.path.join(PANEL, "webview_data"))
os.environ.setdefault("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--ignore-gpu-blocklist --enable-gpu-rasterization")


def log(msg):
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + str(msg) + "\n")
    except Exception:
        pass


def _excepthook(t, v, tb):
    import traceback
    log("UNCAUGHT " + "".join(traceback.format_exception(t, v, tb)))
sys.excepthook = _excepthook
threading.excepthook = lambda a: log("THREAD UNCAUGHT %r" % (a.exc_value,))

k32 = ctypes.WinDLL("kernel32", use_last_error=True)
u32 = ctypes.windll.user32
for fn in ("CreateMutexW", "CreateEventW", "OpenEventW", "OpenProcess"):
    getattr(k32, fn).restype = wintypes.HANDLE
SHOW_EVENT = "Local\\U32Panel_Show"

_mutex = k32.CreateMutexW(None, False, "Local\\U32Panel_Mutex")
if k32.GetLastError() == 183:
    h = k32.OpenEventW(0x0002, False, SHOW_EVENT)
    if h:
        k32.SetEvent(h)
    sys.exit(0)
show_event = k32.CreateEventW(None, False, False, SHOW_EVENT)

# ---------------- process helpers ----------------
def pid_alive(pid):
    if not pid:
        return False
    h = k32.OpenProcess(0x1000, False, int(pid))
    if not h:
        return False
    try:
        code = wintypes.DWORD()
        if not k32.GetExitCodeProcess(h, ctypes.byref(code)) or code.value != 259:
            return False
        buf = ctypes.create_unicode_buffer(1024)
        n = wintypes.DWORD(1024)
        if k32.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(n)):
            return "python" in buf.value.lower()
        return True
    finally:
        k32.CloseHandle(h)


def pid_kill(pid):
    h = k32.OpenProcess(0x0001, False, int(pid))
    if h:
        k32.TerminateProcess(h, 1)
        k32.CloseHandle(h)


def pidfile(name):
    return os.path.join(RUN, name + ".pid")


def read_pid(name):
    try:
        with open(pidfile(name)) as f:
            return int(f.read().strip())
    except Exception:
        return 0


def svc_running(name):
    p = read_pid(name)
    return p if pid_alive(p) else 0


def spawn(name, args, cwd, outfile):
    if svc_running(name):
        return {"ok": True, "msg": name + " 已在运行", "pid": read_pid(name)}
    py = VENV_PYW if os.path.exists(VENV_PYW) else sys.executable
    out = open(outfile, "a", encoding="utf-8")
    base = 0x00000200 | 0x08000000  # NEW_PROCESS_GROUP | NO_WINDOW
    p = None
    for flags in (base | 0x01000000, base):  # try BREAKAWAY_FROM_JOB first
        try:
            p = subprocess.Popen([py, "-X", "utf8"] + args, cwd=cwd, stdout=out, stderr=out,
                                 stdin=subprocess.DEVNULL, creationflags=flags, close_fds=True)
            break
        except OSError as e:
            log("spawn %s flags=%x failed: %r" % (name, flags, e))
    if not p:
        return {"ok": False, "msg": "启动失败"}
    with open(pidfile(name), "w") as f:
        f.write(str(p.pid))
    log("started %s pid=%d" % (name, p.pid))
    return {"ok": True, "msg": name + " 已启动", "pid": p.pid}


def stop(name):
    p = svc_running(name)
    if p:
        pid_kill(p)
        log("stopped %s pid=%d" % (name, p))
    try:
        os.remove(pidfile(name))
    except Exception:
        pass
    return {"ok": True, "msg": name + " 已停止"}


def logger_start():
    return spawn("logger", [LOGGER_PY, "--config", LOGGER_CFG], KIT, os.path.join(LOGDIR, "logger.out.log"))


def site_start():
    return spawn("site", [SERVE_PY, "--dir", SITE_DIR, "--port", str(SITE_PORT)], PANEL, os.path.join(RUN, "site.out.log"))


# ---------------- TG bot (@unix32bot) ----------------
TG_DIR = os.path.join(ROOT, "tg-bot")
TG_PY = os.path.join(TG_DIR, "u32_tg_bot.py")
TG_STATS = os.path.join(TG_DIR, "stats.json")


def tg_stats():
    try:
        with open(TG_STATS, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def tg_pid():
    p = read_pid("tg")
    if pid_alive(p):
        return p
    sp = int(tg_stats().get("pid") or 0)
    return sp if (sp and tg_stats().get("running") and pid_alive(sp)) else 0


def tg_state():
    s = tg_stats()
    pid = tg_pid()
    keep = ("bot_username", "bot_id", "started_at", "total_translations", "cache_hits", "messages_indexed", "clicks", "dms_sent",
            "posts", "contacts", "welcomes", "spam_deleted", "last_event_at", "channel", "channel_admin", "commands_set", "uptime_s", "updated_at")
    out = {k: s.get(k) for k in keep}
    out.update(running=bool(pid), pid=pid, installed=os.path.exists(TG_PY), env_ok=os.path.exists(os.path.join(TG_DIR, ".env")))
    return out


def tg_start():
    if tg_pid():
        return {"ok": True, "msg": "TG 机器人已在运行", "pid": tg_pid()}
    if not os.path.exists(TG_PY):
        return {"ok": False, "msg": "找不到 " + TG_PY}
    py = VENV_PYW if os.path.exists(VENV_PYW) else sys.executable
    out = open(os.path.join(TG_DIR, "bot.out.log"), "a", encoding="utf-8")
    base = 0x00000200 | 0x08000000
    for flags in (base | 0x01000000, base):
        try:
            subprocess.Popen([py, "-X", "utf8", TG_PY], cwd=TG_DIR, stdout=out, stderr=out, stdin=subprocess.DEVNULL,
                             creationflags=flags, close_fds=True)
            break
        except OSError as e:
            log("spawn tg flags=%x failed: %r" % (flags, e))
    for _ in range(40):
        time.sleep(0.15)
        if tg_pid():
            log("started tg pid=%d" % tg_pid())
            return {"ok": True, "msg": "TG 机器人已启动", "pid": tg_pid()}
    return {"ok": False, "msg": "TG 机器人启动超时，请查看 tg-bot\\bot.log"}


def tg_stop():
    pids = {read_pid("tg"), int(tg_stats().get("pid") or 0)}
    for p in pids:
        if p and pid_alive(p):
            pid_kill(p)
            log("stopped tg pid=%d" % p)
    try:
        os.remove(pidfile("tg"))
    except Exception:
        pass
    try:
        s = tg_stats()
        s["running"] = False
        with open(TG_STATS + ".tmp", "w", encoding="utf-8") as f:
            json.dump(s, f, ensure_ascii=False, indent=1)
        os.replace(TG_STATS + ".tmp", TG_STATS)
    except Exception:
        pass
    return {"ok": True, "msg": "TG 机器人已停止"}

# ---------------- chain ----------------
_rpc_state = {"url": RPCS[0], "ms": None, "err": None}


def rpc(method, params):
    last = None
    order = [_rpc_state["url"]] + [u for u in RPCS if u != _rpc_state["url"]]
    for url in order:
        try:
            body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
            req = urllib.request.Request(url, body, {"Content-Type": "application/json", "User-Agent": "U32Panel/1.0"})
            t0 = time.time()
            with urllib.request.urlopen(req, timeout=12) as r:
                j = json.loads(r.read())
            if "error" in j:
                raise RuntimeError(str(j["error"])[:200])
            _rpc_state.update(url=url, ms=int((time.time() - t0) * 1000), err=None)
            return j["result"]
        except Exception as e:
            last = e
    _rpc_state["err"] = repr(last)[:200]
    raise last


def call(data):
    return rpc("eth_call", [{"to": TOKEN, "data": data}, "latest"])


def bal_data(addr):
    return "0x70a08231" + addr[2:].lower().rjust(64, "0")


def units(hexv, dec=18):
    v = int(hexv, 16) if isinstance(hexv, str) else int(hexv)
    d = Decimal(v) / (Decimal(10) ** dec)
    return v, format(d.normalize(), "f") if d != 0 else "0"


_cache = {"t": 0, "data": None}
_lock = threading.Lock()
_pool = ThreadPoolExecutor(8)


def chain_snapshot():
    with _lock:
        if _cache["data"] and time.time() - _cache["t"] < 8:
            return _cache["data"]
    t0 = time.time()
    try:
        jobs = {
            "chain": _pool.submit(rpc, "eth_chainId", []),
            "block": _pool.submit(rpc, "eth_blockNumber", []),
            "code": _pool.submit(rpc, "eth_getCode", [TOKEN, "latest"]),
            "supply": _pool.submit(call, "0x18160ddd"),
            "dep_bnb": _pool.submit(rpc, "eth_getBalance", [DEPLOYER, "latest"]),
            "dep_u32": _pool.submit(call, bal_data(DEPLOYER)),
        }
        for tag, _, a, _p in WALLETS:
            jobs["w_" + tag] = _pool.submit(call, bal_data(a))
        res = {k: f.result(timeout=30) for k, f in jobs.items()}
        sup_raw, sup = units(res["supply"])
        wallets = []
        for tag, name, a, pct in WALLETS:
            raw, v = units(res["w_" + tag])
            wallets.append({"tag": tag, "name": name, "address": a, "target_pct": pct, "balance": v,
                            "pct": (raw / sup_raw * 100) if sup_raw else 0, "url": SCAN + "/address/" + a})
        _, dep_bnb = units(res["dep_bnb"])
        _, dep_u32 = units(res["dep_u32"])
        cid = int(res["chain"], 16)
        data = {
            "ok": True, "chain_id": cid, "testnet": cid == CHAIN_ID, "block": int(res["block"], 16),
            "token": TOKEN, "code_bytes": max(0, (len(res["code"]) - 2) // 2),
            "total_supply": sup, "total_supply_raw": str(sup_raw),
            "supply_exact": sup_raw == 2147483647 * 10 ** 18,
            "wallets": wallets, "deployer": {"address": DEPLOYER, "tbnb": dep_bnb, "u32": dep_u32},
            "rpc": _rpc_state["url"], "rpc_ms": _rpc_state["ms"], "fetch_ms": int((time.time() - t0) * 1000),
            "deploy_tx": DEPLOY_TX, "deploy_block": DEPLOY_BLOCK, "links": LINKS, "time": int(time.time()),
        }
    except Exception as e:
        log("chain error: %r" % e)
        old = _cache["data"]
        data = dict(old, ok=False, stale=True, error=repr(e)[:200]) if old else {"ok": False, "error": repr(e)[:200]}
        return data
    with _lock:
        _cache.update(t=time.time(), data=data)
    return data

# ---------------- local logs ----------------
def tail_lines(path, n=80, max_bytes=262144):
    try:
        with open(path, "rb") as f:
            f.seek(0, 2)
            size = f.tell()
            f.seek(max(0, size - max_bytes))
            lines = f.read().decode("utf-8", "replace").splitlines()
        return lines[-n:]
    except Exception:
        return []


def events(n=80):
    files = sorted(glob.glob(os.path.join(LOGDIR, "events-*.jsonl")))
    out = []
    for path in reversed(files):
        for line in reversed(tail_lines(path, n)):
            try:
                out.append(json.loads(line))
            except Exception:
                pass
            if len(out) >= n:
                break
        if len(out) >= n:
            break
    anomalies = 0
    for path in glob.glob(os.path.join(LOGDIR, "anomal*-*.jsonl")) + glob.glob(os.path.join(LOGDIR, "alert*-*.jsonl")):
        anomalies += len(tail_lines(path, 100000, 4 << 20))
    errs = sorted(glob.glob(os.path.join(LOGDIR, "errors-*.jsonl")))
    last_err = None
    if errs:
        t = tail_lines(errs[-1], 1)
        last_err = t[-1][:300] if t else None
    state = {}
    try:
        with open(os.path.join(LOGDIR, "state.json"), encoding="utf-8") as f:
            state = json.load(f)
    except Exception:
        pass
    return {"events": out, "files": [os.path.basename(p) for p in files][-5:], "anomalies": anomalies,
            "last_error": last_err, "next_block": state.get("next_block")}


def status():
    lp, sp = svc_running("logger"), svc_running("site")
    return {"logger": {"running": bool(lp), "pid": lp},
            "site": {"running": bool(sp), "pid": sp, "url": "http://127.0.0.1:%d/" % SITE_PORT,
                     "dir_ok": os.path.exists(os.path.join(SITE_DIR, "index.html"))},
            "tg": tg_state(), "root": ROOT, "now": int(time.time())}

# ---------------- actions ----------------
def act(a):
    if a == "tg_start":
        return tg_start()
    if a == "tg_stop":
        return tg_stop()
    if a == "open_tg_dir":
        os.startfile(TG_DIR)
        return {"ok": True, "msg": "已打开 " + TG_DIR}
    if a == "open_tg_link":
        webbrowser.open("https://t.me/" + (tg_stats().get("bot_username") or "Unix32bot"))
        return {"ok": True, "msg": "已打开 @unix32bot"}
    if a == "open_tg_channel":
        webbrowser.open("https://t.me/unix32")
        return {"ok": True, "msg": "已打开 @Unix32 频道"}
    if a == "logger_start":
        return logger_start()
    if a == "logger_stop":
        return stop("logger")
    if a == "site_start":
        return site_start()
    if a == "site_stop":
        return stop("site")
    if a == "open_testnet_page":
        r = site_start()
        time.sleep(0.8)
        webbrowser.open("http://127.0.0.1:%d/purchase" % SITE_PORT)
        return {"ok": True, "msg": "已在浏览器打开 U32 测试网网页"}
    if a == "open_testnet_home":
        site_start()
        time.sleep(0.8)
        webbrowser.open("http://127.0.0.1:%d/" % SITE_PORT)
        return {"ok": True, "msg": "已打开测试网首页"}
    if a in LINKS:
        webbrowser.open(LINKS[a])
        return {"ok": True, "msg": "已打开 " + LINKS[a]}
    if a in FILES:
        p = FILES[a]
        if not os.path.exists(p):
            return {"ok": False, "msg": "找不到 " + p}
        os.startfile(p)
        return {"ok": True, "msg": "已打开 " + p}
    if a.startswith("open_addr:"):
        addr = a.split(":", 1)[1]
        if len(addr) == 42 and addr.startswith("0x") and all(c in "0123456789abcdefABCDEF" for c in addr[2:]):
            webbrowser.open(SCAN + "/address/" + addr)
            return {"ok": True, "msg": "已打开地址"}
    if a.startswith("open_tx:"):
        tx = a.split(":", 1)[1]
        if len(tx) == 66 and tx.startswith("0x") and all(c in "0123456789abcdefABCDEF" for c in tx[2:]):
            webbrowser.open(SCAN + "/tx/" + tx)
            return {"ok": True, "msg": "已打开交易"}
    return {"ok": False, "msg": "未知操作"}


_beacon = {"n": 0, "last": ""}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json; charset=utf-8"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        try:
            if path in ("/", "/index.html"):
                with open(UI, "rb") as f:
                    return self._send(200, f.read(), "text/html; charset=utf-8")
            if path == "/api/chain":
                return self._send(200, chain_snapshot())
            if path == "/api/events":
                return self._send(200, events())
            if path == "/api/status":
                return self._send(200, status())
            if path == "/api/state":
                return self._send(200, {"status": status(), "tg": tg_state()})
            if path == "/api/beacon":
                q = self.path.split("?", 1)[1] if "?" in self.path else ""
                _beacon["n"] += 1
                _beacon["last"] = q
                if _beacon["n"] <= 2 or _beacon["n"] % 30 == 0:
                    log("ui beacon #%d %s" % (_beacon["n"], q[:300]))
                return self._send(200, {"ok": True})
            if path == "/api/all":
                return self._send(200, {"chain": chain_snapshot(), "events": events(), "status": status()})
            return self._send(404, {"ok": False})
        except Exception as e:
            log("GET %s error %r" % (path, e))
            return self._send(500, {"ok": False, "error": repr(e)[:200]})

    def do_POST(self):
        if self.headers.get("X-U32-Panel") != "1":
            return self._send(403, {"ok": False})
        try:
            n = int(self.headers.get("Content-Length") or 0)
            j = json.loads(self.rfile.read(n) or b"{}")
            a = str(j.get("a", ""))
            path = self.path.split("?")[0]
            if path == "/api/tg/start":
                a = "tg_start"
            elif path == "/api/tg/stop":
                a = "tg_stop"
            r = act(a)
            log("action %s -> %s" % (a, r.get("msg")))
            return self._send(200, r)
        except Exception as e:
            log("POST error %r" % e)
            return self._send(500, {"ok": False, "msg": repr(e)[:200]})


def serve():
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    srv.daemon_threads = True
    log("backend listening http://127.0.0.1:%d" % PORT)
    srv.serve_forever()

# ---------------- window ----------------
import webview
window = None

user32 = ctypes.WinDLL("user32", use_last_error=True)
user32.FindWindowW.restype = wintypes.HWND
user32.FindWindowW.argtypes = [wintypes.LPCWSTR, wintypes.LPCWSTR]
user32.GetWindowRect.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.RECT)]
user32.SetWindowPos.argtypes = [wintypes.HWND, wintypes.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, wintypes.UINT]
user32.MonitorFromWindow.restype = wintypes.HANDLE
user32.MonitorFromWindow.argtypes = [wintypes.HWND, wintypes.DWORD]
user32.PostMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
user32.ShowWindow.argtypes = [wintypes.HWND, ctypes.c_int]
user32.SetForegroundWindow.argtypes = [wintypes.HWND]
user32.IsIconic.argtypes = [wintypes.HWND]


class MONITORINFO(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT), ("rcWork", wintypes.RECT), ("dwFlags", wintypes.DWORD)]


user32.GetMonitorInfoW.argtypes = [wintypes.HANDLE, ctypes.POINTER(MONITORINFO)]
_win = {"max": False, "saved": None}


def hwnd():
    return user32.FindWindowW(None, TITLE)


def win_maximize():
    h = hwnd()
    if not h:
        return False
    r = wintypes.RECT()
    user32.GetWindowRect(h, ctypes.byref(r))
    if not _win["max"]:
        _win["saved"] = (r.left, r.top, r.right - r.left, r.bottom - r.top)
    mi = MONITORINFO()
    mi.cbSize = ctypes.sizeof(MONITORINFO)
    user32.GetMonitorInfoW(user32.MonitorFromWindow(h, 2), ctypes.byref(mi))
    w = mi.rcWork
    user32.SetWindowPos(h, None, w.left, w.top, w.right - w.left, w.bottom - w.top, 0x0004 | 0x0010 | 0x0020)
    _win["max"] = True
    return True


def win_restore():
    h = hwnd()
    if not h:
        return False
    sv = _win["saved"]
    if not sv:
        mi = MONITORINFO()
        mi.cbSize = ctypes.sizeof(MONITORINFO)
        user32.GetMonitorInfoW(user32.MonitorFromWindow(h, 2), ctypes.byref(mi))
        w = mi.rcWork
        ww, hh = int((w.right - w.left) * 0.78), int((w.bottom - w.top) * 0.82)
        sv = (w.left + ((w.right - w.left) - ww) // 2, w.top + ((w.bottom - w.top) - hh) // 2, ww, hh)
    user32.SetWindowPos(h, None, sv[0], sv[1], sv[2], sv[3], 0x0004 | 0x0010 | 0x0020)
    _win["max"] = False
    return True


class Api:
    def win_minimize(self):
        window.minimize()
        return True

    def win_toggle_maximize(self):
        if _win["max"]:
            win_restore()
        else:
            win_maximize()
        return _win["max"]

    def win_is_max(self):
        return _win["max"]

    def win_close(self):
        log("close button")
        window.destroy()
        return True

    def win_start_resize(self, edge):
        codes = {"l": 10, "r": 11, "t": 12, "tl": 13, "tr": 14, "b": 15, "bl": 16, "br": 17}
        h = hwnd()
        if h and not _win["max"] and edge in codes:
            user32.ReleaseCapture()
            user32.PostMessageW(h, 0x00A1, codes[edge], 0)  # WM_NCLBUTTONDOWN -> native resize loop
        return True


def bring_front():
    try:
        window.show()
        window.restore()
        h = hwnd()
        if h:
            if user32.IsIconic(h):
                user32.ShowWindow(h, 9)
            user32.SetForegroundWindow(h)
    except Exception as e:
        log("front error: %r" % e)


def event_watcher():
    while True:
        if k32.WaitForSingleObject(show_event, 0xFFFFFFFF) == 0:
            bring_front()


HEALTH_JS = ("JSON.stringify({ok:!!window.__u32,frames:window.__u32&&window.__u32.frames,polls:window.__u32&&window.__u32.polls,"
             "supply:window.__u32&&window.__u32.supply,wallets:window.__u32&&window.__u32.wallets,err:window.__u32Err||null,"
             "w:innerWidth,h:innerHeight,dpr:devicePixelRatio,href:location.href,title:document.title,rs:document.readyState,"
             "nsc:document.scripts.length,q:typeof Q,api:!!(window.pywebview&&window.pywebview.api),txt:(document.body&&document.body.innerText||'').slice(0,80),len:document.documentElement.outerHTML.length,nb:document.body?document.body.children.length:-1,tail:document.documentElement.outerHTML.slice(-160)})")


def health(tag):
    try:
        r = window.evaluate_js(HEALTH_JS)
        log("%s health %s" % (tag, r))
    except Exception as e:
        log("%s health error: %r" % (tag, e))


def after_start():
    threading.Thread(target=event_watcher, daemon=True).start()
    for _ in range(30):
        if hwnd():
            break
        time.sleep(0.2)
    try:
        win_maximize()
        log("window maximized to work area")
    except Exception as e:
        log("maximize error %r" % e)
    time.sleep(10)
    health("t+10s")
    if SELFTEST:
        try:
            def rect():
                r = wintypes.RECT(); user32.GetWindowRect(hwnd(), ctypes.byref(r)); return (r.left, r.top, r.right, r.bottom)
            api = Api()
            log("ctl test max=%s rect=%s" % (_win["max"], rect()))
            api.win_toggle_maximize(); time.sleep(0.6)
            log("ctl test after toggle max=%s rect=%s" % (_win["max"], rect()))
            api.win_toggle_maximize(); time.sleep(0.6)
            log("ctl test after toggle2 max=%s rect=%s" % (_win["max"], rect()))
            api.win_minimize(); time.sleep(0.8)
            log("ctl test minimized iconic=%s" % bool(user32.IsIconic(hwnd())))
            bring_front(); time.sleep(0.6)
            log("ctl test restored iconic=%s" % bool(user32.IsIconic(hwnd())))
        except Exception as e:
            log("ctl test error %r" % e)
        time.sleep(max(0, SELFTEST - 14))
        health("selftest-end")
        log("selftest beacons=%d last=%s" % (_beacon["n"], _beacon["last"][:200]))
        log("selftest done, closing")
        window.destroy()


def main():
    global window
    try:
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("Unix32.Panel")
    except Exception:
        pass
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)
    except Exception:
        pass
    threading.Thread(target=serve, daemon=True).start()
    for _ in range(50):
        try:
            urllib.request.urlopen("http://127.0.0.1:%d/api/status" % PORT, timeout=1).read()
            break
        except Exception:
            time.sleep(0.1)
    kw = dict(width=1440, height=900, min_size=(380, 520), background_color="#03050b", text_select=True,
              frameless=True, easy_drag=False, resizable=True, js_api=Api())
    url = "http://127.0.0.1:%d/" % PORT
    try:
        window = webview.create_window(TITLE, url, **kw)
    except TypeError:
        kw.pop("text_select", None)
        window = webview.create_window(TITLE, url, **kw)
    log("panel started pid=%d selftest=%s" % (os.getpid(), SELFTEST))
    webview.start(after_start, gui="edgechromium", private_mode=False,
                  storage_path=os.path.join(PANEL, "webview_data"), icon=ICON if os.path.exists(ICON) else None)
    log("panel exited")


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:
        import traceback
        log("fatal: " + traceback.format_exc())
        raise
