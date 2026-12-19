# ark M2：物種技能、五系分支、核心餵食、進化（主系／副系／化形）、狂化、契約符、好感
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8767), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name); ok = ok and bool(cond)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8767/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(3).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600); pg.evaluate('FP.E._arkWps()')
    ev = pg.evaluate
    # 資料完整：每個技能都有說明、別名都指到存在的技能
    r = ev("""(()=>{const D=FP.DATA,bad=[];for(const t in D.TREES)for(const id of D.TREES[t].skills){const s=D.SKILLS[id];
      if(!s||!s.desc||!s.type||(!s.v&&s.type!=='passive'))bad.push(id);else{try{s.desc(1);s.v&&s.v(5)}catch(e){bad.push(id+':'+e)}}
      if(s&&s.as&&!D.SKILLS[s.as])bad.push(id+'→'+s.as)}return bad})()""")
    check('所有技能資料完整（' + str(r) + '）', r == [])
    r = ev("(()=>{const D=FP.DATA;return Object.keys(D.CLASSES).map(k=>D.TREES['sp_'+k].skills.length).join()+'|'+D.BRANCH_IDS.map(b=>D.TREES[D.BRANCHES[b].tree].skills.length).join()})()")
    check('6 物種各 2 招、5 系各 5 招', r == '2,2,2,2,2,2|5,5,5,5,5')
    r = ev("FP.E.skillTrees()")
    check('幼體只看得到物種天賦', r == ['sp_tiger'])
    r = ev("(()=>{const E=FP.E;return [E.canLearn('tiger_pounce'),E.canLearn('roar'),E.canLearn('dr_breath')]})()")
    check('Lv1 可學猛撲、震吼要 Lv4、分支要先選主系', r[0] == '' and '等級 4' in r[1] and r[2] != '')
    ev("FP.E.learn('tiger_pounce')")
    # 去迷霧森林試技能
    ev("(()=>{const S=FP.E.state();S.wps.push('mist');FP.E.useWaypoint('mist')})()")
    place = """(n)=>{const E=FP.E,S=E.state(),lv=S.lv;const ms=lv.mons.filter(m=>m.faction==='enemy').slice(0,n);let k=0;
      const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
      for(const [dx,dy] of D8){if(k>=ms.length)break;const x=S.p.x+dx,y=S.p.y+dy;if(E.passable(x,y)&&!lv.mons.some(o=>o.x===x&&o.y===y)){ms[k].x=x;ms[k].y=y;ms[k].hp=ms[k].maxhp=999;ms[k].awake=true;k++}}return ms.map(m=>[m.x-S.p.x,m.y-S.p.y])}"""
    d = ev(f"({place})(1)")
    r = ev(f"""(()=>{{const E=FP.E,S=E.state(),m=S.lv.mons.find(m=>m.x===S.p.x+{d[0][0]}&&m.y===S.p.y+{d[0][1]}),hp=m.hp,mp=S.p.mp;
      E.skill('tiger_pounce');E.castAt(m.x,m.y);E.finishTurn();return {{dmg:hp-m.hp,mp:mp-S.p.mp,log:S.log.slice(-6).map(l=>l.text).join('|')}}}})()""")
    check('別名技能：猛撲用突進的施放、扣自己的法力', r['mp'] == 4 and '猛撲' in r['log'] and '突進' not in r['log'])
    # 升到 4 學震吼，測新技能
    ev("(()=>{const S=FP.E.state();S.ext.clv=10;for(let i=0;i<3;i++){S.p.xp=FP.DATA.xpNeed(S.p.lvl);FP.E.state().p.lvl++;S.p.skillPts++}})()")
    ev("FP.E.learn('roar')")
    d = ev(f"({place})(3)")
    r = ev("""(()=>{const E=FP.E,S=E.state();S.p.mp=99;S.p.cd={};E.skill('roar');const st=S.lv.mons.filter(m=>m.status.stun>0).length;E.finishTurn();return st})()""")
    check('震吼：暈住周圍的敵人', r >= 1)
    # 核心掉落
    r = ev("""(()=>{const E=FP.E,S=E.state(),lv=S.lv,m={type:'zombie',faction:'enemy',boss:true,mlvl:3,x:S.p.x,y:S.p.y};const n=lv.items.length;E._dropCore(m);
      return lv.items.slice(n).filter(f=>f.item&&/^core_/.test(f.item.id)).length})()""")
    check('頭目掉 3 顆核心', r == 3)
    # 回學院、塞核心、餵
    ev("FP.E.respawn()")
    give = "(id,n)=>{const S=FP.E.state();const ex=S.p.bag.find(b=>b.kind==='mat'&&b.id===id);if(ex)ex.n+=n;else S.p.bag.push({uid:9e5+Math.random(),kind:'mat',id,n,name:FP.DATA.MATS[id].name,ch:FP.DATA.MATS[id].ch})}"
    ev(f"({give})('core_dragon_1',40)"); ev(f"({give})('core_bug_2',20)"); ev(f"({give})('core_water_1',10)")
    r = ev("""(()=>{const E=FP.E,S=E.state(),p=S.p,x0=p.xp,l0=p.lvl,a0=p.aff,t=S.turn;E.feed('core_dragon_1');
      return {bc:p.bc.dragon,cores:p.cores,xp:p.lvl>l0||p.xp>x0,aff:p.aff-a0,turn:S.turn-t,rage:p.rage.v}})()""")
    check('學院裡餵核心：累積龍系、經驗、好感 +1、不花回合、選主系前沒有狂化', r['bc'] == 1 and r['cores'] == 1 and r['xp'] and r['aff'] == 1 and r['turn'] == 0 and r['rage'] == 0)
    for i in range(4): ev("FP.E.feed('core_bug_2')")
    r = ev("(()=>{const E=FP.E,p=E.state().p;return {ev:E.evoCheck(p),main:E.mainChoices(p)}})()")
    check('成長體條件：Lv6＋5 顆核心（' + ','.join(r['ev']['miss']) + '）', (not r['ev']['ok']) and any('等級' in m for m in r['ev']['miss']) and r['main'] == ['dragon', 'bug'])
    ev("(()=>{const S=FP.E.state();while(S.p.lvl<6){S.p.lvl++;S.p.skillPts++}})()")
    r = ev("(()=>{const E=FP.E;const a=E.evolve('water');const b=E.evolve('dragon');const p=E.state().p;return {a,b,evo:p.evo,main:p.main,trees:E.skillTrees()}})()")
    check('進化成長體：只能選吃過的系，主系定為龍系', (not r['a']) and r['b'] and r['evo'] == 1 and r['main'] == 'dragon' and r['trees'] == ['sp_tiger', 'br_dragon'])
    r = ev("(()=>{const E=FP.E;return [E.canLearn('dr_breath'),E.canLearn('dr_awe')]})()")
    check('成長體能學第 1 層、第 3 層要化形體', r[0] == '' and '化形體' in r[1])
    # 狂化：吃非主系核心
    r = ev("(()=>{const E=FP.E,p=E.state().p;E.feed('core_bug_2');return p.rage.v})()")
    check('選了主系後，吃非主系核心 +4 狂化', r == 4)
    r = ev("(()=>{const E=FP.E,S=E.state(),p=S.p;S.p.bag.push({uid:9e6,kind:'mat',id:'charm3',n:1,name:'x',ch:'📜'});E.equipCharm('charm3');const v=p.rage.v;E.feed('core_bug_2');return {d:p.rage.v-v,charm:p.charm}})()")
    check('契約符・上：狂化累積 −50%', r['charm'] == 3 and abs(r['d'] - 2) < 1e-9)
    # 失控 → 不能出門 → 安撫
    r = ev("(()=>{const E=FP.E,S=E.state(),p=S.p;p.rage.v=65;p.rage.peak=3;const a=E.useWaypoint('mist');return {blocked:!a&&S.lv.area.type==='camp',name:E.rageName(p)}})()")
    check('失控的獸不能出門', r['blocked'] and r['name'] == '失控')
    r = ev("(()=>{const E=FP.E,S=E.state(),p=S.p;S.gold=1000;E.soothe(p.uid);return {v:p.rage.v,g:S.gold}})()")
    check('安撫：花金幣、狂化 −30', r['v'] == 35 and r['g'] == 1000 - 240)
    # 不聽話：失控邊緣 25%
    r = ev("""(()=>{const E=FP.E,S=E.state(),p=S.p;p.rage.v=45;S.wps.push('mist');E.useWaypoint('mist');let n=0;
      for(let i=0;i<400;i++){if(E._disobey())n++;S.turnPending&&E.finishTurn();if(S.dead){S.dead=false;p.hp=999}}return n/400})()""")
    check('失控邊緣：約 25% 不聽話（' + str(r) + '）', 0.17 < r < 0.33)
    ev("(()=>{const S=FP.E.state();S.p.rage.v=0;S.p.hp=S.st.maxhp;FP.E.respawn()})()")
    # 化形：Lv12、主系 15、好感 50
    r = ev("(()=>{const E=FP.E,S=E.state(),p=S.p;while(p.lvl<12){p.lvl++;S.ext.clv=Math.max(S.ext.clv,p.lvl)}for(let i=0;i<14;i++)E.feed('core_dragon_1');return E.evoCheck(p)})()")
    check('化形體條件看好感（' + ','.join(r['miss']) + '）', (not r['ok']) and any('好感' in m for m in r['miss']) and not any('主系' in m for m in r['miss']))
    r = ev("(()=>{const E=FP.E,p=E.state().p;p.aff=79;const ci=E.canIntimate(p);const ok=E.evolve(null);return {ok,evo:p.evo,human:E.humanForm(p),ci,ci2:E.canIntimate(p),beat:E.beats().some(b=>b.k==='evolve'&&b.human)}})()")
    check('化形體：人形、有化形劇情節點；好感 79 還不能親密', r['ok'] and r['evo'] == 2 and r['human'] and not r['ci'] and not r['ci2'] and r['beat'])
    r = ev("(()=>{const E=FP.E,p=E.state().p;E.feed('core_dragon_1');return {aff:E.affName(p),ci:E.canIntimate(p)}})()")
    check('好感到 80（親密）＋化形 → 可以親密', r['aff'] == '親密' and r['ci'])
    r = ev("(()=>{const E=FP.E,S=E.state(),u=E.makeBeast('rabbit');u.evo=0;u.aff=100;return E.canIntimate(u)})()")
    check('獸形永遠不行（好感 100 的幼體）', not r)
    r = ev("(()=>{const o=FP.E.snapshot();return o.beasts&&o.beasts[0]})()")
    check('給 AI 的狀態有階段、外形、好感、狂化', r and r['stage'] == '化形體' and '人形' in r['form'] and r['aff'] == '親密' and r['intimate'] is True)
    # 月結
    r = ev("(()=>{const E=FP.E,S=E.state(),p=S.p;p.rage.v=12;p.usedM=false;const a=p.aff;E.monthTick();return {r:p.rage.v,a:a-p.aff}})()")
    check('月結：狂化 −5、沒上場好感 −3', r['r'] == 7 and r['a'] == 3)
    # 介面
    pg.click('#btnBeast'); pg.wait_for_timeout(200)
    t = pg.inner_text('#beastBody')
    check('契約獸面板顯示階段、好感、狂化、核心', '化形體' in t and '好感' in t and '狂化' in t and '核心' in t)
    pg.click('[data-close="beastModal"]'); pg.click('#btnSkills'); pg.wait_for_timeout(200)
    t = pg.inner_text('#trees')
    check('技能頁顯示天賦與主系', '虎・天賦' in t and '龍系' in t and '龍息' in t)
    # 存讀檔
    r = ev("(()=>{const E=FP.E,s=E.serialize?E.serialize():null;return !!s})()")
    ev("FP.E.save && FP.E.save()")
    pg.reload(); pg.wait_for_timeout(1500)
    r = ev("(()=>{const S=FP.E.state();return S&&S.p?{evo:S.p.evo,main:S.p.main,charm:S.p.charm,bc:S.p.bc.dragon}:null})()")
    check('存讀檔保留進化／主系／契約符／核心數', r and r['evo'] == 2 and r['main'] == 'dragon' and r['charm'] == 3 and r['bc'] == 16)
    b.close()
check('沒有頁面錯誤（' + '; '.join(errs[:3]) + '）', not errs)
print('ALL PASS' if ok else 'SOME FAILED')
srv.shutdown()
