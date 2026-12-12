"""Serves a production build on :8765 and a fake backend on :9000 for visual checks.

Usage: python3 -I serve.py <site dir> <replies.json>

replies.json: {"GET": {"/path": body, ...}, "POST": {"/path": body, ...}}. Paths are
without the query string and without a trailing slash; unknown paths answer {}.
Unknown file paths of the site get index.html, as on the real server.
"""
import functools, http.server, json, socketserver, sys, threading

SITE, REPLIES = sys.argv[1], json.load(open(sys.argv[2]))


def path_of(raw):
    return raw.split('?')[0].rstrip('/')


class Api(http.server.BaseHTTPRequestHandler):
    def reply(self, method):
        body = json.dumps(REPLIES.get(method, {}).get(path_of(self.path), {})).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.reply('GET')

    def do_POST(self):
        self.rfile.read(int(self.headers.get('Content-Length') or 0))
        self.reply('POST')

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def log_message(self, *args):
        pass


class Site(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        if '.' not in self.path.split('?')[0].rsplit('/', 1)[-1]:
            self.path = '/index.html'
        return super().send_head()

    def log_message(self, *args):
        pass


socketserver.TCPServer.allow_reuse_address = True
api = socketserver.ThreadingTCPServer(('127.0.0.1', 9000), Api)
site = socketserver.ThreadingTCPServer(('127.0.0.1', 8765), functools.partial(Site, directory=SITE))
threading.Thread(target=api.serve_forever, daemon=True).start()
site.serve_forever()
