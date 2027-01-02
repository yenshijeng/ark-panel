"""角色動作（斷誓者 M10-6＋方舟特色）：python3 -I test/anim.py <repo> [截圖資料夾]"""
import sys, os, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
repo = os.path.abspath(sys.argv[1]); outd = sys.argv[2] if len(sys.argv) > 2 else '.'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def handle(self):
        try: super().handle()
        except Exception: pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=repo)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(name, cond, v=None):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name + ('' if cond or v is None else '  ' + repr(v))); ok = ok and bool(cond)
OPEN = """()=>{const E=FP.E,S=E.state();const lv=S.lv;S.lv.mons=[];
  for(let y=3;y<lv.h-3;y++)for(let x=3;x<lv.w-9;x++){let ok=true;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-2;dx<=8&&ok;dx++)if(!E.passable(x+dx,y+dy))ok=false;
  if(ok){S.p.x=x;S.p.y=y;for(let i=0;i<lv.seen.length;i++){const cx=i%lv.w,cy=(i/lv.w)|0;if(Math.abs(cx-x)<=10&&Math.abs(cy-y)<=6)lv.seen[i]=1;}return [x,y];}}return null;}"""
BODY = "()=>{const b=document.querySelector('.spr.player .body');const cs=getComputedStyle(b);return [document.querySelector('.spr.player').className, cs.animationName]}"
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 400, 'height': 860})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.evaluate("localStorage.setItem('ark-taphint','1')"); pg.reload(); pg.wait_for_timeout(1500)
    if pg.locator('#noticeModal:not(.hidden)').count(): pg.click('#btnNoticeClose')
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600); pg.evaluate('FP.E._arkWps()')
    pg.evaluate("()=>{const E=FP.E,S=E.state();E.useWaypoint('camp');S.wps.includes('mist')||S.wps.push('mist');E.useWaypoint('mist')}")
    pg.evaluate(OPEN); pg.click('#btnWait'); pg.wait_for_timeout(500)
    cls, an = pg.evaluate(BODY)
    check('待機：幼體輕輕彈跳', 'evo0' in cls and 'fbounce' in an, (cls, an))
    check('待機：每隻錯開節奏', pg.evaluate("()=>document.querySelector('.spr.player .body').style.getPropertyValue('--idel')") != '')
    pg.evaluate("()=>{const p=FP.E.state().p;p.evo=2;p.temper='好奇'}"); pg.click('#btnWait'); pg.wait_for_timeout(400)
    cls, an = pg.evaluate(BODY)
    check('待機：化形體＋好奇 → 左右歪頭、幅度小', 'evo2' in cls and 'tp3' in cls and 'fsway' in an, (cls, an))
    pg.evaluate("()=>{const p=FP.E.state().p;p.evo=0;p.rage.v=45}"); pg.click('#btnWait'); pg.wait_for_timeout(400)
    cls, an = pg.evaluate(BODY)
    check('狂化：失控邊緣會發抖', 'rage2' in cls and 'ftrem' in an, (cls, an))
    pg.evaluate("()=>{FP.E.state().p.rage.v=70}"); pg.click('#btnWait'); pg.wait_for_timeout(400)
    cls, an = pg.evaluate(BODY)
    check('狂化：失控時紅光脈動', 'rage3' in cls and 'frage' in an, (cls, an))
    pg.screenshot(path=os.path.join(outd, 'anim_rage.png'))
    pg.evaluate("()=>{FP.E.state().p.rage.v=0;FP.E.state().fx.push({k:'toss',who:'p'})}"); pg.click('#btnWait'); pg.wait_for_timeout(120)
    check('不聽指令：甩頭', pg.evaluate("()=>document.querySelector('.spr.player .body').classList.contains('toss')"))
    # 攻擊帶主系的光、受傷、倒下掉核心光點
    pg.evaluate("()=>{const E=FP.E,S=E.state();S.p.main='dragon';const t=FP.DATA.AREAS.mist.monsters[0];const m=E._makeMonster(t,1,S.p.x+1,S.p.y);m.still=true;m.status.stun=99;m.hp=m.maxhp=999;S.lv.mons.push(m)}")
    pg.click('#btnWait'); pg.wait_for_timeout(400)
    sx, sy = pg.evaluate("()=>{const p=FP.E.state().p;return FP.screenOf(p.x+1,p.y)}")
    pg.evaluate("()=>{window.__seen=new Set();new MutationObserver(ms=>{for(const m of ms){const t=m.target;if(t.classList&&t.classList.contains('body')&&t.parentElement){if(t.classList.contains('lunge')&&t.parentElement.classList.contains('player'))__seen.add('lunge');if(t.classList.contains('hurt')&&t.parentElement.classList.contains('mon'))__seen.add('hurt');}for(const n of m.addedNodes||[])if(n.classList&&n.classList.contains('hitfx'))__seen.add(n.className)}}).observe(document.getElementById('ents'),{subtree:true,childList:true,attributes:true,attributeFilter:['class']})}")
    for k in range(4):
        pg.mouse.click(sx, sy); pg.wait_for_timeout(350)
        if pg.evaluate("()=>__seen.has('hurt')"): break
    seen = pg.evaluate("()=>[...__seen]")
    st = ['lunge' in seen, any('br-dragon' in x for x in seen), 'hurt' in seen]
    check('攻擊：前撲＋龍系的紅光＋怪物閃紅', all(st), st)
    pg.wait_for_timeout(500); pg.evaluate("()=>{const E=FP.E,m=E.state().lv.mons[0];m.hp=0;E._killMon(m)}"); pg.click('#btnWait'); pg.wait_for_timeout(350)
    st = pg.evaluate("()=>[!!document.querySelector('.spr.mon.dying'),document.querySelector('.ash.br')?document.querySelector('.ash.br').className:'']")
    check('怪物倒下：倒地＋飄起核心顏色的光點', st[0] and 'br-' in st[1], st)
    pg.wait_for_timeout(900)
    # 締約成功、失敗
    pg.evaluate("()=>{const E=FP.E,S=E.state();const t=FP.DATA.AREAS.mist.monsters[0];const m=E._makeMonster(t,1,S.p.x+1,S.p.y);m.still=true;S.lv.mons.push(m)}"); pg.click('#btnWait'); pg.wait_for_timeout(400)
    pg.evaluate("()=>{const S=FP.E.state();const m=S.lv.mons[0];S.fx.push({k:'capfail',uid:m.uid})}"); pg.click('#btnWait'); pg.wait_for_timeout(120)
    check('締約失敗：掙扎＋彈開的光圈', pg.evaluate("()=>[!!document.querySelector('.spr.mon .body.struggle'),!!document.querySelector('.ring.capring')]") == [True, True])
    pg.wait_for_timeout(500)
    pg.evaluate("()=>{const S=FP.E.state();const m=S.lv.mons[0];S.lv.mons=[];S.fx.push({k:'capture',uid:m.uid})}"); pg.click('#btnWait'); pg.wait_for_timeout(300)
    check('締約成功：縮成光收走', pg.evaluate("()=>[!!document.querySelector('.spr.mon.captured'),!!document.querySelector('.ash.capmote')]") == [True, True])
    pg.screenshot(path=os.path.join(outd, 'anim_capture.png'))
    pg.wait_for_timeout(1000)
    # 進化
    pg.evaluate("()=>{const S=FP.E.state(),p=S.p;S.fx.push({k:'evolve',cls:p.cls,evo:0,bsex:p.bsex,human:true});p.evo=2}"); pg.click('#btnWait'); pg.wait_for_timeout(300)
    st = pg.evaluate("()=>[document.querySelector('.spr.player').className.includes('evolving'),!!document.querySelector('.ring.cocoon.human'),(document.querySelector('.spr.player .body').style.backgroundImage.match(/beast_\\w+/)||[''])[0]]")
    check('進化：光繭、先顯示舊的樣子', st[0] and st[1] and st[2].endswith('_0'), st)
    pg.screenshot(path=os.path.join(outd, 'anim_evolve.png'))
    pg.wait_for_timeout(700)
    st = pg.evaluate("()=>[(document.querySelector('.spr.player .body').style.backgroundImage.match(/beast_\\w+/)||[''])[0],!!document.querySelector('.ash.petal')]")
    check('進化：光散後換成化形的樣子＋花瓣', '_h' in st[0] and st[1], st)
    pg.wait_for_timeout(900)
    # 倒下收回、下一隻登場、魂核
    pg.evaluate("()=>{const S=FP.E.state(),p=S.p;S.fx.push({k:'recall',x:p.x,y:p.y,cls:p.cls,evo:1,bsex:p.bsex,soul:true});S.fx.push({k:'summon',delay:450})}"); pg.click('#btnWait'); pg.wait_for_timeout(200)
    st = pg.evaluate("()=>[!!document.querySelector('.spr.recall.soul'),document.querySelector('.spr.player').classList.contains('arriving')]")
    check('倒下：化成光收回，新的一隻先藏起來', st == [True, True], st)
    pg.wait_for_timeout(500)
    st = pg.evaluate("()=>[!!document.querySelector('.ring.sumring'),!!document.querySelector('.spr.player .body.summon'),!!document.querySelector('.soulcore'),document.querySelector('.spr.player').classList.contains('arriving')]")
    check('換獸：光圈登場＋留下魂核', st == [True, True, True, False], st)
    pg.screenshot(path=os.path.join(outd, 'anim_recall.png'))
    # 真的倒下：引擎有送出收回與登場
    pg.wait_for_timeout(1500)
    n = pg.evaluate("()=>{const E=FP.E,S=E.state();return E.beasts().length}")
    check('沒有 JS 錯誤', not errs, errs[:3])
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
