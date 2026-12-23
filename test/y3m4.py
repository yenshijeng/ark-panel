# ark Y3-M4：第三學年的主線事件（老鼬的船、提前畢業推薦、被交付的獸、柯以南的課後）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8807), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
HOME = "const home=()=>{const S=FP.E.state();if(!FP.E.inCamp()){S.wps.push('camp');FP.E.useWaypoint('camp');}};"
def newpage(b):
    pg = b.new_context(viewport={'width': 1280, 'height': 900}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8807/index.html'); pg.wait_for_timeout(1200)
    return pg
def start(pg, gaze):
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=3;FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
    ev("""(()=>{const E=FP.E,S=E.state();S.flags.wh_done=true;S.flags.wh_saved=true;E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();
      Object.assign(S.flags,{qs_stay:true,qs_letter_done:true,qy_gone:true%s});S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();})()""" % (',gaze:true,gazeN:2' if gaze else ''))
    return ev
def give(ev, n):
    ev(f"(()=>{{const S=FP.E.state();for(let i=0;i<{n};i++)S.p.bag.push({{kind:'mat',id:'core_undead_1',n:1}});}})()")
def month(ev, m):
    ev(HOME + f"(()=>{{home();const E=FP.E,S=E.state();E.goScene('ac_dorm');while(S.cal.m<{m}){{S.cal.done=true;if(!E.endMonth())break;}}}})()")
def pick(ev, eid, i):
    return ev(f"(()=>{{const E=FP.E,S=E.state(),e=S.lv.event;if(!e||e.id!=='{eid}')return 'no event '+(e&&e.id);S.p.x=e.x;S.p.y=e.y;return E.chooseEvent({i})}})()")
def sent(ev):
    return ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")
def logs(ev, n=6):
    return str(ev(f"FP.E.state().log.slice(-{n}).map(l=>l.t||l.text||l).join('|')"))
TRIAL4 = HOME + """(()=>{home();const E=FP.E,S=E.state();E.goScene('camp');S.cal.m=4;S.cal.done=true;S.trip={w:'zb',trial:true,m:4,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0};
  E.goScene('ac_dorm');const blocked=E.endMonth();return {pend:!!S.flags.rec_pending,other:!!S.flags.rec_other,blocked,m:S.cal.m}})()"""

with sync_playwright() as p:
    b = p.chromium.launch()
    # ===== 第一局：矚目高 → 收到推薦信、拒絕；老鼬的船；海龜；柯以南 =====
    pg = newpage(b); ev = start(pg, True)
    check('在第三學年第 1 月', ev("[FP.E.cal().y,FP.E.cal().m].join()") == '3,1')
    month(ev, 2)
    check('第 2 月月初老鼬傳話', '老鼬託人傳話' in logs(ev))
    give(ev, 5); ev("FP.E.goScene('ac_gate')")
    check('校門外出現老鼬的船', ev("(FP.E.state().lv.event||{}).id") == 'ly_boat')
    n0 = ev("FP.E.coreList().reduce((a,c)=>a+c.n,0)")
    check('選「用核心換那條路」', pick(ev, 'ly_boat', 0) is True)
    n1 = ev("FP.E.coreList().reduce((a,c)=>a+c.n,0)")
    s = sent(ev)
    check(f'交出 3 顆核心（{n0}→{n1}）、送出抉擇、done 有後岸的小船', n0 - n1 == 3 and '【抉擇】' in s and '後岸' in s)
    month(ev, 4); ev("FP.E.goScene('ac_gate')")
    check('第 4 月老鼬的事件點不見了', ev("!FP.E.state().lv.event||FP.E.state().lv.event.id!=='ly_boat'"))
    # 推薦信
    r = ev(TRIAL4)
    check('第 4 月試煉後（矚目夠）：推薦信、結束這個月被擋下 ' + str(r), r == {'pend': True, 'other': False, 'blocked': False, 'm': 4})
    ev("FP.E.goScene('ac_dorm')")
    check('宿舍小院出現推薦信', ev("(FP.E.state().lv.event||{}).id") == 'rec_letter')
    check('接受的選項要再確認一次', ev("!!FP.DATA.EVENTS.rec_letter.opts[0].confirm"))
    check('選「拒絕」', pick(ev, 'rec_letter', 1) is True)
    s = sent(ev)
    check('送出：拒絕、看守出現、配給減半', '拒絕提前畢業' in s and '看守' in s and '減半' in s)
    r = ev("(()=>{const E=FP.E,S=E.state();S.cal.ranks.push({term:1,w:'zb',score:900,rank:1,of:20,top:[]});const b=S.p.bag.filter(x=>x.kind==='mat'&&/^core_/.test(x.id)).reduce((a,x)=>a+x.n,0);S.cal.done=true;E.endMonth();const c=S.p.bag.filter(x=>x.kind==='mat'&&/^core_/.test(x.id)).reduce((a,x)=>a+x.n,0);return [S.cal.m,c-b]})()")
    check('第 5 月配給：第 1 名原本 6 顆，減半成 3 顆 ' + str(r), r == [5, 3])
    # 被交付的獸（深海郵輪 → 秦嶼的海龜）
    r = ev(HOME + "(()=>{home();const E=FP.E,S=E.state();E.goScene('camp');S.cal.done=false;S.cal.doors=['sh'];E.enterDoor('sh');return [S.lv.id,S.lv.event&&S.lv.event.id]})()")
    check('第 5 月進深海郵輪第 3 層：野外深處有秦嶼的海龜 ' + str(r), r == ['sh_f3', 'gb_turtle'])
    check('選「翻牠的名牌」', pick(ev, 'gb_turtle', 1) is True)
    s = sent(ev)
    check('送出：海龜、名牌、done 有被交付的獸＋秦嶼', '交付' in s and '秦嶼的海龜' in s and '撐住' in s)
    r = ev(HOME + "(()=>{home();const E=FP.E,S=E.state();S.cal.m=6;S.cal.done=false;S.cal.doors=['zb'];E.enterDoor('zb');return S.lv.event&&S.lv.event.id})()")
    check('第 6 月進別的世界不會再出現 ' + str(r), r not in ('gb_beast', 'gb_turtle'))
    # 柯以南
    month(ev, 9)
    check('第 9 月月初柯以南叫住你', '教室' in logs(ev))
    ev("FP.E.goScene('ac_class')")
    check('白天的教室沒有柯以南的課後', ev("!FP.E.state().lv.event||FP.E.state().lv.event.id!=='ky_truth'"))
    ev("(()=>{FP.E.state().cal.done=true;FP.E.goScene('ac_class')})()")
    check('晚上的教室出現柯以南的課後', ev("(FP.E.state().lv.event||{}).id") == 'ky_truth')
    check('選「有沒有別的路？」', pick(ev, 'ky_truth', 0) is True)
    s = sent(ev)
    check('送出：方舟的心、權限；done 有真相', '心' in s and '下指令' in s and '古老機器' in s and '慢慢忘記' in s)
    month(ev, 11); ev("FP.E.goScene('ac_class')")
    check('第 11 月柯以南的事件點不見了', ev("!FP.E.state().lv.event||FP.E.state().lv.event.id!=='ky_truth'"))
    r = ev("(()=>{const E=FP.E;E.load(E.serialize());const f=E.state().flags;return [f.ly_boat,f.rec_refuse,f.gb_seen,f.gb_turtle,f.ky_truth,f.ky_way]})()")
    check('存讀檔後旗標都在 ' + str(r), r == [True] * 6)

    # ===== 第二局：矚目不夠 → 推薦信寄給穆星禮；別的世界是巨獸；接受推薦（旗標） =====
    pg = newpage(b); ev = start(pg, False)
    month(ev, 4)
    r = ev(TRIAL4)
    check('矚目不夠：推薦信寄給穆星禮，不擋結束這個月 ' + str(r), r['pend'] is False and r['other'] is True and r['m'] == 5)
    s = sent(ev)
    check('送出：穆星禮拒絕了', '穆星禮' in s and '我算過了' in s)
    r = ev(HOME + "(()=>{home();const E=FP.E,S=E.state();E.goScene('camp');S.cal.done=false;S.cal.doors=['dn'];E.enterDoor('dn',2);const a=S.lv.event&&S.lv.event.id;home();E.goScene('camp');S.cal.done=false;S.cal.doors=['dn'];E.enterDoor('dn');return [a||null,S.lv.id,S.lv.event&&S.lv.event.id]})()")
    check('走第 2 層不會出現；第 3 層恐龍島是巨獸 ' + str(r), r == [None, 'dn_f3', 'gb_beast'])
    check('選「摸牠」', pick(ev, 'gb_beast', 0) is True)
    check('旗標 gb_seen、沒有 gb_turtle', ev("(()=>{const f=FP.E.state().flags;return !!f.gb_seen&&!f.gb_turtle})()"))

    # ===== 第三局：接受推薦（Y3-M5 接結局，這裡只看旗標） =====
    pg = newpage(b); ev = start(pg, True)
    month(ev, 4); ev(TRIAL4); ev("FP.E.goScene('ac_dorm')")
    check('選「接受」', pick(ev, 'rec_letter', 0) is True)
    check('旗標 rec_accept', ev("!!FP.E.state().flags.rec_accept"))

    # ===== 第二學年不受影響 =====
    pg = newpage(b); ev = pg.evaluate
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev("FP.DATA.ACADEMY.maxYear=3")
    r = ev("(()=>{const E=FP.E,S=E.state();E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();S.cal.m=3;E.goScene('ac_gate');const a=S.lv.event&&S.lv.event.id;S.cal.m=9;E.goScene('ac_class');return [a,S.lv.event&&S.lv.event.id||null]})()")
    check('第二學年：校門外是老鼬的貨、教室沒有柯以南的課後 ' + str(r), r == ['ly_goods', None])

    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
