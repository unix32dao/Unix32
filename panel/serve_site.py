# -*- coding: utf-8 -*-
"""Hardened static server for the U32 site build (SPA fallback, security headers, path-traversal guard)."""
import argparse
import os
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

p = argparse.ArgumentParser()
p.add_argument("--dir", required=True)
p.add_argument("--port", type=int, default=8832)
p.add_argument("--host", default="0.0.0.0")
a = p.parse_args()
ROOT = os.path.realpath(os.path.abspath(a.dir))


class H(SimpleHTTPRequestHandler):
    def log_message(self, *x):
        pass

    def send_head(self):
        path = os.path.realpath(self.translate_path(self.path))
        if os.path.commonpath([ROOT, path]) != ROOT:
            self.send_error(403, "Forbidden")
            return None
        if not os.path.exists(path):
            last = self.path.split("?")[0].rstrip("/").rsplit("/", 1)[-1]
            if "." not in last:
                self.path = "/index.html"
        return super().send_head()

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if self.path.endswith(".html") or self.path == "/":
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    srv = ThreadingHTTPServer((a.host, a.port), partial(H, directory=ROOT))
    srv.daemon_threads = True
    print("serving", ROOT, "on http://%s:%d" % (a.host, a.port), flush=True)
    srv.serve_forever()
