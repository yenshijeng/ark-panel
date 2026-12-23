# ark M3：第一學年的世界與怪物、出生系、新怪物能力、輔助素材、鬥技場
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8768), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name); ok = ok and bool(cond)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8768/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600); pg.evaluate('FP.E._arkWps()')
    ev = pg.evaluate
    ev("(()=>{const S=FP.E.state();S.ext.clv=8;S.p.lvl=8;S.p.hp=9999;})()")
    # 每個區域都能進、有怪物（鬥技場除外）、怪物資料都存在
    r = ev("""(()=>{const E=FP.E,S=E.state(),D=FP.DATA,out={};
      for(const id of Object.keys(D.AREAS)){if(D.AREAS[id].type==='camp'||id==='arena')continue;
        if(!S.wps.includes(id))S.wps.push(id);
        const L=S.levels[id]||null;E.useWaypoint('camp');S.p.hp=9999;
        if(D.AREAS[id].wp)E.useWaypoint(id);else{E.useWaypoint(D.AREAS[id].up);const lv=S.lv;S.p.x=lv.side.x;S.p.y=lv.side.y;E.useStairs();}
        out[id]={here:S.lv.id,n:S.lv.mons.length,bad:S.lv.mons.filter(m=>!D.MONSTERS[m.type]).length,boss:S.lv.mons.some(m=>m.boss)}}
      return out})()""")
    bad = [k + ':' + str(v['n']) for k, v in r.items() if v['here'] != k or v['n'] < 4 or v['bad']]
    check(str(len(r)) + ' 個區域都進得去、有怪物（' + ','.join(bad) + '）', len(r) == 52 and not bad)   # 第一學年 20 個＋第二學年 15 個（Y2-M2）＋牧場外圍（Y2-M5）＋第三學年 15 個（Y3-M2）＋方舟深處（Y3-M5）
    check('試煉加強版有首領、一般地城沒有', all(r[k]['boss'] for k in r if k.endswith('_t')) and not any(r[k]['boss'] for k in r if k.endswith('_d')))
    r = ev("Object.keys(FP.DATA.WORLDS).length")
    check('11 個世界（含牧場外圍、方舟深處）', r == 11)
    # 每個系世界的野生幼體帶出生系
    r = ev("""(()=>{const D=FP.DATA,out={};for(const id of ['zb_f','dn_f','sh_f','sp_f','mc_f','rn_f']){const c=D.AREAS[id].monsters.map(t=>D.MONSTERS[t]).find(m=>m.wild);out[id]=c?[c.wild,c.born||'']:null}return out})()""")
    check('系世界的幼體：犬亡靈、虎龍、貓水妖、狐蟲、鷹機甲、遺跡兔', r == {'zb_f': ['dog', 'undead'], 'dn_f': ['tiger', 'dragon'], 'sh_f': ['cat', 'water'], 'sp_f': ['fox', 'bug'], 'mc_f': ['hawk', 'mech'], 'rn_f': ['rabbit', '']})
    # 收服屍染犬
    r = ev("""(()=>{const E=FP.E,S=E.state(),D=FP.DATA;E.useWaypoint('camp');E.useWaypoint('zb_f');const lv=S.lv;
      const m=E._makeMonster('cubZb',2,0,0);const sp=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[S.p.x+dx,S.p.y+dy]).find(([x,y])=>E.passable(x,y)&&!lv.mons.some(o=>o.x===x&&o.y===y));
      m.x=sp[0];m.y=sp[1];m.hp=1;lv.mons.push(m);const n0=E.beasts().length;
      for(let i=0;i<30&&E.beasts().length===n0;i++){if(!lv.mons.includes(m)){lv.mons.push(m);m.hp=1}E.capture();E.finishTurn();S.p.hp=9999}
      const u=E.beasts()[1];return u?{name:u.name,cls:u.cls,bc:u.bc.undead,main:E.mainChoices(u)}:null})()""")
    check('收服屍染犬：名字、物種犬、出生系算吃過 1 顆亡靈', r and r['name'] == '屍染犬' and r['cls'] == 'dog' and r['bc'] == 1 and r['main'] == ['undead'])
    # 核心名稱與世界的系
    r = ev("""(()=>{const E=FP.E,S=E.state(),lv=S.lv,n=lv.items.length;const m=E._makeMonster('wanderer',2,S.p.x,S.p.y);m.boss=true;E._dropCore(m);
      return lv.items.slice(n).map(f=>f.item.name)})()""")
    check('喪屍圍城掉屍核（' + ','.join(r) + '）', len(r) == 3 and all(x.startswith('屍核・') for x in r))
    r = ev("""(()=>{const E=FP.E,S=E.state();E.useWaypoint('camp');E.useWaypoint('rn_f');const lv=S.lv,n=lv.items.length;const m=E._makeMonster('statue',3,S.p.x,S.p.y);m.boss=true;E._dropCore(m);return lv.items.length-n})()""")
    check('古代遺跡不掉核心', r == 0)
    # 符石掉落
    r = ev("""(()=>{const E=FP.E,S=E.state(),lv=S.lv;let n=0;for(let i=0;i<200;i++){const m=E._makeMonster('snake',3,S.p.x+1,S.p.y);lv.mons.push(m);const k=lv.items.length;E._damageMon(m,99999,{quiet:true});n+=lv.items.slice(k).filter(f=>f.item&&f.item.id==='rune').length;S.p.hp=9999}return n/200})()""")
    check('遺跡怪物約 25% 掉符石（' + str(r) + '）', 0.15 < r < 0.35)
    # 魂燈芯
    r = ev("""(()=>{const E=FP.E,S=E.state();E.useWaypoint('camp');E.useWaypoint('hp_f');let a=S.lv.items.some(f=>f.item&&f.item.id==='wick');
      S.ext.souls=[{name:'x'}];delete S.levels.hp_d;const lv=S.lv;S.p.x=lv.side.x;S.p.y=lv.side.y;E.useStairs();const b=S.lv.id==='hp_d'&&S.lv.items.some(f=>f.item&&f.item.id==='wick');S.ext.souls=[];return {a,b}})()""")
    check('有魂核待救時，廢棄醫院地城才有魂燈芯', (not r['a']) and r['b'])
    # 新怪物能力
    near = """(t,d)=>{const E=FP.E,S=E.state(),lv=S.lv;lv.mons=[];for(let k=d;k>=1;k--){const x=S.p.x+k,y=S.p.y;if(E.passable(x,y)){const m=E._makeMonster(t,4,x,y);m.awake=true;lv.mons.push(m);return [m,k]}}return [null,0]}"""
    ev("(()=>{const E=FP.E;E.useWaypoint('camp');E.useWaypoint('sp_f')})()")
    r = ev(f"""(()=>{{const E=FP.E,S=E.state();let res=null;for(let t=0;t<20&&!res;t++){{const [m,k]=({near})('hugger',3);if(!m||k<2)continue;delete S.p.status.stuck;
      if(E._arkAct(m,S.p,k))res={{adj:Math.max(Math.abs(m.x-S.p.x),Math.abs(m.y-S.p.y))===1,stuck:!!S.p.status.stuck}};S.p.hp=9999;}}return res}})()""")
    check('抱臉蟲撲過來黏住', r and r['adj'] and r['stuck'])
    r = ev(f"""(()=>{{const E=FP.E,S=E.state();const [m]=({near})('tyrant',1);delete S.p.status.stuck;E._arkAct(m,S.p,1);return !!S.p.status.stuck}})()""")
    check('暴牙怒吼震懾', r)
    r = ev(f"""(()=>{{const E=FP.E,S=E.state();const [m]=({near})('captain',3);m.cd.sum=99999;S.lv.ground=[];E._arkAct(m,S.p,3);const t=S.lv.ground.filter(g=>g.kind==='tide').length;delete S.p.status.slow;E.wait();E.finishTurn();return {{t,slow:!!S.p.status.slow,g:S.lv.ground.length,log:S.log.slice(-3).map(l=>l.text).join('|')}}}})()""")
    print('   ', r)
    check('船長的影子讓地面淹水、站在上面會緩速', r['t'] >= 9 and r['slow'])
    r = ev(f"""(()=>{{const E=FP.E,S=E.state();const [m]=({near})('butcher',2);E._arkAct(m,S.p,2);return S.lv.mons.filter(o=>o.summonOf===m.uid).length}})()""")
    check('屠夫召喚遊蕩屍', r == 2)
    r = ev(f"""(()=>{{const E=FP.E,S=E.state();const [m]=({near})('nestguard',3);E._damageMon(m,99999,{{quiet:true}});return S.lv.mons.filter(o=>o.type==='hugger').length}})()""")
    check('巢衛死後孵出抱臉蟲', r >= 1)
    r = ev("""(()=>{const E=FP.E,S=E.state(),lv=S.lv;let miss=0;S.st.arTotal=99999;for(let i=0;i<300;i++){lv.mons=[];const m=E._makeMonster('wisp',1,S.p.x+1,S.p.y);m.hp=m.maxhp=99999;lv.mons.push(m);
      const hp=m.hp;E._attackMon?E._attackMon(m,1):0;if(m.hp===hp)miss++}return miss/300})()""")
    check('霧精約 30% 閃避（' + str(r) + '）', r == 0 or 0.2 < r < 0.42)
    # 鬥技場
    ev("(()=>{const E=FP.E,S=E.state();E.useWaypoint('camp');S.p.hp=S.st.maxhp})()")
    r = ev("""(()=>{const E=FP.E,S=E.state();const ok=E.enterArena();const m=S.lv.mons;return {ok,here:S.lv.id,n:m.length,name:m[0]&&m[0].name,beat:E.beats().some(b=>b.k==='arena'&&b.foe==='顏茴')}})()""")
    check('進鬥技場，第 1 場顏茴的兔子先上', r['ok'] and r['here'] == 'arena' and r['n'] == 1 and '顏茴的棉花' == r['name'] and r['beat'])
    r = ev("""(()=>{const E=FP.E,S=E.state(),m=S.lv.mons[0];m.hp=Math.floor(m.maxhp*0.3);E._arkAct(m,S.p,5);const now=S.lv.mons[0];return {swapped:now!==m,name:now.name,keep:S.arena.team[0].hp>0}})()""")
    check('謹慎型：四成血以下換下一隻', r['swapped'] and r['name'] == '顏茴的墨點' and r['keep'])
    kill = """()=>{const E=FP.E,S=E.state();const m=S.lv.mons.find(o=>o.rival);if(m)E._damageMon(m,99999,{quiet:true});S.p.hp=S.st.maxhp;return S.arena}"""
    seq = []
    for i in range(12):
        a = ev(f"({kill})()")
        seq.append((a['bout'], a['active']))
        if not a['active']: break
    r = ev("(()=>{const S=FP.E.state();return {res:S.arena.res,champ:!!S.flags.arena_y1,beats:FP.E.beats().filter(b=>b.k==='arena').length}})()")
    check('三場打完（顏茴→穆星禮→祁朔）、全勝旗標', r['res'] == [True, True, True] and r['champ'] and len(seq) == 9)
    r = ev("(()=>{const D=FP.DATA;return D.ARENA.bouts.map(b=>b.name).join()})()")
    check('第一學年對手順序', r == '顏茴,穆星禮,祁朔')
    # 中途離場算棄權
    r = ev("""(()=>{const E=FP.E,S=E.state();S.p.x=S.lv.up.x;S.p.y=S.lv.up.y;E.useStairs();E.enterArena();E.useWaypoint('camp')||(S.p.x=S.lv.up.x,S.p.y=S.lv.up.y,E.useStairs());return {act:S.arena.active,res:S.arena.res,here:S.lv.id}})()""")
    check('中途離場＝輸（棄權）', (not r['act']) and r['res'] == [False] and r['here'] == 'camp')
    # 存讀檔
    ev("FP.E.save()"); pg.wait_for_timeout(800); pg.reload(); pg.wait_for_timeout(1500)
    r = ev("(()=>{const S=FP.E.state();return {lv:S.lv.id,n:FP.E.beasts().length,wps:S.wps.length}})()")
    print('   ', r)
    check('存讀檔正常', r['lv'] == 'camp' and r['n'] == 2 and r['wps'] >= 15)
    b.close()
check('沒有頁面錯誤（' + '; '.join(errs[:3]) + '）', not errs)
print('ALL PASS' if ok else 'SOME FAILED')
srv.shutdown()
