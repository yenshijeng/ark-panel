# ark M7：第二學期事件的邊界情況（先離開、沒選就走、晚一點才遇到、試煉全滅、讀檔、沒有核心）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8785), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
KEY = {(1, 0): 'ArrowRight', (-1, 0): 'ArrowLeft', (0, 1): 'ArrowDown', (0, -1): 'ArrowUp'}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8785/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(1).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.Bridge.on=true;window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
    modal = lambda: ev("!document.querySelector('#eventModal').classList.contains('hidden')")
    def step_on():
        d = ev("""(()=>{const S=FP.E.state(),e=S.lv.event;S.lv.mons=S.lv.mons.filter(m=>Math.abs(m.x-e.x)+Math.abs(m.y-e.y)>4);
          for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=e.x+dx,y=e.y+dy;if(S.lv.map[x+y*S.lv.w]===FP.DATA.TILE.FLOOR){S.p.x=x;S.p.y=y;return [-dx,-dy];}}})()""")
        pg.keyboard.press(KEY[tuple(d)]); pg.wait_for_timeout(700)
        return d
    go = lambda m, w: ev(f"(()=>{{const E=FP.E,S=E.state();if(!E.inCamp()){{S.wps.push('camp');E.useWaypoint('camp');}}E.goScene('camp');S.cal.m={m};S.cal.done=false;S.cal.doors=['{w}'];E.enterDoor('{w}');return S.lv.event&&S.lv.event.id}})()")

    # 1. 第 5 月進迷霧森林（輔助世界）沒有祁朔；第 6 月進喪屍圍城才遇到
    check('第 5 月迷霧森林：沒有祁朔', go(5, 'mist') is None)
    check('第 6 月喪屍圍城：遇到祁朔', go(6, 'zb') == 'qs_core')

    # 2. 先離開：關掉視窗，事件還在；離開再踩回來又跳出
    d = step_on(); check('踩上去跳出抉擇', modal())
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check('按 Esc（先離開）：視窗關掉、事件還在', not modal() and ev("(()=>{const e=FP.E.state().lv.event;return !e.used&&!FP.E.state().flags.qs_done})()"))
    back = {(1, 0): 'ArrowLeft', (-1, 0): 'ArrowRight', (0, 1): 'ArrowUp', (0, -1): 'ArrowDown'}
    pg.keyboard.press(back[tuple(d)]); pg.wait_for_timeout(500); pg.keyboard.press(KEY[tuple(d)]); pg.wait_for_timeout(700)
    check('走開再踩回來，又跳出抉擇', modal())
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)

    # 3. 存讀檔：事件點還在原處
    r = ev("(()=>{const E=FP.E,e0=JSON.stringify(E.state().lv.event);E.load(E.serialize());return [e0,JSON.stringify(E.state().lv.event)]})()")
    check('存讀檔後事件點還在原處', r[0] == r[1] and 'qs_core' in r[1])

    # 4. 沒選就離開這個世界：第 7 月再進系世界還會遇到；選完就不會再出現
    check('沒選就回學院，第 7 月進深海郵輪又遇到', go(7, 'sh') == 'qs_core')
    step_on(); pg.locator('#eventOpts .ev-opt').nth(0).click(); pg.wait_for_timeout(400)
    check('讓給他：沒拿到核心、記下旗標', ev("(()=>{const S=FP.E.state();return !!S.flags.qs_yield&&!!S.flags.qs_done})()"))
    check('讓給他也會立刻送給 AI', '讓給他' in (ev("window.__sent[window.__sent.length-1]") or ''))
    check('之後第 5～7 月都不會再遇到', go(5, 'dn') is None and go(7, 'mc') is None)

    # 5. 第 8 月試煉全滅：小雪的事一樣會發生
    r = ev("""(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');S.p.bag=S.p.bag.filter(b=>!/^core_/.test(b.id));
      S.cal.m=8;S.cal.done=true;S.trip={w:'zb',trial:true,m:8,t0:S.turn,kills:0,caps:0,faints:3,boss:false,cores0:{},won:0,failed:true};E.goScene('ac_dorm');E.goScene('camp');
      return {pend:!!S.flags.wh_pending,ev:S.lv.event&&S.lv.event.id}})()""")
    check('試煉全滅回來，小雪的事件一樣出現 ' + str(r), r == {'pend': True, 'ev': 'wh_hurt'})

    # 6. 身上沒有核心：只剩「沒辦法給」，選了不扣東西、小雪死去、溫禾疏遠
    ev("(()=>{const S=FP.E.state();S.p.x=4;S.p.y=7})()"); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(700)
    opts = ev("[...document.querySelectorAll('#eventOpts .ev-opt')].map(b=>b.innerText.split('\\n')[0])")
    check('沒有核心：只剩「沒辦法給」 ' + str(opts), opts == ['沒辦法給'])
    bag0 = ev("FP.E.state().p.bag.length")
    pg.locator('#eventOpts .ev-opt').nth(0).click(); pg.wait_for_timeout(400)
    bag1 = ev("FP.E.state().p.bag.length")
    r = ev("""(()=>{const E=FP.E,S=E.state();E.goScene('ac_dorm');const ok=E.endMonth();let line=null;for(const s of FP.DATA.ACADEMY_SCENES){E.goScene(s==='academy'?'camp':s);const n=E.npcs().find(x=>x.id==='wenhe');if(n){line=E.npcLine(n);break}}
      return {lost:!!S.flags.wh_lost,gift:!!S.flags.wh_gift,ok,m:S.cal.m,line,bag:S.p.bag.length,done:E.snapshot().done}})()""")
    check('沒辦法給：沒扣東西、可以結束這個月、沒有謝禮 ' + str((bag1 - bag0, r['ok'], r['m'], r['gift'])), r['lost'] and bag1 == bag0 and r['ok'] and r['m'] == 9 and not r['gift'])
    check('溫禾的台詞變冷淡 ' + str(r['line']), r['line'] in ev("FP.DATA.WENHE_AFTER.wh_lost"))
    check('done：讓給祁朔、小雪死去 ' + str(r['done']), any('讓給了祁朔' in x for x in r['done']) and any('小雪死去' in x for x in r['done']))
    # 7. 鬥技場的名次：三戰全勝一定第 1；打贏過的對手不會排在前面
    r = ev("""(()=>{const E=FP.E,S=E.state(),best=[],two=[];for(let i=0;i<100;i++){S.cal.ranks=[];S.arena={bout:3,res:[true,true,true],team:[],active:false};
      E._trialScore({w:'arena',trial:true,m:12,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0});best.push(E.ranks()[0].rank);
      S.cal.ranks=[];S.arena={bout:3,res:[true,true,false],team:[],active:false};E._trialScore({w:'arena',trial:true,m:12,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0});
      const top=E.ranks()[0].top,me=top.findIndex(x=>x.me);two.push(top.slice(0,me<0?10:me).some(x=>x.name==='顏茴'||x.name==='穆星禮'));}
      return {best:Math.max(...best),beaten:two.some(Boolean)}})()""")
    check('鬥技場三戰全勝一定第 1 名；打贏的顏茴、穆星禮不會排在前面 ' + str(r), r == {'best': 1, 'beaten': False})
    t = ev("FP.Bridge.beatLine({k:'dorm',name:'小鷹',sp:'鷹',form:'人形',aff:'信任'})")
    check('化形後陪睡的劇情不寫「獸形不會說話」 ' + t[-30:], '獸形不會說話' not in t and '會說話' in t)
    b.close()
srv.shutdown()
check('沒有錯誤 ' + str(errs[:3]), not errs)
print('ALL PASS' if ok else 'SOME FAILED')
