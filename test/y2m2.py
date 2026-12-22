# ark Y2-M2：系世界第 2 層、第二學年的試煉、輔助世界跟著學年變強、舊淺層經驗打折
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8789), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8789/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(4).click(); pg.fill('#idName', '嵐'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("FP.DATA.ACADEMY.maxYear=2")   # 上架版關著第二學年，測試時打開
    ev("FP.Bridge.on=true;FP.Bridge.send=o=>{FP.E.clearBeats();return true}")

    # 1. 資料完整
    r = ev("""(()=>{const D=FP.DATA,bad=[];
      for(const w of ['zb','dn','sh','sp','mc']){const W=D.WORLDS[w];
        for(const id of [W.layers[2],W.layers[2].replace('_f2','_d2'),W.trials[2]]){const a=D.AREAS[id];if(!a){bad.push('缺區域 '+id);continue}
          for(const m of a.monsters)if(!D.MONSTERS[m])bad.push(id+' 缺怪物 '+m);
          if(a.boss&&!D.MONSTERS[a.boss])bad.push(id+' 缺首領 '+a.boss);}
        const t=D.AREAS[W.trials[2]];if(!t.boss||!t.trial||t.mlvl!==D.AREAS[W.layers[2].replace('_f2','_d2')].mlvl+1)bad.push(w+' 試煉設定');
        const f=D.AREAS[W.layers[2]];if(f.side!==w+'_d2'||!f.see)bad.push(w+' 野外');
        const cubs=f.monsters.filter(m=>D.MONSTERS[m].wild);if(cubs.length!==1||D.MONSTERS[cubs[0]].born!==W.br)bad.push(w+' 變種幼體');}
      return bad})()""")
    check('5 個系世界的第 2 層：野外、地城、試煉、怪物、首領、變種幼體都齊 ' + str(r[:3]), r == [])

    # 2. 第一學年的門照舊是第 1 層
    r = ev("(()=>{const E=FP.E,S=E.state();E.goScene('camp');S.cal.m=2;S.cal.done=false;S.cal.doors=['zb'];E.enterDoor('zb');return [S.lv.id,S.lv.area.mlvl]})()")
    check('第一學年進喪屍圍城＝第 1 層 ' + str(r), r == ['zb_f', 2])

    # 3. 第二學年
    ev("""(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');E.goScene('ac_dorm');S.cal.m=12;S.cal.done=true;S.ext.clv=15;S.p.lvl=15;E.endMonth();E.nextYear();})()""")
    go = lambda w, layer='undefined', m=2: ev(f"(()=>{{const E=FP.E,S=E.state();if(!E.inCamp()){{S.wps.push('camp');E.useWaypoint('camp');}}E.goScene('camp');S.cal.m={m};S.cal.done=false;S.cal.doors=['{w}'];E.enterDoor('{w}',{layer});return [S.lv.id,S.lv.area.mlvl,S.lv.mons.length]}})()")
    for w, f in [('zb', 'zb_f2'), ('dn', 'dn_f2'), ('sh', 'sh_f2'), ('sp', 'sp_f2'), ('mc', 'mc_f2')]:
        r = go(w)
        check(f'第二學年進{w}＝第 2 層 {r}', r[0] == f and r[1] >= 7 and r[2] > 5)
        r = ev("(()=>{const E=FP.E,S=E.state(),a=S.lv.area;return E._getLevel(a.side).mons.length})()")
        check(f'  {w} 第 2 層的地城能生成、有怪物', r > 5)
    r = go('zb', 1)
    check('第二學年也能選第 1 層（舊淺層） ' + str(r), r[0] == 'zb_f' and r[1] == 2)
    check('紀錄寫「舊淺層」', '舊淺層' in str(ev("FP.E.state().log.slice(-3).map(l=>l.t||l.text||l).join('|')")))

    # 4. 第二學年的試煉＝第 2 層地城加強版＋首領
    r = ev("""(()=>{const E=FP.E,S=E.state();S.wps.push('camp');E.useWaypoint('camp');E.goScene('camp');S.cal.m=4;S.cal.done=false;S.cal.trial='sp';S.cal.doors=['sp'];
      E.enterDoor('sp');return [S.lv.id,S.lv.area.mlvl,(S.lv.mons.find(m=>m.boss)||{}).type]})()""")
    check('第二學年第 4 月試煉：太空站第 2 層＋實驗體 07 ' + str(r), r == ['sp_t2', 11, 'exp07'])

    # 5. 輔助世界跟著學年變強；存讀檔後還是
    r = go('mist')
    check('第二學年的迷霧森林怪物 +4 級 ' + str(r), r[0] == 'mist' and r[1] == 5 and all(x == 5 for x in ev("FP.E.state().lv.mons.map(m=>m.mlvl)")))
    r = ev("(()=>{const E=FP.E;E.load(E.serialize());return [E.state().lv.id,E.state().lv.area.mlvl,E.cal().y]})()")
    check('存讀檔後迷霧森林還是 5 級 ' + str(r), r == ['mist', 5, 2])

    # 6. 舊淺層的經驗打折
    r = ev("(()=>{const E=FP.E,S=E.state(),t=S.trip;const o=[];for(const [w,l] of [['zb',1],['zb',2],['mist',0]]){S.trip={w,layer:l};o.push(E._oldXp({mlvl:3,xp:100}))}S.trip=t;return o})()")
    check('經驗：第二學年走第 1 層減半、第 2 層照給、輔助世界照給 ' + str(r), r == [50, 100, 100])

    # 7. 變種幼體可以收服，出生系正確
    r = ev("""(()=>{const E=FP.E,S=E.state(),D=FP.DATA,out={};for(const t of ['cubZb2','cubDn2','cubSh2','cubSp2','cubMc2']){const md=D.MONSTERS[t];out[t]=[md.wild,md.born,md.bname]}return out})()""")
    check('變種幼體：物種、出生系、名字 ' + str(r), all(v[0] and v[1] and v[2] for v in r.values()))

    # 8. 五隻首領的招式跑得動（召喚、震懾、撲擊、淹水、孵化）
    r = ev("""(()=>{const E=FP.E,S=E.state(),D=FP.DATA,out={};
      for(const [area,boss] of [['zb_t2','deanZ'],['dn_t2','volcTyrant'],['sh_t2','singer'],['sp_t2','exp07'],['mc_t2','cityCore']]){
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
    check('門的視窗：恐龍島「推開（第 2 層）」＋「第 1 層」，寫出火山谷地', '推開（第 2 層）' in txt and '第 1 層' in txt and '火山谷地' in txt)
    pg.locator('#townModal button', has_text='第 1 層').first.click(); pg.wait_for_timeout(500)
    check('按「第 1 層」進到海岸叢林', ev("FP.E.state().lv.id") == 'dn_f')

    check('沒有頁面錯誤 ' + str(errs[:2]), not errs)
    b.close()
srv.shutdown()
print('ALL PASS' if ok else 'SOME FAILED')
