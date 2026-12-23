"""Serves a production build and a fake backend on :8765 for visual checks.

Usage: python3 -I serve.py <site dir> <replies.json>

The app calls its backend under /api on its own origin (the dev proxy and nginx do the same),
so requests to /api/... are answered here and everything else comes from the site directory.

replies.json: {"GET": {"/path": body, ...}, "POST": {...}, "PUT": {...}, ...}, paths without
the /api prefix. A key with a query string ("/list?date=2026-12-20") matches only that query;
a key without one matches any query. A trailing slash makes no difference. Unknown paths
answer {}. A reply {"$status": 400, "$body": {...}} answers with that status and body (a backend
that refuses a form), any other reply with 200. Unknown file paths of the site get index.html, as on the real server.
"""
import functools, http.server, json, socketserver, sys

SITE = sys.argv[1]
API = '/api'


def normalised(path):
    base, _, query = path.partition('?')
    base = base.rstrip('/') or '/'

    return f'{base}?{query}' if query else base


REPLIES = {
    method: {normalised(path): body for path, body in replies.items()}
    for method, replies in json.load(open(sys.argv[2])).items()
}


class Handler(http.server.SimpleHTTPRequestHandler):
    def answer_api(self, method):
        self.rfile.read(int(self.headers.get('Content-Length') or 0))
        replies = REPLIES.get(method, {})
        path = normalised(self.path[len(API):])
        body = replies.get(path, replies.get(path.partition('?')[0], {}))
        status = 200
        if isinstance(body, dict) and '$status' in body:
            status, body = body['$status'], body.get('$body')
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def is_api(self):
        return self.path == API or self.path.startswith(API + '/') or self.path.startswith(API + '?')

    def do_GET(self):
        if self.is_api():
            self.answer_api('GET')
        else:
            super().do_GET()

    def do_POST(self):
        self.answer_api('POST')

    def do_PUT(self):
        self.answer_api('PUT')

    def do_PATCH(self):
        self.answer_api('PATCH')

    def do_DELETE(self):
        self.answer_api('DELETE')

    def send_head(self):
        if '.' not in self.path.split('?')[0].rsplit('/', 1)[-1]:
            self.path = '/index.html'

        return super().send_head()

    def log_message(self, *args):
        pass


socketserver.TCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer(('127.0.0.1', 8765), functools.partial(Handler, directory=SITE)).serve_forever()
