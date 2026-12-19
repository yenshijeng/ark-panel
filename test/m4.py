# ark M4：學院（月曆、探索之門、試煉評分與排名、配給、宿舍、工坊、收購、圖鑑、魂核、學年結束）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8771), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name); ok = ok and bool(cond)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8771/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(3).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    give = "(id,n)=>{const S=FP.E.state();const o=S.p.bag.find(b=>b.kind==='mat'&&b.id===id);if(o)o.n+=n;else S.p.bag.push({uid:9e5+Math.random(),kind:'mat',id,n,name:FP.DATA.MATS[id].name,ch:FP.DATA.MATS[id].ch})}"
    home = "()=>{const E=FP.E,S=E.state();if(S.lv.area.type!=='camp'){S.p.hp=S.st.maxhp;E.useWaypoint('camp')}}"
    r = ev("(()=>{const E=FP.E,S=E.state(),c=E.cal();return {m:c.m,doors:c.doors.map(d=>d.id),wps:S.wps,npcs:E.npcs().map(n=>n.id).length,area:S.lv.area.name}})()")
    check('開學：第 1 月只開迷霧森林、傳送點只有學院、中庭 2 位 NPC', r['m'] == 1 and r['doors'] == ['mist'] and r['wps'] == ['camp'] and r['npcs'] == 2 and r['area'] == '學院中庭')
    # 踩傳送點 → 探索之門頁
    ev("(()=>{const S=FP.E.state();S.wpOpen=true;})()"); pg.keyboard.press('Space'); pg.wait_for_timeout(300)
    check('學院的傳送點打開探索之門', '探索之門' in pg.inner_text('#townTitle') and '迷霧森林' in pg.inner_text('#townBody'))
    ev("(()=>{document.getElementById('townModal').classList.add('hidden')})()")
    r = ev("(()=>{const E=FP.E,S=E.state();const a=E.enterDoor('mist');const here=S.lv.id;const trip=!!S.trip;return {a,here,trip}})()")
    check('推開迷霧森林的門', r['a'] and r['here'] == 'mist' and r['trip'])
    ev(f"({home})()")
    r = ev("(()=>{const E=FP.E,S=E.state();return {trip:S.trip,done:E.cal().done,again:E.enterDoor('mist')}})()")
    check('回學院＝這趟結束，這個月不能再進', r['trip'] is None and r['done'] and not r['again'])
    seen = []
    for m in (2, 3):
        ev("FP.E.endMonth()")
        seen.append(ev("FP.E.cal().doors.map(d=>d.id)"))
    allw = set(seen[0] + seen[1])
    check('第 2 月 2 道、第 3 月 3 道，第一學期 5 個系世界都出現', len(seen[0]) == 2 and len(seen[1]) == 3 and allw == {'zb', 'dn', 'sh', 'sp', 'mc'})
    # 先去一個系世界，收第 2 隻（讓試煉死亡測試有替補）
    ev("(()=>{const E=FP.E,S=E.state();S.roster.push(E.makeBeast('dog'));S.roster.push(E.makeBeast('cat'))})()")
    ev("FP.E.endMonth()")
    r = ev("(()=>{const c=FP.E.cal();return {m:c.m,trial:c.trial,doors:c.doors.map(d=>d.id)}})()")
    check('第 4 月是試煉（系世界加強版）', r['m'] == 4 and r['trial'] and len(r['doors']) == 1 and r['doors'][0] in ('zb', 'dn', 'sh', 'sp', 'mc'))
    w = r['doors'][0]
    r = ev(f"""(()=>{{const E=FP.E,S=E.state();E.enterDoor('{w}');return {{here:S.lv.id,boss:S.lv.mons.some(m=>m.boss)}}}})()""")
    check('試煉區域有首領', r['here'] == w + '_t' and r['boss'])
    # 試煉中倒下＝死亡（有替補時）
    r = ev("""(()=>{const E=FP.E,S=E.state();const fell=S.p;S.p.hp=0;S.dead=true;S.turnPending=true;E.finishTurn();
      return {souls:E.souls().length,n:E.beasts().length,alive:!S.dead,name:fell.name,in:E.beasts().includes(fell)}})()""")
    check('試煉中倒下：留下魂核、離開名冊', r['souls'] == 1 and r['n'] == 2 and r['alive'] and not r['in'])
    r = ev("""(()=>{const E=FP.E,S=E.state(),lv=S.lv;const m=lv.mons.find(m=>m.boss);E._damageMon(m,999999,{quiet:true});S.p.hp=S.st.maxhp;return S.trip.boss})()""")
    check('擊倒首領記在這趟', r)
    ev(f"({home})()")
    r = ev("(()=>{const R=FP.E.ranks();return R.length?R[0]:null})()")
    check('試煉評分、全年級排名（' + (str(r['score']) + ' 分 第 ' + str(r['rank']) + ' 名' if r else '無') + '）', r and r['of'] == 20 and r['score'] >= 300 and 1 <= r['rank'] <= 20 and len(r['top']) == 10)
    rank = r['rank']
    r = ev("(()=>{const E=FP.E,S=E.state();const n0=E.coreList().reduce((a,c)=>a+c.n,0);E.endMonth();const n1=E.coreList().reduce((a,c)=>a+c.n,0);return {m:E.cal().m,got:n1-n0,hp:E.cal().doors.some(d=>d.id==='hp')}})()")
    exp = 6 if rank <= 3 else 4 if rank <= 8 else 2 if rank <= 14 else 1
    check(f'第 2 學期開始：照排名發核心（第 {rank} 名 → {exp} 顆）；有魂核待救，門裡有廢棄醫院', r['m'] == 5 and r['got'] == exp and r['hp'])
    # 魂核：進一次世界扣一次；魂燈芯復活
    r = ev("(()=>{const E=FP.E;const L0=E.souls()[0].left;E.enterDoor('hp');return {d:L0-E.souls()[0].left,here:FP.E.state().lv.id}})()")
    check('進世界時魂核倒數 −1', r['d'] == 1 and r['here'] == 'hp_f')
    ev(f"({home})()")
    ev(f"({give})('wick',1)")
    r = ev("(()=>{const E=FP.E;const n0=E.beasts().length;const nm=E.souls()[0].u.name;const ok=E.reviveSoul(0);const u=E.beasts().find(b=>b.name===nm);return {ok,n:E.beasts().length-n0,lvl:u&&u.lvl,left:E.souls().length,wick:E.matCount('wick')}})()")
    check('魂燈芯復活：回到名冊、保留等級', r['ok'] and r['n'] == 1 and r['lvl'] >= 1 and r['left'] == 0 and r['wick'] == 0)
    # 重生
    r = ev("""(()=>{const E=FP.E,S=E.state(),u=E.beasts()[2];u.lvl=8;u.evo=1;u.main='bug';u.aff=60;S.roster=S.roster.filter(x=>x!==u);S.ext.souls.push({u,left:2});
      E.rebirthSoul(0);const v=E.beasts().find(b=>b.uid===u.uid);return {lvl:v.lvl,evo:v.evo,main:v.main,aff:v.aff}})()""")
    check('重生：退回幼體、主系清掉、好感一半', r == {'lvl': 1, 'evo': 0, 'main': None, 'aff': 30})
    # 狂化失控時倒下＝死亡（一般世界也算）
    r = ev("""(()=>{const E=FP.E,S=E.state();E.state().cal.done=false;E.enterDoor(E.cal().doors.find(d=>d.id!=='hp').id);const p=S.p;p.rage.v=70;const n0=E.souls().length;
      p.hp=0;S.dead=true;S.turnPending=true;E.finishTurn();p.rage.v=0;return E.souls().length-n0})()""")
    check('狂化失控時倒下：死亡', r == 1)
    # 全滅：核心掉一半；最後一隻不會死
    r = ev(f"""(()=>{{const E=FP.E,S=E.state();({give})('core_bug_1',10);
      for(let i=0;i<5;i++){{S.p.hp=0;S.dead=true;S.turnPending=true;E.finishTurn();if(S.dead)break}}
      const souls=E.souls().length;E.respawn();return {{souls,cores:E.matCount('core_bug_1'),camp:S.lv.area.type==='camp',n:E.beasts().length}}}})()""")
    print('   ', r)
    check('三隻都倒下：回學院、這趟的核心掉一半（10→5）', r['cores'] == 5 and r['camp'] and r['n'] >= 1)
    # 宿舍：陪伴每月一次
    r = ev("(()=>{const E=FP.E,u=E.beasts()[0],a=u.aff;const x=E.keep(u.uid),y=E.keep(u.uid);return {x,y,d:u.aff-a,beat:E.beats().some(b=>b.k==='dorm')}})()")
    check('宿舍陪伴：每隻每月一次、好感 +1、送劇情', r['x'] and not r['y'] and r['d'] == 1 and r['beat'])
    r = ev("(()=>{const E=FP.E,u=E.beasts()[0];return E.intimate(u.uid)})()")
    check('沒化形不能私下相處', not r)
    # 工坊
    ev(f"({give})('rune',7)")
    r = ev("(()=>{const E=FP.E;const a=E.craftCharm(3);const b=E.craftCharm(2);return {a,b,rune:E.matCount('rune'),c:E.matCount('charm2')}})()")
    print('   ', r)
    check('工坊：符石不夠做不了上，6 顆做中', (not r['a']) and r['b'] and r['rune'] == 1 and r['c'] == 1)
    # 收購
    r = ev("(()=>{const E=FP.E,S=E.state();while(E.beasts().length<2)S.roster.push(E.makeBeast('fox'));const u=E.beasts()[1],g=S.gold,n=E.beasts().length;const ok=E.sellBeast(u.uid);return {ok,g:S.gold-g,lvl:u.lvl,n:n-E.beasts().length}})()")
    check('賣給老鼬：解除契約、拿到金幣', r['ok'] and r['g'] == r['lvl'] * 20 and r['n'] == 1)
    # 個別指導每學期一次
    r = ev("(()=>{const E=FP.E;return [E.guide(),E.guide()]})()")
    check('個別指導每學期一次', r == [True, False])
    # 圖鑑
    r = ev("(()=>{const d=FP.E.dex();return {seen:d.seen,total:d.total,k:d.list.filter(x=>x.k>0).length}})()")
    check('圖鑑有登錄（看過 ' + str(r['seen']) + '／' + str(r['total']) + '）', r['seen'] >= 1 and r['total'] >= 39 and r['k'] >= 1)
    # 一路推到第 12 月：鬥技場
    for i in range(7): ev("FP.E.endMonth()")
    r = ev("(()=>{const c=FP.E.cal();return {m:c.m,doors:c.doors.map(d=>d.id)}})()")
    check('第 12 月試煉是鬥技場', r['m'] == 12 and r['doors'] == ['arena'])
    r = ev("(()=>{const E=FP.E,S=E.state();E.enterDoor('arena');const here=S.lv.id;for(let i=0;i<12&&S.arena.active;i++){const m=S.lv.mons.find(o=>o.rival);if(m)E._damageMon(m,999999,{quiet:true});S.p.hp=S.st.maxhp}return {here,res:S.arena.res}})()")
    check('鬥技場三連勝', r['here'] == 'arena' and r['res'] == [True, True, True])
    ev(f"({home})()")
    r = ev("(()=>{const R=FP.E.ranks();return R[R.length-1].score})()")
    check('鬥技場成績進排名', r >= 600)
    r = ev("(()=>{const E=FP.E,S=E.state();E.endMonth();return {end:E.cal().yearEnd,xia:E.npcs().some(n=>n.id==='xiajin'),door:E.enterDoor('mist'),beat:E.beats().some(b=>b.k==='yearEnd')}})()")
    check('學年結束：夏槿不見了、門不再開、送出畢業典禮劇情', r['end'] and not r['xia'] and not r['door'] and r['beat'])
    # 介面頁籤
    for tab, word in [('board', '公告板'), ('dorm', '宿舍'), ('hatch', '孵化廊'), ('codex', '圖鑑'), ('craft', '工坊'), ('broker', '老鼬'), ('class', '御獸學')]:
        ev(f"(()=>{{const S=FP.E.state();S.talk={{svc:['{tab}'],title:'x',line:''}};}})()"); pg.keyboard.press('Space'); pg.wait_for_timeout(150)
        t = pg.inner_text('#townBody'); ev("document.getElementById('townModal').classList.add('hidden')")
        check(f'頁籤「{tab}」', word in t)
    # 存讀檔
    ev("FP.E.save()"); pg.wait_for_timeout(800); pg.reload(); pg.wait_for_timeout(1500)
    r = ev("(()=>{const E=FP.E,S=E.state();return {m:E.cal().m,end:E.cal().yearEnd,ranks:E.ranks().length,dex:E.dex().seen}})()")
    print('   ', r)
    check('存讀檔保留月曆、排名、圖鑑', r['m'] == 12 and r['end'] and r['ranks'] == 2 and r['dex'] >= 1)
    b.close()
check('沒有頁面錯誤（' + '; '.join(errs[:3]) + '）', not errs)
print('ALL PASS' if ok else 'SOME FAILED')
srv.shutdown()
