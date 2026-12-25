import unittest
from pathlib import Path
import sys
from threading import Thread
from http.client import HTTPConnection

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'scripts'))


class LocalPreview(unittest.TestCase):
    def test_preview_only_exposes_the_single_built_artifact(self):
        self.assertTrue((ROOT/'scripts/serve.py').exists(), 'No preview server')
        from serve import preview
        with preview(0) as server:
            self.assertEqual(server.server_address[0], '127.0.0.1')
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                for path in ['/', '/index.html', '/Design/1.png', '/.git/config',
                             '/PLAN.md', '/../README.md', '/%2e%2e/PLAN.md', '/src/site/app.js']:
                    client = HTTPConnection(*server.server_address, timeout=4)
                    client.request('GET', path)
                    resp = client.getresponse()
                    ok = path in ('/', '/index.html')
                    self.assertEqual(resp.status, 200 if ok else 404, path)
                    if ok:
                        self.assertIn("default-src 'none'",resp.headers['Content-Security-Policy'])
                        self.assertEqual(resp.read(),(ROOT/'dist/index.html').read_bytes())
                    client.close()
                client = HTTPConnection(*server.server_address, timeout=4)
                client.request('GET', '/', headers={'Host':'example.invalid'})
                self.assertEqual(client.getresponse().status, 403)
                client.close()
            finally:
                server.shutdown()
