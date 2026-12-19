# ark M7：學院場景與門
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8774), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8774/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    r = pg.evaluate("(()=>{const S=FP.E.state();return {id:S.lv.id,name:S.lv.area.name,w:S.lv.w,doors:FP.E.doors().length,npcs:FP.E.npcs().map(n=>n.id)}})()")
    check('開局在學院中庭（7 扇門、夏槿與白若蘅）' + str(r), r['id'] == 'camp' and r['w'] == 18 and r['doors'] == 7 and set(r['npcs']) == {'xiajin', 'bairuoheng'})
    walk = """(d)=>{const E=FP.E,S=E.state();const dr=E.doors().find(x=>x.to===d);const dx=dr.y===0?0:dr.y===S.lv.h-1?0:dr.x===0?-1:1,dy=dr.y===0?-1:dr.y===S.lv.h-1?1:0;
      S.p.x=dr.x-dx;S.p.y=dr.y-dy;const t=S.turn;E.move(dx,dy);return {id:S.lv.id,x:S.p.x,y:S.p.y,turn:S.turn-t,npcs:E.npcs().map(n=>n.id),where:E.snapshot().where}}"""
    exp = {'ac_class': ['keyinan', 'muxingli'], 'ac_lib': ['roster', 'yanhui'], 'ac_dine': ['wenhe', 'qishuo'], 'ac_dorm': ['meiyi'],
           'ac_hatch': ['egg'], 'ac_craft': ['tiejia'], 'ac_gate': ['laoyou']}
    for sc, npcs in exp.items():
        r = pg.evaluate(walk, sc)
        good = r['id'] == sc and r['turn'] == 0 and set(r['npcs']) == set(npcs) and r['where'] != '學院中庭'
        back = pg.evaluate(walk, 'camp')
        check(f'中庭→{r["where"]}（不花回合、{"、".join(npcs)}）→回中庭', good and back['id'] == 'camp')
    pg.evaluate(walk, 'ac_dorm'); pg.wait_for_timeout(300)
    r = pg.evaluate("(()=>{const E=FP.E,S=E.state(),j=E.serialize();E.load(j);return {id:E.state().lv.id,np:E.npcs().map(n=>n.id)}})()")
    check('在宿舍存讀檔，還在宿舍', r['id'] == 'ac_dorm' and r['np'] == ['meiyi'])
    pg.keyboard.press('Space'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/m7s_dorm.png')
    pg.evaluate(walk, 'camp'); pg.keyboard.press('Space'); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/m7s_hub.png')
    r = pg.evaluate("(()=>{const E=FP.E,S=E.state();S.wps.push('mist');E.useWaypoint('mist');const a=S.lv.id;S.p.hp=1;E.useWaypoint('camp');return {a,b:S.lv.id}})()")
    check('從中庭的探索之門出門，回來落在中庭 ' + str(r), r['a'] == 'mist' and r['b'] == 'camp')
    # 白天／晚上
    where = """(()=>{const E=FP.E,D=FP.DATA,out={};for(const sc of D.ACADEMY_SCENES){E.goScene(sc==='academy'?'camp':sc);for(const n of E.npcs())out[n.id]=sc;}E.goScene('camp');return {out,night:E.isNight(),when:E.snapshot().when}})()"""
    pg.evaluate("(()=>{const E=FP.E,S=E.state();if(S.lv.id!=='camp')E.useWaypoint('camp');S.cal.done=false;S.trip=null;E._placeNpcs()})()")
    d = pg.evaluate(where)
    check('白天：溫禾、祁朔在食堂，柯以南在教室，夏槿在中庭；時間寫「白天」', d['out'].get('wenhe') == 'ac_dine' and d['out'].get('qishuo') == 'ac_dine' and d['out'].get('keyinan') == 'ac_class' and d['out'].get('xiajin') == 'academy' and not d['night'] and '白天' in d['when'])
    pg.evaluate("(()=>{const E=FP.E,S=E.state();S.cal.done=true;S.trip=null;E._placeNpcs()})()")
    n = pg.evaluate(where)
    check('晚上：夏槿在圖書館、溫禾祁朔回宿舍、柯以南在食堂、白若蘅巡中庭；時間寫「晚上」 ' + str(n['out']), n['out'].get('xiajin') == 'ac_lib' and n['out'].get('wenhe') == 'ac_dorm' and n['out'].get('qishuo') == 'ac_dorm' and n['out'].get('keyinan') == 'ac_dine' and n['out'].get('bairuoheng') == 'academy' and n['night'] and '晚上' in n['when'])
    check('沒有人走丟（白天晚上都 12 位）', len(d['out']) == 12 and len(n['out']) == 12)
    pg.evaluate("FP.E.goScene('ac_dorm')"); pg.keyboard.press('Space'); pg.wait_for_timeout(600); pg.locator('#stage').screenshot(path='/tmp/m7_night_dorm.png')
    pg.evaluate("(()=>{const E=FP.E;E.endMonth();})()")
    r = pg.evaluate("(()=>{const E=FP.E;return {night:E.isNight(),np:E.npcs().map(n=>n.id)}})()")
    check('在宿舍結束這個月：天亮了，溫禾祁朔回到食堂 ' + str(r), not r['night'] and r['np'] == ['meiyi'])
    b.close()
srv.shutdown()
check('沒有錯誤 ' + str(errs[:3]), not errs)
print('ALL PASS' if ok else 'SOME FAILED')
