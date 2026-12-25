import gzip
import json
from pathlib import Path
import re
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Release(unittest.TestCase):
    def test_single_portable_page(self):
        self.assertTrue((ROOT / 'scripts/build.py').is_file(), 'No builder')
        subprocess.run([sys.executable, '-B', 'scripts/build.py'], cwd=ROOT, check=True)
        out = ROOT / 'dist'
        self.assertEqual([p.name for p in out.iterdir()], ['index.html'])
        data = (out / 'index.html').read_bytes()
        self.assertLess(len(gzip.compress(data)), 250000)
        html = data.decode('utf8')
        for token in ('<svg', 'data-panel="code"', 'data-panel="data"', 'id="chart"', 'id="ranking"', 'id="cases"', 'id="reset"', 'prefers-reduced-motion'):
            self.assertIn(token, html, msg='Missing '+token)
        self.assertIsNone(re.search(r'<(?:script|iframe|img)\b[^>]*\bsrc=|PLAN\.md|Users[/\\]|Design[/\\]', html))
        sources = json.loads(re.search('<script type="application/json" id="sources">(.*?)</script>', html, re.S)[1])
        for item in json.loads(sources['catalog.json']):
            self.assertIn('visuals/'+item['id']+'/render.js', sources.keys())
        self.assertIn('site/collection.js', sources.keys())
        self.assertIn('site/collection.css', sources.keys())
        for name, content in sources.items():
            self.assertEqual(content, (ROOT/'src'/name).read_text(encoding='utf8'))
        for name in ['render.js', 'geometry.js', 'model.js', 'cases/parks/prepare.py', 'cases/parks/visits.json']:
            self.assertIn('visuals/streamgraph/'+name, sources)
        for case in ['parks','support','tokens']:
            self.assertIn('visuals/streamgraph/cases/'+case+'/case.js', sources)