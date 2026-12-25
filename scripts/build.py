"""Assemble only declared project files into one offline exhibition."""
import base64
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SRC, OUT = ROOT/'src', ROOT/'dist'
V = 'visuals/streamgraph/'
PARKS = V + 'cases/parks/'
CASES = ['tokens', 'support', 'parks']
MODULES = [V + name + '.js' for name in ('model','geometry','state','render')]
MODULES += [V + 'cases/' + case + '/case.js' for case in CASES]
# Each new visual has a private module scope in the offline build.
EXHIBITS = ('ternary', 'fan', 'sankey', 'strips', 'arcs', 'dumbbell', 'voronoi', 'treemap', 'ranked', 'multiples', 'matrix')
GROUPS = {key: [f'visuals/{key}/{name}.js' for name in ('cases','render')]
          for key in EXHIBITS}
for key in ('fan','dumbbell','treemap','ranked','multiples','matrix'):
    GROUPS[key] = [f'visuals/{key}/render.js']
SHELL = ['site/panels.js','site/collection.js','site/app.js']


def source(name):
    path = SRC/name
    if not path.resolve().is_relative_to(SRC) or path.is_symlink():
        raise ValueError('Unexpected source path')
    return path.read_text(encoding='utf8')


def as_data(obj):
    return json.dumps(obj, ensure_ascii=False).replace('<', r'\u003c')


def build():
    styles = ['site/style.css', 'site/glacier.css', 'site/collection.css']
    scripts = MODULES + [name for group in GROUPS.values() for name in group] + SHELL
    files = {name: source(name) for name in scripts + styles + [PARKS+'visits.json', PARKS+'prepare.py', 'catalog.json', 'alternatives.json', 'site/index.html']}
    catalog = json.loads(files['catalog.json'])
    if [v['id'] for v in catalog] != ['streamgraph', *EXHIBITS] or catalog[0]['cases'] != CASES:
        raise ValueError('Review the exhibit manifest before changing the build')
    ids = [key for v in catalog for key in v['cases']]
    if any(len(v['cases']) != 3 for v in catalog) or len(set(ids)) != len(ids):
        raise ValueError('Each exhibit needs three unique cases')

    def bundle(names):
        # Only reviewed modules with one-line named imports, in dependency order.
        parts = []
        for name in names:
            js = re.sub(r'^import .*?;\s*$', '', files[name], flags=re.M)
            parts.append('// ' + name + '\n' + re.sub(r'^export ', '', js, flags=re.M))
        return '\n'.join(parts)

    sections = [bundle(MODULES)]
    for key, names in GROUPS.items():
        sections.append('const '+key+'=(()=>{\n'+bundle(names)+'\nreturn '+key+';})();')
    sections.append(bundle(SHELL))
    code = '\n'.join(sections)
    if '</script' in code.lower():
        raise ValueError('Unexpected script terminator')
    digest = base64.b64encode(hashlib.sha256(code.encode()).digest()).decode('ascii')
    policy = ("default-src 'none'; script-src 'sha256-" + digest + "'; style-src 'unsafe-inline'; "
              "img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'")
    css = '\n'.join(files[name] for name in styles)
    page = files['site/index.html'].replace('%%POLICY%%', policy).replace('%%STYLE%%', css)
    page = page.replace('%%APP%%', code).replace('%%SOURCES%%', as_data(files))
    if OUT.is_symlink() or OUT.resolve().parent != ROOT:
        raise ValueError('Unsafe output directory')
    OUT.mkdir(exist_ok=True)
    dest = OUT/'index.html'
    if dest.is_symlink():
        raise ValueError('Unsafe output file')
    dest.write_bytes(page.encode('utf8'))
    return dest


if __name__ == '__main__':
    print(build())