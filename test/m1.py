# ark M1：契約獸（物種、名冊、切換、倒下換上、收服、待決、放生）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8766), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name); ok = ok and bool(cond)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.goto(f'http://127.0.0.1:8766/index.html'); pg.wait_for_timeout(1200)
    names = pg.evaluate("[...document.querySelectorAll('.classcard .cc-name')].map(x=>x.textContent)")
    check('開局列出 6 種物種', names == ['狐', '犬', '貓', '虎', '鷹', '兔'])
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600); pg.evaluate('FP.E._arkWps()')
    st = pg.evaluate("(()=>{const S=FP.E.state();return {kind:S.p.kind,name:S.p.name,pname:S.p.pname,cls:S.p.cls,w:!!S.p.equip.weapon,cl:FP.E.contract().lvl,bag:S.p.bag.length}})()")
    check('本命獸在場（狐、沒有武器、訓練師名字凜）', st['kind'] == 'beast' and st['cls'] == 'fox' and not st['w'] and st['pname'] == '凜' and st['cl'] == 1)
    check('天生攻擊有傷害', pg.evaluate("FP.E.state().st.dmax") >= 4)
    # 進迷霧森林
    pg.evaluate("(()=>{const S=FP.E.state();S.wps.push('mist');FP.E.useWaypoint('mist')})()")
    check('迷霧森林有野生幼體', pg.evaluate("FP.E.state().lv.area.id==='mist' && FP.E.state().lv.mons.some(m=>m.wild)"))
    # 收服：把一隻野生幼體放到旁邊、打到 1 血
    def setup_cub():
        return pg.evaluate("""(()=>{const E=FP.E,S=E.state(),lv=S.lv;let m=lv.mons.find(m=>m.wild);if(!m)return false;
          const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
          for(const [dx,dy] of D8){const x=S.p.x+dx,y=S.p.y+dy;if(E.passable(x,y)&&!lv.mons.some(o=>o!==m&&o.x===x&&o.y===y)&&!lv.mons.some(o=>o.x===x&&o.y===y)){m.x=x;m.y=y;break}}
          m.hp=1;return !!E.captureTarget()})()""")
    check('相鄰、低血的幼體出現締約鈕', setup_cub())
    pg.evaluate("FP.UI && 0"); pg.keyboard.press('Space'); pg.wait_for_timeout(400)
    got = 0
    for i in range(40):
        n = pg.evaluate("FP.E.beasts().length")
        if n >= 2: got = 1; break
        if not pg.evaluate("!!FP.E.captureTarget()"):
            if not setup_cub(): break
        pg.evaluate("(()=>{const E=FP.E;E.capture();E.finishTurn()})()")
    check('收服第 2 隻', got)
    chance = pg.evaluate("(()=>{const m={hp:1,maxhp:10};return FP.E.captureChance(m)})()")
    check('成功率公式（1/10 生命＝80%）', abs(chance - 0.8) < 1e-9)
    # 切換
    r = pg.evaluate("""(()=>{const E=FP.E,S=E.state(),u=E.beasts()[1],bag=S.p.bag,first=S.p.name,t=S.turn;
       E.swapBeast(u.uid);E.finishTurn();return {now:S.p.uid===u.uid,bag:S.p.bag===bag,turn:S.turn-t,back:E.beasts()[1].name===first,pname:S.p.pname}})()""")
    check('戰鬥中切換（花 1 回合、背包跟著、訓練師名字跟著）', r['now'] and r['bag'] and r['turn'] == 1 and r['back'] and r['pname'] == '凜')
    # 倒下 → 自動換上
    r = pg.evaluate("""(()=>{const E=FP.E,S=E.state(),fell=S.p;S.p.hp=0;S.dead=true;S.turnPending=true;E.finishTurn();
       return {dead:S.dead,swapped:S.p!==fell,down:fell.down}})()""")
    check('在場的倒下，換上另一隻、不算死', not r['dead'] and r['swapped'] and r['down'])
    r = pg.evaluate("(()=>{const S=FP.E.state();S.p.hp=0;S.dead=true;S.turnPending=true;FP.E.finishTurn();return S.dead})()")
    check('全部倒下才是真的倒下', r)
    pg.evaluate("FP.E.respawn()")
    r = pg.evaluate("(()=>{const E=FP.E,S=E.state();return {camp:S.lv.area.type==='camp',all:E.beasts().every(u=>!u.down&&u.hp>0)}})()")
    check('回學院後全部醒來', r['camp'] and r['all'])
    # 契約位滿 → 待決 → 不能出門 → 放生
    pg.evaluate("(()=>{const E=FP.E,S=E.state();S.roster.push(E.makeBeast('tiger'));S.ext.pend=E.makeBeast('rabbit');})()")
    r = pg.evaluate("(()=>{const E=FP.E,S=E.state();const a=E.useWaypoint('mist');return {blocked:!a&&S.lv.area.type==='camp',n:E.beasts().length}})()")
    check('有待決的幼體時不能出門', r['blocked'] and r['n'] == 3)
    pg.wait_for_timeout(300); pg.keyboard.press('Space'); pg.wait_for_timeout(300)
    check('學院裡有放生鈕', pg.locator('.bb-rel').count() >= 3)
    r = pg.evaluate("(()=>{const E=FP.E,S=E.state(),t=E.beasts()[2];E.release(t.uid);return {n:E.beasts().length,pend:!!E.pending(),has:E.beasts().some(u=>u.cls==='rabbit')}})()")
    check('放生一隻後，待決的幼體補進來', r['n'] == 3 and not r['pend'] and r['has'])
    check('放生後可以出門', pg.evaluate("FP.E.useWaypoint('mist')"))
    # 存讀檔
    r = pg.evaluate("(()=>{const E=FP.E,j=E.serialize(),n=E.beasts().map(u=>u.name).join();E.load(j);return {same:E.beasts().map(u=>u.name).join()===n,cl:E.contract().lvl}})()")
    check('存讀檔後契約獸與契約等級都在', r['same'] and r['cl'] >= 1)
    pg.wait_for_timeout(300); pg.keyboard.press('Space'); pg.wait_for_timeout(500)
    pg.screenshot(path='/home/claude/m1_shot.png')
    b.close()
srv.shutdown()
check('沒有錯誤 ' + str(errs[:3]), not errs)
print('ALL PASS' if ok else 'SOME FAILED')
