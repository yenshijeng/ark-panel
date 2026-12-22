# ark Y2-M1：學年交接（第一學年結束 → 第二學年）、新生、NPC 的第二學年稱號、存讀檔
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8786), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8786/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=2")   # 上架版關著第二學年，測試時打開
    ev("FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")

    # 1. 走到第一學年第 12 月結束
    r = ev("""(()=>{const E=FP.E,S=E.state();E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;S.cal.ranks.push({term:3,w:'arena',score:600,rank:1,of:20,top:[]});
      E.endMonth();const c=E.cal();return {ye:c.yearEnd,y:c.y,can:E.canNextYear(),night:E.isNight()}})()""")
    check('第 12 月結束：學年結束、晚上、可以進第二學年 ' + str(r), r == {'ye': True, 'y': 1, 'can': True, 'night': True})
    log = ev("FP.E.state().log.slice(-4).map(l=>l.t||l.text||l).join('|')")
    check('紀錄提示去找梅姨進入第 2 學年', '進入第 2 學年' in str(log))
    check('學年結束擋住探索之門', ev("(()=>{const E=FP.E,S=E.state();E.goScene('camp');return E.enterDoor('zb')===false})()"))
    check('夏槿在學年結束後不見了', ev("(()=>{const E=FP.E;for(const s of FP.DATA.ACADEMY_SCENES){E.goScene(s);if(E.npcs().some(n=>n.id==='xiajin'))return false}return true})()"))

    # 2. 梅姨那裡有「進入第 2 學年」按鈕
    ev("(()=>{const E=FP.E;E.goScene('ac_dorm')})()"); pg.wait_for_timeout(300)
    t = ev("""(()=>{const E=FP.E,S=E.state(),n=E.npcs().find(n=>n.id==='meiyi');S.p.x=n.x+1;S.p.y=n.y;return [n.x,n.y]})()""")
    pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(600)
    txt = ev("document.querySelector('#townModal') ? document.querySelector('#townModal').innerText : ''")
    check('梅姨的視窗有「進入第 2 學年」', '進入第 2 學年' in txt and '結束這個月' not in txt)
    ev("window.__sent=[]")
    btn = pg.locator('#townModal button', has_text='進入第 2 學年'); btn.first.click(); pg.wait_for_timeout(500)

    # 3. 第二學年第 1 月
    r = ev("""(()=>{const E=FP.E,S=E.state(),c=E.cal();return {y:c.y,m:c.m,ye:c.yearEnd,n:c.doors.length,night:E.isNight(),dock:!!S.flags.y2_dock,ranks:E.ranks().length,hist:!!(S.cal.hist&&S.cal.hist[1]&&S.cal.hist[1].length)}})()""")
    check('第二學年 1 月：白天、3 道門、名次清空、第一學年名次另存 ' + str(r),
          r == {'y': 2, 'm': 1, 'ye': False, 'n': 3, 'night': False, 'dock': True, 'ranks': 0, 'hist': True})
    check('第二學年 1 月的門沒有試煉、沒有只開迷霧森林', ev("FP.E.cal().doors.every(d=>!d.trial)") and ev("FP.E.cal().doors.map(d=>d.id).join()") != 'mist')
    cores = ev("FP.E.state().log.slice(-6).map(l=>l.t||l.text||l).join('|')")
    check('發了第二學年第一學期的配給（上次第 1 名）', '上次排名第 1 名' in str(cores))
    fr = ev("FP.E.freshman()")
    check('男主角的新生是學妹季知微、叫主角學長 ' + str(fr), fr['name'] == '季知微' and fr['who'] == '學妹' and fr['sen'] == '學長')

    # 4. 送給 AI 的訊息：碼頭那場戲＋快照裡的 done
    sent = ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")
    check('送出的訊息有碼頭的劇情（季知微、學長、灰色幼狐）', '碼頭' in sent and '季知微' in sent and '學長' in sent and '灰色幼狐' in sent)
    check('碼頭算大事件（字數 1500–1900）', '1500–1900' in sent)
    check('done 有夏槿失蹤與接新生（名字代入）', '夏槿畢業後就再也沒有消息' in sent and '接了新生季知微（主角的學妹' in sent and '{fresh}' not in sent)
    check('時間寫第 2 學年 1 月', '第 2 學年 1 月' in sent)

    # 5. NPC：新生白天在孵化廊、晚上在宿舍；白若蘅、祁朔、溫禾的稱號與台詞換成第二學年
    r = ev("""(()=>{const E=FP.E;E.goScene('ac_hatch');const f=E.npcs().find(n=>n.id==='freshman');return f?{t:f.title,l:E.npcLine(f)}:null})()""")
    check('新生白天在孵化廊，稱號寫你的學妹、台詞代入學長 ' + str(r), r and '你的學妹' in r['t'] and '{sen}' not in r['l'])
    r = ev("""(()=>{const E=FP.E;E.goScene('camp');const b=E.npcs().find(n=>n.id==='bairuoheng');const fd=id=>{for(const s of FP.DATA.ACADEMY_SCENES){E.goScene(s);const n=E.npcs().find(n=>n.id===id);if(n)return n}};const w=fd('wenhe'),q=fd('qishuo');
      return [b&&b.title,b&&E.npcLine(b),w&&w.title,q&&q.title]})()""")
    check('白若蘅三年級、台詞換新；溫禾祁朔是二年級生 ' + str(r), '三年級' in r[0] and '夏槿的位置' in r[1] and '二年級' in r[2] and '二年級' in r[3])
    r = ev("""(()=>{const E=FP.E,S=E.state();S.cal.done=true;E._placeNpcs();E.goScene('ac_dorm');const f=E.npcs().find(n=>n.id==='freshman');
      E.goScene('camp');const b=E.npcs().find(n=>n.id==='bairuoheng');const o={f:f&&E.npcLine(f),b:b&&E.npcLine(b)};S.cal.done=false;return o})()""")
    check('晚上：新生在宿舍、白若蘅說第二學年的夜間台詞 ' + str(r), r['f'] and '還沒睡' in r['f'] and '巡夜' in (r['b'] or ''))

    # 6. 存讀檔
    r = ev("(()=>{const E=FP.E;E.load(E.serialize());const c=E.cal();return {y:c.y,m:c.m,dock:!!E.state().flags.y2_dock,fr:E.freshman().name}})()")
    check('存讀檔後還在第二學年、新生還在 ' + str(r), r == {'y': 2, 'm': 1, 'dock': True, 'fr': '季知微'})

    # 7. 女主角：新生是學弟、叫學姊
    r = ev("(()=>{const S=FP.E.state();S.p.sex='女';const f=FP.E.freshman();S.p.sex='男';return f})()")
    check('女主角的新生是學弟季知行、叫學姊', r['name'] == '季知行' and r['sen'] == '學姊')

    # 8. 第二學年的試煉月仍是系世界；第二學年結束後不能再進下一學年
    r = ev("""(()=>{const E=FP.E,S=E.state();E.goScene('ac_dorm');S.cal.m=3;S.cal.done=true;E.endMonth();const t4=E.cal().doors[0];
      S.cal.m=12;S.cal.done=true;E.endMonth();return {t4:t4.trial&&t4.kind,ye:E.cal().yearEnd,y:E.cal().y,can:E.canNextYear(),again:E.nextYear()}})()""")
    check('第二學年第 4 月是系世界試煉；學年結束後到此為止 ' + str(r), r == {'t4': 'branch', 'ye': True, 'y': 2, 'can': False, 'again': False})
    sent = ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")
    check('第二學年結束的劇情不是第一學年那段', '第二學年結束' in sent and '夏槿上台' not in sent)

    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
