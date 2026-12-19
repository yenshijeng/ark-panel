# ark M7：開新對話時問「接續存檔／開新局」
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8773), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8773/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    hist = lambda items: pg.evaluate("it=>window.postMessage({lt:1,t:'hist',items:it,busy:false},'*')", items)
    hist([]); pg.wait_for_timeout(3600)
    check('新存檔、還沒跟 AI 講過話：不問', pg.evaluate("document.getElementById('resumeModal').classList.contains('hidden')"))
    pg.evaluate("FP.E.markTalked()")
    hist([{'r': 'a', 'b': [{'k': 'p', 't': '舊對話'}]}]); pg.wait_for_timeout(300)
    hist([]); pg.wait_for_timeout(1000)
    hist([{'r': 'a', 'b': [{'k': 'p', 't': '頁面載完'}]}]); pg.wait_for_timeout(3000)
    check('空了一下又有訊息（頁面還在載入）：不問', pg.evaluate("document.getElementById('resumeModal').classList.contains('hidden')"))
    hist([]); pg.wait_for_timeout(3600)
    check('講過話的存檔＋新對話：跳出詢問', not pg.evaluate("document.getElementById('resumeModal').classList.contains('hidden')"))
    pg.click('#btnResume'); pg.wait_for_timeout(300)
    r = pg.evaluate("(()=>{const b=FP.E.beats().filter(x=>x.k==='resume');return {n:b.length,line:FP.Bridge.beatLine(b[0]||{})}})()")
    check('接續：排入「接續存檔」劇情節點 ' + r['line'][:30], r['n'] == 1 and '新開的對話' in r['line'])
    hist([]); pg.wait_for_timeout(3600)
    check('同一段空對話不重複問', pg.evaluate("document.getElementById('resumeModal').classList.contains('hidden')"))
    check('存讀檔後仍記得講過話', pg.evaluate("(()=>{const j=FP.E.serialize();FP.E.load(j);return FP.E.talked()})()"))
    b.close()
srv.shutdown()
check('沒有錯誤 ' + str(errs[:3]), not errs)
print('ALL PASS' if ok else 'SOME FAILED')
