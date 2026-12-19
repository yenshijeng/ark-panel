"""ark M2 進化節奏試玩：python3 -I tools/ark_sim.py <repo> [次數]
本命獸（虎）從 1 級自然打上去（只用普通攻擊、血低補血），每打完一區回學院：
把撿到的核心全部餵掉（選主系前全餵；選了主系後只餵主系，其他留著），條件到了就進化。
看「打到第幾區、幾級時」到成長體／化形體，核心夠不夠、好感跟不跟得上。
（M3 換成方舟的世界與怪物後，用同一支再跑一次。）"""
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
function nearest(lv,p){ let best=null,bd=1e9; for(const m of lv.mons){ if(m.hp<=0||m.faction!=='enemy'||m.hidden) continue; if(!lv.vis[m.x+m.y*lv.w]) continue; const d=Math.max(Math.abs(m.x-p.x),Math.abs(m.y-p.y)); if(d<bd){bd=d;best=m;} } return [best,bd]; }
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
function runArea(id,maxT){
  S=E.state(); if(!S.wps.includes(id)) S.wps.push(id); E.useWaypoint(id); S=E.state();
  const r={id,deaths:0,turns:0,start:S.lv.mons.filter(m=>m.faction==='enemy').length};
  for(let t=0;t<maxT;t++){
    S=E.state(); const lv=S.lv,p=S.p;
    if(S.dead){ r.deaths++; if(r.deaths>=cfg.maxDeath) break; E.respawn(); E.useWaypoint(id); continue; }
    alloc();
    if(p.hp<S.st.maxhp*0.35){ p.hp=Math.min(S.st.maxhp,p.hp+Math.round(S.st.maxhp*0.5)); }
    const [m,d]=nearest(lv,p); const g=!m&&grab(lv,p);
    if(m){ if(d===1) E.move(Math.sign(m.x-p.x),Math.sign(m.y-p.y)); else { const s=stepTo(lv,p,m.x,m.y); if(s) E.move(s[0],s[1]); else E.wait(); } }
    else if(g){ E.move(g[0],g[1]); }
    else { const alive=lv.mons.filter(x=>x.hp>0&&x.faction==='enemy').length; const boss=lv.mons.find(x=>x.boss&&x.hp>0);
      if(boss){ const s=stepTo(lv,p,boss.x,boss.y); if(s){ E.move(s[0],s[1]); if(E.state().turnPending) step(); r.turns++; continue; } }
      if(alive<=r.start*0.15) break;
      const s=explore(lv,p); if(s) E.move(s[0],s[1]); else break; }
    if(E.state().turnPending) step(); r.turns++;
  }
  S=E.state(); const p=S.p;
  const cores=E.coreList().reduce((a,c)=>a+c.n,0);
  const c=camp(); const q=E.state().p;
  return Object.assign(r,{lvl:q.lvl,clv:S.ext.clv,carried:cores,fed:c.fed,evo:c.evo,stage:D.EVO.stages[q.evo],main:q.main||'',mainN:q.main?q.bc[q.main]:0,cores:q.cores,aff:q.aff,rage:Math.round(q.rage.v),miss:E.evoCheck(q).miss.join('、')});
}
const out=[]; for(const id of cfg.areas) out.push(runArea(id,cfg.maxT)); return out;
}
"""
AREAS = ['mist', 'wild1', 'crypt1', 'crypt2', 'swamp', 'village', 'sewer1', 'yard', 'abbey1', 'abbey2', 'abbey3']
with sync_playwright() as p:
    b = p.chromium.launch()
    for run in range(runs):
        pg = b.new_context(viewport={'width': 400, 'height': 860}).new_page()
        pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(1500)
        pg.locator('.classcard').nth(3).click(); pg.click('#btnStartGame'); pg.wait_for_timeout(300)
        have = pg.evaluate("()=>Object.keys(FP.DATA.AREAS)")
        r = pg.evaluate(BOT, {'areas': [a for a in AREAS if a in have], 'maxT': 2500, 'maxDeath': 3})
        print(f'--- 第 {run + 1} 次 ---')
        print('區域 | 倒下 | 回合 | 等級/契約 | 帶回核心 | 餵 | 累計核心 | 主系(顆) | 好感 | 狂化 | 階段 | 進化 | 下一階還差')
        for x in r:
            print(f"{x['id']} | {x['deaths']} | {x['turns']} | {x['lvl']}/{x['clv']} | {x['carried']} | {x['fed']} | {x['cores']} | {x['main']}({x['mainN']}) | {x['aff']} | {x['rage']} | {x['stage']} | {x['evo']} | {x['miss']}")
        pg.context.close()
    b.close()
