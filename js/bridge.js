/* fallen-panel 與 LunaTalk 的橋接（面板端）v1.0
 * 面板放在 LunaTalk 頁面的 iframe 裡（由 loader/loader.js 建立），用 postMessage 溝通。
 * AI 只負責演出（不改數值）：面板把「劇情節點」和狀態快照送進聊天，AI 的回覆由載入器讀回來，在面板的劇情頁顯示。
 * 面板 → 宿主：hello、fill(text,send)、arm(obj,tail)、min
 * 宿主 → 面板：hist(items,busy)、busy(on)、fillres(s)、consumed
 * 直接開網頁（沒有宿主）時 Bridge.on 為 false，劇情功能整個隱藏。 */
(function () {
  const FP = window.FP;
  const OPN = '[[' + 'ARK]]', CLS = '[[' + '/ARK]]';
  const TAIL = '（以上是面板狀態，下面是主角這一輪的行動。請直接用劇情回應：純演出，不寫數值、獎勵、物品；不替主角做決定；交談時由那位角色回應主角。）';
  const B = FP.Bridge = {
    on: window.parent !== window,
    ready: false, busy: false, items: [], note: '',
    onChange: null
  };
  function post(m) { try { window.parent.postMessage(Object.assign({ lt: 1, fp: 1 }, m), '*'); } catch (e) {} }
  function changed() { if (B.onChange) B.onChange(); }

  // 劇情節點 → 給 AI 看的一行字
  B.beatLine = function (b) {
    switch (b.k) {
      case 'arena': return b.champ ? '【劇情】主角在第一學年的鬥技場三戰全勝。請演出看台與學生會的反應，祁朔的不甘心，以及主角的契約獸。'
        : b.win === undefined ? `【劇情】鬥技場第 ${b.bout} 場開始，對手是同學${b.foe}（打法：${b.style}；獸隊：${b.team}）。請演出入場與對手的一句話，不描寫勝負。`
        : b.win ? `【劇情】主角在鬥技場第 ${b.bout} 場贏了${b.foe}。請演出${b.foe}輸了之後的反應。` : `【劇情】主角在鬥技場第 ${b.bout} 場輸給了${b.foe}（${b.why || '倒下'}）。請演出輸了之後的場面，不替主角下結論。`;
      case 'area': return `【劇情】第一次踏入${b.area}。` + (b.see ? `主角會看見：${b.see}（只描寫看見，不替主角下結論）。` : '');
      case 'event': return b.choice ? `【抉擇】${b.title}：主角已經選了「${b.pick}」。請直接演出主角這麼做的當下與結果，不要再讓主角選一次。` : `【劇情】${b.title}（${b.area}）。`;
      case 'boss': return `【劇情】${b.name}倒下了（${b.area}）。` + (b.see ? `這一幕要寫出：${b.see}。` : '');
      case 'death': return `【劇情】在${b.area}倒下${b.by ? '（' + b.by + '）' : ''}，醒來時回到了營地。`;
      case 'corr': return `【劇情】腐化加深：${b.from}→${b.to}。`;
      case 'bounty': return `【劇情】主角在沉沙商都的懸賞從「${b.from}」變成「${b.to}」。城裡的人會照新的懸賞對待主角。`;
      case 'kira': return `【劇情】以女王的血封印第二封印時，綺菈自己做了決定：${b.see} 請照這個結果演出，讓這是她自己的選擇，主角不能替她決定。`;
      case 'chend': return `【章末】第 ${b.ch} 章結束。`;
      case 'evolve': return `【劇情】主角的契約獸${b.name}（${b.sp}）進化成了「${b.stage}」${b.br ? '，主系是' + b.br : ''}。` + (b.human ? '這是牠第一次化形：光散去後，牠以人形（保留物種的耳、尾或羽等特徵，成年外表）站在主角面前，第一次能用人話和主角說話。請演出這一刻，讓牠自己開口，不替主角回應。' : '請演出進化當下牠外形與氣息的變化。');
      case 'month': return `【劇情】學院進入${b.label}。` + (b.trial ? `這個月是試煉（${b.trial}）。` : `探索之門開了：${b.doors}。`) + '請用一兩句帶過學院的日常變化。';
      case 'trial': return `【劇情】試煉（${b.world}）結束：主角拿到 ${b.score} 分，全年級第 ${b.rank} 名（共 ${b.of} 人）${b.failed ? '，這趟三隻都倒下了' : ''}。請演出公告板前同學們的反應。`;
      case 'dorm': return `【劇情】主角在宿舍小院陪${b.name}（${b.sp}，${b.form}，關係「${b.aff}」）待了一晚。請演出牠的反應；獸形不會說話。`;
      case 'intimate': return `【劇情】主角邀請已經化形的${b.name}（成年人形）在宿舍房裡私下相處。依牠的個性和兩人的關係演出，雙方自願；不替主角做決定。`;
      case 'sold': return `【劇情】主角把契約獸${b.name}（${b.sp}）賣給了校門外的老鼬。請演出交接的場面。`;
      case 'soul': return `【劇情】契約獸${b.name}（${b.sp}）在${b.area}死去，身體散成光，留下一顆魂核。請演出這一刻，不替主角下結論。`;
      case 'soulGone': return `【劇情】${b.name}的魂核熄滅了，再也喚不回來。`;
      case 'revive': return `【劇情】主角用魂燈芯喚回了${b.name}（${b.sp}），牠記得一切。請演出重逢。`;
      case 'rebirth': return `【劇情】${b.name}（${b.sp}）的魂核在孵化廊重新變成蛋，破殼後是幼體，不記得學過的招式，卻記得主角。`;
      case 'yearEnd': return '【劇情】第一學年結束。三年級的畢業典禮上，學姊夏槿上台領了證書，之後再也沒有人見過她；她的白狐不在畢業名單上。學生會長白若蘅第一次對主角說：「別升得太快。」請演出典禮與之後的夜晚。';
      case 'capture': return `【劇情】主角在${b.area}和一隻野生的${b.sp}幼體締約了，牠叫${b.name}。牠還是幼體，只會叫、會蹭人，不會說話。`;
      case 'south': return `【劇情】第 1 章結束後，主角跟著商隊南下，抵達沉沙商都城外的商隊驛站「七泉驛」，第 2 章開始。這一幕要寫出：${b.see}。結尾停在主角剛抵達驛站、可以開始行動的地方。`;
      case 'arrive': return '【劇情】主角剛走進灰燼哨站，伊蘿絲修女迎上來，拉著主角到篝火邊替手臂的傷口包紮。請演出這一場：照主角的名字、性別、職業與外貌寫出主角的樣子；伊蘿絲邊包紮邊說話，篝火旁的人也注意到了新來的人。結尾停在伊蘿絲問主角一個問題（例如這七天去了哪裡），讓主角回應，不替主角回答。';
      default: return '';
    }
  };
  B.beatShort = function (b) {
    switch (b.k) {
      case 'arena': return b.champ ? '鬥技場全勝' : b.win === undefined ? '鬥技場對' + b.foe : (b.win ? '贏了' : '輸給') + b.foe;
      case 'area': return '踏入' + b.area;
      case 'event': return (b.choice ? '抉擇：' : '') + b.title.replace(/^抉擇.　/, '');
      case 'boss': return b.name + '倒下';
      case 'death': return '倒下';
      case 'corr': return '腐化：' + b.to;
      case 'bounty': return '懸賞：' + b.to;
      case 'kira': return b.fate === 'alive' ? '綺菈留在了金頂宮' : '綺菈封住了封印';
      case 'chend': return '章末';
      case 'evolve': return b.name + '進化：' + b.stage;
      case 'month': return b.label;
      case 'trial': return `試煉第 ${b.rank} 名`;
      case 'dorm': return '陪' + b.name;
      case 'intimate': return '和' + b.name + '私下相處';
      case 'sold': return '賣掉' + b.name;
      case 'soul': return b.name + '死去';
      case 'soulGone': return b.name + '的魂核熄滅';
      case 'revive': return '喚回' + b.name;
      case 'rebirth': return b.name + '重生';
      case 'yearEnd': return '第一學年結束';
      case 'capture': return '締約：' + b.name;
      case 'south': return '南下沉沙商都';
      case 'arrive': return '伊蘿絲替你包紮';
      default: return '';
    }
  };
  // 組成要送出的訊息：可見的文字＋藏起來的狀態區塊（版面規則會把區塊換成「🐾 已附遊戲狀態」）
  B.compose = function (o) {
    const E = FP.E, beats = E.beats();
    const lines = beats.map(B.beatLine).filter(Boolean);
    if (o.npc && o.npc.priv) lines.push(`【私下相處：${o.npc.name}】主角邀請${o.npc.name}到「${o.npc.priv.name}」，那裡只有你們兩個人。${o.text ? '主角說：' + o.text : ''}請照${o.npc.name}的個性、主角的腐化階段與兩人的關係演出回應：可以答應、猶豫或拒絕；答應的話，場景轉到那裡，不受旁人打擾。`);
    else if (o.npc) lines.push(`【交談：${o.npc.name}】${o.text ? o.text : '（走過去搭話）'}`);
    else if (o.text) lines.push(o.text);
    const snap = Object.assign(E.snapshot(), { beats });
    if (o.npc) snap.npc = { name: o.npc.name, title: o.npc.title || '', line: o.npc.line || '' };
    if (o.npc && o.npc.priv) snap.npc.private = { place: o.npc.priv.name, see: o.npc.priv.see };
    // 狀態放前面、主角的行動放最後：實測（Sonnet 4.5）狀態放在最後時，AI 會把整則當成設定，只回「OK」
    return { text: OPN + JSON.stringify(snap) + CLS + TAIL + '\n\n' + lines.join('\n'), n: beats.length };
  };
  // 送出：填入聊天輸入框並按送出（由載入器代按）
  B.send = function (o) {
    if (!B.on) return false;
    if (B.busy) { B.note = 'AI 還在回覆，等它寫完再送。'; changed(); return false; }
    const c = B.compose(o || {});
    if (!c.text.trim()) return false;
    post({ t: 'fill', text: c.text, send: true, keep: true });
    FP.E.clearBeats(c.n);
    B.busy = true; B.note = '已送出，AI 回覆中…';
    changed();
    return true;
  };
  // 平常就把狀態交給載入器：玩家在原生聊天自己打字時，載入器會在送出前附上
  let armSig = '';
  B.arm = function () {
    if (!B.on || !B.ready) return;
    const snap = Object.assign(FP.E.snapshot(), { beats: FP.E.beats() });
    const sig = JSON.stringify(snap);
    if (sig === armSig) return;
    armSig = sig;
    post({ t: 'arm', obj: snap, tail: TAIL, lines: FP.E.beats().map(B.beatLine).filter(Boolean) });
  };
  B.min = () => post({ t: 'min' });
  // 同步碼備份到 LunaTalk 頁面（換卡也讀得到；空字串＝移除）
  B.cloudCode = c => post({ t: 'cloud', code: c || '' });
  B.post = post;

  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.lt !== 1 || e.source !== window.parent) return;
    if (d.t === 'hist') { B.items = d.items || []; if (typeof d.busy === 'boolean') B.busy = d.busy; if (!B.busy && /回覆中/.test(B.note)) B.note = ''; changed(); }
    else if (d.t === 'busy') { B.busy = !!d.on; if (!B.busy && /回覆中/.test(B.note)) B.note = ''; changed(); }
    else if (d.t === 'fillres') { if (d.s && d.s !== '已送出') { B.note = d.s; B.busy = false; } changed(); }
    else if (d.t === 'consumed') { FP.E.clearBeats(); armSig = ''; changed(); }
    else if (typeof d.t === 'string' && d.t.indexOf('model:') === 0 && window.LTModelUI) { LTModelUI.handle(d); if (B.onModel) B.onModel(); }
    else if (d.t === 'ctx') { B.role = d.role || ''; changed(); if (FP.Cloud) FP.Cloud.host(d.cloud || ''); }
  });
  B.start = function () {
    if (!B.on) return;
    B.ready = true;
    post({ t: 'hello', ver: '1.0' });
    setInterval(B.arm, 1500);
  };
})();
