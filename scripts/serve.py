"""Build once; only serve the reviewed HTML, never a directory or arbitrary paths."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import re
from build import build


def preview(port=48717):
    artifact = build()

    class Viewer(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.headers.get('Host') not in {f'{host}:{self.server.server_port}' for host in ('127.0.0.1','localhost')}:
                return self.send_error(403)
            if self.path.split('?', 1)[0] not in ('/', '/index.html'):
                return self.send_error(404)
            if artifact.is_symlink():
                return self.send_error(403)
            data = artifact.read_bytes()
            policy = re.search(b'http-equiv="Content-Security-Policy" content="([^"]+)"', data)[1].decode()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Referrer-Policy','no-referrer')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Content-Security-Policy', policy)
            self.end_headers()
            if self.command == 'GET':
                self.wfile.write(data)

        do_HEAD = do_GET

        def log_message(self, *args):
            pass

    return ThreadingHTTPServer(('127.0.0.1', port), Viewer)


if __name__ == '__main__':
    with preview() as service:
        print(f'Local preview: http://127.0.0.1:{service.server_port}/  (Ctrl+C to stop)', flush=True)
        try:
            service.serve_forever()
        except KeyboardInterrupt:
            pass
