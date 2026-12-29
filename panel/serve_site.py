# -*- coding: utf-8 -*-
"""Static server for the U32 testnet site build (SPA fallback to index.html). Binds 0.0.0.0 so phones on the same Wi-Fi can open it."""
import argparse, os
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

p = argparse.ArgumentParser()
p.add_argument("--dir", required=True)
p.add_argument("--port", type=int, default=8832)
p.add_argument("--host", default="0.0.0.0")
a = p.parse_args()
ROOT = os.path.abspath(a.dir)


class H(SimpleHTTPRequestHandler):
    def log_message(self, *x):
        pass

    def send_head(self):
        path = self.translate_path(self.path)
        if not os.path.exists(path):
            last = self.path.split("?")[0].rstrip("/").rsplit("/", 1)[-1]
            if "." not in last:
                self.path = "/index.html"
        return super().send_head()

    def end_headers(self):
        if self.path.endswith(".html") or self.path == "/":
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()


srv = ThreadingHTTPServer((a.host, a.port), partial(H, directory=ROOT))
srv.daemon_threads = True
print("serving", ROOT, "on http://%s:%d" % (a.host, a.port), flush=True)
srv.serve_forever()
