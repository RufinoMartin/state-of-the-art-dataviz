"""Make a local, non-shipping QA page for the browser matrix.

Run after the release tests. The only test code is the local JS check. The
embedded document is the built HTML with its policy unchanged. The test runner
can read the same-origin frames; no HTTP server or test dependency is needed.
"""
from pathlib import Path
from html import escape
import hashlib
import base64

ROOT = Path(__file__).resolve().parents[1]
app = (ROOT/'dist/index.html').read_text(encoding='utf8')
check = (ROOT/'tests/browser-check.js').read_text(encoding='utf8')
# Restore the frame's own fragments. Native browser history is a separate check.
runner = '''
const panel = document.querySelector('pre');
function replay(win,r){
 const d=win.document,check=(ok,msg)=>{if(!ok)r.issues.push(['replay',msg]);};
 const go=hash=>{win.history.replaceState(null,'',hash);win.dispatchEvent(new win.HashChangeEvent('hashchange'));};
 const section=id=>d.querySelector('button[data-case="'+id+'"]').closest('main>section');
 for(const [id,hash,expected] of r.actions){
  go(hash);const scope=section(id);
  check(scope.querySelector('button[data-case="'+id+'"]').ariaPressed==='true'&&scope.querySelector('.summary,#insight').textContent===expected,hash);
 }
 go('#engineering/9999,-1');check(section('engineering').querySelector('input').value==='8','malformed route');
 go('#etl/1,1,90');check(/(no new|0 new|none|no jobs|no job)/i.test(section('etl').querySelector('.summary').textContent),section('etl').querySelector('.summary').textContent);
 go('#automation');const strips=section('automation'),volume=()=>strips.querySelector('.surface input');
 const move=n=>{const input=volume();input.value=n;for(const type of ['input','change'])input.dispatchEvent(new win.Event(type));};
 const cmd=text=>[...strips.querySelectorAll('.controls button')].find(b=>b.textContent===text).click();
 move(8000);check(strips.querySelector('.summary').textContent.includes('CHF 0'),'break even');cmd('Pin current');move(9000);
 check(win.location.hash==='#automation/9000,10,5,8000,10,5','pin held');cmd('Recall pin');check(volume().value==='8000','recall');
 strips.querySelector('.nextFig').click();section('releases').querySelector('.prevFig').click();check(win.location.hash==='#automation/8000,10,5,8000,10,5','round trip');
 check(!win.performance.getEntriesByType('resource').some(e=>/^https?:/.test(e.name)),'unexpected fetch');
}
async function run(){
 const widths=[1440,1280,980,881,768,535,390,360,320];
 const totals={widths:0,cases:0,actions:0,panels:0,issues:0};
 for(const width of widths){
  const frame=document.createElement('iframe');frame.width=width;frame.height=width===1280?720:900;
  const loaded=new Promise(resolve=>frame.onload=resolve);
  frame.srcdoc=document.querySelector('textarea').value;
  document.body.append(frame);await loaded;
  const win=frame.contentWindow;
  const messages=[];
  win.addEventListener('error',e=>messages.push(String(e.message)));
  await win.document.fonts.ready;
  await new Promise(resolve=>setTimeout(resolve,120));
  try{
   const r=exercise(win.document,win.location,win.innerWidth,win.getComputedStyle.bind(win));
   if(win.innerWidth!==width||r.cases.length!==36||r.actions.length!==36||r.panels.length!==144)r.issues.push(['missing coverage']);
   if(width===1440)replay(win,r);
   totals.widths++;totals.cases+=r.cases.length;totals.actions+=r.actions.length;totals.panels+=r.panels.length;
   totals.issues+=r.issues.length+messages.length;
   panel.textContent+=JSON.stringify([width,r.cases.length,r.actions.length,r.panels.length,r.issues.slice(0,12),messages.slice(0,3)])+'\\n';
   if(width===1440)panel.textContent+=JSON.stringify(r.actions)+'\\n';
  }catch(e){panel.textContent+=String(e)+' '+String(e.stack).slice(0,260)+'\\n';}
  frame.remove();
 }
 panel.textContent+=JSON.stringify(totals)+(totals.widths===widths.length&&!totals.issues?' PASS':' FAIL');
}
function exercise(document,location,innerWidth,getComputedStyle){return ''' + check[check.index('(()=>'):]+'''}
run().catch(e=>panel.textContent+=String(e));
'''
# Allow the same app script in the inherited srcdoc policy, plus the checker.
app_script = app.split('<script type="module">')[1].split('</script>')[0]
def digest(s):
    return "'sha256-"+base64.b64encode(hashlib.sha256(s.encode()).digest()).decode('ascii')+"'"
policy = "default-src 'none'; frame-src 'self' about:; script-src "+digest(runner)+' '+digest(app_script)+"; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
page = f'''<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="{policy}"><title>Local collection checks</title><style>body{{background:#080e13;color:#deff66}}pre{{white-space:pre-wrap}}iframe{{position:absolute;left:-4000px;top:0}}</style><pre>Width · cases · actions · panels · failures · exceptions\n</pre><textarea hidden>{escape(app)}</textarea><script>{runner}</script>'''
path=ROOT/'.local/review/collection-check.html'
path.parent.mkdir(exist_ok=True,parents=True)
path.write_bytes(page.encode('utf8'))
print(path)
