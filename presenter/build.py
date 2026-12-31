# 어떤 슬라이드 아티팩트든 발표용 html로 만든다.
# 사용: python3 -I build.py 설정.json
# 설정: {"files": 받아 둔 artifact-files 폴더, "deck": 슬라이드 slug, "demos": {"링크의 짧은 id": "slug"},
#        "script": 대본 문서 xml 경로(없으면 발표자 노트 사용), "title": 제목, "out": 결과 html}
import sys,os,re,json,base64,html
cfg=json.load(open(sys.argv[1],encoding='utf-8')); src,out=cfg['files'],cfg['out']; here=os.path.dirname(os.path.abspath(__file__))
rd=lambda *p:open(os.path.join(*p),encoding='utf-8').read()
D=os.path.join(src,cfg['deck']); P=os.path.join(D,'project')
deck=json.loads(rd(P,'deck.json')); order=deck['order']; DEMO=cfg.get('demos',{}); warn=[]
def img(m):
    for e,t in (('png','png'),('jpg','jpeg'),('jpeg','jpeg'),('svg','svg+xml'),('webp','webp'),('gif','gif')):
        f=os.path.join(D,m[1]+'.'+e)
        if os.path.exists(f): return f'data:image/{t};base64,'+base64.b64encode(open(f,'rb').read()).decode()
    raise SystemExit('그림 없음 '+m[1])
def embed(s):
    m=re.search(r'<div data-artifact="https://claude\.ai/artifact/(\w+)"[^>]*style="([^"]*)"[^>]*>',s)
    if not m: return s
    depth=0
    for t in re.finditer(r'<(/?)div\b[^>]*>',s[m.start():]):
        depth+=-1 if t[1] else 1
        if depth==0: end=m.start()+t.end(); break
    if m[1] not in DEMO: warn.append('시연 화면 파일이 없어 표지로 남김: '+m[1]); return s
    pos=';'.join(x for x in m[2].split(';') if x.split(':')[0].strip() in('left','top','width','height'))
    return s[:m.start()]+f'<div class="live" data-demo="{m[1]}" style="{pos}"></div>'+s[end:]
sl=[]; notes=[]; text=lambda h:html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',h))).strip()
for o in list(order):
    raw=rd(P,'slides',o+'.html')
    if re.match(r'\s*<section[^>]*\shidden\b',raw): order.remove(o); warn.append('건너뛰기로 표시된 쪽 제외: '+o); continue
    for k in set(re.findall(r'<x-shape[^>]*kind="([^"]+)"',raw))-{'arrow-right','arrow-down'}: warn.append(f'{o}: 도형 {k}은 네모로 보임')
    for k in set(re.findall(r'<(x-(?!shape)[\w-]+|video)\b',raw)): warn.append(f'{o}: {k}는 지원하지 않음')
    h=re.search(r'<h[12][^>]*>(.*?)</h[12]>',raw,flags=re.S); a=re.search(r'<aside[^>]*>(.*?)</aside>',raw,flags=re.S)
    lines=[l.strip() for l in re.split(r'\n|<br\s*/?>|</p>|</li>',a[1]) if text(l)] if a else []
    notes.append({'title':text(h[1]) if h else o,'html':''.join('<div class="p">'+html.escape(text(l),quote=False)+'</div>' for l in lines)})
    s=embed(raw); s=re.sub(r'<aside[^>]*>.*?</aside>','',s,flags=re.S)
    s=re.sub(r'/_blob/([0-9a-f]+)',img,s); assert '<script' not in s and ' on' not in ' '.join(re.findall(r'<\w+ on\w+=',s)); sl.append(s)
def runs(p):
    r=re.sub(r"<hardBreak[^>]*/>",'\n',p); r=re.sub(r"<text[^>]*>(.*?)</text>",r'\1',r,flags=re.S)
    return re.sub(r'<(?!/?bold>)[^>]*>','',r).replace('bold>','b>').strip()
if cfg.get('script'):
    x=rd(cfg['script']); notes=[]
    for row in re.findall(r"<row .*?</row>",x,flags=re.S):
        c=[[runs(p) for p in re.findall(r"<paragraph [^>]*>(.*?)</paragraph>",cell,flags=re.S)] for cell in re.findall(r"<cell .*?</cell>",row,flags=re.S)]
        m=re.match(r'<b>(\d+)쪽</b>\n(.*)',c[0][0],flags=re.S)
        if not m: continue
        assert int(m[1])==len(notes)+1
        L=[l for l in m[2].split('\n') if l.strip()]
        title=html.unescape(' '.join(l for l in L if not l.startswith('ℹ️'))); do=[l.replace('ℹ️','').strip() for l in L if l.startswith('ℹ️')]
        body=''.join(f'<div class="p">{l}</div>' for p in c[1] for l in p.split('\n') if l.strip())
        notes.append({'title':title,'html':(('<div class="do">'+'<br>'.join('👉 '+d for d in do)+'</div>') if do else '')+body})
assert len(notes)==len(order),f'대본 {len(notes)}쪽, 슬라이드 {len(order)}쪽'
js=lambda v:json.dumps(v,ensure_ascii=False).replace('<','\\u003c')
T=html.escape(cfg['title']); KEY='tableau-note-' if cfg['deck'].startswith('28d0bf67') else 'note-'+cfg['deck'][:8]+'-'
fonts=''.join(f'<link rel="stylesheet" href="{html.escape(f["href"])}">' for f in deck.get('faces',{}).values() if str(f.get('href','')).startswith('https://fonts.googleapis.com/'))
ui='''<div id="ui"><div id="under"></div>
<div id="side"><div id="head"></div><div id="script"></div><div id="ed"><button id="bedit"></button><button id="borig">원래 대본으로</button><button id="bold">전에 고친 대본 보기</button><span id="saved"></span></div></div>
<div id="nextbox"><div id="nextwrap"><div class="stage" id="next"></div></div><div id="nextlabel"></div></div>
<div id="bar"><button class="main" id="bopen">청중 화면 열기</button><span id="conn"></span><i></i><button id="breset">시연 처음으로</button><button id="bprev">◀ 이전</button><span id="no"></span><button id="bnext">다음 ▶</button><button id="bblack">화면 가리기</button><i></i><button id="bminus">글자 −</button><button id="bplus">글자 +</button><span id="time"></span><button id="btime"></button></div></div>'''
doc=f'''<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><title>{T}</title>
{fonts}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400..800&display=swap">
<style>{rd(P,'deck.css')}
{rd(here,'app.css')}</style></head><body>
<div class="stage" id="main">
{chr(10).join(sl)}
</div>
{ui}<div id="black"></div><div id="hint">이 창을 빔 화면으로 옮긴 뒤 한 번 클릭하면 전체 화면이 돼요</div>
<script>const TITLE={js(cfg['title'])},KEY={js(KEY)},NOTES={js(notes)},DEMOS={js({k:rd(src,v,'index.html') for k,v in DEMO.items()})},BRIDGE={js(rd(here,'bridge.js'))};
{rd(here,'app.js')}</script></body></html>'''
open(out,'w',encoding='utf-8').write(doc); print(out,len(doc)//1024,'KB',len(order),'쪽, 시연',doc.count('class="live"'),'개'); [print('주의:',w) for w in warn]
