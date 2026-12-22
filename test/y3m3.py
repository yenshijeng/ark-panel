# ark Y3-M3：究極體（Lv24、主系 45）、進化劇情、第三學年的試煉等級
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8804), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8804/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=3")
    ev("FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
    check('究極體門檻：Lv24、主系 45', ev("JSON.stringify(FP.DATA.EVO.need[4])") == '{"lvl":24,"main":45,"year":3}')
    check('第三學年試煉跟地城同級；第二學年 +1', ev("(()=>{const A=FP.DATA.AREAS;return ['zb','dn','sh','sp','mc'].every(w=>A[w+'_t3'].mlvl===A[w+'_d3'].mlvl&&A[w+'_t2'].mlvl===A[w+'_d2'].mlvl+1)})()"))
    # 第二學年就算條件到了也不能進化成究極體
    r = ev("""(()=>{const E=FP.E,S=E.state(),p=S.p;S.cal.y=2;p.evo=3;p.main='dragon';p.bc={dragon:60};p.cores=70;p.lvl=26;const c=E.evoCheck(p);S.cal.y=3;return [c.ok,c.miss.join()]})()""")
    check('第二學年不開放究極體 ' + str(r), r[0] is False and '第 3 學年才開放' in r[1])
    # 完全體 → 究極體
    r = ev("""(()=>{const E=FP.E,S=E.state(),p=S.p;E.goScene('ac_dorm');p.evo=3;p.main='dragon';p.bc={dragon:44};p.cores=60;S.ext.clv=24;p.lvl=23;
      const a=E.evoCheck(p);p.lvl=24;const b=E.evoCheck(p);p.bc.dragon=45;const c=E.evoCheck(p);window.__sent=[];const ok=E.evolve(null);
      return {a:a.ok,b:b.ok,c:c.ok,ok,evo:p.evo,stage:FP.DATA.EVO.stages[p.evo],max:E.evoCheck(p).max}})()""")
    check('Lv23 不行、主系 44 不行、Lv24＋主系 45 可以進化成究極體 ' + str(r), r == {'a': False, 'b': False, 'c': True, 'ok': True, 'evo': 4, 'stage': '究極體', 'max': True})
    sent = ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")
    check('送 AI：究極體的劇情（方舟要的、不要說破），不是第一次化形', '究極體' in sent and '方舟要的' in sent and '不要說破' in sent and '第一次化形' not in sent)
    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
