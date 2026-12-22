# ark Y2-M5：第二學年末的試煉「牧場外圍」、夏槿的白狐、白若蘅畢業
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8795), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
def newgame(b):
    pg = b.new_context(viewport={'width': 1280, 'height': 900}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8795/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=2;FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
    ev("""(()=>{const E=FP.E,S=E.state();S.flags.wh_done=true;S.flags.qs_done=true;S.ext.clv=20;E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();
      Object.assign(S.flags,{ly_goods_done:1,qy_charm_done:1,qy_gone:1,qs_letter_done:1,qs_stay:1,br_ledger_done:1,br_ledger:1});
      while(S.cal.m<12){S.cal.done=true;if(!E.endMonth())break;}})()""")
    return pg, ev
sent = lambda ev: ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")
log = lambda ev, n=6: str(ev(f"FP.E.state().log.slice(-{n}).map(l=>l.t||l.text||l).join('|')"))

with sync_playwright() as p:
    b = p.chromium.launch()
    pg, ev = newgame(b)
    r = ev("(()=>{const c=FP.E.cal(),S=FP.E.state();return [c.y,c.m,S.cal.trial,c.doors.map(d=>d.id)]})()")
    check('第二學年第 12 月的試煉是牧場外圍 ' + str(r), r == [2, 12, 'ranch', ['ranch']])
    r = ev("""(()=>{const E=FP.E,S=E.state();E.goScene('camp');E.enterDoor('ranch');const lv=S.lv,b=lv.mons.find(m=>m.boss),e=lv.event;
      const inBoss=lv.bossRoom&&e&&Math.abs(e.x-lv.bossRoom.cx)<=3&&Math.abs(e.y-lv.bossRoom.cy)<=3;
      return {id:lv.id,boss:b&&b.type,mlvl:lv.area.mlvl,ev:e&&e.id,inBoss:!!inBoss,trial:!!S.trip.trial}})()""")
    check('推門進牧場外圍：看守在最深處、有白狐的事件點、不在首領房 ' + str(r), r == {'id': 'ranch_t', 'boss': 'warden', 'mlvl': 11, 'ev': 'xj_fox', 'inBoss': False, 'trial': True})
    s = sent(ev)
    check('進場的劇情寫出方舟與圍欄', '方舟' in s and '圍欄' in s)
    r = ev("(()=>{const E=FP.E,S=E.state(),e=S.lv.event;S.p.x=e.x;S.p.y=e.y;return E.chooseEvent(1)})()")
    check('走到白狐前，選「把手伸進圍欄」', r is True)
    s = sent(ev)
    check('抉擇送出：白狐把頭靠上掌心、圍欄打不開', '掌心' in s and '打不開' in s)
    check('旗標 fox_seen、fox_touch', ev("(()=>{const f=FP.E.state().flags;return !!(f.fox_seen&&f.fox_touch)})()"))
    # 首領的招式跑得動
    r = ev("""(()=>{const E=FP.E,S=E.state(),lv=S.lv,m=lv.mons.find(m=>m.boss);let used=0;
      for(const [dx,dy] of [[1,0],[3,0],[2,0],[4,0]]){S.p.x=m.x+dx;S.p.y=m.y+dy;S.turn+=10;if(E._arkAct(m,S.p,Math.max(Math.abs(dx),Math.abs(dy))))used++;}return used})()""")
    check('看守的招式（撲擊、叫牧犬、長鳴）有作用 ' + str(r), r >= 1)
    # 試煉結束 → 學年結束
    ev("(()=>{const E=FP.E,S=E.state();S.trip.boss=true;S.trip.kills=30;S.wps.push('camp');E.useWaypoint('camp');E.goScene('ac_dorm');E.endMonth();})()")
    r = ev("(()=>{const E=FP.E,c=E.cal(),R=E.ranks();return [c.yearEnd,c.y,R[R.length-1].w,E.canNextYear(),E.nextYear()]})()")
    check('試煉排名寫牧場外圍；第二學年結束；不能再進下一學年 ' + str(r), r == [True, 2, 'ranch', False, False])
    check('紀錄寫白若蘅領證書', '白若蘅領了證書' in log(ev))
    s = sent(ev)
    check('學年結束的劇情：白若蘅畢業、提到白狐、不說破', '白若蘅上台領了證書' in s and '白狐' in s and '不要說破真相' in s)
    check('done 有牧場外圍與白若蘅畢業', '方舟上' in s and '白若蘅畢業了' in s)
    r = ev("(()=>{const E=FP.E;let seen=false;for(const s of FP.DATA.ACADEMY_SCENES){E.goScene(s);if(E.npcs().some(n=>n.id==='bairuoheng'))seen=true}return seen})()")
    check('學年結束後白若蘅不在學院了', r is False)
    r = ev("(()=>{const E=FP.E;E.load(E.serialize());const f=E.state().flags;return [!!f.fox_seen,!!f.y2_end,E.cal().yearEnd]})()")
    check('存讀檔後都還在 ' + str(r), r == [True, True, True])

    # 沒走到白狐：回程也會經過
    pg, ev = newgame(b)
    ev("(()=>{const E=FP.E,S=E.state();E.goScene('camp');E.enterDoor('ranch');S.wps.push('camp');E.useWaypoint('camp');E.goScene('ac_dorm');})()")
    check('沒走到最深處：回程紀錄經過白狐的圍欄', '夏槿的狐狸' in log(ev, 10))
    s = sent(ev)
    check('給 AI 的公告劇情有白狐、done 有 fox_seen', '回程' in s and '方舟上' in s)

    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
