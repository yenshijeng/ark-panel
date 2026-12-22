# ark Y3-M1：第二學年結束 → 第三學年、開學典禮、NPC 換班（穆星禮會長、祁朔盟友、新生二年級）、存讀檔
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8798), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []

def to_y3(ev, flags):
    # 第一學年 12 月結束 → 第二學年 → 第二學年 12 月結束（照旗標）→ 第三學年
    ev("""(()=>{const E=FP.E,S=E.state();E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;E.endMonth();E.nextYear();
      Object.assign(S.flags,%s);S.cal.m=12;S.cal.done=true;S.cal.ranks.push({term:3,w:'ranch',score:600,rank:2,of:20,top:[]});E.endMonth()})()""" % flags)

with sync_playwright() as p:
    b = p.chromium.launch()
    for case in ('stay', 'gone'):
        ctx = b.new_context(viewport={'width': 1280, 'height': 900}); pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto('http://127.0.0.1:8798/index.html'); pg.wait_for_timeout(1200)
        pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
        ev = pg.evaluate
        ev("FP.DATA.ACADEMY.maxYear=3")
        ev("FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
        to_y3(ev, "{qs_stay:true,qs_letter_done:true}" if case == 'stay' else "{qs_gone:true,qs_letter_done:true}")
        r = ev("(()=>{const E=FP.E,c=E.cal();return {ye:c.yearEnd,y:c.y,can:E.canNextYear()}})()")
        check(f'[{case}] 第二學年結束：可以進第三學年 ' + str(r), r == {'ye': True, 'y': 2, 'can': True})
        ev("window.__sent=[]")
        check(f'[{case}] 進入第 3 學年', ev("FP.E.nextYear()"))
        r = ev("""(()=>{const E=FP.E,S=E.state(),c=E.cal();return {y:c.y,m:c.m,n:c.doors.length,open:!!S.flags.y3_open,hist:!!(S.cal.hist&&S.cal.hist[2])}})()""")
        check(f'[{case}] 第三學年 1 月、3 道門、開學典禮旗標、第二學年名次另存 ' + str(r), r == {'y': 3, 'm': 1, 'n': 3, 'open': True, 'hist': True})
        log = ev("FP.E.state().log.slice(-8).map(l=>l.t||l.text||l).join('|')")
        check(f'[{case}] 紀錄有開學典禮、配給', '開學典禮' in log and '最高的榮譽' in log)
        sent = ev("(()=>{FP.Bridge.send({});return window.__sent[window.__sent.length-1]||''})()")
        check(f'[{case}] 送 AI：開學典禮劇情、大事件字數、不要說破', '第三學年開學典禮' in sent and '1500–1900' in sent and '不要說破' in sent)
        check(f'[{case}] 祁朔有沒有坐主角旁邊照旗標', ('祁朔坐在主角旁邊' in sent) == (case == 'stay'))
        check(f'[{case}] done 有開學典禮與白若蘅畢業', '最高的榮譽' in sent and '白若蘅畢業了' in sent)
        check(f'[{case}] 時間寫第 3 學年 1 月', '第 3 學年 1 月' in sent)
        # NPC
        r = ev("""(()=>{const E=FP.E;const fd=id=>{for(const s of ['camp'].concat(FP.DATA.ACADEMY_SCENES)){E.goScene(s);const n=E.npcs().find(n=>n.id===id);if(n)return Object.assign({sc:E.state().lv.campId},n)}};
          const m=fd('muxingli'),q=fd('qishuo'),w=fd('wenhe'),b=fd('bairuoheng'),qy=fd('qinyu');
          return {m:m&&[m.sc,m.x,m.y,m.title,m.svc.join(),E.npcLine(m)],q:q&&[q.title,E.npcLine(q)],w:w&&w.title,b:!!b,qy:!!qy}})()""")
        check(f'[{case}] 穆星禮是學生會長、站在中庭公告板旁、有公告服務 ' + str(r['m']),
              r['m'] and r['m'][0] == 'academy' and r['m'][1:3] == [6, 6] and '學生會長' in r['m'][3] and 'board' in r['m'][4])
        check(f'[{case}] 溫禾三年級；白若蘅、秦嶼不在', r['w'] and '三年級' in r['w'] and not r['b'] and not r['qy'])
        if case == 'stay':
            check(f'[{case}] 祁朔三年級、盟友台詞 ' + str(r['q']), r['q'] and '三年級' in r['q'][0])
        else:
            check(f'[{case}] 祁朔不在', not r['q'])
        r = ev("""(()=>{const E=FP.E;E.goScene('ac_hatch');const f=E.npcs().find(n=>n.id==='freshman');return f?{t:f.title,l:E.npcLine(f)}:null})()""")
        check(f'[{case}] 新生升二年級、台詞換第三學年 ' + str(r), r and '二年級' in r['t'] and '{sen}' not in r['l'])
        r = ev("""(()=>{const E=FP.E,S=E.state();S.cal.done=true;E._placeNpcs();E.goScene('camp');const m=E.npcs().find(n=>n.id==='muxingli');const o=m&&[m.x,m.y,E.npcLine(m)];S.cal.done=false;E._placeNpcs();return o})()""")
        check(f'[{case}] 晚上穆星禮在中庭巡夜 ' + str(r), r and r[:2] == [13, 4])
        # 公告板
        ev("(()=>{const E=FP.E,S=E.state();E.goScene('camp');const n=E.npcs().find(n=>n.id==='muxingli');S.p.x=n.x+1;S.p.y=n.y})()")
        pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(600)
        txt = ev("document.querySelector('#townModal') ? document.querySelector('#townModal').innerText : ''")
        check(f'[{case}] 找穆星禮打得開排名公告板', '排名' in txt or '公告' in txt)
        pg.keyboard.press('Escape')
        # 存讀檔、試煉月、學年結束
        r = ev("(()=>{const E=FP.E;E.load(E.serialize());const c=E.cal();return {y:c.y,m:c.m,open:!!E.state().flags.y3_open}})()")
        check(f'[{case}] 存讀檔後還在第三學年 ' + str(r), r == {'y': 3, 'm': 1, 'open': True})
        r = ev("""(()=>{const E=FP.E,S=E.state();E.goScene('ac_dorm');S.cal.m=3;S.cal.done=true;E.endMonth();const t4=E.cal().doors[0];
          S.cal.m=12;S.cal.done=true;E.endMonth();return {t4:t4.trial&&t4.kind,ye:E.cal().yearEnd,y:E.cal().y,can:E.canNextYear()}})()""")
        check(f'[{case}] 第三學年第 4 月是系世界試煉；學年結束後到此為止 ' + str(r), r == {'t4': 'branch', 'ye': True, 'y': 3, 'can': False})
        ctx.close()
    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
