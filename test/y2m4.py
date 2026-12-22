# ark Y2-M4：第二學年的主線事件（老鼬的貨、秦嶼失蹤與契約符、祁朔的推薦信、白若蘅的名冊、矚目）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8792), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
HOME = "const home=()=>{const S=FP.E.state();if(!FP.E.inCamp()){S.wps.push('camp');FP.E.useWaypoint('camp');}};"
def newpage(b):   # 每一局用新的瀏覽器環境，存檔不會互相帶過去
    pg = b.new_context(viewport={'width': 1280, 'height': 900}).new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8792/index.html'); pg.wait_for_timeout(1200)
    return pg
def start(pg, grab=False):
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=2;FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
    ev("(()=>{const E=FP.E,S=E.state();" + ("S.flags.qs_grab=true;S.flags.qs_done=true;" if grab else "") +
       "S.flags.wh_done=true;S.flags.wh_partial=true;E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();})()")
    return ev
def give(ev, n):
    ev(f"(()=>{{const S=FP.E.state();for(let i=0;i<{n};i++)S.p.bag.push({{kind:'mat',id:'core_undead_1',n:1}});}})()")
def month(ev, m):   # 直接把月曆撥到第 m 月的月初（走 endMonth，月初公告才會出）
    ev(HOME + f"(()=>{{home();const E=FP.E,S=E.state();E.goScene('ac_dorm');while(S.cal.m<{m}){{S.cal.done=true;S.flags.qs_pending=false;if(!E.endMonth())break;}}}})()")
def pick(ev, eid, i):   # 走到事件點上選第 i 個
    return ev(f"(()=>{{const E=FP.E,S=E.state(),e=S.lv.event;if(!e||e.id!=='{eid}')return 'no event';S.p.x=e.x;S.p.y=e.y;return E.chooseEvent({i})}})()")
def sent(ev):
    return ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")

with sync_playwright() as p:
    b = p.chromium.launch(); pg = newpage(b)
    ev = start(pg)

    # 1. 秦嶼：第二學年第 1 月在中庭，晚上在圖書館
    r = ev("(()=>{const E=FP.E,S=E.state();E.goScene('camp');const q=E.npcs().find(n=>n.id==='qinyu');S.cal.done=true;E.goScene('ac_lib');const qn=E.npcs().find(n=>n.id==='qinyu');const l=qn&&E.npcLine(qn);S.cal.done=false;return [q&&q.title,l]})()")
    check('秦嶼白天在中庭（三年級排名第一）、晚上在圖書館說夜間台詞 ' + str(r), r[0] and '三年級' in r[0] and r[1] and r[1] in ev("FP.DATA.QINYU_NPC.nightLines"))

    # 2. 第 3 月：老鼬的貨
    month(ev, 3)
    check('第 3 月月初提示老鼬的店', '老鼬的店裡' in str(ev("FP.E.state().log.slice(-5).map(l=>l.t||l.text||l).join('|')")))
    give(ev, 4)
    ev("FP.E.goScene('ac_gate')")
    r = ev("(()=>{const S=FP.E.state();return S.lv.event&&S.lv.event.id})()")
    check('校門外出現老鼬的事件點', r == 'ly_goods')
    n0 = ev("FP.E.coreList().reduce((a,c)=>a+c.n,0)")
    check('選「問情報」', pick(ev, 'ly_goods', 0) is True)
    n1 = ev("FP.E.coreList().reduce((a,c)=>a+c.n,0)")
    s = sent(ev)
    check(f'交出 1 顆核心（{n0}→{n1}）、送出抉擇、done 有老鼬的情報', n0 - n1 == 1 and '【抉擇】' in s and '走丟' in s and '老鼬這學期已經收到好幾隻' in s)
    month(ev, 4); ev("FP.E.goScene('ac_gate')")
    check('第 4 月老鼬的事件點不見了', ev("!FP.E.state().lv.event||FP.E.state().lv.event.id!=='ly_goods'"))

    # 3. 第 5 月：秦嶼「已提前畢業」
    month(ev, 5)
    r = ev("(()=>{const E=FP.E,S=E.state();E.goScene('camp');return [!!S.flags.qy_gone,E.npcs().some(n=>n.id==='qinyu')]})()")
    check('第 5 月：公告秦嶼已提前畢業、中庭不見他 ' + str(r), r == [True, False])
    s = sent(ev)
    check('送出的劇情有公告板（秦嶼「已提前畢業」，不說破）', '已提前畢業' in s and '不要說破真相' in s)

    # 4. 系世界第 2 層入口撿到契約符
    r = ev(HOME + "(()=>{home();const E=FP.E,S=E.state();E.goScene('camp');S.cal.done=false;S.cal.doors=['dn'];E.enterDoor('dn');return [S.lv.id,S.lv.event&&S.lv.event.id]})()")
    check('第 5 月進恐龍島第 2 層：入口那層有秦嶼的契約符 ' + str(r), r == ['dn_f2', 'qy_charm'])
    check('選「交給白若蘅」', pick(ev, 'qy_charm', 1) is True)
    check('旗標 qy_hand', ev("!!FP.E.state().flags.qy_hand"))
    r = ev(HOME + "(()=>{home();const E=FP.E,S=E.state();S.cal.m=6;S.cal.done=false;S.cal.doors=['zb'];E.enterDoor('zb');return S.lv.event&&S.lv.event.id})()")
    check('第 6 月再進門不會再出現', r != 'qy_charm')

    # 5. 第 8 月試煉後：祁朔的推薦信（第一學年沒有硬搶 → 勸得住）
    r = ev(HOME + """(()=>{home();const E=FP.E,S=E.state();E.goScene('camp');S.cal.m=8;S.cal.done=true;S.trip={w:'zb',trial:true,m:8,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0};
      E.goScene('ac_dorm');const blocked=E.endMonth();E.goScene('camp');const e=S.lv.event;return {pend:!!S.flags.qs_pending,blocked,ev:e&&e.id,m:S.cal.m}})()""")
    check('第 8 月試煉後：中庭出現祁朔，結束這個月被擋下 ' + str(r), r == {'pend': True, 'blocked': False, 'ev': 'qs_letter', 'm': 8})
    check('選「勸他別去」', pick(ev, 'qs_letter', 0) is True)
    s = sent(ev)
    check('第一學年沒硬搶：勸住了（qs_stay），結果寫「塞回抽屜」', ev("!!FP.E.state().flags.qs_stay&&!FP.E.state().flags.qs_gone") and '塞回抽屜' in s)
    month(ev, 9)
    r = ev("(()=>{const E=FP.E,S=E.state();for(const s of FP.DATA.ACADEMY_SCENES){E.goScene(s);if(E.npcs().some(n=>n.id==='qishuo'))return true}return false})()")
    check('第 9 月祁朔還在學院', r)

    # 6. 第 10 月：白若蘅的名冊；矚目
    month(ev, 10)
    check('第 10 月月初白若蘅傳話', '圖書館' in str(ev("FP.E.state().log.slice(-5).map(l=>l.t||l.text||l).join('|')")))
    ev("FP.E.goScene('ac_lib')")
    check('圖書館出現名冊的事件點', ev("(FP.E.state().lv.event||{}).id") == 'br_ledger')
    check('選「妳為什麼告訴我？」', pick(ev, 'br_ledger', 1) is True)
    ev("(()=>{const S=FP.E.state();S.flags.gazeN=1;})()")
    r = ev("(()=>{const E=FP.E,S=E.state();for(let i=0;i<30;i++){const b=FP.DATA.CLASSMATES;}S.trip={w:'zb',trial:true,m:12,t0:S.turn,kills:200,caps:5,faints:0,boss:true,cores0:{},won:0};E.goScene('ac_dorm');const R=E.ranks();return [R[R.length-1].rank,!!S.flags.gaze]})()")
    check('第二學年第二次排進前三：矚目成立 ' + str(r), r[0] <= 3 and r[1])
    s = sent(ev)
    check('done 有名冊、契約符交給白若蘅、祁朔欠一次、矚目', '已交付' in s and '交給了學生會長白若蘅' in s and '欠主角一次' in s and '被學院「看見」' in s)

    # 7. 存讀檔
    r = ev("(()=>{const E=FP.E;E.load(E.serialize());const f=E.state().flags;return [f.qy_hand,f.qs_stay,f.br_ledger,f.gaze,E.cal().y]})()")
    check('存讀檔後旗標都在 ' + str(r), r == [True, True, True, True, 2])

    # 8. 另一局：第一學年硬搶過核心 → 勸不住，祁朔第 9 月消失、排名表沒有他
    pg = newpage(b); ev = start(pg, grab=True)
    month(ev, 8)
    ev(HOME + """(()=>{home();const E=FP.E,S=E.state();E.goScene('camp');S.cal.done=true;S.trip={w:'zb',trial:true,m:8,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0};E.goScene('ac_dorm');E.goScene('camp');})()""")
    check('選「勸他別去」', pick(ev, 'qs_letter', 0) is True)
    s = sent(ev)
    check('硬搶過：勸不住（qs_gone），結果寫「你憑什麼管我」', ev("!!FP.E.state().flags.qs_gone") and '你憑什麼管我' in s)
    month(ev, 9)
    r = ev("(()=>{const E=FP.E,S=E.state();let seen=false;for(const s of FP.DATA.ACADEMY_SCENES){E.goScene(s);if(E.npcs().some(n=>n.id==='qishuo'))seen=true}return seen})()")
    check('第 9 月祁朔不見了', r is False)
    check('第 9 月公告祁朔的名字被劃掉', '劃掉' in str(ev("FP.E.state().log.slice(-6).map(l=>l.t||l.text||l).join('|')")))
    r = ev("(()=>{const E=FP.E,S=E.state();S.trip={w:'zb',trial:true,m:12,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0};E.goScene('ac_dorm');const R=E.ranks();const L=R[R.length-1];return [L.of,L.top.some(x=>x.name==='祁朔')]})()")
    check('之後的試煉排名沒有祁朔（19 人） ' + str(r), r == [19, False])

    # 9. 第一學年不受影響
    pg = newpage(b); ev = pg.evaluate
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    r = ev("(()=>{const E=FP.E,S=E.state();S.cal.m=3;E.goScene('ac_gate');const a=S.lv.event&&S.lv.event.id;E.goScene('camp');return [a||null,E.npcs().some(n=>n.id==='qinyu')]})()")
    check('第一學年：校門外沒有老鼬事件、中庭沒有秦嶼 ' + str(r), r == [None, False])

    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
