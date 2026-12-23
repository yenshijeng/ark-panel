# ark Y3-M5：畢業試煉「方舟深處」、方舟之心、白狐、畢業典禮與結局（三種選擇、每隻獸的決定、提前畢業）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8810), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
HOME = "const home=()=>{const S=FP.E.state();if(!FP.E.inCamp()){S.wps.push('camp');FP.E.useWaypoint('camp');}};"
def newpage(b):
    pg = b.new_context(viewport={'width': 1280, 'height': 900}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8810/index.html'); pg.wait_for_timeout(1200)
    return pg
def start(pg, flags=''):
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=3;FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
    ev("""(()=>{const E=FP.E,S=E.state();S.flags.wh_done=true;E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();
      Object.assign(S.flags,{qs_letter_done:true,qy_gone:true});S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();Object.assign(S.flags,{rec_letter_done:true,%s});})()""" % flags)
    return ev
def sent(ev):
    return ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")
def logs(ev, n=8):
    return str(ev(f"FP.E.state().log.slice(-{n}).map(l=>l.t||l.text||l).join('|')"))
# 三隻獸：本命（好感 90）、第二隻（好感 70）、第三隻（好感 20、狂化失控邊緣、倒下 8 次）
TEAM = """(()=>{const E=FP.E,S=E.state();const p=S.p;p.aff=90;p.cores=60;p.evo=4;
  const mk=(sp,name,aff,cores,extra)=>{const u=JSON.parse(JSON.stringify(p));Object.assign(u,{uid:9000+aff,name,cls:sp,honmei:false,aff,cores,evo:2,downs:0,rage:{v:0}},extra||{});S.roster.push(u);return u};
  mk('dog','阿麥',70,40);mk('cat','墨點',20,10,{rage:{v:45},downs:8});
  return E.beasts().map(u=>u.name)})()"""
def to_m12(ev):
    ev(HOME + "(()=>{home();const E=FP.E,S=E.state();E.goScene('ac_dorm');S.cal.m=11;S.cal.done=true;E.endMonth();})()")

with sync_playwright() as p:
    b = p.chromium.launch()
    # ===== 第一局：方舟深處、白狐（讓牠跟著你）、帶著逃（有權限）=====
    pg = newpage(b); ev = start(pg, 'qs_stay:true,wh_saved:true')
    r = ev("(()=>{const D=FP.DATA;return [D.ACADEMY.trialsByYear[3][2],D.WORLDS.ark&&D.WORLDS.ark.entry,!!D.MONSTERS.arkHeart,!!D.EVENTS.ark_fox]})()")
    check('資料：第三學年第 12 月是方舟深處、方舟之心、白狐事件 ' + str(r), r == ['ark', 'ark_t', True, True])
    names = ev(TEAM)
    check('三隻契約獸 ' + str(names), len(names) == 3)
    to_m12(ev)
    r = ev("(()=>{const c=FP.E.cal();return [c.m,c.trial,c.doors.map(d=>d.id).join()]})()")
    check('第三學年第 12 月：試煉、門是方舟深處 ' + str(r), r == [12, True, 'ark'])
    r = ev(HOME + "(()=>{home();const E=FP.E,S=E.state();E.goScene('camp');E.enterDoor('ark');const bo=S.lv.mons.find(m=>m.boss);return {id:S.lv.id,boss:bo&&bo.type,mlvl:S.lv.area.mlvl,n:S.lv.mons.length,trial:!!S.trip.trial}})()")
    check('進方舟深處：首領是方舟之心 ' + str(r), r['id'] == 'ark_t' and r['boss'] == 'arkHeart' and r['n'] > 5 and r['trial'])
    r = ev("(()=>{const E=FP.E,S=E.state(),bo=S.lv.mons.find(m=>m.boss);E._killMon(bo);const e=S.lv.event;return {auth:!!S.flags.ark_auth,ev:e&&e.id,d:e?Math.max(Math.abs(e.x-bo.x),Math.abs(e.y-bo.y)):99}})()")
    check('打倒方舟之心：拿到權限、白狐的圍欄出現在旁邊 ' + str(r), r['auth'] and r['ev'] == 'ark_fox' and r['d'] <= 3)
    check('紀錄：綠燈、在等你下指令', '下指令' in logs(ev, 10))
    r = ev("(()=>{const E=FP.E,S=E.state(),e=S.lv.event;S.p.x=e.x;S.p.y=e.y;return E.chooseEvent(1)})()")
    check('選「讓牠跟著你」', r is True)
    s = sent(ev)
    check('送出：白狐跟著主角、done 有權限', '貼著主角的腳邊' in s and '下指令的人' in s)
    ev("(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');E.goScene('ac_dorm');E.endMonth();})()")
    r = ev("(()=>{const E=FP.E,c=E.cal();return {ye:c.yearEnd,y:c.y,can:E.canNextYear(),open:E.gradOpen(),end:!!E.ending()}})()")
    check('第三學年結束：不能進下一學年、可以畢業 ' + str(r), r == {'ye': True, 'y': 3, 'can': False, 'open': True, 'end': False})
    check('紀錄：明天就是畢業典禮', '畢業典禮' in logs(ev))
    s = sent(ev)
    check('送 AI：典禮前一晚、不替主角決定', '典禮前的最後一晚' in s and '由主角自己選' in s)
    # 梅姨那裡的三個選擇
    ev("(()=>{const E=FP.E,S=E.state();E.goScene('ac_dorm');const n=E.npcs().find(n=>n.id==='meiyi');S.p.x=n.x+1;S.p.y=n.y})()")
    pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(600)
    txt = ev("document.querySelector('#townModal') ? document.querySelector('#townModal').innerText : ''")
    check('梅姨的視窗：畢業典禮三個選擇、沒有結束這個月', '畢業典禮' in txt and '交出' in txt and '反抗' in txt and '帶著逃' in txt and '結束這個月' not in txt)
    v = ev("FP.E._verdicts().map(x=>[x.name,x.score,x.stays])")
    check('每隻獸的分數：本命、阿麥選你；墨點不選 ' + str(v), v[0][2] and v[1][2] and not v[2][2])
    pg.locator('#townModal button', has_text='帶著逃').first.click(); pg.wait_for_timeout(600)
    En = ev("FP.E.ending()")
    check('帶著逃（有權限）＝順利；白狐跟著走 ' + str({k: En[k] for k in ('route', 'outcome', 'fox')}), En['route'] == 'escape' and En['outcome'] == 'escape_clean' and En['fox'] == 'follow')
    txt = ev("document.querySelector('#townModal').innerText")
    check('結局畫面：選擇了你／沒有選擇你、白狐、重新入學', '選擇了你' in txt and '沒有選擇你' in txt and '白狐' in txt and '重新入學' in txt)
    s = sent(ev)
    check('送 AI：結局、每隻獸的決定、可以說破真相、字數 2000–2600', '【結局・畢業典禮】' in s and '墨點' in s and '沒有選擇主角' in s and '古老機器' in s and '2000–2600' in s)
    r = ev("(()=>{const E=FP.E,S=E.state();const a=E.endMonth(),b=E.nextYear(),c=E.graduate('resist');E.goScene('camp');const d=E.enterDoor('zb');return [a,b,c,d]})()")
    check('結局之後：不能結束這個月、不能進下一學年、不能再畢業、不能進門 ' + str(r), r == [False, False, False, False])
    r = ev("(()=>{const E=FP.E;E.load(E.serialize());const en=E.ending();return [en&&en.outcome,E.state().flags.end_escape_clean]})()")
    check('存讀檔後結局還在 ' + str(r), r == ['escape_clean', True])
    s = sent(ev)
    check('之後的訊息 done 有【已結局】', '【已結局】' in s)

    # ===== 第二局：反抗（祁朔、溫禾都在）=====
    pg = newpage(b); ev = start(pg, 'qs_stay:true,wh_saved:true'); ev(TEAM); to_m12(ev)
    ev("(()=>{const E=FP.E,S=E.state();S.cal.m=12;S.cal.done=true;E.endMonth();})()")
    En = ev("FP.E.graduate('resist')")
    check('反抗：本命究極體 2＋阿麥 1＋祁朔＋溫禾＝5 → 成功 ' + str([En['power'], En['outcome']]), En['power'] == 5 and En['outcome'] == 'resist_win')
    # ===== 第三局：反抗（沒有盟友、只有本命選你）→ 逃出去；帶著逃沒有船也沒權限 → 斷後 =====
    pg = newpage(b); ev = start(pg, 'qs_gone:true'); ev(TEAM)
    ev("(()=>{const E=FP.E,S=E.state();S.roster[0].aff=10;S.cal.m=12;S.cal.done=true;E.goScene('ac_dorm');E.endMonth();})()")
    r = ev("(()=>{const E=FP.E,S=E.state();const raw=JSON.stringify(S);const en=E.graduate('resist');return [en.power,en.outcome]})()")
    check('反抗：只有本命（究極體 2）→ 逃出去 ' + str(r), r == [2, 'resist_escape'])
    pg = newpage(b); ev = start(pg, ''); ev(TEAM)
    ev("(()=>{const E=FP.E,S=E.state();S.cal.m=12;S.cal.done=true;E.goScene('ac_dorm');E.endMonth();})()")
    En = ev("FP.E.graduate('escape')")
    rear = [x['name'] for x in En['beasts'] if x.get('rear')]
    check('帶著逃、沒有船也沒有權限：好感最高的那隻斷後 ' + str([En['outcome'], rear]), En['outcome'] == 'escape_cost' and rear == ['嵐' if False else En['beasts'][0]['name']])
    check('白狐沒去開：還在牧場的圍欄', En['fox'] == 'none')
    # ===== 第四局：交出 =====
    pg = newpage(b); ev = start(pg, 'ly_boat:true'); ev(TEAM)
    ev("(()=>{const E=FP.E,S=E.state();S.cal.m=12;S.cal.done=true;E.goScene('ac_dorm');E.endMonth();})()")
    En = ev("FP.E.graduate('handover')")
    check('交出：選你的獸回頭找你、不選的走向投放口', En['outcome'] == 'handover' and '回頭找你' in En['beasts'][0]['fate'] and '沒有回頭' in En['beasts'][2]['fate'])
    # ===== 第五局：提前畢業（接受推薦）=====
    pg = newpage(b); ev = start(pg, 'gaze:true,gazeN:2'); ev("FP.E.state().flags.rec_letter_done=false")
    ev(HOME + """(()=>{home();const E=FP.E,S=E.state();E.goScene('ac_dorm');S.cal.m=4;S.cal.done=true;S.trip={w:'zb',trial:true,m:4,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0};E.goScene('ac_dorm');})()""")
    r = ev("(()=>{const E=FP.E,S=E.state(),e=S.lv.event;if(!e||e.id!=='rec_letter')return 'no';S.p.x=e.x;S.p.y=e.y;E.chooseEvent(0);const en=E.ending();return [en&&en.outcome,en&&en.early,E.cal().yearEnd,E.cal().m]})()")
    check('接受推薦：直接進入提前畢業的結局 ' + str(r), r == ['handover_early', True, True, 4])
    s = sent(ev)
    check('送 AI：【結局・提前畢業】', '【結局・提前畢業】' in s and '碼頭' in s)
    # ===== 倒下次數 =====
    r = ev("(()=>{const S=FP.E.state();return S.p.downs===undefined||typeof S.p.downs==='number'})()")
    check('倒下次數欄位存在或從 0 算', r)
    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
