# ark M7：學院場景的邊界情況（擺位、門、存讀檔、日夜、私下相處的例外）
import sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root); H.func.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8778), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(n, c):
    global ok
    print(('PASS ' if c else 'FAIL ') + n); ok = ok and bool(c)
errs = []

LAYOUT = r"""(night)=>{
  const D=FP.DATA,E=FP.E,S=E.state(),bad=[];
  S.cal.done=night;S.trip=null;
  for(const sid of D.ACADEMY_SCENES){
    GO(sid);const lv=S.lv,map=D.CAMPS[sid].map,h=map.length,w=map[0].length;
    const pass=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&map[y][x]!=='#'&&map[y][x]!=='T';
    const npcs=E.npcs(),seen={};
    // 從起點（或第一道門的落點）能走到哪裡
    const st=D.CAMPS[sid].start,q=[st],vis=new Set([st+'']);
    while(q.length){const [x,y]=q.shift();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;
      if(vis.has(k)||!pass(nx,ny)||map[ny][nx]==='D'||npcs.some(n=>n.x===nx&&n.y===ny))continue;vis.add(k);q.push([nx,ny]);}}
    const near=(x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>vis.has((x+dx)+','+(y+dy)));
    for(const n of npcs){
      const k=n.x+','+n.y;
      if(!pass(n.x,n.y))bad.push(sid+':'+n.id+' 站在牆或障礙上');
      if(map[n.y][n.x]==='D')bad.push(sid+':'+n.id+' 站在門上');
      if(seen[k])bad.push(sid+':'+n.id+' 跟 '+seen[k]+' 疊在一起');seen[k]=n.id;
      if(!near(n.x,n.y))bad.push(sid+':'+n.id+' 走不到旁邊');
    }
    for(const d of lv.doors){
      if(map[d.y][d.x]!=='D')bad.push(sid+': 門 '+d.x+','+d.y+' 地圖上不是 D');
      if(!near(d.x,d.y))bad.push(sid+': 通往 '+d.to+' 的門走不到');
      const cid=D.AREAS[d.to].camp,tm=D.CAMPS[cid].map,[ax,ay]=d.at;
      if(!(tm[ay]&&tm[ay][ax]&&tm[ay][ax]!=='#'&&tm[ay][ax]!=='T'&&tm[ay][ax]!=='D'))bad.push(sid+'→'+d.to+' 落點 '+d.at+' 不能站');
      const back=(D.CAMPS[cid].doors||[]).some(b=>D.AREAS[b.to].camp===sid);
      if(!back)bad.push(sid+'→'+d.to+' 沒有回來的門');
    }
    if(lv.box&&!near(lv.box.x,lv.box.y))bad.push(sid+': 置物櫃走不到');
  }
  // 門的落點不能是那個場景的 NPC（日夜都算）
  for(const sid of D.ACADEMY_SCENES){GO(sid);for(const d of S.lv.doors){FP.E.goScene(d.to);if(E.npcs().some(n=>n.x===d.at[0]&&n.y===d.at[1]))bad.push(sid+'→'+d.to+' 落點上有 NPC');GO(sid);}}
  return bad;}"""

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8778/index.html'); pg.wait_for_timeout(1200)
    pg.locator('.classcard').nth(0).click(); pg.fill('#idName', '凜'); pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    ev("window.GO=sid=>FP.E.goScene(sid==='academy'?'camp':sid)")

    # 1. 擺位：白天、晚上，每個場景
    for night in (False, True):
        bad = ev(LAYOUT, night)
        check(('晚上' if night else '白天') + '：NPC、門、落點都站得住、走得到、門都能回來 ' + str(bad[:4]), not bad)

    # 2. 門：從中庭走進每個場景再走回來（真的用 E.move 踩上門）
    tour = ev("""(()=>{const E=FP.E,S=E.state(),out=[];S.cal.done=false;GO('academy');
      const step=(to)=>{const dr=E.doors().find(x=>x.to===to);const ds=[[1,0],[-1,0],[0,1],[0,-1]];
        for(const [dx,dy] of ds){const sx=dr.x-dx,sy=dr.y-dy;const m=FP.DATA.CAMPS[S.lv.campId].map;
          if(m[sy]&&m[sy][sx]&&m[sy][sx]!=='#'&&m[sy][sx]!=='T'&&m[sy][sx]!=='D'&&!E.npcs().some(n=>n.x===sx&&n.y===sy)){S.p.x=sx;S.p.y=sy;E.move(dx,dy);return S.lv.campId;}}
        return 'stuck@'+S.lv.campId;};
      for(const d of E.doors().map(x=>x.to)){const t0=S.turn;const a=step(d);const b=step('camp');out.push([d,a,b,S.turn-t0]);}
      return out;})()""")
    check('中庭七道門都進得去也回得來、不花時間 ' + str([t for t in tour if not (t[0] == t[1] and t[2] == 'academy' and t[3] == 0)]),
          len(tour) == 7 and all(t[0] == t[1] and t[2] == 'academy' and t[3] == 0 for t in tour))

    # 3. 存讀檔：每個場景、白天和晚上，讀回來還在同一個地方、同一格、同一批人
    sv = ev("""(()=>{const E=FP.E,bad=[];
      for(const night of [false,true]) for(const sid of FP.DATA.ACADEMY_SCENES){
        let S=E.state();S.cal.done=night;GO(sid);S=E.state();const st=FP.DATA.CAMPS[sid].start;S.p.x=st[0];S.p.y=st[1];
        const a=[S.lv.campId,S.p.x,S.p.y,E.npcs().map(n=>n.id+n.x+n.y).sort().join()];
        E.load(E.serialize());const S2=E.state();
        const b=[S2.lv.campId,S2.p.x,S2.p.y,E.npcs().map(n=>n.id+n.x+n.y).sort().join()];
        if(JSON.stringify(a)!==JSON.stringify(b))bad.push((night?'夜':'日')+sid+' '+JSON.stringify(a)+'→'+JSON.stringify(b));}
      return bad;})()""")
    check('16 種情況存讀檔都留在原地 ' + str(sv[:3]), not sv)

    # 4. 日夜：夏槿白天在中庭、晚上去畢業名冊前；教室晚上沒人；結束這個月回到白天
    dn = ev("""(()=>{const E=FP.E,S=E.state(),where=id=>{for(const sid of FP.DATA.ACADEMY_SCENES){GO(sid);if(E.npcs().some(n=>n.id===id))return sid;}return null;};
      S.cal.done=false;const d1=where('xiajin'),w1=E.snapshot().when;
      S.cal.done=true;const d2=where('xiajin'),w2=E.snapshot().when;GO('ac_class');const cls=E.npcs().length;
      GO('ac_lib');const rost=E.npcs().find(n=>n.id==='roster'),xj=E.npcs().find(n=>n.id==='xiajin');
      const adj=rost&&xj&&Math.abs(rost.x-xj.x)+Math.abs(rost.y-xj.y);
      GO('ac_dorm');E.endMonth();const d3=where('xiajin'),w3=E.snapshot().when,night3=E.isNight();
      return {d1,d2,d3,w1,w2,w3,cls,adj,night3};})()""")
    check('夏槿：白天中庭→晚上圖書館→下個月白天回中庭 ' + str(dn),
          dn['d1'] == 'academy' and dn['d2'] == 'ac_lib' and dn['d3'] == 'academy' and dn['night3'] is False)
    check('when 寫白天／晚上 ' + dn['w1'] + ' / ' + dn['w2'] + ' / ' + dn['w3'], dn['w1'].endswith('・白天') and dn['w2'].endswith('・晚上') and dn['w3'].endswith('・白天'))
    check('晚上教室沒人；夏槿站在畢業名冊旁 ' + str(dn['cls']) + ' / ' + str(dn['adj']), dn['cls'] == 0 and dn['adj'] is not None and dn['adj'] <= 2)

    # 5. 私下相處的例外
    ex = ev("""(()=>{const E=FP.E,S=E.state(),u=S.p;u.evo=2;u.aff=100;GO('academy');
      S.cal.done=false;E.clearBeats();const dayFallback=E.intimate(u.uid,'belfry');const b1=E.beats().find(x=>x.k==='intimate');
      S.cal.done=true;E.clearBeats();E.intimate(u.uid,'oldtree');const b2=E.beats().find(x=>x.k==='intimate');
      // 出門在外：沒有地點、不能邀
      const lv0=S.lv;S.lv={...S.lv,area:{...S.lv.area,type:'field'}};const out={pl:E.privatePlaces().length,can:E.canPrivate('wenhe'),it:E.intimate(u.uid,'myroom')};S.lv=lv0;
      // 好感不夠：化形但只有熟識
      u.aff=0;const low=E.canIntimate(u);u.aff=100;
      return {day:dayFallback,p1:b1&&b1.place,p2:b2&&b2.place,out,low,snapInt:E.snapshot().beasts? E.snapshot().beasts[0].intimate:null};})()""")
    check('白天硬要選鐘樓頂→改去你的寢室 ' + str(ex['p1']), ex['day'] and ex['p1'] == '你的寢室')
    check('晚上選老樹下 ' + str(ex['p2']), ex['p2'] == '老樹下')
    check('不在學院：沒有地點、不能邀、不能私下相處 ' + str(ex['out']), ex['out'] == {'pl': 0, 'can': False, 'it': False})
    check('好感不夠不能私下相處', ex['low'] is False)

    # 6. 畫面：撞到柯以南沒有「邀請」，撞到夏槿有（模擬在宿主裡）
    def talk_to(nid):
        ev("FP.Bridge.on=true")
        ev(f"""(()=>{{const E=FP.E,S=E.state();S.cal.done=false;for(const sid of FP.DATA.ACADEMY_SCENES){{GO(sid);const n=E.npcs().find(x=>x.id==='{nid}');
          if(n){{for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){{const m=FP.DATA.CAMPS[sid].map[n.y+dy];if(m&&m[n.x+dx]==='.'){{S.p.x=n.x+dx;S.p.y=n.y+dy;window.__d=[-dx,-dy];return;}}}}}}}}}})()""")
        d = ev("window.__d"); key = {(1, 0): 'ArrowRight', (-1, 0): 'ArrowLeft', (0, 1): 'ArrowDown', (0, -1): 'ArrowUp'}[tuple(d)]
        ev("FP.E.state().talk=null"); pg.evaluate("document.querySelector('#townModal').classList.add('hidden')")
        pg.keyboard.press(key); pg.wait_for_timeout(250)
        r = ev("({open:!document.querySelector('#townModal').classList.contains('hidden'),priv:!document.querySelector('#btnPrivate').classList.contains('hidden'),title:document.querySelector('#townTitle').textContent})")
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150); return r
    r1 = talk_to('keyinan'); r2 = talk_to('xiajin'); r3 = talk_to('meiyi')
    check('柯以南：有對話、沒有邀請 ' + str(r1), r1['open'] and not r1['priv'])
    check('夏槿：有邀請 ' + str(r2), r2['open'] and r2['priv'])
    check('梅姨：沒有邀請 ' + str(r3), r3['open'] and not r3['priv'])

    # 7. 實際流程：進世界→回學院就是晚上，NPC 換到晚上的位置；回來時站在中庭
    tr = ev("""(()=>{const E=FP.E;let S=E.state();GO('academy');S=E.state();S.cal.done=false;S.trip=null;E._placeNpcs();
      const w=S.cal.doors[0];const ok=E.enterDoor(w);S=E.state();const inWorld=!E.inCamp(),nightOut=E.isNight(),pl=E.privatePlaces().length;
      S.wps.push('camp');E.useWaypoint('camp');S=E.state();
      return {ok,inWorld,nightOut,pl,back:S.lv.id,night:E.isNight(),hub:E.npcs().map(n=>n.id).sort(),when:E.snapshot().when,dark:document.body.classList.contains('night')};})()""")
    check('進世界時不算晚上、沒有私下相處地點 ' + str(tr), tr['ok'] and tr['inWorld'] and not tr['nightOut'] and tr['pl'] == 0)
    check('回學院：中庭、晚上、白若蘅與穆星禮在中庭、畫面變暗 ' + str(tr), tr['back'] == 'camp' and tr['night'] and tr['hub'] == ['bairuoheng', 'muxingli'] and tr['when'].endswith('晚上'))

    # 8. 晚上換了位置的人說晚上的話；白天說白天的話
    ln = ev("""(()=>{const E=FP.E,S=E.state(),out={};for(const night of [false,true]){S.cal.done=night;S.trip=null;
      for(const sid of FP.DATA.ACADEMY_SCENES){GO(sid);for(const n of E.npcs())out[(night?'n_':'d_')+n.id]=E.npcLine(n);}}return out;})()""")
    NL = ev("FP.DATA.NIGHT_LINES"); DL = ev("Object.fromEntries(FP.DATA.ACADEMY_SCENES.flatMap(s=>FP.DATA.CAMPS[s].npcs).map(n=>[n.id,n.lines]))")
    bad = [k for k, v in ln.items() if not v or (k.startswith('n_') and k[2:] in NL and v not in NL[k[2:]]) or (k.startswith('d_') and v not in DL[k[2:]])]
    check('白天說白天的話、晚上說晚上的話、沒有空白 ' + str(bad) + ' 夏槿夜：' + str(ln.get('n_xiajin')), not bad and ln.get('n_xiajin') in NL['xiajin'])
    pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(300)
    check('晚上畫面加了 night 樣式', ev("document.body.classList.contains('night')"))
    b.close()
srv.shutdown()
check('沒有錯誤 ' + str(errs[:3]), not errs)
print('ALL PASS' if ok else 'SOME FAILED')
