"""Run T-053 on localhost with npm playwright@1.55.0. Pass an optional screenshot directory."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import subprocess
import sys


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[2]
with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(root))) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    subprocess.run(['node', 'tools/world2/map2_check.mjs',
                    f'http://127.0.0.1:{server.server_port}/', *sys.argv[1:]], cwd=root, check=True)
