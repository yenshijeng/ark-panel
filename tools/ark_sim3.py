"""ark 三學年節奏試玩（Y3-M3）：python3 -I tools/ark_sim3.py <repo> [次數]。由 ark_sim2 延伸：第二學年結束後再進第三學年玩 12 個月。
原：ark 兩學年節奏試玩（Y2-M3）：第一學年照 ark_sim.py，學年結束後進入第二學年再玩 12 個月。
原說明：ark 第一學年節奏試玩（M2 起，M3 改走第一學年順序）：python3 -I tools/ark_sim.py <repo> [次數]
本命獸（虎）從 1 級自然打上去（只用普通攻擊、血低補血），每打完一區回學院：
照月曆挑門、試煉評分、學期配給、個別指導、宿舍陪伴；把撿到的核心全部餵掉（選主系前全餵；選了主系後只餵主系，其他留著），條件到了就進化。
看「第幾個月、幾級時」到成長體／化形體，核心夠不夠、好感跟不跟得上，每趟花幾回合。
只帶本命獸一隻（實際玩三隻要分核心，會比這慢）。"""
import sys, os, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
repo = os.path.abspath(sys.argv[1]); runs = int(sys.argv[2]) if len(sys.argv) > 2 else 2
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=repo)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BOT = r"""
(cfg)=>{
const E=FP.E,D=FP.DATA; let S=E.state();
const DIR8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function step(){ E.finishTurn(); }
let IGN=new Set();
function adjFoe(lv,p){ return lv.mons.find(o=>o.hp>0&&o.faction==='enemy'&&Math.max(Math.abs(o.x-p.x),Math.abs(o.y-p.y))===1); }
function nearest(lv,p){ let best=null,bd=1e9; for(const m of lv.mons){ if(m.hp<=0||m.faction!=='enemy'||m.hidden||IGN.has(m.uid)) continue; if(!lv.vis[m.x+m.y*lv.w]) continue; const d=Math.max(Math.abs(m.x-p.x),Math.abs(m.y-p.y)); if(d<bd){bd=d;best=m;} } return [best,bd]; }
function stepTo(lv,p,tx,ty){ const d=FP.bfs(lv.map,lv.w,lv.h,tx,ty); let b=null,bv=d[p.x+p.y*lv.w]; if(bv<0)bv=1e9;
  for(const [dx,dy] of DIR8){ const x=p.x+dx,y=p.y+dy; const v=d[x+y*lv.w]; if(v>=0&&v<bv&&!E.unitAt(x,y)){bv=v;b=[dx,dy];} } return b; }
function explore(lv,p){ const d=FP.bfs(lv.map,lv.w,lv.h,p.x,p.y); let bi=-1,bd=1e9;
  for(let i=0;i<lv.w*lv.h;i++){ if(d[i]>0&&!lv.seen[i]&&d[i]<bd){bd=d[i];bi=i;} } if(bi<0) return null; return stepTo(lv,p,bi%lv.w,(bi/lv.w)|0); }
function grab(lv,p){ const f=lv.items.find(f=>f.kind==='mat'&&f.item&&/^core_/.test(f.item.id)&&lv.vis[f.x+f.y*lv.w]); if(!f) return null; if(f.x===p.x&&f.y===p.y){E.pickup&&E.pickup();return null;} return stepTo(lv,p,f.x,f.y); }
function alloc(){ const p=E.state().p; let i=0; while(p.attrPts>0){ E.allocAttr(['str','vit','str','dex'][i%4]); i++; } }
function camp(){ S=E.state(); if(S.dead) E.respawn(); else E.useWaypoint('camp'); S=E.state(); const p=S.p;
  let fed=0;
  for(;;){ const cs=E.coreList().filter(c=>!p.main||D.MATS[c.id].core===p.main); if(!cs.length) break; E.feed(cs[0].id); fed++; }
  let evo='';
  for(;;){ const ev=E.evoCheck(p); if(!ev.ok) break;
    let pick=null; if(ev.pickMain){ pick=E.mainChoices(p).sort((a,b)=>(p.bc[b]||0)-(p.bc[a]||0))[0]; }
    if(!E.evolve(pick)) break; evo+=D.EVO.stages[p.evo]+' '; }
  alloc(); return {fed,evo};
}
function runArea(id,maxT,stay){
  S=E.state();
  if(stay){ const lv=S.lv; S.p.x=lv.side.x; S.p.y=lv.side.y; E.useStairs(); }
  S=E.state();
  IGN=new Set(); const r={id,deaths:0,turns:0,start:S.lv.mons.filter(m=>m.faction==='enemy').length};
  for(let t=0;t<maxT;t++){
    S=E.state(); const lv=S.lv,p=S.p;
    if(S.dead){ r.deaths++; break; }
    alloc();
    if(p.hp<S.st.maxhp*0.35){ p.hp=Math.min(S.st.maxhp,p.hp+Math.round(S.st.maxhp*0.5)); }
    const [m,d]=nearest(lv,p); const g=!m&&grab(lv,p);
    if(m){ if(d===1) E.move(Math.sign(m.x-p.x),Math.sign(m.y-p.y)); else { const s=stepTo(lv,p,m.x,m.y); if(s) E.move(s[0],s[1]); else { const a=adjFoe(lv,p); if(a) E.move(Math.sign(a.x-p.x),Math.sign(a.y-p.y)); else { IGN.add(m.uid); E.wait(); } } } }
    else if(g){ E.move(g[0],g[1]); }
    else { const alive=lv.mons.filter(x=>x.hp>0&&x.faction==='enemy').length; const boss=lv.mons.find(x=>x.boss&&x.hp>0);
      if(boss){ const a=adjFoe(lv,p); if(a){ E.move(Math.sign(a.x-p.x),Math.sign(a.y-p.y)); if(E.state().turnPending) step(); r.turns++; continue; } const s=stepTo(lv,p,boss.x,boss.y); if(s){ E.move(s[0],s[1]); if(E.state().turnPending) step(); r.turns++; continue; } }
      if(id==='arena'){ if(!S.arena||!S.arena.active) break; }
      else if(alive<=r.start*0.15) break;
      const s=explore(lv,p); if(s) E.move(s[0],s[1]); else break; }
    if(E.state().turnPending) step(); r.turns++;
  }
  { const lv=E.state().lv,p=E.state().p; if(r.turns>=maxT-1) r.left=lv.id+':'+lv.mons.filter(m=>m.hp>0&&m.faction==='enemy').map(m=>m.type+(m.hidden?'藏':'')+(m.still?'定':'')+'@'+Math.max(Math.abs(m.x-p.x),Math.abs(m.y-p.y))).slice(0,10).join(' ')+' 我在'+p.x+','+p.y+' hp'+p.hp; }
  if(id==='arena') r.arena=(S.arena&&S.arena.res||[]).map(x=>x?'勝':'負').join('');
  return r;
}
// 照月曆走：挑門（有主系就挑主系的世界）→ 打 → 回學院餵核心、進化、個別指導、宿舍陪伴 → 結束這個月
function runMonth(){
  S=E.state(); const c=E.cal(), p=S.p;
  const door=(c.doors.find(d=>D.WORLDS[d.id].br&&D.WORLDS[d.id].br===p.main)||c.doors[0]).id;
  E.enterDoor(door);
  const a0=E.state().lv.area; const ids=c.trial?[a0.id]:[a0.id].concat(a0.side?[a0.side]:[]);
  const rs=[]; for(let i=0;i<ids.length;i++){ if(E.state().dead) break; rs.push(runArea(ids[i],cfg.maxT,i>0)); }
  const r={id:c.m+'月 '+D.WORLDS[door].name+(c.trial?'（試煉）':''),deaths:rs.reduce((a,x)=>a+x.deaths,0),turns:rs.reduce((a,x)=>a+x.turns,0),arena:rs.map(x=>x.arena||'').join(''),left:rs.map(x=>x.left||'').join(' ')};
  S=E.state();
  const cores=E.coreList().reduce((a,c)=>a+c.n,0);
  const cm=camp();
  if(E.state().flags.wh_pending||E.state().flags.qs_pending){ E.goScene('camp'); const ev=E.state().lv.event; if(ev){ const q0=E.state().p; q0.x=ev.x; q0.y=ev.y; E.chooseEvent(E.eventOptions(ev.id)[0].i); } }
  if(E.state().flags.rec_pending){ E.goScene('ac_dorm'); const ev=E.state().lv.event; if(ev){ const q0=E.state().p; q0.x=ev.x; q0.y=ev.y; E.chooseEvent(1); } }
  E.guide(); for(const u of E.beasts()) E.keep(u.uid); E.endMonth();
  const q=E.state().p, R=E.ranks(), last=R[R.length-1];
  return Object.assign(r,{lvl:q.lvl,clv:S.ext.clv,carried:cores,fed:cm.fed,evo:cm.evo,stage:D.EVO.stages[q.evo],main:q.main||'',mainN:q.main?q.bc[q.main]:0,cores:q.cores,aff:q.aff,rage:Math.round(q.rage.v),miss:(E.evoCheck(q).miss||['已是最終階']).join('、'),rank:c.trial&&last?last.rank:''});
}
D.ACADEMY.maxYear=3;
const out=[]; for(let i=0;i<12;i++) out.push(runMonth());
S=E.state(); if(!E.inCamp()) E.useWaypoint('camp'); E.goScene('ac_dorm'); const ny=E.nextYear(); out.push({id:'── 進入第二學年 '+ny,deaths:0,turns:0,arena:'',lvl:'',clv:'',carried:'',fed:'',cores:'',main:'',mainN:'',aff:'',rage:'',stage:'',evo:'',miss:'',rank:''});
for(let i=0;i<12;i++) out.push(runMonth());
S=E.state(); if(!E.inCamp()) E.useWaypoint('camp'); E.goScene('ac_dorm'); const ny3=E.nextYear(); out.push({id:'── 進入第三學年 '+ny3,deaths:0,turns:0,arena:'',lvl:'',clv:'',carried:'',fed:'',cores:'',main:'',mainN:'',aff:'',rage:'',stage:'',evo:'',miss:'',rank:''});
for(let i=0;i<12;i++) out.push(runMonth());
S=E.state(); if(!E.inCamp()) E.useWaypoint('camp'); E.goScene('ac_dorm'); const en=E.graduate('escape'); out.push({id:'── 畢業典禮（帶著逃）：'+(en?en.outcome+' '+en.beasts.map(x=>x.name+x.score+(x.stays?'留':'走')).join(' '):'無法畢業'),deaths:0,turns:0,arena:'',lvl:'',clv:'',carried:'',fed:'',cores:'',main:'',mainN:'',aff:'',rage:'',stage:'',evo:'',miss:'',rank:''});
return out;
}
"""
# 第一學年：每月一趟（系世界＝野外＋地城），第 4、8 月試煉加強版，第 12 月鬥技場
MONTHS = [['mist'], ['zb_f', 'zb_d'], ['dn_f', 'dn_d'], ['zb_t'], ['sh_f', 'sh_d'], ['sp_f', 'sp_d'], ['mc_f', 'mc_d'], ['dn_t'],
          ['rn_f', 'rn_d'], ['hp_f', 'hp_d'], ['mist'], ['arena']]
with sync_playwright() as p:
    b = p.chromium.launch()
    for run in range(runs):
        cfg_species = [3, 2, 0, 4][run % 4]
        pg = b.new_context(viewport={'width': 400, 'height': 860}).new_page()
        pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(1500)
        pg.locator('.classcard').nth(cfg_species).click(); pg.click('#btnStartGame'); pg.wait_for_timeout(300); 
        r = pg.evaluate(BOT, {'months': MONTHS, 'maxT': 2500, 'maxDeath': 3})
        print(f'--- 第 {run + 1} 次 ---')
        print('月份 | 倒下 | 回合 | 鬥技場 | 排名 | 等級/契約 | 帶回核心 | 餵 | 累計核心 | 主系(顆) | 好感 | 狂化 | 階段 | 進化 | 下一階還差')
        for x in r:
            print(f"{x['id']} | {x['deaths']} | {x['turns']} | {x['arena']} | {x['rank']} | {x['lvl']}/{x['clv']} | {x['carried']} | {x['fed']} | {x['cores']} | {x['main']}({x['mainN']}) | {x['aff']} | {x['rage']} | {x['stage']} | {x['evo']} | {x['miss']} {x.get('left','')}")
        pg.context.close()
    b.close()
