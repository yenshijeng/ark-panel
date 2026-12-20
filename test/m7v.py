# ark M7：第二學期的兩個劇情事件（祁朔搶核心、小雪受重傷）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8782), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8782/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    cores = "(()=>FP.E.state().p.bag.filter(b=>b.kind==='mat'&&/^core_/.test(b.id)).reduce((n,b)=>n+b.n,0))()"

    # 1. 第 4 月、輔助世界：不會出現祁朔
    r = ev("""(()=>{const E=FP.E,S=E.state();S.cal.m=4;S.cal.done=false;S.cal.doors=['zb'];E.enterDoor('zb');const a=!!(S.lv.event&&S.lv.event.id==='qs_core');
      S.wps.push('camp');E.useWaypoint('camp');S.cal.m=5;S.cal.done=false;S.cal.doors=['mist'];E.enterDoor('mist');const b=!!(S.lv.event&&S.lv.event.id==='qs_core');
      E.state().wps.push('camp');E.useWaypoint('camp');return {a,b}})()""")
    check('第 4 月的系世界、第 5 月的迷霧森林都不會遇到祁朔', r == {'a': False, 'b': False})

    # 2. 第 5 月進系世界：入口那層有祁朔，走得到
    r = ev("""(()=>{const E=FP.E,S=E.state();S.cal.m=5;S.cal.done=false;S.cal.doors=['dn'];E.enterDoor('dn');const lv=S.lv,e=lv.event;
      if(!e)return {has:false};const i=e.x+e.y*lv.w;return {has:e.id==='qs_core',br:e.br,dist:lv.dist[i],floor:lv.map[i]===FP.DATA.TILE.FLOOR,area:lv.id}})()""")
    check('第 5 月恐龍島入口層有祁朔，放在地板上、走得到 ' + str(r), r.get('has') and r['br'] == 'dragon' and r['floor'] and 0 < r['dist'] < 1e6 and r['area'] == 'dn_f')

    # 3. 踩上去跳出抉擇（畫面），選「硬搶回來」
    ev("FP.Bridge.on=true")
    r = ev("""(()=>{const E=FP.E,S=E.state(),e=S.lv.event;S.lv.mons=S.lv.mons.filter(m=>Math.abs(m.x-e.x)+Math.abs(m.y-e.y)>3);
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=e.x+dx,y=e.y+dy;if(S.lv.map[x+y*S.lv.w]===FP.DATA.TILE.FLOOR){S.p.x=x;S.p.y=y;return [-dx,-dy];}}})()""")
    key = {(1, 0): 'ArrowRight', (-1, 0): 'ArrowLeft', (0, 1): 'ArrowDown', (0, -1): 'ArrowUp'}[tuple(r)]
    pg.keyboard.press(key); pg.wait_for_timeout(400)
    m = ev("({open:!document.querySelector('#eventModal').classList.contains('hidden'),t:document.querySelector('#eventTitle').textContent,n:document.querySelectorAll('#eventOpts .ev-opt').length})")
    check('踩上去跳出「祁朔的虎」三個選項 ' + str(m), m['open'] and '祁朔' in m['t'] and m['n'] == 3)
    c0 = ev(cores); rg0 = ev("FP.E.state().p.rage.v")
    ev("FP.E.clearBeats();window.__sent=[];FP.Bridge.send=o=>{window.__sent.push(FP.Bridge.compose(o||{}).text);FP.E.clearBeats();return true}")
    pg.locator('#eventOpts .ev-opt').nth(1).click(); pg.wait_for_timeout(300)
    r = ev("""(()=>{const E=FP.E,S=E.state(),bt=E.beats().find(x=>x.k==='event');return {grab:!!S.flags.qs_grab,done:!!S.flags.qs_done,rage:S.p.rage.v,
      core:S.p.bag.filter(b=>b.id==='core_dragon_1').reduce((n,b)=>n+b.n,0),line:(window.__sent[window.__sent.length-1]||'').split('\\n\\n').pop(),text:window.__sent[window.__sent.length-1]||'',n:window.__sent.length,snapDone:(E.snapshot().done||[])}})()""")
    check('硬搶：拿到 2 顆龍系核心、狂化 +15、記下旗標 ' + str((ev(cores) - c0, r['rage'] - rg0)), r['grab'] and r['done'] and ev(cores) - c0 == 2 and r['core'] >= 2 and r['rage'] - rg0 == 15)
    check('選完立刻送給 AI：抉擇、情況、選了什麼、結果，按大事件的字數 ' + r['line'][:50], r['n'] >= 1 and '【抉擇】抉擇　祁朔的虎' in r['text'] and '烈' in r['text'] and '硬搶回來' in r['text'] and '眼神有點發紅' in r['text'].split('\\n\\n')[-1] and '+15' not in r['text'].split('\\n\\n')[-1] and '"see"' not in r['text'] and '1500–1900' in r['text'])
    check('狀態的 done 記得硬搶 ' + str(r['snapDone']), any('硬搶' in x for x in r['snapDone']))
    ev("(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');S.cal.m=6;S.cal.done=false;S.cal.doors=['zb'];E.enterDoor('zb')})()")
    check('第 6 月不會再遇到第二次', ev("!(FP.E.state().lv.event&&FP.E.state().lv.event.id==='qs_core')"))

    # 4. 第 8 月試煉結束：溫禾在中庭等；沒處理不能結束這個月
    r = ev("""(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');S.p.bag=S.p.bag.filter(b=>!/^core_/.test(b.id));
      S.cal.m=8;S.cal.done=true;S.trip={w:'zb',trial:true,m:8,t0:S.turn,kills:0,caps:0,faints:0,boss:false,cores0:{},won:0};E.goScene('ac_dorm');E.goScene('camp');
      const e=S.lv.event;const blocked=(E.goScene('ac_dorm'),E.endMonth());E.goScene('camp');return {pend:!!S.flags.wh_pending,ev:e&&e.id,x:e&&e.x,y:e&&e.y,blocked,m:S.cal.m}})()""")
    check('第 8 月試煉後：中庭出現小雪事件，結束這個月被擋下 ' + str(r), r['pend'] and r['ev'] == 'wh_hurt' and r['blocked'] is False and r['m'] == 8)
    r = ev("""(()=>{const E=FP.E,S=E.state();S.p.x=5;S.p.y=7;const a=E.eventOptions('wh_hurt').map(o=>o.o.t);
      for(let i=0;i<4;i++)S.p.bag.push({uid:9000+i,kind:'mat',id:'core_undead_1',n:1,name:'x',ch:'x'});const b=E.eventOptions('wh_hurt').map(o=>o.o.t);return {a,b}})()""")
    check('沒核心只能「沒辦法給」；有 4 顆三個都能選 ' + str(r), r['a'] == ['沒辦法給'] and len(r['b']) == 3)
    j = ev("FP.E.serialize()"); ev(f"FP.E.load({repr(j)})")
    check('存讀檔後事件還在', ev("(()=>{const e=FP.E.state().lv.event;return !!(e&&e.id==='wh_hurt'&&!e.used)})()"))
    r = ev("""(()=>{const E=FP.E,S=E.state();S.p.x=5;S.p.y=7;const c0=S.p.bag.filter(b=>/^core_/.test(b.id)).reduce((n,b)=>n+b.n,0);E.clearBeats();E.chooseEvent(0);
      const c1=S.p.bag.filter(b=>/^core_/.test(b.id)).reduce((n,b)=>n+b.n,0);const ln=FP.Bridge.beatLine(E.beats().find(x=>x.k==='event'));
      E.goScene('ac_dorm');E.goScene('camp');const left=!!(S.lv.event&&S.lv.event.id==='wh_hurt');E.goScene('ac_dorm');const ok2=E.endMonth();
      const charm=S.p.bag.filter(b=>b.id==='charm1').reduce((n,b)=>n+b.n,0);return {paid:c0-c1,saved:!!S.flags.wh_saved,left,ok2,m:S.cal.m,charm,done:E.snapshot().done,ln}})()""")
    check('給 3 顆：核心 −3、小雪救活、事件消失 ' + str((r['paid'], r['saved'], r['left'])), r['paid'] == 3 and r['saved'] and not r['left'])
    check('可以結束這個月了，溫禾送契約符・初 ' + str((r['ok2'], r['m'], r['charm'])), r['ok2'] and r['m'] == 9 and r['charm'] == 1)
    check('done 記得救了小雪、收到謝禮 ' + str(r['done']), any('救活' in x for x in r['done']) and any('契約符' in x for x in r['done']))
    check('給 AI 的抉擇行寫出小雪的情況與結果 ' + r['ln'][:40], '小雪' in r['ln'] and '給她 3 顆核心' in r['ln'] and '撐過了這一晚' in r['ln'] and '。。' not in r['ln'])
    r = ev("""(()=>{const E=FP.E,S=E.state(),out={};for(const k of ['wh_saved','wh_partial','wh_lost']){S.flags.wh_saved=S.flags.wh_partial=S.flags.wh_lost=false;S.flags[k]=true;
      for(const night of [false,true]){S.cal.done=night;for(const sid of FP.DATA.ACADEMY_SCENES){E.goScene(sid==='academy'?'camp':sid);const n=E.npcs().find(x=>x.id==='wenhe');if(n)out[k+(night?'夜':'日')]=E.npcLine(n);}}}
      S.flags.wh_partial=S.flags.wh_lost=false;S.flags.wh_saved=true;return out})()""")
    W = ev("FP.DATA.WENHE_AFTER")
    check('小雪的事之後溫禾的台詞跟著選擇變 ' + str(r), all(r[k + t] in W[k] for k in W for t in '日夜'))
    # DS 偶爾吐壞的標籤，劇情頁會清掉
    g = ev("""FP.Bridge.unGarble([{blocks:[{k:'d',t:'【夏hc-d">【夏槿】「喏。」'},{k:'d',t:'【穆星-d">【穆星禮】「……」'},{k:'p',t:'他用 hc-d 這個詞'}]}])[0].blocks.map(b=>b.t)""")
    check('劇情頁清掉吐壞的標籤 ' + str(g), g == ['【夏槿】「喏。」', '【穆星禮】「……」', '他用 hc-d 這個詞'])
    b.close()
srv.shutdown()
check('沒有錯誤 ' + str(errs[:3]), not errs)
print('ALL PASS' if ok else 'SOME FAILED')
