/* fallen-panel 與 LunaTalk 的橋接（面板端）v1.0
 * 面板放在 LunaTalk 頁面的 iframe 裡（由 loader/loader.js 建立），用 postMessage 溝通。
 * AI 只負責演出（不改數值）：面板把「劇情節點」和狀態快照送進聊天，AI 的回覆由載入器讀回來，在面板的劇情頁顯示。
 * 面板 → 宿主：hello、fill(text,send)、arm(obj,tail)、min
 * 宿主 → 面板：hist(items,busy)、busy(on)、fillres(s)、consumed
 * 直接開網頁（沒有宿主）時 Bridge.on 為 false，劇情功能整個隱藏。 */
(function () {
  const FP = window.FP;
  const OPN = '[[' + 'ARK]]', CLS = '[[' + '/ARK]]';
  const TAIL0 = '（以上是面板狀態，下面是主角這一輪的行動。請直接用劇情回應：純演出，不寫數值、獎勵、物品；不替主角做決定；交談時由那位角色回應主角。）';
  // ark：底線（獸形不說話、不涉及親密；化形後成年）＋好感回報格式。整段不能有其他全形右括號，版面規則才藏得起來
  const TAIL_ARK = '（以上是面板狀態，下面是主角這一輪的行動。請直接用劇情回應：純演出，不寫數值、獎勵、物品；不替主角做決定；交談時由那位角色回應主角。契約獸在獸形時不會說人話、完全不涉及親密；化形後一律是成年人。某隻契約獸對主角的感情這一輪明顯變好或變壞時，在正文最後一段的句尾寫〔好感:牠的名字＋〕或〔好感:牠的名字－〕，每隻最多一次，沒有變化就不寫。）';
  // ark：每回合附上字數（卡片設定裡寫字數沒用，DS 只照每回合的提醒；實測會比要求少寫約兩成，所以目標寫高一點）
  // 大事件（破殼、第一夜、化形、試煉結果、魂核、畢業典禮…）寫長一點。這句也不能有全形右括號
  const ARK_BIG = ['hatch', 'firstNight', 'evolve', 'trial', 'soul', 'revive', 'rebirth', 'yearEnd', 'intimate', 'arena', 'dock', 'y3open', 'ending'];
  const arkLen = big => big === 2 ? '這一輪是全作的結局，正文寫 2000–2600 字：多寫場景細節、角色的動作與對白、每一隻契約獸的反應，但不替主角推進。' : big ? '這一輪正文寫 1500–1900 字：多寫場景細節、角色的動作與對白、契約獸的反應，但不替主角推進。'
    : '這一輪正文寫 1100–1500 字：多寫場景細節、角色的動作與對白、契約獸的反應，但不替主角推進。';
  const isBig = beats => (beats || []).some(b => b.k === 'ending') ? 2 : (beats || []).some(b => (ARK_BIG.includes(b.k) && (b.k !== 'evolve' || b.human)) || (b.k === 'event' && b.choice));
  const TAILF = big => FP.CONFIG.game === 'ark' ? TAIL_ARK.replace(/）$/, arkLen(big) + '）') : TAIL0;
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
      case 'event': return b.choice ? `【抉擇】${b.title}${b.see ? '（' + b.see.replace(/[（）]/g, '') + '）' : ''}：主角已經選了「${b.pick}」${b.res ? '，結果：' + b.res.replace(/。$/, '') : ''}。請直接演出主角這麼做的當下與結果，不要再讓主角選一次。` : `【劇情】${b.title}（${b.area}）。`;
      case 'boss': return `【劇情】${b.name}倒下了（${b.area}）。` + (b.see ? `這一幕要寫出：${b.see}。` : '');
      case 'death': return `【劇情】在${b.area}倒下${b.by ? '（' + b.by + '）' : ''}，醒來時回到了${FP.CONFIG.game === 'ark' ? '學院' : '營地'}。`;
      case 'corr': return `【劇情】腐化加深：${b.from}→${b.to}。`;
      case 'bounty': return `【劇情】主角在沉沙商都的懸賞從「${b.from}」變成「${b.to}」。城裡的人會照新的懸賞對待主角。`;
      case 'kira': return `【劇情】以女王的血封印第二封印時，綺菈自己做了決定：${b.see} 請照這個結果演出，讓這是她自己的選擇，主角不能替她決定。`;
      case 'chend': return `【章末】第 ${b.ch} 章結束。`;
      case 'evolve': return `【劇情】主角的契約獸${b.name}（${b.sp}）進化成了「${b.stage}」${b.br ? '，主系是' + b.br : ''}。` + (b.to === 4 ? '這是最後一階「究極體」——方舟要的就是長到這一步的獸。牠的獸形大到宿舍小院快裝不下，主系的力量完全成形；人形時和人幾乎沒有分別，只剩一點物種的特徵。學院的老師看牠的眼神變了（像在看一件成熟的作物），學生會開始在名冊上替牠留位置。請演出這一刻，讓牠自己開口，不替主角回應，不要說破方舟是什麼。' : b.to === 3 ? '牠早就能化形了；這一次是第 4 階「完全體」：獸形更大、更有壓迫感，主系的特徵（例如亡靈的冷光、龍鱗、機甲的金屬紋）連人形時也藏不住，學院裡的人開始注意到牠。請演出這一刻，讓牠自己開口，不替主角回應。' : b.human ? '這是牠第一次化形：光散去後，牠以人形（保留物種的耳、尾或羽等特徵，成年外表）站在主角面前，第一次能用人話和主角說話。請演出這一刻，讓牠自己開口，不替主角回應。' : '請演出進化當下牠外形與氣息的變化。');
      case 'notice': return `【劇情】${b.txt}。請演出主角看到公告的那一刻與學院裡的反應；學院的人只會說「畢業了」，不要說破真相。`;
      case 'month': return `【劇情】學院進入${b.label}。` + (b.trial ? `這個月是試煉（${b.trial}）。` : `探索之門開了：${b.doors}。`) + '請用一兩句帶過學院的日常變化。';
      case 'trial': return `【劇情】試煉（${b.world}）結束：主角拿到 ${b.score} 分，全年級第 ${b.rank} 名（共 ${b.of} 人）${b.failed ? '，這趟帶去的契約獸全都倒下了' : ''}。請演出公告板前同學們的反應。`;
      case 'dorm': return `【劇情】主角在宿舍小院陪${b.name}（${b.sp}，${b.form}，關係「${b.aff}」）待了一晚。請演出牠的反應${b.form === '人形' ? '；化形後是成年人，會說話' : '；獸形不會說話'}。`;
      case 'intimate': return `【劇情】主角邀請已經化形的${b.name}（成年人形）到「${b.place || '你的寢室'}」私下相處${b.see ? '：' + b.see : ''}。那裡只有他們兩個。依牠的個性和兩人的關係演出，雙方自願；不替主角做決定。`;
      case 'sold': return `【劇情】主角把契約獸${b.name}（${b.sp}）賣給了校門外的老鼬。請演出交接的場面。`;
      case 'soul': return `【劇情】契約獸${b.name}（${b.sp}）在${b.area}死去，身體散成光，留下一顆魂核。請演出這一刻，不替主角下結論。`;
      case 'soulGone': return `【劇情】${b.name}的魂核熄滅了，再也喚不回來。`;
      case 'revive': return `【劇情】主角用魂燈芯喚回了${b.name}（${b.sp}），牠記得一切。請演出重逢。`;
      case 'rebirth': return `【劇情】${b.name}（${b.sp}）的魂核在孵化廊重新變成蛋，破殼後是幼體，不記得學過的招式，卻記得主角。`;
      case 'yearEnd': return '【劇情】' + (((FP.DATA.YEAR_END || {})[b.y] || {}).ai || '第 ' + b.y + ' 學年結束。請演出學年最後一晚。');
      case 'ending': {
        const R = FP.DATA.ENDING, bs = (b.beasts || []).map(x => `${x.name}（${x.sp}・${x.stage}）${x.stays ? '選擇了主角' : '沒有選擇主角'}：${x.fate}`).join('；');
        const head = b.early ? '【結局・提前畢業】主角在第三學年第一學期末接受了「提前畢業推薦」，沒有等到畢業典禮，天一亮就到碼頭交出了契約。' :
          b.route === 'escape' ? '【結局・畢業典禮】畢業典禮那天天亮之前，大禮堂裡還在準備唸三年級的名字，主角選擇了「帶著逃」。' :
          `【結局・畢業典禮】大禮堂裡，院方唸著三年級的名字，一個一個上台交還契約。輪到主角時，主角選擇了「${R.routes[b.route]}」。`;
        const fox = b.early ? '' : `夏槿的白狐：${R.fox[b.fox]}。`;
        const res = R.outcome[b.outcome] + (b.means && b.route === 'escape' ? `（離開靠的是：${b.means}）` : '');
        return `${head}結果：${res}每隻契約獸各自做了決定（面板已經算好，請照這個演，不要改）：${bs}。${fox}這是全作的結局。真相（方舟是一台在崩塌的世界之間航行的古老機器、獸被放進崩塌的世界撐住它、畢業生被送回原本的世界慢慢忘記）現在可以全部說出來。請演出這一場：典禮或碼頭、每一隻獸的最後一刻（選擇主角的和沒有選擇主角的都要寫到）、主角身邊的人；最後用一段「很久以後」收尾，寫出主角和牠們各自的去處。`;
      }
      case 'y3open': return `【劇情】第三學年開學典禮。三年級第一次被叫到大禮堂前排，院方光明正大地說明畢業典禮的流程：典禮上三年級把契約交還給學院，獸「由方舟照顧」，這是學院最高的榮譽。主角坐在去年白若蘅坐的位置；新的學生會長是穆星禮${b.pres ? '；祁朔坐在主角旁邊' : ''}。請演出典禮和之後的夜晚：同學們的反應、主角的獸聽到「交還」兩個字時的樣子。主角已經見過牧場外圍的圍欄，但還不知道方舟是什麼、獸會被帶去哪裡、畢業的人去了哪裡——這一年才會慢慢查明，不要說破。`;
      case 'dock': return `【劇情】第${b.y === 2 ? '二' : b.y}學年開學前夜。學院派主角去碼頭接新生：主角提著燈，站在一年前學姊夏槿等主角的位置（夏槿已經不在了）。霧裡沒有船夫的渡船靠岸，下船的是新生${b.fresh}，主角的${b.who}，懷裡抱著剛破殼的${b.fb}，叫主角「${b.sen}」。請演出主角叫出對方名字、接人、帶路回學院的那段夜路；主角怎麼對待新生由主角決定。`;
      case 'affUp': return `【劇情】${b.name}（${b.sp}）對主角的感情變成了「${b.stage}」。請在這一輪自然地演出一個看得出變化的小動作${b.human ? '或一句話' : '（獸形不會說話）'}。`;
      case 'rage': return `【劇情】${b.name}（${b.sp}）吃了太多不合的核心，狂化到了「${b.stage}」：眼神發紅、不太聽話。請演出牠的異狀，不要寫成牠傷害主角。`;
      case 'release': return b.fresh ? `【劇情】主角放走了剛締約的${b.name}（${b.sp}幼體），沒有帶牠回宿舍。` : `【劇情】主角在宿舍解除了和${b.name}（${b.sp}，${b.stage}，關係「${b.aff}」）的契約。請演出放生的場面：牠的反應、另外兩隻的反應，以及校門外來收走牠的人。不替主角下結論。`;
      case 'hatch': return `【劇情】入學當晚，學院的孵化廊。主角走過一排排發光的蛋，有一顆回應了主角：破殼的是一隻${b.sp}的幼體，主角替牠取名${b.name}（化形後是${b.bsex}性）。牠的性格偏${b.temper || '黏人'}。請演出破殼與第一次對視：照主角的名字、性別、年齡、身分與外貌寫出主角；幼體只會叫、會蹭人，不會說話。帶主角來的學姊夏槿在一旁看著。結尾停在幼體做出一個動作、等主角回應的地方，不替主角回應。`;
      case 'resume': return `【劇情】這是新開的對話，接續之前的進度（學年、月份、契約獸的階段與好感都在面板狀態裡）。請從主角目前所在的「${b.where}」接著演出一段簡短的場景，自然帶出主角現在的處境與身邊的契約獸，結尾停在主角可以行動的地方，不替主角做決定。這一輪只是接續，不寫好感標記。`;
      case 'firstNight': return `【劇情】破殼之後，學姊夏槿帶主角認識學院：課程表、公告板上的排名、一整排的探索之門，最後提醒「別一個人去校門外，那裡有人會跟你買東西」。接著到宿舍小院，同寮的兩個一年級生初見：溫禾（女）抱著她的兔，很友善；祁朔（男）腳邊趴著他的虎，已經在打量主角的獸、盤算著什麼。小院裡只有一個窩，${b.name}擠到主角床邊睡。結尾停在宿舍的夜晚，讓主角回應。`;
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
      case 'notice': return '公告板';
      case 'month': return b.label;
      case 'trial': return `試煉第 ${b.rank} 名`;
      case 'dorm': return '陪' + b.name;
      case 'intimate': return '和' + b.name + '私下相處';
      case 'sold': return '賣掉' + b.name;
      case 'soul': return b.name + '死去';
      case 'soulGone': return b.name + '的魂核熄滅';
      case 'revive': return '喚回' + b.name;
      case 'rebirth': return b.name + '重生';
      case 'yearEnd': return '第 ' + b.y + ' 學年結束';
      case 'dock': return '去碼頭接新生';
      case 'y3open': return '三年級的開學典禮';
      case 'ending': return b.early ? '提前畢業' : '畢業典禮';
      case 'affUp': return b.name + '：' + b.stage;
      case 'rage': return b.name + '狂化：' + b.stage;
      case 'release': return '放生' + b.name;
      case 'hatch': return '破殼：' + b.name;
      case 'firstNight': return '宿舍的第一夜';
      case 'resume': return '接續存檔';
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
    if (o.npc && o.npc.priv) lines.push(`【私下相處：${o.npc.name}】主角邀請${o.npc.name}到「${o.npc.priv.name}」，那裡只有你們兩個人。${o.text ? '主角說：' + o.text : ''}請照${o.npc.name}的個性、${FP.CONFIG.game === 'ark' ? '兩人至今的相處' : '主角的腐化階段與兩人的關係'}演出回應：可以答應、猶豫或拒絕；答應的話，場景轉到那裡，不受旁人打擾。${FP.CONFIG.game === 'ark' ? '雙方都是成年人，一切出於自願。' : ''}`);
    else if (o.npc) lines.push(`【交談：${o.npc.name}】${o.text ? o.text : '（走過去搭話）'}`);
    else if (o.text) lines.push(o.text);
    const snap = Object.assign(E.snapshot(), { beats: beats.map(b => b.see || b.res ? Object.fromEntries(Object.entries(b).filter(([k]) => k !== 'see' && k !== 'res')) : b) });   // 情況與結果已經寫在下面那行，狀態裡不重複
    if (o.npc) snap.npc = { name: o.npc.name, title: o.npc.title || '', line: o.npc.line || '' };
    if (o.npc && o.npc.priv) snap.npc.private = { place: o.npc.priv.name, see: o.npc.priv.see };
    // 狀態放前面、主角的行動放最後：實測（Sonnet 4.5）狀態放在最後時，AI 會把整則當成設定，只回「OK」
    return { text: OPN + JSON.stringify(snap) + CLS + TAILF(isBig(beats)) + '\n\n' + lines.join('\n'), n: beats.length };
  };
  // 送出：填入聊天輸入框並按送出（由載入器代按）
  B.send = function (o) {
    if (!B.on) return false;
    if (B.busy) { B.note = 'AI 還在回覆，等它寫完再送。'; changed(); return false; }
    const c = B.compose(o || {});
    if (!c.text.trim()) return false;
    post({ t: 'fill', text: c.text, send: true, keep: true });
    FP.E.clearBeats(c.n); if (FP.E.markTalked) FP.E.markTalked();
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
    post({ t: 'arm', obj: snap, tail: TAILF(isBig(FP.E.beats())), lines: FP.E.beats().map(B.beatLine).filter(Boolean) });
  };
  B.min = () => post({ t: 'min' });
  // 同步碼備份到 LunaTalk 頁面（換卡也讀得到；空字串＝移除）
  B.cloudCode = c => post({ t: 'cloud', code: c || '' });
  B.post = post;

  // 開新對話：開場白之後沒有任何訊息、而存檔已經跟 AI 講過話 → 問玩家要接續還是開新局（等 3 秒，避免頁面還沒載完就誤判）
  // DS 偶爾把標籤吐壞，正文出現「【夏hc-d">【夏槿】」：劇情頁顯示前把殘渣拿掉
  const GARBLE = /【[^【】<>\n]{0,10}?-?[a-z]{1,3}["'”]>(?=【)/g;
  function unGarble(v) {
    if (typeof v === 'string') return v.replace(GARBLE, '').replace(/(^|[^\w])hc-[a-z]+["'”]>/g, '$1');
    if (Array.isArray(v)) return v.map(unGarble);
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = unGarble(v[k]); return o; }
    return v;
  }
  B.unGarble = unGarble;
  let askT = 0, asked = false;
  function askCheck() {
    if (B.items.length) { clearTimeout(askT); askT = 0; asked = false; return; }
    if (asked || askT || !FP.E.talked || !FP.E.talked()) return;
    askT = setTimeout(() => { askT = 0; if (!B.items.length && !asked && FP.E.talked()) { asked = true; if (FP.askResume) FP.askResume(); } }, 3000);
  }
  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.lt !== 1 || e.source !== window.parent) return;
    if (d.t === 'hist') { B.items = unGarble(d.items || []); askCheck(); if (FP.E.aiAff) FP.E.aiAff(B.items); if (typeof d.busy === 'boolean') B.busy = d.busy; if (!B.busy && /回覆中/.test(B.note)) B.note = ''; changed(); }
    else if (d.t === 'busy') { B.busy = !!d.on; if (!B.busy && /回覆中/.test(B.note)) B.note = ''; changed(); }
    else if (d.t === 'fillres') { if (d.s && d.s !== '已送出') { B.note = d.s; B.busy = false; } changed(); }
    else if (d.t === 'consumed') { FP.E.clearBeats(); if (FP.E.markTalked) FP.E.markTalked(); armSig = ''; changed(); }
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
