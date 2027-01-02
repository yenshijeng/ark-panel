"""斜角視角與走路（沿用斷誓者 M10）：python3 -I test/iso.py <repo> [截圖資料夾]"""
import sys, os, threading, http.server, socketserver, functools, time
from playwright.sync_api import sync_playwright
repo = os.path.abspath(sys.argv[1]); outd = sys.argv[2] if len(sys.argv) > 2 else '.'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def handle(self):
        try: super().handle()
        except Exception: pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=repo)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{port}/'
ok = True
def check(name, cond, v=None):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name + ('' if cond or v is None else '  ' + repr(v))); ok = ok and bool(cond)
GO = "(id)=>{const E=FP.E,S=E.state();E.useWaypoint('camp');S.wps.includes(id)||S.wps.push(id);E.useWaypoint(id);S.lv.mons=[];return S.lv.area.id}"
OPEN = """()=>{const E=FP.E,S=E.state();const lv=S.lv;
  for(let y=3;y<lv.h-3;y++)for(let x=3;x<lv.w-9;x++){let ok=true;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-2;dx<=8&&ok;dx++)if(!E.passable(x+dx,y+dy))ok=false;
  if(ok){S.p.x=x;S.p.y=y;for(let i=0;i<lv.seen.length;i++){const cx=i%lv.w,cy=(i/lv.w)|0;if(Math.abs(cx-x)<=10&&Math.abs(cy-y)<=6)lv.seen[i]=1;}return [x,y];}}return null;}"""
def run(w, h, tag):
    global ok
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_context(viewport={'width': w, 'height': h}).new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto(base + 'index.html'); pg.evaluate("localStorage.setItem('ark-taphint','1')"); pg.reload(); pg.wait_for_timeout(1500)
        if pg.locator('#noticeModal:not(.hidden)').count(): pg.click('#btnNoticeClose')
        pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600); pg.evaluate('FP.E._arkWps()')
        pg.click('#btnWait'); pg.wait_for_timeout(500)
        pg.wait_for_timeout(800)
        check(f'[{tag}] 學院中庭也是斜角：用斜角版的場景圖', pg.evaluate("()=>[document.body.classList.contains('iso'),document.getElementById('isoart').classList.contains('on'),getComputedStyle(document.getElementById('isoart')).backgroundImage.includes('scene_academy_iso')]") == [True, True, True])
        for sc in ['ac_class', 'ac_lib', 'ac_dine', 'ac_dorm', 'ac_hatch', 'ac_craft', 'ac_gate']:
            pg.evaluate(f"FP.E.goScene('{sc}')"); pg.click('#btnWait'); pg.wait_for_timeout(700)
            check(f'[{tag}] {sc}：斜角場景圖', pg.evaluate(f"()=>document.body.classList.contains('iso')&&getComputedStyle(document.getElementById('isoart')).backgroundImage.includes('scene_{sc}_iso')"))
            if sc in ('ac_dorm', 'ac_lib'): pg.screenshot(path=os.path.join(outd, f'{tag}_{sc}.png'))
        pg.evaluate("FP.E.useWaypoint('camp')"); pg.click('#btnWait'); pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(outd, f'{tag}_academy.png'))
        for area in ['mist', 'zb_f', 'dn_d', 'sp_f3']:
            ok_go = pg.evaluate(GO, area)
            if not ok_go: continue
            pg.evaluate(OPEN); pg.click('#btnWait'); pg.wait_for_timeout(700)
            check(f'[{tag}] {area}：斜角', pg.evaluate("document.body.classList.contains('iso')"))
            pg.screenshot(path=os.path.join(outd, f'{tag}_{area}.png'))
        # 放一隻怪在旁邊看立繪
        pg.evaluate(GO, 'mist'); start = pg.evaluate(OPEN)
        pg.evaluate("()=>{const E=FP.E,S=E.state(),lv=S.lv;const t=FP.DATA.AREAS.mist.monsters[0];const m=E._makeMonster(t,1,S.p.x+2,S.p.y);m.still=true;lv.mons.push(m)}")
        pg.click('#btnWait'); pg.wait_for_timeout(600)
        pg.screenshot(path=os.path.join(outd, f'{tag}_mon.png'))
        pg.evaluate("()=>{FP.E.state().lv.mons=[]}")
        start = pg.evaluate(OPEN); pg.click('#btnWait'); pg.wait_for_timeout(600)
        sx, sy = pg.evaluate("()=>FP.screenOf(FP.E.state().p.x+6,FP.E.state().p.y)")
        t0 = time.time(); pg.mouse.click(sx, sy); arrived = None
        for k in range(60):
            pg.wait_for_timeout(50)
            if pg.evaluate("()=>FP.E.state().p.x") == start[0] + 6: arrived = time.time() - t0; break
        check(f'[{tag}] 沒有敵人時點 6 格外：一路走到（1.6 秒內）', arrived is not None and arrived < 1.6, arrived)
        start = pg.evaluate(OPEN); pg.click('#btnWait'); pg.wait_for_timeout(600)
        sx, sy = pg.evaluate("()=>FP.screenOf(FP.E.state().p.x+4,FP.E.state().p.y)")
        pg.mouse.move(sx, sy); pg.mouse.down(); pg.wait_for_timeout(900)
        mid = pg.evaluate("()=>[FP.E.state().p.x,FP.E.state().p.y]")
        check(f'[{tag}] 按住不放會一直走', mid[0] > start[0] + 1, (start, mid))
        pg.mouse.up(); pg.wait_for_timeout(500)
        a = pg.evaluate("()=>[FP.E.state().p.x,FP.E.state().p.y]"); pg.wait_for_timeout(600)
        check(f'[{tag}] 放開就停', a == pg.evaluate("()=>[FP.E.state().p.x,FP.E.state().p.y]"))
        start = pg.evaluate(OPEN); pg.click('#btnWait'); pg.wait_for_timeout(600)
        good = 0
        for dx, dy in [(1, 0), (0, 1), (-1, 0), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)]:
            c = pg.evaluate(f"()=>{{const p=FP.E.state().p;const s=FP.screenOf(p.x+{dx},p.y+{dy});return FP.cellAt(s[0],s[1])}}")
            good += (c['x'] == start[0] + dx and c['y'] == start[1] + dy)
        check(f'[{tag}] 點到的菱形就是那一格（8 個方向）', good == 8, good)
        # 三視圖：契約獸往畫面上方走看背面、水平走看側面、往下走看正面
        PIC = "()=>{const e=document.querySelector('.spr.full .body');return e?(e.style.backgroundImage.match(/full\\/\\w+?\\.webp/)||[''])[0]:''}"
        start = pg.evaluate(OPEN); pg.click('#btnWait'); pg.wait_for_timeout(500)
        seen = []
        for dx, dy in [(-1, -1), (1, -1), (1, 1)]:
            sx, sy = pg.evaluate(f"()=>{{const p=FP.E.state().p;return FP.screenOf(p.x+{dx},p.y+{dy})}}"); pg.mouse.click(sx, sy); pg.wait_for_timeout(500); seen.append(pg.evaluate(PIC))
        check(f'[{tag}] 契約獸會轉身（背面／側面／正面）', seen[0].endswith('_b.webp') and seen[1].endswith('_s.webp') and not seen[2].endswith(('_b.webp', '_s.webp')), seen)
        miss = pg.evaluate("async()=>{const out=[];for(const n of FP.IMG.dirs)for(const s of ['','_s','_b']){const r=await fetch('img/full/'+n+s+'.webp',{method:'HEAD'});if(!r.ok)out.push(n+s)}return [FP.IMG.dirs.size,out]}")
        check(f'[{tag}] 三視圖：登記的立繪三張圖都在', miss[0] >= 40 and not miss[1], miss)
        pg.click('#btnIso'); pg.wait_for_timeout(300)
        check(f'[{tag}] 切回俯視（記住）', not pg.evaluate("document.body.classList.contains('iso')") and pg.evaluate("localStorage.getItem('fp-iso')") == '0')
        pg.click('#btnIso'); pg.wait_for_timeout(300)
        check(f'[{tag}] 再切回斜角', pg.evaluate("document.body.classList.contains('iso')"))
        check(f'[{tag}] 沒有 JS 錯誤', not errs, errs[:3])
        b.close()
run(400, 860, 'phone'); run(1280, 900, 'pc')
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
