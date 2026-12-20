# ark M7：私下相處（地點、白天晚上、可邀的 NPC、契約獸）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8777), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8777/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("(()=>{const S=FP.E.state();S.cal.done=false;S.trip=null;})()")
    day = ev("FP.E.privatePlaces().map(p=>p.name)")
    check('白天只有寢室 ' + str(day), day == ['你的寢室'])
    ev("(()=>{const S=FP.E.state();S.cal.done=true;})()")
    night = ev("FP.E.privatePlaces().map(p=>p.name)")
    check('晚上五個地點 ' + str(night), sorted(night) == sorted(['你的寢室', '老樹下', '書庫深處', '空教室', '鐘樓頂']))
    who = ev("['xiajin','bairuoheng','wenhe','qishuo','yanhui','muxingli','keyinan','meiyi','tiejia','laoyou'].map(id=>FP.E.canPrivate(id))")
    check('能邀：夏槿、白若蘅、溫禾、祁朔、顏茴、穆星禮；不能邀：柯以南、梅姨、鐵頰、老鼬', who == [True]*6 + [False]*4)
    r = ev("""(()=>{const E=FP.E,S=E.state(),u=S.p;const no=E.intimate(u.uid,'stacks');u.evo=2;u.aff=100;const can=E.canIntimate(u);E.clearBeats();
      const ok=E.intimate(u.uid,'stacks');const bt=E.beats().find(x=>x.k==='intimate');return {no,can,ok,place:bt&&bt.place,line:bt?FP.Bridge.beatLine(bt):''}})()""")
    check('獸形不能私下相處；化形＋親密可以，地點是書庫深處 ' + r['line'][:60], r['no'] is False and r['can'] and r['ok'] and r['place'] == '書庫深處' and '書庫深處' in r['line'] and '雙方自願' in r['line'])
    t = ev("""(()=>{const E=FP.E;E.clearBeats();const pl=E.privatePlaces().find(p=>p.id==='belfry');return FP.Bridge.compose({npc:{name:'溫禾',priv:pl},text:'今晚的風很舒服'}).text})()""")
    check('邀 NPC 的訊息：地點、雙方成年自願、不提腐化', '【私下相處：溫禾】' in t and '鐘樓頂' in t and '成年人' in t and '腐化' not in t)
    ln = ev("""(()=>{const E=FP.E;E.clearBeats();const a=FP.Bridge.compose({text:'你好'}).text;
      E.state().p.evo=2;E.state().p.aff=100;E.intimate(E.state().p.uid,'myroom');const b=FP.Bridge.compose({}).text;E.clearBeats();
      const tail=t=>t.slice(t.indexOf('[[/ARK]]')+8,t.indexOf('\\n\\n'));
      const strip=t=>t.replace(/\\[\\[ARK\\]\\][\\s\\S]*?\\[\\[\\/ARK\\]\\]/g,'').replace(/（以上是面板狀態[\\s\\S]*?）/g,'').trim();
      return {a:tail(a),b:tail(b),sa:strip(a),closeA:(tail(a).match(/）/g)||[]).length,closeB:(tail(b).match(/）/g)||[]).length}})()""")
    check('一般回合要 1100–1500 字、大事件 1500–1900 字', '1100–1500' in ln['a'] and '1500–1900' in ln['b'])
    check('提醒句只有結尾一個全形右括號，載入器藏得掉 ' + repr(ln['sa'][:20]), ln['closeA'] == 1 and ln['closeB'] == 1 and ln['sa'] == '你好')
    b.close()
srv.shutdown()
check('沒有錯誤 ' + str(errs[:3]), not errs)
print('ALL PASS' if ok else 'SOME FAILED')
