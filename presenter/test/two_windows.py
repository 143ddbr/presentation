import json,socket,base64,os,struct,time,urllib.request,subprocess,sys,urllib.parse
F,OUT,PORT=sys.argv[1],sys.argv[2],9377
ch=subprocess.Popen(['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','--headless=new','--disable-gpu','--no-first-run','--hide-scrollbars',f'--remote-debugging-port={PORT}','--remote-allow-origins=*','--user-data-dir='+OUT+'/prof','--window-size=1440,900','file://'+urllib.parse.quote(F)],stderr=subprocess.DEVNULL)
class WS:
    def __init__(s,u):
        p=urllib.parse.urlparse(u); s.k=socket.create_connection((p.hostname,p.port),timeout=20); s.n=0; s.err=[]
        s.k.sendall(f'GET {p.path} HTTP/1.1\r\nHost: {p.netloc}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {base64.b64encode(os.urandom(16)).decode()}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
        b=b''
        while b'\r\n\r\n' not in b: b+=s.k.recv(1)
    def rx(s,n):
        b=b''
        while len(b)<n: b+=s.k.recv(n-len(b))
        return b
    def msg(s):
        o=b''
        while 1:
            h=s.rx(2); l=h[1]&127
            if l==126:l=struct.unpack('>H',s.rx(2))[0]
            elif l==127:l=struct.unpack('>Q',s.rx(8))[0]
            o+=s.rx(l)
            if h[0]&128: return json.loads(o)
    def c(s,m,**p):
        s.n+=1; d=json.dumps({'id':s.n,'method':m,'params':p}).encode(); k=os.urandom(4)
        s.k.sendall(bytes([129])+(bytes([128|len(d)]) if len(d)<126 else bytes([254])+struct.pack('>H',len(d)))+k+bytes(x^k[i%4] for i,x in enumerate(d)))
        while 1:
            r=s.msg()
            if r.get('method')=='Runtime.exceptionThrown': s.err.append(r['params']['exceptionDetails'].get('exception',{}).get('description','?')[:200])
            if r.get('id')==s.n:
                if 'error' in r: raise Exception(r['error'])
                return r['result']
    def js(s,e):
        r=s.c('Runtime.evaluate',expression=e,userGesture=True,awaitPromise=True,returnByValue=True)
        if 'exceptionDetails' in r: raise Exception(str(r['exceptionDetails'])[:400])
        return r['result'].get('value')
    def shot(s,n): open(f'{OUT}/{n}.jpg','wb').write(base64.b64decode(s.c('Page.captureScreenshot',format='jpeg',quality=80)['data']))
def pages(): return [t for t in json.load(urllib.request.urlopen(f'http://127.0.0.1:{PORT}/json')) if t['type']=='page' and t['url'].startswith('file')]
try:
    for _ in range(60):
        try:
            if pages(): break
        except Exception: pass
        time.sleep(.2)
    P=WS(pages()[0]['webSocketDebuggerUrl']); P.c('Runtime.enable'); time.sleep(1.5)
    P.js("document.querySelector('#bopen').click()"); time.sleep(1.5)
    A=WS([t for t in pages() if t['url'].endswith('#audience')][0]['webSocketDebuggerUrl']); A.c('Runtime.enable')
    A.c('Emulation.setDeviceMetricsOverride',width=1280,height=720,deviceScaleFactor=1,mobile=False)
    time.sleep(1.5); print('conn',P.js("document.querySelector('#conn').textContent"))
    fr="document.querySelector('.cur iframe').contentDocument"
    def pos(sel):
        return P.js("(()=>{const f=document.querySelector('#main .cur iframe'),r=f.getBoundingClientRect(),k=r.width/f.offsetWidth,e=f.contentDocument.querySelector(%s).getBoundingClientRect();return [r.left+(e.left+e.width/2)*k,r.top+(e.top+e.height/2)*k]})()"%json.dumps(sel))
    def mouse(t,x,y,b='left',n=1): P.c('Input.dispatchMouseEvent',type=t,x=x,y=y,button=b,buttons=1 if t!='mouseReleased' and b=='left' else 0,clickCount=n)
    def click(sel): x,y=pos(sel); mouse('mouseMoved',x,y,'none',0); mouse('mousePressed',x,y); mouse('mouseReleased',x,y); time.sleep(.25)
    def drag(a,b):
        x,y=pos(a);u,v=pos(b); mouse('mouseMoved',x,y,'none',0); mouse('mousePressed',x,y)
        for i in range(1,9): mouse('mouseMoved',x+(u-x)*i/8,y+(v-y)*i/8)
        mouse('mouseReleased',u,v); time.sleep(.25)
    norm="(()=>{const d=%s,b=d.body.cloneNode(true);b.querySelectorAll('script').forEach(s=>s.remove());b.querySelectorAll('*').forEach(e=>{e.classList.remove('hv');if(e.getAttribute('class')==='')e.removeAttribute('class')});return b.innerHTML.replace(/ class=\"\"/g,'')+[...d.querySelectorAll('input')].map(i=>i.checked)})()"%fr.replace('.cur','#main .cur')
    def same(n):
        time.sleep(.6); a,b=P.js(norm),A.js(norm); print(n,'같음' if a==b else '다름!!',len(a))
        if a!=b:
            i=next((i for i,(p,q) in enumerate(zip(a,b)) if p!=q),-1); print('  P:',a[max(0,i-80):i+120],'\n  A:',b[max(0,i-80):i+120])
    def go(n): P.js(f'go({n-1},0)'); time.sleep(.6)
    exec(open(OUT+'/steps.py').read())
    print('오류 P',P.err,'A',A.err)
finally: ch.terminate()
