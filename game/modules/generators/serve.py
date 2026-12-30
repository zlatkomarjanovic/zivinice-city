"""Loopback-only preview of the standalone page."""
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from shutil import copyfileobj
class Walk(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] not in ('/','/Zivinice.html'):
            self.send_error(404)
            return
        page=Path(__file__).resolve().parents[1]/'Deliverables'/'Zivinice.html'
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Content-Length',str(page.stat().st_size))
        self.send_header('Cache-Control','no-cache')
        self.end_headers()
        with page.open('rb') as f:copyfileobj(f,self.wfile)
if __name__=='__main__':ThreadingHTTPServer(('127.0.0.1',8764),Walk).serve_forever()
