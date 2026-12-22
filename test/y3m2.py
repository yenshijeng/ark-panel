# ark Y3-M2：系世界第 3 層、第三學年的試煉、輔助世界 +8、兩層舊淺層、門的三顆按鈕
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8801), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8801/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=3")   # 上架版關著第二學年，測試時打開
    ev("FP.Bridge.on=true;FP.Bridge.send=o=>{FP.E.clearBeats();return true}")

    # 1. 資料完整
    r = ev("""(()=>{const D=FP.DATA,bad=[];
      for(const w of ['zb','dn','sh','sp','mc']){const W=D.WORLDS[w];
        for(const id of [W.layers[3],W.layers[3].replace('_f3','_d3'),W.trials[3]]){const a=D.AREAS[id];if(!a){bad.push('缺區域 '+id);continue}
          for(const m of a.monsters)if(!D.MONSTERS[m])bad.push(id+' 缺怪物 '+m);
          if(a.boss&&!D.MONSTERS[a.boss])bad.push(id+' 缺首領 '+a.boss);}
        const t=D.AREAS[W.trials[3]];if(!t.boss||!t.trial||t.mlvl!==D.AREAS[W.layers[3].replace('_f3','_d3')].mlvl+1)bad.push(w+' 試煉設定');
        const f=D.AREAS[W.layers[3]];if(f.side!==w+'_d3'||!f.see)bad.push(w+' 野外');
        const cubs=f.monsters.filter(m=>D.MONSTERS[m].wild);if(cubs.length!==1||D.MONSTERS[cubs[0]].born!==W.br)bad.push(w+' 變種幼體');}
      return bad})()""")
    check('5 個系世界的第 3 層：野外、地城、試煉、怪物、首領、變種幼體都齊 ' + str(r[:3]), r == [])

    # 2. 第一學年的門照舊是第 1 層
    r = ev("(()=>{const E=FP.E,S=E.state();E.goScene('camp');S.cal.m=2;S.cal.done=false;S.cal.doors=['zb'];E.enterDoor('zb');return [S.lv.id,S.lv.area.mlvl]})()")
    check('第一學年進喪屍圍城＝第 1 層 ' + str(r), r == ['zb_f', 2])

    # 3. 第二學年
    ev("""(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;S.ext.clv=22;S.p.lvl=22;E.endMonth();E.nextYear();S.cal.m=12;S.cal.done=true;S.flags.qs_letter_done=true;E.endMonth();E.nextYear();})()""")
    go = lambda w, layer='undefined', m=2: ev(f"(()=>{{const E=FP.E,S=E.state();if(!E.inCamp()){{S.wps.push('camp');E.useWaypoint('camp');}}E.goScene('camp');S.cal.m={m};S.cal.done=false;S.cal.doors=['{w}'];E.enterDoor('{w}',{layer});return [S.lv.id,S.lv.area.mlvl,S.lv.mons.length]}})()")
    check('已在第三學年', ev("FP.E.cal().y") == 3)
    for w, f in [('zb', 'zb_f3'), ('dn', 'dn_f3'), ('sh', 'sh_f3'), ('sp', 'sp_f3'), ('mc', 'mc_f3')]:
        r = go(w)
        check(f'第三學年進{w}＝第 3 層 {r}', r[0] == f and r[1] >= 12 and r[2] > 5)
        r = ev("(()=>{const E=FP.E,S=E.state(),a=S.lv.area;return E._getLevel(a.side).mons.length})()")
        check(f'  {w} 第 3 層的地城能生成、有怪物', r > 5)
    r = go('zb', 2)
    check('第三學年能選第 2 層（舊淺層） ' + str(r), r[0] == 'zb_f2' and r[1] == 7)
    r = go('zb', 1)
    check('第三學年也能選第 1 層（舊淺層） ' + str(r), r[0] == 'zb_f' and r[1] == 2)
    check('紀錄寫「舊淺層」', '舊淺層' in str(ev("FP.E.state().log.slice(-3).map(l=>l.t||l.text||l).join('|')")))

    # 4. 第二學年的試煉＝第 2 層地城加強版＋首領
    r = ev("""(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');E.goScene('camp');S.cal.m=4;S.cal.done=false;S.cal.trial='sp';S.cal.doors=['sp'];
      E.enterDoor('sp');return [S.lv.id,S.lv.area.mlvl,(S.lv.mons.find(m=>m.boss)||{}).type]})()""")
    check('第三學年第 4 月試煉：太空站第 3 層＋女王 ' + str(r), r == ['sp_t3', 16, 'queen'])

    # 5. 輔助世界跟著學年變強；存讀檔後還是
    r = go('mist')
    check('第三學年的迷霧森林怪物 +8 級 ' + str(r), r[0] == 'mist' and r[1] == 9 and all(x == 9 for x in ev("FP.E.state().lv.mons.map(m=>m.mlvl)")))
    r = ev("(()=>{const E=FP.E;E.load(E.serialize());return [E.state().lv.id,E.state().lv.area.mlvl,E.cal().y]})()")
    check('存讀檔後迷霧森林還是 9 級 ' + str(r), r == ['mist', 9, 3])

    # 6. 舊淺層的經驗打折
    r = ev("(()=>{const E=FP.E,S=E.state(),t=S.trip;const o=[];for(const [w,l] of [['zb',1],['zb',2],['zb',3],['mist',0]]){S.trip={w,layer:l};o.push(E._oldXp({mlvl:3,xp:100}))}S.trip=t;return o})()")
    check('經驗：第三學年走第 1、2 層減半、第 3 層照給、輔助世界照給 ' + str(r), r == [50, 50, 100, 100])

    # 7. 變種幼體可以收服，出生系正確
    r = ev("""(()=>{const E=FP.E,S=E.state(),D=FP.DATA,out={};for(const t of ['cubZb3','cubDn3','cubSh3','cubSp3','cubMc3']){const md=D.MONSTERS[t];out[t]=[md.wild,md.born,md.bname]}return out})()""")
    check('變種幼體：物種、出生系、名字 ' + str(r), all(v[0] and v[1] and v[2] for v in r.values()))

    # 8. 五隻首領的招式跑得動（召喚、震懾、撲擊、淹水、孵化）
    r = ev("""(()=>{const E=FP.E,S=E.state(),D=FP.DATA,out={};
      for(const [area,boss] of [['zb_t3','patientZero'],['dn_t3','tyrantMother'],['sh_t3','trenchLord'],['sp_t3','queen'],['mc_t3','mainframe']]){
        delete S.levels[area];const lv=E._getLevel(area);S.lv=lv;const m=lv.mons.find(m=>m.type===boss);
        lv.mons=lv.mons.filter(o=>o===m);let used=0;
        for(const [dx,dy] of [[1,0],[3,0],[2,0],[1,1]]){S.p.x=m.x+dx;S.p.y=m.y+dy;if(lv.map[S.p.x+S.p.y*lv.w]!==D.TILE.FLOOR)continue;S.turn+=10;const c=Math.max(Math.abs(dx),Math.abs(dy));if(E._arkAct(m,S.p,c))used++;}
        out[boss]=[used,lv.mons.length];}
      return out})()""")
    check('首領的招式有作用 ' + str(r), all(v[0] >= 1 for v in r.values()))

    # 9. 探索之門：第二學年的系世界有兩顆按鈕
    ev("(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');E.goScene('camp');S.cal.m=2;S.cal.done=false;S.cal.trial=null;S.cal.doors=['dn','mist','hp'];S.wpOpen=true})()")
    pg.keyboard.press('Space'); pg.wait_for_timeout(600)
    txt = pg.inner_text('#townBody')
    check('門的視窗：恐龍島「推開（第 3 層）」＋「第 2 層」＋「第 1 層」，寫出暴君的巢穴', '推開（第 3 層）' in txt and '第 2 層' in txt and '第 1 層' in txt and '暴君的巢穴' in txt)
    pg.locator('#townModal button', has_text='第 2 層').first.click(); pg.wait_for_timeout(500)
    check('按「第 2 層」進到火山谷地', ev("FP.E.state().lv.id") == 'dn_f2')

    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
