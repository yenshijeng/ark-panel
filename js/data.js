// fallen-panel M1 — 資料表（地形、區域、怪物、裝備、詞綴、技能）
(function () {
  const FP = window.FP;
  const D = FP.DATA = {};

  D.TILE = { WALL: 0, FLOOR: 1, DOWN: 2, UP: 3, TENT: 4, FIRE: 5, PORTAL: 6, WP: 7, BOX: 8, NEXT: 9, WATER: 10, QUICK: 11 };   // QUICK：流沙（走得進去，下一回合動不了）
  D.SOLID = [0, 4, 5, 8, 10];   // 走不過去的圖塊（水看得穿、走不過）

  // 區域：第 1 章
  // 連接：up＝往回（入口 ▲）；next＝往下一個野外（最遠處 »）；down＝主線往下（最遠處 ▼）；side＝支線地城（中段 ▼）
  // style：畫面樣式；gen：野外生成參數（wall 牆密度、water 水窪）
  // dens：怪物密度倍率；safe：入口附近幾格內不放怪；firstElite：第一群必定精英；elite：精英出現率（預設 D.ELITE.chance）
  // event／eventAt：事件點（D.EVENTS）；eventAt 是離入口的距離比例，或 'last'（地城最後一個房間）
  D.AREAS = {
    camp:    { id: 'camp',    name: '方舟學院',     type: 'camp',    w: 24, h: 18, mlvl: 0,
               monsters: [], camp: 'academy', fixCamp: 'academy', wp: true },
    // ark M3：第一學年的世界。系世界＝野外＋地城 1 層；試煉加強版（_t）由程式從地城複製產生
    // world：所屬世界（圖鑑、開門用）；core：這裡的怪物掉哪一系（怪物自己有寫的以怪物為準）；noCore：不掉核心
    mist:  { id: 'mist', world: 'mist', name: '迷霧森林', type: 'field', style: 'wild', w: 36, h: 28, mlvl: 1, coreDrop: 0.12,
             see: '終年不散的白霧裡，樹根間有幼小的獸影竄過，遠處傳來細細的叫聲',
             monsters: ['wisp', 'wisp', 'wildFox', 'wildDog', 'wildCat', 'wildTiger', 'wildHawk', 'wildRabbit'], up: 'camp', wp: true },
    zb_f:  { id: 'zb_f', world: 'zb', name: '喪屍圍城・封鎖的商店街', type: 'field', style: 'city', w: 38, h: 28, mlvl: 2, gen: { wall: 0.38 },
             see: '鐵捲門半拉的商店街，路障和翻倒的推車堵住出口，櫥窗後面有東西在拍玻璃',
             monsters: ['wanderer', 'wanderer', 'runner', 'bloatz', 'cubZb'], up: 'camp', side: 'zb_d', wp: true },
    zb_d:  { id: 'zb_d', world: 'zb', name: '商店街・地下停車場', type: 'dungeon', style: 'sewer', w: 30, h: 22, mlvl: 3, dens: 2.0,
             see: '停電的地下停車場，車頂上趴著不動的人影，警報器斷斷續續地響', trialBoss: 'butcher',
             monsters: ['wanderer', 'runner', 'bloatz'], up: 'zb_f' },
    dn_f:  { id: 'dn_f', world: 'dn', name: '恐龍島・海岸叢林', type: 'field', style: 'swamp', w: 38, h: 28, mlvl: 2, gen: { wall: 0.40, water: 0.30 },
             see: '巨大的蕨葉蓋住天空，沙灘上有一串比人還大的腳印通往叢林深處',
             monsters: ['raptor', 'raptor', 'ankylo', 'ptero', 'cubDn'], up: 'camp', side: 'dn_d', wp: true },
    dn_d:  { id: 'dn_d', world: 'dn', name: '海岸叢林・岩洞', type: 'dungeon', style: 'mine', w: 30, h: 22, mlvl: 3, dens: 2.0,
             see: '潮濕的岩洞，地上散著啃乾淨的骨頭，深處有低沉的呼吸聲', trialBoss: 'tyrant',
             monsters: ['raptor', 'ankylo', 'ptero'], up: 'dn_f' },
    sh_f:  { id: 'sh_f', world: 'sh', name: '深海郵輪・傾斜的甲板', type: 'field', style: 'canal', w: 38, h: 28, mlvl: 3, gen: { wall: 0.40, water: 0.25 },
             see: '整艘郵輪斜斜地沉向海面，甲板上的躺椅滑成一堆，海水從欄杆外湧上來',
             monsters: ['drowned', 'drowned', 'tentacleS', 'sharkman', 'cubSh'], up: 'camp', side: 'sh_d', wp: true },
    sh_d:  { id: 'sh_d', world: 'sh', name: '傾斜的甲板・底層貨艙', type: 'dungeon', style: 'well', w: 30, h: 22, mlvl: 4, dens: 2.0,
             see: '半淹的貨艙，貨櫃浮在水裡互相撞擊，水面下有影子游過', trialBoss: 'captain',
             monsters: ['drowned', 'tentacleS', 'sharkman'], up: 'sh_f' },
    sp_f:  { id: 'sp_f', world: 'sp', name: '太空站異形・停電的居住區', type: 'field', style: 'palace', w: 38, h: 28, mlvl: 3, gen: { wall: 0.42 },
             see: '只剩緊急燈的太空站居住區，牆上黏著半透明的膜，通風口傳來窸窣聲',
             monsters: ['hugger', 'worker', 'worker', 'spitter', 'cubSp'], up: 'camp', side: 'sp_d', wp: true },
    sp_d:  { id: 'sp_d', world: 'sp', name: '停電的居住區・通風管線', type: 'dungeon', style: 'abbey', w: 30, h: 22, mlvl: 4, dens: 2.0,
             see: '低矮的維修管線，管壁被酸液蝕出一個個洞，深處有一團發光的卵', trialBoss: 'nestguard',
             monsters: ['hugger', 'worker', 'spitter'], up: 'sp_f' },
    mc_f:  { id: 'mc_f', world: 'mc', name: '機械廢墟・生鏽的工廠區', type: 'field', style: 'yard', w: 38, h: 28, mlvl: 3, gen: { wall: 0.36 },
             see: '停擺的生產線一路延伸，生鏽的機械臂偶爾抽動一下，巡邏燈還在轉',
             monsters: ['patrol', 'patrol', 'welder', 'guarddog', 'cubMc'], up: 'camp', side: 'mc_d', wp: true },
    mc_d:  { id: 'mc_d', world: 'mc', name: '生鏽的工廠區・熔爐地下室', type: 'dungeon', style: 'mine', w: 30, h: 22, mlvl: 4, dens: 2.0,
             see: '熔爐還沒冷，地下室熱得發紅，控制台上的螢幕一直重複同一行錯誤訊息', trialBoss: 'foreman',
             monsters: ['patrol', 'welder', 'guarddog'], up: 'mc_f' },
    rn_f:  { id: 'rn_f', world: 'rn', name: '古代遺跡・外圍', type: 'field', style: 'sand', w: 36, h: 28, mlvl: 3, noCore: true, gen: { wall: 0.40, quick: 0.05 },
             see: '半埋在沙裡的石柱和台階，石縫裡刻著看不懂的符文，有些地面一踩就陷',
             monsters: ['statue', 'snake', 'arrowTower', 'cubRn'], up: 'camp', side: 'rn_d', wp: true, matDrop: { id: 'rune', chance: 0.25 } },
    rn_d:  { id: 'rn_d', world: 'rn', name: '古代遺跡・內殿', type: 'dungeon', style: 'tomb', w: 30, h: 22, mlvl: 4, dens: 2.0, noCore: true,
             see: '內殿的牆上整面刻著獸與人並肩的壁畫，地上的機關還在運作',
             monsters: ['statue', 'snake', 'arrowTower'], up: 'rn_f', matDrop: { id: 'rune', chance: 0.25 } },
    hp_f:  { id: 'hp_f', world: 'hp', name: '廢棄醫院・前庭', type: 'field', style: 'ruin', w: 34, h: 26, mlvl: 4, noCore: true, gen: { wall: 0.38 },
             see: '雜草長進候診區，救護車的門開著，大廳的燈一明一滅，像有人在裡面按開關',
             monsters: ['ghost', 'bedthing', 'headnurse'], up: 'camp', side: 'hp_d', wp: true },
    hp_d:  { id: 'hp_d', world: 'hp', name: '廢棄醫院・地下病房', type: 'dungeon', style: 'crypt', w: 30, h: 22, mlvl: 5, dens: 2.0, noCore: true, wick: true,
             see: '地下病房一排排的床，床單底下隆起人形；走廊盡頭有一盞還亮著的燈',
             monsters: ['ghost', 'bedthing', 'headnurse'], up: 'hp_f' },
    // ---- Y2-M2：系世界第 2 層（第二學年）。layer：第幾層 ----
    zb_f2: { id: 'zb_f2', world: 'zb', layer: 2, name: '喪屍圍城・淪陷的醫學中心', type: 'field', style: 'city', w: 40, h: 30, mlvl: 7, gen: { wall: 0.40 },
             see: '醫學中心的前廣場停滿翻倒的救護車，玻璃門上用血寫著「隔離區」，走廊深處有東西在尖叫',
             monsters: ['surgeonZ', 'isoZ', 'isoZ', 'screamer', 'cubZb2'], up: 'camp', side: 'zb_d2', wp: true },
    zb_d2: { id: 'zb_d2', world: 'zb', layer: 2, name: '醫學中心・手術樓層', type: 'dungeon', style: 'crypt', w: 32, h: 24, mlvl: 9, dens: 2.0,
             see: '一整層的手術室，無影燈還亮著，手術台上的東西全都坐了起來', trialBoss: 'deanZ',
             monsters: ['surgeonZ', 'isoZ', 'screamer'], up: 'zb_f2' },
    dn_f2: { id: 'dn_f2', world: 'dn', layer: 2, name: '恐龍島・火山谷地', type: 'field', style: 'sand', w: 40, h: 30, mlvl: 7, gen: { wall: 0.38, quick: 0.04 },
             see: '谷地裡冒著硫磺煙，黑色的岩漿河從山腳流過，天上灰燼像雪一樣落下',
             monsters: ['lavaHorn', 'ashPtero', 'raptorLead', 'raptorLead', 'cubDn2'], up: 'camp', side: 'dn_d2', wp: true },
    dn_d2: { id: 'dn_d2', world: 'dn', layer: 2, name: '火山谷地・熔岩洞', type: 'dungeon', style: 'mine', w: 32, h: 24, mlvl: 9, dens: 2.0,
             see: '洞壁被熔岩照得通紅，地面燙得冒煙，深處傳來比暴牙更沉的腳步聲', trialBoss: 'volcTyrant',
             monsters: ['lavaHorn', 'ashPtero', 'raptorLead'], up: 'dn_f2' },
    sh_f2: { id: 'sh_f2', world: 'sh', layer: 2, name: '深海郵輪・淹水的客艙', type: 'field', style: 'canal', w: 40, h: 30, mlvl: 8, gen: { wall: 0.42, water: 0.30 },
             see: '客艙走廊淹到膝蓋，水面漂著行李箱和房卡，遠處的宴會廳還有音樂在響',
             monsters: ['jellyCrew', 'jellyCrew', 'eels', 'band', 'cubSh2'], up: 'camp', side: 'sh_d2', wp: true },
    sh_d2: { id: 'sh_d2', world: 'sh', layer: 2, name: '淹水的客艙・宴會廳', type: 'dungeon', style: 'well', w: 32, h: 24, mlvl: 10, dens: 2.0,
             see: '水淹到桌面的宴會廳，水晶吊燈還在搖，舞台上有人在唱歌', trialBoss: 'singer',
             monsters: ['jellyCrew', 'eels', 'band'], up: 'sh_f2' },
    sp_f2: { id: 'sp_f2', world: 'sp', layer: 2, name: '太空站異形・蟲巢化的實驗艙', type: 'field', style: 'palace', w: 40, h: 30, mlvl: 8, gen: { wall: 0.44 },
             see: '實驗艙的牆整片被半透明的膜蓋住，膜底下的燈一明一滅，像在呼吸',
             monsters: ['parasci', 'cocoon', 'hunterBug', 'hunterBug', 'cubSp2'], up: 'camp', side: 'sp_d2', wp: true },
    sp_d2: { id: 'sp_d2', world: 'sp', layer: 2, name: '實驗艙・隔離培養室', type: 'dungeon', style: 'abbey', w: 32, h: 24, mlvl: 10, dens: 2.0,
             see: '培養槽一排排破著，標籤上寫著「07」的那一槽是空的', trialBoss: 'exp07',
             monsters: ['parasci', 'cocoon', 'hunterBug'], up: 'sp_f2' },
    mc_f2: { id: 'mc_f2', world: 'mc', layer: 2, name: '機械廢墟・失控的自動化城', type: 'field', style: 'yard', w: 40, h: 30, mlvl: 8, gen: { wall: 0.36 },
             see: '沒有人的街道上，紅綠燈照常切換，清掃機排成一列在掃同一塊地，天上有無人機在巡',
             monsters: ['sweeper', 'sweeper', 'drone', 'signal', 'cubMc2'], up: 'camp', side: 'mc_d2', wp: true },
    mc_d2: { id: 'mc_d2', world: 'mc', layer: 2, name: '自動化城・中控大樓', type: 'dungeon', style: 'mine', w: 32, h: 24, mlvl: 10, dens: 2.0,
             see: '大樓裡每一面螢幕都在播同一段廣播：「市民請留在室內」', trialBoss: 'cityCore',
             monsters: ['sweeper', 'sweeper', 'drone', 'signal'], up: 'mc_f2' },
    // ---- Y3-M2：系世界第 3 層（第三學年）----
    zb_f3: { id: 'zb_f3', world: 'zb', layer: 3, name: '喪屍圍城・病毒源頭的地下研究所', type: 'field', style: 'city', w: 40, h: 30, mlvl: 11, gen: { wall: 0.42 },
             see: '醫學中心底下還有一層：通風管裡結著黃色的膜，防疫部隊的封鎖線拉了三道，最後一道是從裡面拉的',
             monsters: ['labZ', 'labZ', 'hazmatZ', 'virusSac', 'cubZb3'], up: 'camp', side: 'zb_d3', wp: true },
    zb_d3: { id: 'zb_d3', world: 'zb', layer: 3, name: '地下研究所・零號隔離室', type: 'dungeon', style: 'crypt', w: 32, h: 24, mlvl: 13, dens: 2.0,
             see: '最深處的隔離室門上貼著「0」，玻璃從裡面被抓得全是白痕；牆上的病毒樣本一格一格都空了', trialBoss: 'patientZero',
             monsters: ['labZ', 'hazmatZ', 'virusSac'], up: 'zb_f3' },
    dn_f3: { id: 'dn_f3', world: 'dn', layer: 3, name: '恐龍島・暴君的巢穴', type: 'field', style: 'sand', w: 40, h: 30, mlvl: 11, gen: { wall: 0.36, quick: 0.04 },
             see: '火山口底下是一整片被踩平的盆地，到處是碎蛋殼和啃乾淨的骨頭，比暴牙更大的腳印一路通往洞窟',
             monsters: ['rexPup', 'rexPup', 'armorAnk', 'nestPtero', 'cubDn3'], up: 'camp', side: 'dn_d3', wp: true },
    dn_d3: { id: 'dn_d3', world: 'dn', layer: 3, name: '暴君的巢穴・產卵洞', type: 'dungeon', style: 'mine', w: 32, h: 24, mlvl: 13, dens: 2.0,
             see: '洞底堆著比人還高的蛋，有幾顆已經裂開；黑暗裡有東西在呼吸，每呼一口，洞壁上的灰就落一次', trialBoss: 'tyrantMother',
             monsters: ['rexPup', 'armorAnk', 'nestPtero'], up: 'dn_f3' },
    sh_f3: { id: 'sh_f3', world: 'sh', layer: 3, name: '深海郵輪・沉入海溝的船底', type: 'field', style: 'canal', w: 40, h: 30, mlvl: 12, gen: { wall: 0.42, water: 0.32 },
             see: '郵輪斷成兩截卡在海溝邊上，船底的貨艙裡沒有光，只有遠處一盞一盞會動的小燈',
             monsters: ['lantern', 'lantern', 'boneCrab', 'abyssTent', 'cubSh3'], up: 'camp', side: 'sh_d3', wp: true },
    sh_d3: { id: 'sh_d3', world: 'sh', layer: 3, name: '沉入海溝的船底・龍骨', type: 'dungeon', style: 'well', w: 32, h: 24, mlvl: 14, dens: 2.0,
             see: '船的龍骨一路伸進海溝，骨頭上纏滿了比船還粗的觸手；有什麼東西用整艘船當殼', trialBoss: 'trenchLord',
             monsters: ['lantern', 'boneCrab', 'abyssTent'], up: 'sh_f3' },
    sp_f3: { id: 'sp_f3', world: 'sp', layer: 3, name: '太空站異形・女王巢室', type: 'field', style: 'palace', w: 40, h: 30, mlvl: 12, gen: { wall: 0.44 },
             see: '整座太空站的核心艙被掏空，蟲巢從地板一路長到穹頂，空氣又熱又濕，到處都是產卵囊在跳',
             monsters: ['swarmer', 'swarmer', 'soldierBug', 'eggSac', 'cubSp3'], up: 'camp', side: 'sp_d3', wp: true },
    sp_d3: { id: 'sp_d3', world: 'sp', layer: 3, name: '女王巢室・王座', type: 'dungeon', style: 'abbey', w: 32, h: 24, mlvl: 14, dens: 2.0,
             see: '巢室正中央有一具比艙門還高的身體，腹部一直在動；所有的蟲都朝著那裡跪伏', trialBoss: 'queen',
             monsters: ['swarmer', 'soldierBug', 'eggSac'], up: 'sp_f3' },
    mc_f3: { id: 'mc_f3', world: 'mc', layer: 3, name: '機械廢墟・主機核心', type: 'field', style: 'yard', w: 40, h: 30, mlvl: 12, gen: { wall: 0.38 },
             see: '城市的地底是一整片伺服器陣列，冷卻管像河一樣流過，牆上的指示燈排成看不懂的字',
             monsters: ['repairSpider', 'dataGhost', 'dataGhost', 'firewall', 'cubMc3'], up: 'camp', side: 'mc_d3', wp: true },
    mc_d3: { id: 'mc_d3', world: 'mc', layer: 3, name: '主機核心・運算室', type: 'dungeon', style: 'mine', w: 32, h: 24, mlvl: 14, dens: 2.0,
             see: '運算室的正中央懸著一顆不停轉動的球，每轉一圈，城市裡就有一盞燈熄掉', trialBoss: 'mainframe',
             monsters: ['repairSpider', 'dataGhost', 'firewall'], up: 'mc_f3' },
    // ---- Y2-M5：第二學年末的試煉「牧場外圍」（學院後門外，方舟的船身上）----
    ranch_t: { id: 'ranch_t', world: 'ranch', name: '牧場外圍（試煉）', type: 'dungeon', style: 'yard', w: 34, h: 26, mlvl: 10, dens: 1.6,
               trial: true, up: 'camp', wp: true, elite: 0.15, boss: 'warden',
               see: '學院的後門外不是霧海，是一片看不到盡頭的金屬甲板——整座學院蓋在一艘巨大的方舟上。船身外掛著一排又一排的圍欄，裡面關著成熟的化形獸，毛色乾淨、被餵得很好，安靜得不像活的；有人叫牠們的名字，牠們只是慢慢轉過頭',
               monsters: ['herdDrone', 'herdDrone', 'penDog', 'penDog', 'feeder'] },
    // ---- Y3-M5：第三學年末的畢業試煉「方舟深處」（牧場外圍再往下，方舟的船腹）----
    ark_t: { id: 'ark_t', world: 'ark', name: '方舟深處（畢業試煉）', type: 'dungeon', style: 'mine', w: 36, h: 26, mlvl: 13, dens: 1.4,
             trial: true, up: 'camp', wp: true, elite: 0.15, boss: 'arkHeart',
             see: '牧場外圍的甲板底下還有很多層。管線像血管一樣爬滿牆，培養槽裡泡著一排排沉睡的究極體；走道兩側是一扇扇圓形的「投放口」，門後傳來崩塌的聲音。最深處有一顆很大的東西在跳，整艘船跟著它一起呼吸',
             monsters: ['arkHound', 'arkHound', 'repairArm', 'watchEye'] },
    arena: { id: 'arena', world: 'arena', name: '鬥技場', type: 'field', style: 'ruin', w: 22, h: 16, mlvl: 1, noCore: true, arena: true, safe: 0, gen: { wall: 0.12 },
             see: '圓形的石砌場地，看台上坐滿了同年級的學生，學生會的人站在場邊記分',
             monsters: [], up: 'camp', wp: true }
  };
  // 試煉 1、2 的加強版：系世界的地城，怪物 +2 級、最深處有首領，從學院直接進
  D.TRIAL = { mlvlUp: 2 };
  for (const id of Object.keys(D.AREAS)) {
    const a = D.AREAS[id];
    if (!a.trialBoss) continue;
    const tid = id.replace(/_d(\d?)$/, '_t$1');
    const deep = !!a.layer;   // 第二學年的試煉（第 2 層）+1 級；第三學年（第 3 層）跟地城同級（Y3-M3：第 4 月剛升三年級的試煉 4 局全倒）：只 +1 級、精英 15%（Y2 實測：+2 級、25% 精英幾乎每次全倒）
    D.AREAS[tid] = Object.assign({}, a, { id: tid, name: a.name + '（試煉）', mlvl: a.mlvl + D.TRIAL.mlvlUp - (a.layer >= 3 ? 2 : deep ? 1 : 0),
      boss: a.trialBoss, trial: true, up: 'camp', wp: true, elite: deep ? 0.15 : 0.25 });
  }
  // 世界（M4 開門、圖鑑用）
  D.WORLDS = {
    mist: { name: '迷霧森林', kind: 'aux', entry: 'mist' },
    zb: { name: '喪屍圍城', kind: 'branch', br: 'undead', entry: 'zb_f', layers: { 1: 'zb_f', 2: 'zb_f2', 3: 'zb_f3' }, trials: { 1: 'zb_t', 2: 'zb_t2', 3: 'zb_t3' } },
    dn: { name: '恐龍島', kind: 'branch', br: 'dragon', entry: 'dn_f', layers: { 1: 'dn_f', 2: 'dn_f2', 3: 'dn_f3' }, trials: { 1: 'dn_t', 2: 'dn_t2', 3: 'dn_t3' } },
    sh: { name: '深海郵輪', kind: 'branch', br: 'water', entry: 'sh_f', layers: { 1: 'sh_f', 2: 'sh_f2', 3: 'sh_f3' }, trials: { 1: 'sh_t', 2: 'sh_t2', 3: 'sh_t3' } },
    sp: { name: '太空站異形', kind: 'branch', br: 'bug', entry: 'sp_f', layers: { 1: 'sp_f', 2: 'sp_f2', 3: 'sp_f3' }, trials: { 1: 'sp_t', 2: 'sp_t2', 3: 'sp_t3' } },
    mc: { name: '機械廢墟', kind: 'branch', br: 'mech', entry: 'mc_f', layers: { 1: 'mc_f', 2: 'mc_f2', 3: 'mc_f3' }, trials: { 1: 'mc_t', 2: 'mc_t2', 3: 'mc_t3' } },
    rn: { name: '古代遺跡', kind: 'aux', entry: 'rn_f' },
    hp: { name: '廢棄醫院', kind: 'aux', entry: 'hp_f' },
    ranch: { name: '牧場外圍', kind: 'trial', entry: 'ranch_t' },
    ark: { name: '方舟深處', kind: 'trial', entry: 'ark_t' },
    arena: { name: '鬥技場', kind: 'trial', entry: 'arena' }
  };
  D.CHAPTERS = { 1: { name: '霜燭修道院', camp: 'camp' }, 2: { name: '沉沙商都', camp: 'camp2' } };
  // 第 2 章開局的懸賞：看第 1 章抉擇三
  D.BOUNTY0 = { ch1_warden: 40, c3_devour: 10, c3_seal: 0 };
  D.SOUTH = {
    lines: ['你跟著一支南下的商隊離開了灰燼荒原。駱駝的鈴聲走了九天，灰燼慢慢變成了沙。',
            '第十天傍晚，七座泉眼圍成的驛站出現在沙丘後面。遠方，沉沙商都的金頂在夕陽裡發亮——城門是關著的。'],
    see: '灰燼慢慢變成沙的九天路程、駝鈴、七泉驛的泉水與帳篷，以及遠方城門緊閉的沉沙商都'
  };

  // 怪物（數值是 1 級基準，會依區域等級放大）
  // fast：偶數回合多動一次；slow：奇數回合不動；ranged：會遠程攻擊；still：不會移動
  // innate：天生帶的精英詞綴效果（不顯示成精英）；poison：命中附毒；chill：命中緩速；burst：死亡時爆炸；healer：會治療同伴
  D.MONSTERS = {
    // ark M3。旗標沿用暗黑：fast／slow／ranged／still／poison／chill／knock／healer／burst／poisonBurst／innate；burrow＝躲著、靠近 2 格才現身
    // 新的：core＝掉哪一系；wild＋born＝野生幼體與出生系；dodge＝閃避率；leap＝撲過來（grab：黏住你 1 回合）
    //       roarEvery＝每 N 回合怒吼暈眩身邊的你；tide＝讓腳下變成淹水（緩速）；summon＝召喚；hatch＝死後孵出
    // ---- 迷霧森林 ----
    wisp:       { name: '霧精', ch: '🌫️', hp: [7, 10], dmg: [1, 3], xp: 9, dodge: 0.3 },
    wildFox:    { name: '野生狐幼體', ch: '🦊', hp: [10, 13], dmg: [1, 3], xp: 10, wild: 'fox', ranged: true },
    wildDog:    { name: '野生犬幼體', ch: '🐕', hp: [12, 15], dmg: [1, 3], xp: 10, wild: 'dog' },
    wildCat:    { name: '野生貓幼體', ch: '🐈', hp: [9, 12],  dmg: [2, 3], xp: 10, wild: 'cat', fast: true },
    wildTiger:  { name: '野生虎幼體', ch: '🐅', hp: [13, 16], dmg: [2, 4], xp: 11, wild: 'tiger' },
    wildHawk:   { name: '野生鷹幼體', ch: '🦅', hp: [8, 11],  dmg: [1, 3], xp: 10, wild: 'hawk', fast: true },
    wildRabbit: { name: '野生兔幼體', ch: '🐇', hp: [8, 11],  dmg: [1, 2], xp: 8,  wild: 'rabbit' },
    // ---- 喪屍圍城 ----
    wanderer: { name: '遊蕩屍', ch: '🧟', hp: [14, 20], dmg: [2, 4], xp: 12, slow: true, undead: true, core: 'undead' },
    runner:   { name: '奔屍', ch: '🏃', hp: [6, 9], dmg: [2, 4], xp: 10, fast: true, undead: true, core: 'undead' },
    bloatz:   { name: '膨脹屍', ch: '🤢', hp: [18, 24], dmg: [1, 3], xp: 14, slow: true, undead: true, poisonBurst: true, core: 'undead' },
    cubZb:    { name: '屍染犬幼體', ch: '🐕', hp: [11, 14], dmg: [1, 3], xp: 10, wild: 'dog', born: 'undead', bname: '屍染犬' },
    butcher:  { name: '屠夫', ch: '🔪', hp: [110, 120], dmg: [4, 8], xp: 150, boss: true, undead: true, core: 'undead',
                summon: { type: 'wanderer', every: 5, n: 2, max: 4, line: '屠夫敲響了收銀台的鈴——貨架後面爬出了更多屍體。' },
                deathLog: ['屠夫倒在肉櫃前，圍裙上還別著「本日特價」的牌子。'] },
    // ---- 恐龍島 ----
    raptor:   { name: '迅掠龍', ch: '🦖', hp: [8, 11], dmg: [2, 4], xp: 11, fast: true, core: 'dragon' },
    ankylo:   { name: '甲龍幼崽', ch: '🦕', hp: [22, 28], dmg: [2, 4], xp: 14, slow: true, knock: true, core: 'dragon' },
    ptero:    { name: '翼龍', ch: '🪽', hp: [9, 12], dmg: [2, 4], xp: 12, ranged: true, core: 'dragon' },
    cubDn:    { name: '斑紋虎幼體', ch: '🐅', hp: [13, 16], dmg: [2, 4], xp: 11, wild: 'tiger', born: 'dragon', bname: '斑紋虎' },
    tyrant:   { name: '暴牙', ch: '🦖', hp: [120, 130], dmg: [5, 9], xp: 160, boss: true, core: 'dragon', leap: { range: 3, every: 4, mult: 1.3 }, roarEvery: 6,
                deathLog: ['暴牙重重倒下，震得整片蕨葉都在抖。'] },
    // ---- 深海郵輪 ----
    drowned:  { name: '溺死的乘客', ch: '🫧', hp: [14, 18], dmg: [2, 4], xp: 12, slow: true, chill: true, core: 'water' },
    tentacleS:{ name: '觸手', ch: '🦑', hp: [20, 26], dmg: [2, 5], xp: 14, still: true, ranged: true, core: 'water' },
    sharkman: { name: '浪人鯊', ch: '🦈', hp: [14, 18], dmg: [3, 5], xp: 13, fast: true, core: 'water' },
    cubSh:    { name: '濕毛貓幼體', ch: '🐈', hp: [9, 12], dmg: [2, 3], xp: 10, wild: 'cat', fast: true, born: 'water', bname: '濕毛貓' },
    captain:  { name: '船長的影子', ch: '⚓', hp: [115, 125], dmg: [4, 8], xp: 160, boss: true, core: 'water', tide: { every: 5, r: 2, turns: 5 },
                summon: { type: 'drowned', every: 7, n: 2, max: 4, line: '船長舉起手，水裡浮起了幾個還穿著救生衣的乘客。' },
                deathLog: ['影子散成一灘海水，船鐘在遠處自己響了一聲。'] },
    // ---- 太空站異形 ----
    hugger:   { name: '抱臉蟲', ch: '🕷️', hp: [6, 8], dmg: [1, 3], xp: 10, fast: true, core: 'bug', leap: { range: 3, every: 5, grab: true } },
    worker:   { name: '工蟲', ch: '🐜', hp: [8, 11], dmg: [2, 3], xp: 9, fast: true, core: 'bug' },
    spitter:  { name: '酸液噴射者', ch: '🪲', hp: [10, 13], dmg: [1, 3], xp: 13, ranged: true, poison: true, core: 'bug' },
    cubSp:    { name: '銀紋狐幼體', ch: '🦊', hp: [10, 13], dmg: [1, 3], xp: 10, wild: 'fox', ranged: true, born: 'bug', bname: '銀紋狐' },
    nestguard:{ name: '巢衛', ch: '👾', hp: [130, 140], dmg: [5, 8], xp: 160, boss: true, core: 'bug', hatch: { type: 'hugger', n: 3 },
                summon: { type: 'worker', every: 6, n: 2, max: 4, line: '巢衛的背甲裂開，爬出一群工蟲。' },
                deathLog: ['巢衛的硬殼裂開了——裡面還有東西在動。'] },
    // ---- 機械廢墟 ----
    patrol:   { name: '巡邏機', ch: '🤖', hp: [12, 16], dmg: [2, 5], xp: 12, ranged: true, core: 'mech' },
    welder:   { name: '焊接臂', ch: '🦾', hp: [18, 22], dmg: [3, 5], xp: 13, still: true, innate: ['fireEnch'], core: 'mech' },
    guarddog: { name: '壞掉的保全犬機', ch: '🐕‍🦺', hp: [12, 15], dmg: [3, 5], xp: 12, fast: true, core: 'mech' },
    cubMc:    { name: '齒輪鷹幼體', ch: '🦅', hp: [8, 11], dmg: [1, 3], xp: 10, wild: 'hawk', fast: true, born: 'mech', bname: '齒輪鷹' },
    foreman:  { name: '熔爐監工', ch: '🏭', hp: [120, 130], dmg: [5, 8], xp: 160, boss: true, core: 'mech', burst: true,
                summon: { type: 'welder', every: 7, n: 1, max: 2, line: '熔爐監工按下按鈕，地板升起一座焊接臂。' },
                deathLog: ['熔爐監工的指示燈一個個熄滅，最後一行字是「產線停止」。'] },
    // ---- 古代遺跡 ----
    statue:     { name: '石像守衛', ch: '🗿', hp: [30, 38], dmg: [5, 9], xp: 16, still: true },
    arrowTower: { name: '機關箭塔', ch: '🏹', hp: [14, 18], dmg: [2, 4], xp: 12, still: true, ranged: true },
    snake:      { name: '遺跡蛇', ch: '🐍', hp: [9, 12], dmg: [2, 3], xp: 11, fast: true, poison: true },
    cubRn:      { name: '沙色兔幼體', ch: '🐇', hp: [8, 11], dmg: [1, 2], xp: 9, wild: 'rabbit', bname: '沙色兔' },
    // ---- 廢棄醫院 ----
    ghost:     { name: '遊魂', ch: '👻', hp: [10, 14], dmg: [2, 4], xp: 13, burrow: true, chill: true, undead: true },
    bedthing:  { name: '病床上的東西', ch: '🛏️', hp: [20, 26], dmg: [3, 6], xp: 15, burrow: true, knock: true },
    headnurse: { name: '護理長', ch: '💉', hp: [14, 18], dmg: [1, 3], xp: 16, ranged: true, healer: true },
    // ---- Y2-M2：系世界第 2 層 ----
    // 喪屍圍城・淪陷的醫學中心
    surgeonZ: { name: '手術室屍', ch: '🩻', hp: [16, 21], dmg: [3, 5], xp: 14, undead: true, poison: true, core: 'undead' },
    isoZ:     { name: '隔離衣屍', ch: '🥼', hp: [20, 26], dmg: [2, 4], xp: 15, slow: true, undead: true, revive: true, core: 'undead' },
    screamer: { name: '尖叫者', ch: '😱', hp: [9, 12], dmg: [1, 3], xp: 14, fast: true, undead: true, roarEvery: 5, core: 'undead' },
    cubZb2:   { name: '屍斑貓幼體', ch: '🐈', hp: [10, 13], dmg: [2, 3], xp: 11, wild: 'cat', fast: true, born: 'undead', bname: '屍斑貓' },
    deanZ:    { name: '院長屍', ch: '🏥', hp: [125, 135], dmg: [5, 8], xp: 200, boss: true, undead: true, core: 'undead',
                summon: { type: 'isoZ', every: 5, n: 2, max: 4, line: '院長屍按下廣播鈕：「請病患回到病房。」——隔離病房的門一扇扇打開了。' },
                deathLog: ['院長屍倒在護理站前，胸口的名牌寫著「本院從未發生感染」。'] },
    // 恐龍島・火山谷地
    lavaHorn:   { name: '熔岩角龍', ch: '🦏', hp: [24, 30], dmg: [3, 5], xp: 16, slow: true, knock: true, innate: ['fireEnch'], core: 'dragon' },
    ashPtero:   { name: '灰燼翼龍', ch: '☄️', hp: [10, 13], dmg: [2, 4], xp: 13, ranged: true, fast: true, core: 'dragon' },
    raptorLead: { name: '迅掠龍群首', ch: '🦖', hp: [13, 17], dmg: [3, 5], xp: 14, fast: true, leap: { range: 3, every: 5, mult: 1.2 }, core: 'dragon' },
    cubDn2:     { name: '熔紋犬幼體', ch: '🐕', hp: [12, 15], dmg: [1, 3], xp: 11, wild: 'dog', born: 'dragon', bname: '熔紋犬' },
    volcTyrant: { name: '火山暴君', ch: '🌋', hp: [130, 140], dmg: [6, 9], xp: 210, boss: true, core: 'dragon', innate: ['fireEnch'],
                  leap: { range: 3, every: 5, mult: 1.3 }, roarEvery: 8,
                  deathLog: ['火山暴君倒進岩漿河裡，整座谷地安靜了一瞬，才又開始冒煙。'] },
    // 深海郵輪・淹水的客艙
    jellyCrew: { name: '水母乘務員', ch: '🪼', hp: [12, 16], dmg: [2, 3], xp: 13, slow: true, chill: true, poison: true, core: 'water' },
    eels:      { name: '鰻群', ch: '🐍', hp: [7, 10], dmg: [2, 4], xp: 12, fast: true, dodge: 0.2, core: 'water' },
    band:      { name: '溺水的樂隊', ch: '🎺', hp: [15, 19], dmg: [1, 3], xp: 15, ranged: true, healer: true, core: 'water' },
    cubSh2:    { name: '潮紋兔幼體', ch: '🐇', hp: [9, 12], dmg: [1, 2], xp: 10, wild: 'rabbit', born: 'water', bname: '潮紋兔' },
    singer:    { name: '沉沒的女歌手', ch: '🎤', hp: [120, 130], dmg: [5, 8], xp: 210, boss: true, core: 'water', roarEvery: 5,
                 tide: { every: 6, r: 2, turns: 5 },
                 summon: { type: 'band', every: 7, n: 2, max: 3, line: '女歌手換了一首曲子，樂池裡的樂手一個個從水裡站了起來。' },
                 deathLog: ['歌聲停了。宴會廳的水面慢慢平靜下來，吊燈不再搖。'] },
    // 太空站異形・蟲巢化的實驗艙
    parasci:   { name: '寄生科學家', ch: '🧪', hp: [15, 19], dmg: [2, 4], xp: 15, poisonBurst: true, core: 'bug' },
    cocoon:    { name: '繭牆', ch: '🕸️', hp: [28, 34], dmg: [1, 2], xp: 14, still: true, hatch: { type: 'hunterBug', n: 2 }, core: 'bug' },
    hunterBug: { name: '獵手蟲', ch: '🦂', hp: [11, 14], dmg: [3, 5], xp: 14, fast: true, burrow: true, core: 'bug' },
    cubSp2:    { name: '甲紋虎幼體', ch: '🐅', hp: [13, 16], dmg: [2, 4], xp: 11, wild: 'tiger', born: 'bug', bname: '甲紋虎' },
    exp07:     { name: '實驗體 07', ch: '🧬', hp: [130, 140], dmg: [5, 8], xp: 210, boss: true, core: 'bug', hatch: { type: 'hunterBug', n: 3 },
                 summon: { type: 'parasci', every: 6, n: 1, max: 3, line: '實驗體 07 的背上裂開一道口子，一個穿白袍的人影被吐了出來。' },
                 deathLog: ['實驗體 07 縮成一團——然後分裂了。'] },
    // 機械廢墟・失控的自動化城
    sweeper: { name: '清掃機', ch: '🧹', hp: [8, 11], dmg: [2, 3], xp: 11, fast: true, core: 'mech' },
    drone:   { name: '巡邏無人機', ch: '🛸', hp: [9, 12], dmg: [2, 4], xp: 13, ranged: true, fast: true, core: 'mech' },
    signal:  { name: '交通號誌機', ch: '🚦', hp: [22, 27], dmg: [2, 3], xp: 15, still: true, ranged: true, chill: true, core: 'mech' },
    cubMc2:  { name: '鐵皮狐幼體', ch: '🦊', hp: [10, 13], dmg: [1, 3], xp: 10, wild: 'fox', ranged: true, born: 'mech', bname: '鐵皮狐' },
    cityCore:{ name: '城市中控', ch: '🖥️', hp: [130, 140], dmg: [5, 8], xp: 210, boss: true, core: 'mech', ranged: true, burst: true,
               summon: { type: 'drone', every: 5, n: 2, max: 4, line: '「啟動市區防衛模式。」——天花板的艙門打開，無人機一架架飛了出來。' },
               deathLog: ['中控的螢幕一面面黑掉，最後一行字是「市民請留在室內」。'] },
    // ---- Y3-M2：系世界第 3 層 ----
    // 喪屍圍城・病毒源頭的地下研究所
    labZ:     { name: '實驗屍', ch: '🧟', hp: [18, 23], dmg: [3, 5], xp: 16, undead: true, innate: ['berserk'], core: 'undead' },
    hazmatZ:  { name: '防疫部隊屍', ch: '🥽', hp: [15, 19], dmg: [2, 4], xp: 16, ranged: true, undead: true, core: 'undead' },
    virusSac: { name: '病毒囊', ch: '🦠', hp: [24, 30], dmg: [1, 3], xp: 15, still: true, poison: true, poisonBurst: true, core: 'undead' },
    cubZb3:   { name: '屍骨鷹幼體', ch: '🦅', hp: [9, 12], dmg: [1, 3], xp: 11, wild: 'hawk', fast: true, born: 'undead', bname: '屍骨鷹' },
    patientZero: { name: '零號病人', ch: '🧫', hp: [140, 150], dmg: [6, 9], xp: 260, boss: true, undead: true, core: 'undead', innate: ['vampiric'],
                summon: { type: 'labZ', every: 6, n: 2, max: 4, line: '零號病人咳了一聲，隔離室兩側的冷凍櫃一格一格彈開了。' },
                deathLog: ['零號病人倒在自己的隔離室門口，手裡還攥著一張寫著「讓我出去」的紙。'] },
    // 恐龍島・暴君的巢穴
    rexPup:    { name: '暴龍幼崽', ch: '🦖', hp: [11, 14], dmg: [3, 5], xp: 14, fast: true, leap: { range: 3, every: 6, mult: 1.1 }, core: 'dragon' },
    armorAnk:  { name: '巢穴甲龍', ch: '🦕', hp: [28, 34], dmg: [3, 5], xp: 17, slow: true, knock: true, innate: ['stoneskin'], core: 'dragon' },
    nestPtero: { name: '巢穴翼龍', ch: '🪽', hp: [12, 15], dmg: [2, 4], xp: 15, ranged: true, fast: true, core: 'dragon' },
    cubDn3:    { name: '赤鱗狐幼體', ch: '🦊', hp: [10, 13], dmg: [1, 3], xp: 11, wild: 'fox', ranged: true, born: 'dragon', bname: '赤鱗狐' },
    tyrantMother: { name: '暴君之母', ch: '🦖', hp: [145, 155], dmg: [6, 10], xp: 270, boss: true, core: 'dragon',
                leap: { range: 3, every: 5, mult: 1.3 }, roarEvery: 8,
                summon: { type: 'rexPup', every: 7, n: 2, max: 4, line: '暴君之母低吼一聲，蛋堆裡又鑽出了幾隻幼崽。' },
                deathLog: ['暴君之母倒在蛋堆上，用最後一口氣把身體蓋住了那幾顆還沒裂的蛋。'] },
    // 深海郵輪・沉入海溝的船底
    lantern:   { name: '燈籠鮟鱇', ch: '🐡', hp: [13, 17], dmg: [3, 5], xp: 15, ranged: true, chill: true, core: 'water' },
    boneCrab:  { name: '船骨蟹', ch: '🦀', hp: [26, 32], dmg: [3, 5], xp: 16, slow: true, innate: ['stoneskin'], core: 'water' },
    abyssTent: { name: '深淵觸手', ch: '🦑', hp: [24, 30], dmg: [3, 5], xp: 16, still: true, ranged: true, chill: true, core: 'water' },
    cubSh3:    { name: '深淵貓幼體', ch: '🐈', hp: [10, 13], dmg: [2, 3], xp: 11, wild: 'cat', fast: true, born: 'water', bname: '深淵貓' },
    trenchLord: { name: '海溝之主', ch: '🐙', hp: [140, 150], dmg: [6, 9], xp: 270, boss: true, core: 'water', ranged: true,
                tide: { every: 6, r: 2, turns: 5 },
                summon: { type: 'abyssTent', every: 7, n: 1, max: 3, line: '船底的鋼板被頂開，又一條觸手從海溝裡伸了上來。' },
                deathLog: ['海溝之主鬆開了龍骨。整艘船輕輕晃了一下，往海溝更深的地方沉了一點。'] },
    // 太空站異形・女王巢室
    swarmer:    { name: '工蟲群', ch: '🐜', hp: [9, 12], dmg: [2, 4], xp: 12, fast: true, core: 'bug' },
    soldierBug: { name: '衛兵蟲', ch: '🪲', hp: [26, 32], dmg: [3, 6], xp: 17, slow: true, knock: true, innate: ['stoneskin'], core: 'bug' },
    eggSac:     { name: '產卵囊', ch: '🥚', hp: [22, 28], dmg: [1, 2], xp: 14, still: true, hatch: { type: 'swarmer', n: 3 }, core: 'bug' },
    cubSp3:     { name: '甲殼兔幼體', ch: '🐇', hp: [10, 13], dmg: [1, 2], xp: 10, wild: 'rabbit', born: 'bug', bname: '甲殼兔' },
    queen:      { name: '女王', ch: '👑', hp: [145, 155], dmg: [6, 9], xp: 270, boss: true, core: 'bug', ranged: true, poison: true,
                summon: { type: 'swarmer', every: 5, n: 2, max: 5, line: '女王的腹部一陣收縮，地上多了一灘還在蠕動的卵。' },
                deathLog: ['女王倒下的那一刻，整座巢室的蟲同時停住，像斷了線。'] },
    // 機械廢墟・主機核心
    firewall:     { name: '防火牆砲台', ch: '🧱', hp: [26, 32], dmg: [3, 5], xp: 16, still: true, ranged: true, burst: true, core: 'mech' },
    repairSpider: { name: '修復蜘蛛', ch: '🕷️', hp: [12, 15], dmg: [2, 3], xp: 15, fast: true, healer: true, core: 'mech' },
    dataGhost:    { name: '資料幽靈', ch: '🌀', hp: [11, 14], dmg: [3, 5], xp: 15, dodge: 0.3, burrow: true, core: 'mech' },
    cubMc3:       { name: '鋼牙犬幼體', ch: '🐕', hp: [12, 15], dmg: [1, 3], xp: 11, wild: 'dog', born: 'mech', bname: '鋼牙犬' },
    mainframe:    { name: '主機', ch: '🧠', hp: [140, 150], dmg: [6, 9], xp: 270, boss: true, core: 'mech', ranged: true, burst: true,
                summon: { type: 'repairSpider', every: 6, n: 2, max: 3, line: '「偵測到入侵。啟動維修程序。」——機櫃之間爬出了幾隻修復蜘蛛。' },
                deathLog: ['主機停止轉動。整座城市的燈同時熄滅，又一盞一盞自己亮回來。'] },
    // ---- Y2-M5：牧場外圍（方舟的機械，不是怪物）----
    herdDrone: { name: '驅趕無人機', ch: '🛸', hp: [11, 14], dmg: [2, 4], xp: 15, fast: true, ranged: true, core: 'mech' },
    feeder:    { name: '餵食機', ch: '🗜️', hp: [24, 30], dmg: [2, 4], xp: 16, slow: true, healer: true, core: 'mech' },
    penDog:    { name: '圍欄牧犬', ch: '🐺', hp: [16, 20], dmg: [3, 5], xp: 16, fast: true, core: 'mech' },
    warden:    { name: '看守', ch: '🦮', hp: [140, 150], dmg: [6, 9], xp: 240, boss: true, core: 'mech', roarEvery: 6,
                 leap: { range: 4, every: 4, mult: 1.3 },
                 summon: { type: 'penDog', every: 6, n: 2, max: 4, line: '看守仰頭發出一聲不像狗的長鳴，甲板另一頭的圍欄打開了。' },
                 deathLog: ['看守倒在甲板上，金屬的狗頭還轉向圍欄那一邊，像在數數。'] },
    // ---- Y3-M5：方舟深處（方舟自己的機械）----
    arkHound:  { name: '看守', ch: '🦮', hp: [18, 22], dmg: [3, 5], xp: 17, fast: true, leap: { range: 3, every: 6, mult: 1.1 }, core: 'mech' },
    repairArm: { name: '維修臂', ch: '🦾', hp: [26, 32], dmg: [3, 6], xp: 16, still: true, knock: true, core: 'mech' },
    watchEye:  { name: '監視之眼', ch: '👁️', hp: [14, 18], dmg: [2, 4], xp: 16, still: true, ranged: true,
                 summon: { type: 'arkHound', every: 9, n: 1, max: 2, line: '監視之眼的紅燈亮了一下，走道另一頭傳來金屬爪子的聲音。' }, core: 'mech' },
    arkHeart:  { name: '方舟之心', ch: '🫀', hp: [150, 160], dmg: [6, 9], xp: 300, boss: true, core: 'mech', ranged: true, burst: true, roarEvery: 7,
                 summon: { type: 'arkHound', every: 7, n: 2, max: 3, line: '方舟之心收縮了一下，四面八方的投放口同時打開，看守一隻接一隻走了出來。' },
                 deathLog: ['方舟之心停止了跳動。一秒之後，它又開始跳——但節奏變了，像在等你下指令。', '整艘船安靜下來。所有的投放口亮起同一種綠燈。'] },
    // ---- 鬥技場：同學的契約獸（由 D.RIVAL_BEAST 產生）----
    // 暗黑留下的兩種（程式裡還有引用，ark 不會生成）
    servant:      { name: '買下的僕從', ch: '🗡️', hp: [20, 24], dmg: [4, 7], xp: 10 },
    bountyHunter: { name: '賞金獵人', ch: '🎯', hp: [22, 26], dmg: [5, 8], xp: 30, fast: true }
  };
  // 鬥技場：同學的獸（物種模板，等級跟玩家的契約等級走）
  D.RIVAL_BEAST = {
    fox:    { ch: '🦊', hp: [16, 20], dmg: [2, 4], ranged: true },
    dog:    { ch: '🐕', hp: [20, 24], dmg: [2, 4] },
    cat:    { ch: '🐈', hp: [15, 19], dmg: [3, 4], fast: true },
    tiger:  { ch: '🐅', hp: [21, 25], dmg: [3, 5], knock: true },
    hawk:   { ch: '🦅', hp: [14, 18], dmg: [2, 4], ranged: true, fast: true },
    rabbit: { ch: '🐇', hp: [15, 19], dmg: [1, 3], healer: true }
  };
  for (const sp in D.RIVAL_BEAST) D.MONSTERS['rb_' + sp] = Object.assign({ name: sp, xp: 14, rival: true }, D.RIVAL_BEAST[sp]);
  // 第一學年鬥技場三場：2 個路人同學，祁朔壓軸。style：rush 搶攻（倒下才換）／careful 謹慎（四成血以下就換）／control 控場（攻擊附緩速）
  D.ARENA = {
    heal: 0.3,   // 每場之間三隻獸各回 30% 生命
    bouts: [
      { id: 'yanhui', name: '顏茴', style: 'careful', lvl: 0, team: [['rabbit', '棉花'], ['cat', '墨點'], ['dog', '阿麥']],
        intro: '顏茴朝你點點頭，先放出了她的兔子。她看起來很緊張，但每一步都算得很仔細。' },
      { id: 'muxingli', name: '穆星禮', style: 'control', lvl: 0, team: [['hawk', '朔風'], ['fox', '青燈'], ['dog', '石頭']],
        intro: '穆星禮推了推眼鏡：「我不喜歡硬碰硬。」他的鷹先飛上了天。' },
      { id: 'qishuo', name: '祁朔', style: 'rush', lvl: 1, team: [['tiger', '烈'], ['dog', '鐵爪'], ['hawk', '刃羽']],
        intro: '祁朔連招呼都沒打，他的虎已經撲進了場中央。看台上有人在下注。' }
    ]
  };
  // 渴死者：每 drainEvery 回合吸走 drainR 格內所有人的生命；血少於 sprayAt 後每 sprayEvery 回合噴沙，把身邊變成流沙
  D.THIRSTER = { drainEvery: 5, drainR: 3, sprayAt: 0.4, sprayEvery: 7, sprayR: 2,
    lines: { drain: '渴死者張開乾裂的嘴，你身上的水分被往他那邊抽過去！', spray: '渴死者的身體裂開，沙子噴得到處都是——腳下的地陷成了流沙！', half: '「水……給我水……」他的皮膚一片片剝落成沙。' } };
  // 攝政瓦洛斯三階段：拍賣官 → 流沙之軀 → 裂縫
  D.REGENT = { phase2: 0.65, phase3: 0.30, summonEvery: 6, summonN: 2, summonMax: 4, guardRed: 0.5, pillarEvery: 4,
    lines: ['', '「各位，今晚最後一件拍品——」瓦洛斯敲下拍賣槌，「先把這位不請自來的客人處理掉。」',
      '瓦洛斯仰頭灌下一整瓶純黑琥珀。他的身體開始崩成流沙，每一步都在地上留下陷坑。',
      '瓦洛斯的手按進封印的裂縫裡——整座聖所颳起沙暴，裂縫開始往外噴沙！'] };
  // 院長三階段
  D.ABBESS = {
    summonEvery: 6, summonMax: 4, summonType: 'monk',
    phase2: 0.6, barrageEvery: 3, phase3: 0.25, crackEvery: 4, crackCount: 4, crackLife: 12,
    lines: ['', '「孩子們，起來。」', '瑟芙蘭張開雙手，冰冷的禱詞落滿整個地窖！', '封印在她腳下裂開了——地面滲出黑色的光！']
  };

  // 事件與抉擇（踩到事件點跳出視窗）
  // fx：flag 旗標、corr 腐化、hpMax 永久生命、skillPts／attrPts 點數、gold 金幣、carry 帶村民回營（限時）
  // need.stage：腐化階段達到才會出現的選項
  D.EVENTS = {
    note_scout: { title: '斥候的屍體', icon: '📜',
      text: '失聯的斥候倒在路邊，手裡攥著一張字條：「他們不是在殺人，是在帶走人。」旁邊的墮落小鬼身上，還掛著見習修士的念珠。',
      opts: [{ t: '收好字條', fx: { flag: 'note_scout' } }] },
    note_swamp: { title: '泡爛的筆記', icon: '📓',
      text: '學者助手的筆記卡在樹根間，字跡被水泡得模糊：「修道院底下有一座封印。近半年來，它一直在……呼吸。」',
      opts: [{ t: '帶回去給麥琳', fx: { flag: 'note_swamp' } }] },
    note_bell: { title: '停擺的鐘樓', icon: '🔔',
      text: '鐘樓的牆上刻滿了院長的禱詞。那不是向神的祈禱——每一句的對象，都是「深處的那一位」。',
      opts: [{ t: '記下禱詞', fx: { flag: 'note_bell' } }] },
    c1: { title: '抉擇一　鹿角村的倖存者', icon: '🔥', choice: true,
      text: '燒焦的屋子裡，一個村民半邊身體已經變黑。他抓住你的腳踝：「求你……不管怎樣都好，別讓我變成牠們。」\n廢墟的牆上釘著一塊白燭騎士團的徽章——放火燒村的，是哨站隊長自己的部隊。',
      opts: [
        { t: '給他解脫', d: '腐化不變。', fx: { flag: 'c1_mercy' }, log: '你讓他走得很快。他最後說了一聲謝謝。' },
        { t: '把他身上溢出的黑暗吸進自己體內', d: '腐化 +6，永久生命 +10。', fx: { flag: 'c1_absorb', corr: 6, hpMax: 10 },
          log: '黑色的東西順著你的手臂爬進來。他的眼睛清明了，你的卻暗了一點。' },
        { t: '背他回哨站，讓伊蘿絲試著救', d: '要在 400 回合內回到營地；腐化太深的人背著他，救不回來。', fx: { flag: 'c1_carry', carry: 400 },
          log: '你把他背上。他很輕，輕得不像一個活人。' }
      ] },
    c2: { title: '抉擇二　修女的妹妹', icon: '🕯️', choice: true,
      text: '水道最深處，一個少女被鎖鏈綁在牆上。她的修女袍和伊蘿絲的一樣，只是已經被染黑了一半。\n「姊姊還活著嗎？……那就好。」她笑了，「你要怎麼處置我？」',
      opts: [
        { t: '帶她回去', d: '伊蘿絲會很感激；妹妹留在營地。獎勵 1 技能點。', fx: { flag: 'c2_rescue', skillPts: 1 },
          log: '你斬斷鎖鏈。她走得搖搖晃晃，但沒有放開你的手。' },
        { t: '照她的請求，殺了她', d: '伊蘿絲會難過，但她會說謝謝。獎勵 5 屬性點。', fx: { flag: 'c2_mercy', attrPts: 5 },
          log: '「謝謝你。」她閉上眼睛之前這麼說。「替我跟姊姊說……對不起。」' },
        { t: '接受她的「交換」', d: '讓她把墮落的力量分給你。腐化 +8，獲得墮落之力的雛形。', fx: { flag: 'c2_gift', corr: 8 },
          log: '她吻上你的手腕。黑色從她身上退去，流進你的血裡。她的眼神變得很溫柔——也很飢餓。' }
      ] },
    c3: { title: '抉擇三　院長的核心', icon: '🖤', choice: true,
      text: '黑色的核心懸在半空，一下一下地跳動，和封印深處的某個東西同步。\n你可以把它封回去，也可以把它吞下去。',
      opts: [
        { t: '封印它', d: '封印暫時恢復。獎勵 1 技能點。', fx: { flag: 'c3_seal', skillPts: 1 },
          log: '你把核心按回封印。裂縫闔上了，地窖安靜得能聽見燭火的聲音。' },
        { t: '吞噬它', d: '腐化 +15。墮落之力在你體內甦醒；黑市的人會來找你。', fx: { flag: 'c3_devour', corr: 15 },
          log: '核心在你嘴裡化開，又苦又甜。你聽見了七個聲音裡的第一個。' },
        { t: '取代她，成為封印新的看守者', d: '只有墮落的人才能做到。從此再也回不去了。', need: { stage: 4 }, fx: { flag: 'ch1_warden' },
          log: '你在封印前坐下，接過她的位置。修道院裡所有墮落的眼睛，同時轉向了你。' }
      ] }
  };
  // ---------- 第 2 章事件（M8-7）----------
  D.EVENTS.note_caravan = { title: '失蹤的商隊', icon: '🐪',
    text: '失蹤的商隊全死了。貨箱被撬開，裡面是一瓶瓶黑色的琥珀。\n倒在一旁的沙盜，眼睛和霜燭修道院裡的修士一樣，是黑的。',
    opts: [{ t: '帶一瓶回去給艾絲黛看', fx: { flag: 'note_caravan' } }] };
  D.EVENTS.note_pass = { title: '運河底的鐵柵', icon: '🪨',
    text: '鐵柵被人從城裡那一側鋸開了，鋸口還很新。柵欄上掛著一塊沒有名字的通行牌。\n有人希望外面的人進城。',
    opts: [{ t: '收下通行牌，從運河爬進城', fx: { flag: 'note_pass' } }] };
  D.EVENTS.kira = { title: '逃出宮的女王', icon: '👑',
    text: '最深的那間墓室裡，一個穿著破舊王袍的年輕女人背靠著石棺。她的鎖骨上有一道發光的印記，和封印的紋路一模一樣。\n「你也是來買我的嗎？」她說，「還是來搶的？」',
    opts: [{ t: '「我是來帶你出去的。」', fx: { flag: 'kira_met' }, log: '她看了你很久，然後伸出手。「叫我綺菈。……先說好，我不會再讓任何人替我決定任何事。」' }] };
  D.EVENTS.c4 = { title: '抉擇一　黑琥珀倉庫', icon: '🔥', choice: true,
    text: '下城區最深的倉庫裡，黑琥珀堆到天花板。整條街的人靠它活，也靠它死。\n倉庫的帳本上蓋著金頂宮的印。',
    opts: [
      { t: '燒掉倉庫', d: '懸賞 +20。下城區的成癮者從此少了一大半，但很多人失去了生計。', fx: { flag: 'c4_burn', bounty: 20 },
        log: '火燒了一整夜。甜膩的煙籠罩下城區，有人在火光裡哭，也有人在笑。' },
      { t: '據為己有', d: '腐化 +6。拿到 5 瓶黑琥珀。', fx: { flag: 'c4_take', corr: 6, amber: 5 },
        log: '你挑了最純的幾瓶收進行囊。瓶身是溫的，像在等你。' },
      { t: '交給麥琳研究', d: '之後每次從野外回七泉驛，麥琳會做一瓶解藥給你（腐化 −3）。', fx: { flag: 'c4_study' },
        log: '麥琳捧著樣本，眼鏡後面的眼睛亮得嚇人：「給我時間，我能把它反過來煉。」' }
    ] };
  D.EVENTS.c5 = { title: '抉擇二　鹽礦的債奴', icon: '⛓️', choice: true,
    text: '礦工們被腳鐐鎖在一起，在鹽壁裡挖黑色的琥珀。他們欠王宮的債，三輩子都還不完。\n礦脈最深處，有個聲音在叫你的名字。',
    opts: [
      { t: '放走礦工', d: '懸賞 +25。一部分礦工投靠七泉驛，艾絲黛的價格便宜一成。', fx: { flag: 'c5_free', bounty: 25 },
        log: '你砸開最後一副腳鐐。礦工們沒有歡呼，只是一個接一個走出礦道，走進陽光裡。' },
      { t: '接手鹽礦', d: '每次從野外回七泉驛，礦上會送來一筆金幣；但每一次腐化 +1。', fx: { flag: 'c5_run' },
        log: '你把礦主的印章收進懷裡。礦工們的腳鐐沒有解開，只是換了一個主人。' },
      { t: '跟礦脈深處的聲音交換', d: '腐化 +8。獲得 1 技能點，並解鎖墮落系技能。', fx: { flag: 'c5_trade', corr: 8, skillPts: 1 },
        log: '聲音說的話你一個字都聽不懂，但你的身體聽懂了。' }
    ] };
  D.EVENTS.c6 = { title: '抉擇三　第二封印', icon: '🖤', choice: true,
    text: '第二封印的核心從裂縫裡浮上來。綺菈站在你身邊，鎖骨上的印記和核心一起跳動。\n「它要的是我的血，」她說，「我知道。」',
    opts: [
      { t: '以女王的血封印', d: '要付出多少，由綺菈自己決定。獲得 1 技能點。', fx: { flag: 'c6_seal', skillPts: 1 },
        log: '綺菈握住你的手，把另一隻手按在核心上。' },
      { t: '吞噬核心', d: '腐化 +15。獲得 2 技能點，墮落之力再深一層。', fx: { flag: 'c6_devour', corr: 15, skillPts: 2 },
        log: '核心在你嘴裡化開，是沙子和蜜的味道。七個聲音裡的第二個醒了。' },
      { t: '取代封印的看守者', d: '只有墮落的人才能做到。沉沙商都從此是你的第二座城：懸賞歸零，城衛向你低頭。', need: { stage: 4 }, fx: { flag: 'ch2_warden' },
        log: '你在裂縫邊坐下。商都裡每一個喝過黑琥珀的人，同時抬起頭，望向金頂宮。' }
    ] };
  D.CH2_END = ['封印深處的聲音又叫了你一次，這次離得更近。', '「還有五座。」', '【第 2 章　完】'];
  // 以女王的血封印：綺菈自己決定（面板擲骰，AI 照結果演出她的選擇）
  D.KIRA_FATE = {
    alive: '綺菈只給了封印它要的那一點血。她活了下來，但從此被綁在金頂宮——封印在哪裡，她就得在哪裡。',
    gone: '綺菈把手按得更深。「這一次，是我自己選的。」光芒散去時，核心封住了，她不在了。'
  };
  // 第 2 章收入：接手鹽礦（每次從野外回七泉驛）
  D.MINE_INCOME = { gold: 40, corr: 1 };   // gold × 你的等級
  // 替騎士團辦事（封印路線，蕾雅娜的委託頁）：每次從野外回營可以辦一件，懸賞 −10
  D.KNIGHT_JOB = { bounty: 10,
    jobs: ['把一封密信送到下城區的接頭人手上', '替騎士團查清楚一批黑琥珀的去向', '護送一位逃出城的書記到七泉驛', '在城牆上換掉一張你的懸賞告示'] };
  // 抉擇一「背回哨站」的結果
  D.CARRY = {
    maxStage: 2,
    ok: ['伊蘿絲接過村民，整夜沒睡。天亮時，他睜開了眼睛。', '赫德老爹塞給你一袋金幣：「他是我鄰居。謝了。」'], okGold: 150,
    late: '你回來得太晚了。他在你背上停止了呼吸。',
    deep: '伊蘿絲碰到他的瞬間就縮回了手：「他身上的黑暗……跟你身上的連在一起了。救不了。」'
  };
  // 章末
  D.CH1_END = ['封印深處傳出一個聲音，第一次叫出了你的名字——「{title}」。', '「還有六座。」', '【第 1 章　完】'];

  // 裝備欄位
  D.SLOTS = ['weapon', 'shield', 'helm', 'armor', 'gloves', 'boots', 'belt', 'amulet', 'ring1', 'ring2'];
  D.SLOT_NAME = { weapon: '主手', shield: '副手', helm: '頭部', armor: '身體', gloves: '手部',
    boots: '腳部', belt: '腰帶', amulet: '項鍊', ring1: '戒指', ring2: '戒指' };

  // 裝備基底：lvl＝最低出現的物品等級
  D.BASES = {
    shortsword: { name: '短劍', slot: 'weapon', lvl: 1, dmg: [2, 5],  ch: '🗡️' },
    wand:       { name: '短杖', slot: 'weapon', lvl: 1, dmg: [1, 4],  ch: '✨' },
    handaxe:    { name: '手斧', slot: 'weapon', lvl: 2, dmg: [3, 7],  ch: '🪓' },
    longsword:  { name: '長劍', slot: 'weapon', lvl: 3, dmg: [3, 9],  ch: '🗡️' },
    warhammer:  { name: '戰錘', slot: 'weapon', lvl: 4, dmg: [5, 11], ch: '🔨' },
    // 弓（M7-7）：點視線內、射程內的敵人就是射一箭；貼身射擊傷害 −30%；傷害吃敏捷而不是力量
    shortbow:   { name: '短弓', slot: 'weapon', lvl: 1, dmg: [1, 5],  ch: '🏹', bow: true, range: 5 },
    huntbow:    { name: '獵弓', slot: 'weapon', lvl: 3, dmg: [2, 8],  ch: '🏹', bow: true, range: 6 },
    longbow:    { name: '長弓', slot: 'weapon', lvl: 5, dmg: [3, 11], ch: '🏹', bow: true, range: 7, needDex: 40 },
    buckler:    { name: '圓盾', slot: 'shield', lvl: 1, def: [4, 6],  ch: '🛡️' },
    cap:        { name: '皮帽', slot: 'helm',   lvl: 1, def: [2, 3],  ch: '⛑️' },
    leather:    { name: '皮甲', slot: 'armor',  lvl: 1, def: [5, 8],  ch: '🥋' },
    robe:       { name: '布袍', slot: 'armor',  lvl: 1, def: [2, 4],  ch: '👘' },
    chain:      { name: '鎖甲', slot: 'armor',  lvl: 3, def: [10, 14], ch: '🥋' },
    lgloves:    { name: '皮手套', slot: 'gloves', lvl: 1, def: [1, 2], ch: '🧤' },
    lboots:     { name: '皮靴', slot: 'boots',  lvl: 1, def: [1, 2],  ch: '🥾' },
    sash:       { name: '布腰帶', slot: 'belt', lvl: 1, def: [1, 2],  ch: '🎗️' },
    ring:       { name: '戒指', slot: 'ring',   lvl: 1, ch: '💍', magicOnly: true },
    amulet:     { name: '護符', slot: 'amulet', lvl: 2, ch: '📿', magicOnly: true },
    // 第二階（第 2 章，物品等級 8～14；數值約第一階的 1.8 倍）
    scimitar:    { name: '彎刀',   slot: 'weapon', lvl: 8,  dmg: [5, 12],  ch: '🗡️', tier: 2 },
    starstaff:   { name: '星杖',   slot: 'weapon', lvl: 8,  dmg: [2, 8],   ch: '✨', tier: 2 },
    battleaxe:   { name: '戰斧',   slot: 'weapon', lvl: 9,  dmg: [6, 14],  ch: '🪓', tier: 2 },
    greatsword:  { name: '大劍',   slot: 'weapon', lvl: 11, dmg: [6, 17],  ch: '🗡️', tier: 2 },
    morningstar: { name: '晨星錘', slot: 'weapon', lvl: 12, dmg: [9, 20],  ch: '🔨', tier: 2 },
    recurve:     { name: '反曲弓', slot: 'weapon', lvl: 10, dmg: [4, 15],  ch: '🏹', tier: 2, bow: true, range: 7, needDex: 50 },
    scaleshield: { name: '鱗盾',   slot: 'shield', lvl: 8,  def: [8, 11],  ch: '🛡️', tier: 2 },
    wrapcap:     { name: '頭巾盔', slot: 'helm',   lvl: 8,  def: [4, 6],   ch: '⛑️', tier: 2 },
    scale:       { name: '鱗甲',   slot: 'armor',  lvl: 9,  def: [11, 15], ch: '🥋', tier: 2 },
    starrobe:    { name: '星紋袍', slot: 'armor',  lvl: 8,  def: [4, 7],   ch: '👘', tier: 2 },
    plate:       { name: '板甲',   slot: 'armor',  lvl: 12, def: [18, 25], ch: '🥋', tier: 2 },
    bracers:     { name: '護臂',   slot: 'gloves', lvl: 8,  def: [2, 4],   ch: '🧤', tier: 2 },
    sandboots:   { name: '沙行靴', slot: 'boots',  lvl: 8,  def: [2, 4],   ch: '🥾', tier: 2 },
    carvbelt:    { name: '商隊腰帶', slot: 'belt', lvl: 8,  def: [2, 4],   ch: '🎗️', tier: 2 }
  };
  // 物品等級到這裡以上，掉落時有 tier2Chance 的機率只從第二階底材裡挑
  D.TIER2 = { minIlvl: 8, chance: 0.75 };

  // 詞綴：slots＝可以出現的部位；v＝數值範圍（會隨物品等級略為提高）
  const WEAPONISH = ['weapon', 'ring', 'amulet'];
  const ARMORISH = ['shield', 'helm', 'armor', 'gloves', 'boots', 'belt'];
  // rare：只出在黃裝以上；slots null＝所有部位
  const JEWEL = ['ring', 'amulet'];
  const CASTER = ['weapon', 'amulet'];
  D.PREFIXES = [
    { name: '銳利', key: 'edPct',  v: [10, 30], slots: ['weapon'], fmt: '+{v}% 傷害' },
    { name: '堅韌', key: 'defPct', v: [10, 30], slots: ARMORISH, fmt: '+{v}% 防禦' },
    { name: '熾燃', key: 'fire',   v: [1, 4],   slots: WEAPONISH, fmt: '+{v} 火焰傷害', scale: true },
    { name: '霜寒', key: 'cold',   v: [1, 4],   slots: WEAPONISH, fmt: '+{v} 冰冷傷害', scale: true },
    { name: '雷鳴', key: 'light',  v: [1, 6],   slots: WEAPONISH, fmt: '+{v} 雷電傷害', scale: true },
    { name: '劇毒', key: 'poison', v: [2, 5],   slots: WEAPONISH, fmt: '+{v} 毒素傷害', scale: true },
    { name: '鷹眼', key: 'ar',     v: [10, 40], slots: ['weapon', 'gloves', 'ring', 'amulet'], fmt: '+{v} 命中值', scale: true },
    { name: '強健', key: 'hp',     v: [5, 15],  slots: ['armor', 'belt', 'ring', 'amulet', 'shield'], fmt: '+{v} 生命', scale: true },
    { name: '湛藍', key: 'mp',     v: [5, 15],  slots: ['helm', 'ring', 'amulet', 'weapon'], fmt: '+{v} 法力', scale: true },
    { name: '斬魔', key: 'fallenPct', v: [15, 40], slots: ['weapon'], fmt: '對墮落系 +{v}% 傷害' },
    { name: '荊棘', key: 'thorns', v: [2, 6],   slots: ['armor', 'shield'], fmt: '反彈 {v} 點近戰傷害', scale: true },
    { name: '壁壘', key: 'dmgRed', v: [1, 3],   slots: ['armor', 'shield', 'helm', 'belt'], fmt: '受到傷害 -{v}' },
    { name: '殘暴', key: 'crit',   v: [3, 10],  slots: ['weapon', 'gloves', 'amulet'], fmt: '{v}% 致命一擊' },
    { name: '紅玉', key: 'resF',   v: [10, 25], slots: null, fmt: '火焰抗性 +{v}%' },
    { name: '藍玉', key: 'resC',   v: [10, 25], slots: null, fmt: '冰冷抗性 +{v}%' },
    { name: '黃玉', key: 'resL',   v: [10, 25], slots: null, fmt: '雷電抗性 +{v}%' },
    { name: '翡翠', key: 'resP',   v: [10, 25], slots: null, fmt: '毒素抗性 +{v}%' },
    { name: '稜鏡', key: 'resAll', v: [5, 12],  slots: ['shield', 'ring', 'amulet', 'armor'], fmt: '全抗 +{v}%' },
    { name: '幸運', key: 'mfPct',  v: [5, 20],  slots: ['ring', 'amulet', 'helm', 'boots', 'gloves'], fmt: '魔法物品尋獲 +{v}%' },
    // 第 2 章（只出在黃裝以上、物品等級 8 起）
    { name: '琥珀', key: 'lootPct', v: [10, 25], slots: ['helm', 'gloves', 'ring', 'amulet', 'belt'], rare: true, minIlvl: 8, fmt: '掉寶率 +{v}%' }
  ];
  D.SUFFIXES = [
    { name: '之力', key: 'str', v: [1, 5], slots: null, fmt: '+{v} 力量', scale: true },
    { name: '之敏', key: 'dex', v: [1, 5], slots: null, fmt: '+{v} 敏捷', scale: true },
    { name: '之軀', key: 'vit', v: [1, 5], slots: null, fmt: '+{v} 體魄', scale: true },
    { name: '之靈', key: 'ene', v: [1, 5], slots: null, fmt: '+{v} 靈力', scale: true },
    { name: '嗜血', key: 'ls',  v: [2, 5], slots: WEAPONISH, fmt: '{v}% 生命竊取' },
    { name: '之再生', key: 'hpRegen', v: [1, 3], slots: ['armor', 'belt', 'ring', 'amulet', 'helm'], fmt: '生命回復 +{v}' },
    { name: '之冥想', key: 'mpRegen', v: [1, 2], slots: ['helm', 'ring', 'amulet', 'weapon'], fmt: '法力回復 +{v}' },
    { name: '之吞噬', key: 'lifeKill', v: [1, 4], slots: ['weapon', 'gloves', 'ring'], fmt: '擊殺回復 {v} 生命', scale: true },
    { name: '之汲取', key: 'manaKill', v: [1, 3], slots: ['weapon', 'helm', 'ring', 'amulet'], fmt: '擊殺回復 {v} 法力', scale: true },
    { name: '之貪婪', key: 'goldPct', v: [15, 50], slots: ['gloves', 'boots', 'ring', 'amulet', 'belt'], fmt: '金幣掉落 +{v}%' },
    { name: '之明眼', key: 'sight', v: [1, 1], slots: ['helm', 'amulet'], fmt: '視野 +{v}' },
    { name: '之藥師', key: 'potPct', v: [10, 30], slots: ['belt', 'gloves'], fmt: '藥水效果 +{v}%' },
    { name: '之劍技', key: 'tree_sword', v: [1, 1], slots: CASTER, rare: true, fmt: '劍技系技能 +{v}' },
    { name: '之誓約', key: 'tree_oath',  v: [1, 1], slots: CASTER, rare: true, fmt: '誓約系技能 +{v}' },
    { name: '之焚燼', key: 'tree_fire',  v: [1, 1], slots: CASTER, rare: true, fmt: '焚燼系技能 +{v}' },
    { name: '之冰霜', key: 'tree_frost', v: [1, 1], slots: CASTER, rare: true, fmt: '冰霜系技能 +{v}' },
    { name: '之弓術', key: 'tree_bow',   v: [1, 1], slots: CASTER, rare: true, fmt: '弓術系技能 +{v}' },
    { name: '之灰羽', key: 'tree_feather', v: [1, 1], slots: CASTER, rare: true, fmt: '灰羽系技能 +{v}' },
    { name: '之無名', key: 'bountyRed', v: [10, 25], slots: ['helm', 'armor', 'amulet', 'boots'], rare: true, minIlvl: 8, fmt: '懸賞增加 −{v}%' }
  ];

  // 稀有度
  D.RARITY = {
    normal:  { name: '普通', aff: [0, 0] },
    magic:   { name: '魔法', aff: [1, 2] },
    rare:    { name: '稀有', aff: [3, 4] },
    unique:  { name: '暗金', aff: [0, 0] },
    corrupt: { name: '暗紅', aff: [3, 5], boost: 1.4 }
  };
  D.RARE_A = ['血鴉', '灰燼', '骸骨', '暮光', '鐵棘', '荒魂', '腐月', '霜痕', '焦土', '亡誓', '黑潮', '碎星', '夜鴞', '殘燭'];
  D.RARE_B = ['之握', '低語', '之咬', '之印', '之縛', '之殤', '之痕', '之誓', '之火', '之眼', '之牙', '之息'];
  D.CORRUPT_PREFIX = ['蝕骨', '瀆神', '腐心', '噬魂', '血契', '黑誓'];

  // 掉寶分層開關（分支版本可以整層關閉）
  D.LOOT = { rarity: false, affixes: false, identify: false };   // ark 不用詞綴、鑑定

  // 第 1 章暗金
  D.UNIQUES = [
    { id: 'u_shovel',  name: '守墓人的鏽鏟', base: 'warhammer', mods: { edPct: 60, undeadPct: 50, str: 5 }, lore: '他埋了一輩子的人，最後一個是自己。' },
    { id: 'u_oath',    name: '斷誓者的誓詞', base: 'longsword', mods: { str: 8, ls: 6, tree_oath: 1, edPct: 30 }, lore: '劍脊上刻的誓詞被刮去了一半。' },
    { id: 'u_ashheart', name: '灰燼之心',    base: 'amulet', mods: { fire: 6, tree_fire: 1, ene: 6 }, lore: '握在掌心，像一顆還沒熄滅的炭。' },
    { id: 'u_frostwhisper', name: '霜語',    base: 'ring', mods: { cold: 5, mp: 20, tree_frost: 1 }, lore: '戴上它的人，說話時會吐出白霧。' },
    { id: 'u_rosary',  name: '修女的念珠',   base: 'amulet', mods: { resAll: 15, hpRegen: 3, vit: 5 }, lore: '珠子少了一顆，祈禱永遠念不完。' },
    { id: 'u_bogboots', name: '黑沼長靴',    base: 'lboots', mods: { resP: 40, dex: 6, dodge: 10 }, lore: '鞋底的泥從來沒乾過。' },
    { id: 'u_bonegrip', name: '碎骨護手',    base: 'lgloves', mods: { ar: 60, crit: 12, str: 4 }, lore: '指節處嵌著不屬於主人的骨片。' },
    { id: 'u_burnhood', name: '焚村者的頭巾', base: 'cap', mods: { resF: 35, fire: 4, hp: 15 }, lore: '布料聞起來還有煙味。' },
    { id: 'u_lantern', name: '墓窖燈籠',     base: 'buckler', mods: { sight: 2, defPct: 50, resL: 20 }, lore: '燈芯早就燒盡，光卻沒有熄。' },
    { id: 'u_exile',   name: '流亡者斗篷',   base: 'robe', mods: { mp: 25, mpRegen: 2, ene: 8 }, lore: '縫補的痕跡，比原本的布還多。' },
    { id: 'u_ironbelt', name: '鐵誓腰帶',    base: 'sash', mods: { hp: 25, vit: 6, potPct: 40 }, lore: '扣環是用一枚碎掉的勳章打的。' },
    { id: 'u_lastbow', name: '鹿角村的最後一把弓', base: 'huntbow', mods: { edPct: 40, dex: 6, ar: 40, tree_bow: 1 }, lore: '弓臂上刻著一整排名字，最後一個還沒刻完。' },
    { id: 'u_greyoath', name: '灰羽之誓',     base: 'longbow', mods: { edPct: 50, crit: 10, lifeKill: 3, tree_feather: 1 }, lore: '弦上綁著一根灰羽。村裡的獵人說，那是回不了家的人留下的。' },
    { id: 'u_nameless', name: '無名者之戒',  base: 'ring', mods: { mfPct: 35, goldPct: 60, dex: 3 }, lore: '內圈原本刻著名字，現在只剩刮痕。' },
    // ---------- 第 2 章暗金（M8-6）----------
    // 騎士
    { id: 'u_dunesword', name: '沙丘守誓劍', base: 'greatsword', mods: { edPct: 70, str: 10, tree_oath: 1, resF: 20 }, lore: '騎士團南征時留下的劍。劍柄的皮革換過三次，誓詞一次都沒改。' },
    { id: 'u_roadshield', name: '商路之盾', base: 'scaleshield', mods: { defPct: 80, dmgRed: 4, tree_sword: 1, hp: 30 }, lore: '每一片鱗都是一筆護送費。最後一片，是用命付的。' },
    // 法師
    { id: 'u_starstaff', name: '宮廷占星杖', base: 'starstaff', mods: { tree_frost: 1, tree_fire: 1, mp: 30, mpRegen: 3 }, lore: '王宮占星師被趕出宮時，只來得及帶走這根杖。星盤停在她離開那晚。' },
    { id: 'u_starfall', name: '星落之袍', base: 'starrobe', mods: { ene: 12, resAll: 15, mp: 35, manaKill: 3 }, lore: '袍上的星圖缺了一顆。占星師說，那顆星已經掉下來了。' },
    // 獵人
    { id: 'u_sandhawk', name: '沙鷹', base: 'recurve', mods: { edPct: 60, dex: 10, crit: 12, tree_bow: 1 }, lore: '沙漠獵人說，鷹看得見三天後的雨。' },
    { id: 'u_nomad', name: '遊牧者之靴', base: 'sandboots', mods: { dex: 8, dodge: 15, sight: 1, goldPct: 40 }, lore: '鞋底磨平了，走過的路卻一條都沒忘。' },
    // 通用
    { id: 'u_saltcrown', name: '鹽王的頭巾盔', base: 'wrapcap', mods: { resC: 35, resF: 20, hp: 25, defPct: 40 }, lore: '纏頭的布浸過鹽水。礦工說，戴著它的人從來不流汗。' },
    { id: 'u_saintbone', name: '沙之聖者的遺骨戒', base: 'ring', mods: { resAll: 12, hpRegen: 4, vit: 6 }, lore: '指骨磨成的戒圈。聖者死在沙裡，沙卻一直沒把他帶走。' },
    { id: 'u_debtbelt', name: '債奴的腰帶', base: 'carvbelt', mods: { str: 6, vit: 6, potPct: 50, lootPct: 20 }, lore: '扣環上刻著一個數字。那是他欠下的金幣，也是他挖過的天數。' },
    { id: 'u_queenseal', name: '女王的密印', base: 'amulet', mods: { mfPct: 40, lootPct: 25, bountyRed: 30, ene: 5 }, lore: '只要亮出它，城衛就會低頭——前提是他們還認得女王。' },
    { id: 'u_minergrip', name: '礦工的護臂', base: 'bracers', mods: { ar: 80, crit: 10, lifeKill: 4 }, lore: '鹽晶嵌進了銅片的縫裡，摳不出來，就跟主人的債一樣。' },
    { id: 'u_goldguard', name: '金頂衛隊板甲', base: 'plate', mods: { defPct: 60, thorns: 10, dmgRed: 3, resL: 25 }, lore: '衛隊長倒下前說：「我守的是金頂，不是攝政。」' },
    // 首領必掉（不會隨機出現）
    { id: 'u_lastamber', name: '最後一瓶黑琥珀', base: 'amulet', boss: 'thirster', mods: { ls: 6, crit: 8, hp: 20, amberPct: 50 }, lore: '渴死者到死都沒捨得喝的那一瓶。瓶裡的東西還在動。' },
    { id: 'u_gavel', name: '拍賣官的槌', base: 'morningstar', boss: 'regent', mods: { edPct: 90, goldPct: 80, crit: 10, bountyRed: 20 }, lore: '「成交。」他敲下這一槌的時候，從來不問賣的是什麼。' }
  ];
  // 暗金獨有的詞綴文字
  D.MOD_FMT = { undeadPct: '對亡靈 +{v}% 傷害', dodge: '{v}% 閃避近戰攻擊', lootPct: '掉寶率 +{v}%', bountyRed: '懸賞增加 −{v}%', amberPct: '黑琥珀效果 +{v}%' };

  // 可堆疊物品（素材、卷軸）
  D.MATS = {
    scroll_id: { name: '鑑定卷軸', ch: '📜', price: 30, desc: '鑑定一件未鑑定的物品' },
    scroll_tp: { name: '回城卷軸', ch: '🌀', price: 40, desc: '開啟通往灰燼哨站的傳送門；從營地的傳送門走回來會回到原地' },
    shard:     { name: '腐化結晶', ch: '🔻', price: 25, desc: '墮落者體內凝結的黑色結晶。現在只能賣錢。' }
  };

  // 精英怪詞綴
  D.ELITE = { chance: 0.12, hpMult: 3, xpMult: 3, minionHp: 1.3 };
  D.ELITE_AFFIX = {
    swift:     { name: '迅捷',     title: '迅捷的', desc: '每回合多動一次' },
    stoneskin: { name: '石膚',     title: '石膚的', desc: '物理傷害 −50%' },
    coldEnch:  { name: '冰冷強化', title: '霜凍的', desc: '攻擊附加冰冷並緩速' },
    fireEnch:  { name: '火焰強化', title: '焚燒的', desc: '攻擊附加火焰；死亡時爆炸' },
    lightEnch: { name: '雷電強化', title: '雷擊的', desc: '被擊中時放電' },
    multishot: { name: '多重射擊', title: '連射的', desc: '一次射兩箭', rangedOnly: true },
    vampiric:  { name: '吸血',     title: '嗜血的', desc: '攻擊時回血' },
    berserk:   { name: '狂暴',     title: '狂暴的', desc: '生命低於 30% 時傷害 +50%' },
    blinkstep: { name: '瞬步',     title: '瞬步的', desc: '每隔幾回合瞬移到你身旁', eliteOnly: true },
    spellRes:  { name: '魔法抗性', title: '抗魔的', desc: '法術傷害 −40%' }
  };

  // 傭兵（第 1 章）
  // range：攻擊距離（1＝近戰）；grow：每級成長；skills：[解鎖等級, 技能]
  D.MERCS = {
    xilo:  { name: '希蘿', ch: '🏹', role: '弓手', desc: '鹿角村的獵人，話少，想替家人報仇。保持距離射擊。',
             hp: 40, dmg: [2, 5], def: 8, range: 5, grow: { hp: 6, dmg: 0.6, def: 2 },
             skills: [[1, 'volley'], [4, 'frostArrow']] },
    tiee:  { name: '鐵顎', ch: '🛡️', role: '持盾戰士', desc: '退役老兵，嘴上抱怨不停，卻總是擋在最前面。',
             hp: 70, dmg: [3, 6], def: 20, range: 1, grow: { hp: 10, dmg: 0.7, def: 4 },
             skills: [[1, 'taunt'], [4, 'shieldBash']] },
    mola:  { name: '墨菈', ch: '🕯️', role: '暗祭司', desc: '曾是修道院的見習修女，身上已經沾染墮落。只跟隨同樣沾染的人。',
             hp: 45, dmg: [2, 4], def: 10, range: 4, grow: { hp: 6, dmg: 0.5, def: 2 },
             skills: [[1, 'darkHeal'], [4, 'curse']], needCorr: 2 },
    // 第 2 章：只在七泉驛雇得到，價格 ×priceMul
    yaz:   { name: '沙刃・亞茲', ch: '⚔️', role: '雙刀戰士', desc: '商隊護衛出身，話多、愛賭，賭輸了就笑。兩把彎刀從不離身。',
             hp: 55, dmg: [3, 6], def: 14, range: 1, grow: { hp: 8, dmg: 0.7, def: 3 },
             skills: [[1, 'twinSlash'], [4, 'evade']], ch2: true, priceMul: 1.3 },
    lala:  { name: '星術師・菈菈', ch: '🌟', role: '星術師', desc: '被王宮趕出來的宮廷占星師，知道陵墓的秘密。嘴上說是在看星象，其實很怕一個人。',
             hp: 38, dmg: [3, 6], def: 8, range: 5, grow: { hp: 5, dmg: 0.7, def: 2 },
             skills: [[1, 'starfall'], [4, 'sandVeil']], ch2: true, priceMul: 1.3 }
  };
  D.MERC_SKILL = {
    volley:     { name: '連射', desc: '每 4 回合一次射出兩箭', cd: 4 },
    frostArrow: { name: '冰箭', desc: '25% 機率讓目標緩速 2 回合' },
    taunt:      { name: '挑釁', desc: '每 6 回合讓周圍 3 格的敵人改打他（3 回合）', cd: 6 },
    shieldBash: { name: '盾擊', desc: '25% 機率暈眩目標 1 回合' },
    darkHeal:   { name: '治療禱言', desc: '你的生命低於 60% 時治療你，冷卻 5 回合', cd: 5 },
    curse:      { name: '衰弱詛咒', desc: '讓目標 3 回合內受到的傷害 +25%，冷卻 6 回合', cd: 6 },
    twinSlash:  { name: '連斬', desc: '近戰一回合砍兩下' },
    evade:      { name: '閃避', desc: '25% 機率閃過打向他的攻擊' },
    starfall:   { name: '星落', desc: '每 5 回合在目標周圍 3×3 落下星光，範圍內每個敵人都受傷', cd: 5 },
    sandVeil:   { name: '沙之帷幕', desc: '她出戰時，敵人打中你的機率 −10%' }
  };
  D.MERC_PRICE = { hire: 40, revive: 30 };   // ×傭兵等級
  D.MERC_SLOTS = ['weapon', 'armor', 'helm'];
  D.MERC_MODE = { follow: '跟隨並攻擊', passive: '跟隨不攻擊', stay: '原地待命' };

  // 黑暗祭壇（腐化來源）
  D.SHRINE = { chance: 0, corruption: 8, turns: 100,
    types: [
      { id: 'power', name: '嗜血之力', desc: '100 回合內傷害 +30%' },
      { id: 'ward',  name: '黑曜護身', desc: '100 回合內全抗 +30%' },
      { id: 'greed', name: '貪婪之眼', desc: '100 回合內魔法物品尋獲 +100%、金幣 +100%' }
    ] };

  // 城鎮（M3 暫用選單；M4 改成營地地圖＋NPC）
  D.TOWN = {
    stock: [ { kind: 'pot', id: 'hp', price: 25 }, { kind: 'pot', id: 'mp', price: 25 },
             { kind: 'mat', id: 'scroll_id', price: 30 }, { kind: 'mat', id: 'scroll_tp', price: 40 } ],
    gearCount: [6, 8], magicChance: 0.25,
    identifyPrice: 20,      // 每件
    purifyPrice: 20,        // 每點腐化
    stashSize: 40,
    sellRatio: 0.25, unidSellRatio: 0.12
  };
  // ---------- 營地（資料驅動：取代院長路線就換一份） ----------
  // 圖例：# 牆　. 地面　, 灰燼地　T 帳篷　F 篝火　O 傳送門　W 傳送點　B 倉庫箱　> 出口（往荒原）
  // svc：shop 商店、stash 倉庫、purify 淨化、identify 鑑定、merc 傭兵、respec 洗點、quest 主線、faceless 黑市
  // lines：依腐化階段挑台詞（超出長度取最後一句）；cond.corr：腐化階段達到才出現
  D.CAMPS = {
    ash: {
      name: '灰燼哨站',
      intro: '廢棄關卡的石牆擋住了荒原的風。倖存者在篝火旁搭起帳篷，這裡是鹿角村剩下的一切。',
      map: [
        '########################',
        '########################',
        '##...TTT..#..#.TTTT..T##',
        '##...TTT.......TTTT...##',
        '##.............W......##',
        '##......B.............##',
        '##....................##',
        '##........,,,,........##',
        '##..T.....,FF,.......T##',
        '##........,FF,.......T##',
        '##........,,,,........##',
        '##....................##',
        '##...O................##',
        '##....................##',
        '##........#..#........##',
        '##........#>.#........##',
        '########################',
        '########################'
      ],
      start: [12, 10], box: 'stash', tentPlaces: ['mytent', 'theirtent'],
      npcs: [
        // 南下後（ch2_start）跟去七泉驛的人，不再出現在灰燼哨站：封印路線的蕾雅娜、麥琳、卡爾德、莉瑟沒被帶回營地時的伊蘿絲
        { id: 'leia', name: '蕾雅娜', ch: '🛡️', x: 8, y: 3, svc: ['quest'], cond: { notFlag: 'ch2_seal_left' },
          title: '蕾雅娜・霍斯特　哨站隊長',
          lines: ['活著回來就好。坐下，把你看到的都告訴我。', '你的眼神……跟出發前不太一樣。算了，先說正事。',
                  '你身上有修道院的味道。我不問，你也別讓我問。', '別靠太近。我還記得那天晚上修士們的眼睛。',
                  '我燒過一座村子，我知道人會變成什麼樣子。……你也一樣嗎？'] },
        { id: 'hed', name: '赫德老爹', ch: '🔨', x: 3, y: 5, svc: ['shop', 'stash'],
          title: '赫德老爹　鐵匠兼雜貨商',
          lines: ['鹿角村的鐵砧只剩這一座了，東西不多，將就用。', '要什麼自己挑，錢放桌上。',
                  '最近不太平，東西貴一點，你多擔待。', '……你要的東西在那，拿了就走吧。'] },
        { id: 'iris', name: '伊蘿絲修女', ch: '🕯️', x: 5, y: 8, svc: ['purify'], heal: true, cond: { notFlag: 'ch2_iris_left' },
          title: '伊蘿絲修女　從修道院逃出的見習修女',
          lines: ['願燭光護佑你。過來，我替你包紮。', '願燭光……嗯，傷口我替你處理好了。',
                  '你身上的黑氣，比上次濃了。……我會試試看。', '我做不到了。你身上的東西，我的禱詞已經碰不到。'] },
        { id: 'marin', name: '麥琳・朵恩', ch: '📖', x: 10, y: 11, svc: ['identify'], cond: { notFlag: 'ch2_start' },
          title: '麥琳・朵恩　流亡學者',
          lines: ['又撿了一堆不知道是什麼的東西？拿來，我看看。', '放著。我在算封印的紋路，別擋光。',
                  '有意思。你身上的紋路比你帶回來的東西還值得研究。', '別走。讓我再看一下你的眼睛……只是學術興趣。'] },
        { id: 'kald', name: '卡爾德・灰鬃', ch: '🪓', x: 17, y: 4, svc: ['merc'], cond: { notFlag: 'ch2_start' },
          title: '卡爾德・灰鬃　傭兵隊長',
          lines: ['要人手？我這裡的傢伙都還能打，價錢公道。', '外頭死了不少人，你別成為下一個。',
                  '有幾個弟兄說你身上有怪味。我叫他們閉嘴了，你給錢就行。'] },
        { id: 'aura', name: '奧菈婆婆', ch: '🔮', x: 20, y: 12, svc: ['respec'],
          title: '盲眼的奧菈婆婆　占卜師',
          lines: ['坐吧，孩子。命運的線還沒打結，還能重新編。', '嘻……你的線開始發黑了。要重編，趁現在。',
                  '黑線也是線。婆婆照樣替你編。'] },
        { id: 'sister', name: '莉瑟', ch: '🕊️', x: 6, y: 9, svc: ['talk'], cond: { flag: 'c2_rescue' },
          title: '莉瑟　伊蘿絲的妹妹',
          lines: ['姊姊每天晚上都在幫我禱告。……我還是會聽見那些聲音，但小聲多了。', '你身上的味道，和水道裡的一樣。我不討厭。'] },
        { id: 'faceless', name: '無面者', ch: '🎭', x: 20, y: 15, svc: ['faceless'], cond: { corr: 3, orFlag: 'c3_devour' },
          title: '無面者　黑市商人',
          lines: ['……', '……', '……', '你終於聞得到我們了。結晶，我收。你要的東西，我有。',
                  '同類。價錢好說。', '主人。'] }
      ]
    }
  };
  // ======================================================================
  // ark M4：方舟學院（營地地圖、NPC、月曆、開門、試煉評分、排名、配給、圖鑑、魂核）
  // ======================================================================
  D.CAMPS.academy = {
    name: '學院中庭',
    intro: '霧裡的島上燈火通明。鐘樓、宿舍小院、孵化廊，還有一整排嵌在牆裡、發著微光的門。',
    map: [
      '##################',
      '##################',
      '#####D###D###D####',
      '####...........###',
      '####...........###',
      '####...........###',
      '###D.....W.....D##',
      '####...........###',
      '####...........###',
      '####...........###',
      '#####D###D########',
      '##################',
      '##################'
    ],
    start: [9, 8],
    look: { T: '🌳' },
    npcs: [
      { id: 'xiajin', name: '夏槿', ch: '🦊', x: 13, y: 4, svc: ['door', 'talk'], cond: { notFlag: 'y1_end' },
        title: '夏槿　三年級學姊',
        lines: ['今天要去哪道門？我陪你挑。', '回來啦。先讓梅姨看看牠們的傷。', '別一個人往深處走太遠，門會關的。', '你的獸今天看你的眼神，跟上個月不一樣了呢。'] },
      { id: 'bairuoheng', name: '白若蘅', ch: '🦅', x: 6, y: 6, svc: ['board', 'talk'],
        title: '白若蘅　學生會長',
        lines: ['排名每學期公布一次。規則就是規則。', '試煉的報名我已經替你處理了。', '排名高，資源就多。……我只說到這裡。', '別升得太快。'] },
      { id: 'keyinan', name: '柯以南', ch: '🐕', x: 17, y: 6, svc: ['class', 'talk'],
        title: '柯以南　御獸學教授',
        lines: ['坐、坐。今天講分支……咳，講到哪了？', '核心這種東西，餵得雜了，獸就會亂。', '化形啊……化形之後，牠們就能被——咳，就能跟你說話了。', '畢業典禮？那是好事，好事。'] },
      { id: 'meiyi', name: '梅姨', ch: '🧺', x: 5, y: 11, svc: ['dorm'], heal: true,
        title: '梅姨　宿舍舍監',
        lines: ['又弄得一身傷回來，過來過來。', '牠們吃飽了沒？別光顧著自己。', '這間小院就這麼大，誰睡你床邊可得分配好。', '晚上別讓牠們吵到隔壁。'] },
      { id: 'tiejia', name: '鐵頰', ch: '🔨', x: 19, y: 10, svc: ['craft', 'stash'],
        title: '鐵頰　工坊匠',
        lines: ['符石拿來。', '……做好了。', '材料不夠就別站在這裡。', '這一張，繫緊一點。'] },
      { id: 'egg', name: '孵化廊', ch: '🥚', x: 19, y: 3, svc: ['hatch', 'codex'],
        title: '孵化廊　蛋與魂核的長廊',
        lines: ['一排排的蛋在架上微微發光，最裡面有幾個位子空著。'] },
      { id: 'wenhe', name: '溫禾', ch: '🐇', x: 7, y: 12, svc: ['talk'],
        title: '溫禾　同寮的一年級生',
        lines: ['我們一起加油嘛！……雖然我的兔子又被打哭了。', '你今天去哪道門？下次帶我一起好不好？', '牠最近好黏我，好開心。'] },
      { id: 'qishuo', name: '祁朔', ch: '🐅', x: 16, y: 12, svc: ['talk'],
        title: '祁朔　同寮的一年級生',
        lines: ['排行榜上，你的名字在我下面。', '你那隻獸的核心，餵得太保守了。', '鬥技場見。'] },
      { id: 'laoyou', name: '老鼬', ch: '🦡', x: 12, y: 15, svc: ['broker', 'talk'],
        title: '老鼬　校門外的店主',
        lines: ['放生的獸？我收。價錢看等級。', '情報也賣。最近收到的貨，有幾隻是三年級的。', '我誰都不站，只站錢這邊。'] }
    ]
  };
  // ark M7：學院拆成 8 個場景，從中庭的門走過去切換（不花時間、不送訊息給 AI，只更新狀態裡的「目前在哪裡」）
  // 門：地圖上的 D；doors 列出每扇門通到哪個場景、出現在哪一格
  (function () {
    const A = D.CAMPS.academy, take = id => { const i = A.npcs.findIndex(n => n.id === id); return i < 0 ? null : A.npcs.splice(i, 1)[0]; };
    const at = (n, x, y) => Object.assign(n, { x, y });
    A.doors = [
      { x: 5, y: 2, to: 'ac_class', at: [7, 8] }, { x: 9, y: 2, to: 'ac_lib', at: [7, 8] }, { x: 13, y: 2, to: 'ac_hatch', at: [12, 5] },
      { x: 3, y: 6, to: 'ac_dorm', at: [11, 4] }, { x: 15, y: 6, to: 'ac_dine', at: [1, 4] },
      { x: 5, y: 10, to: 'ac_craft', at: [1, 5] }, { x: 9, y: 10, to: 'ac_gate', at: [7, 1] }
    ];
    const back = (x, y, hx, hy) => [{ x, y, to: 'camp', at: [hx, hy] }];
    const keyinan = take('keyinan'), meiyi = take('meiyi'), tiejia = take('tiejia'), egg = take('egg'),
          wenhe = take('wenhe'), qishuo = take('qishuo'), laoyou = take('laoyou');
    at(A.npcs.find(n => n.id === 'xiajin'), 11, 6); at(A.npcs.find(n => n.id === 'bairuoheng'), 6, 4);
    egg.svc = ['hatch'];
    const scene = (name, intro, map, start, T, doors, npcs, extra) => Object.assign({ name, intro, map, start, look: { T }, doors, npcs }, extra || {});
    D.CAMPS.ac_class = scene('教室', '階梯教室，黑板上還留著上一堂課的分支圖。', [
      '##############',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#######D######'], [7, 8], '🪑', back(7, 9, 5, 3), [
      at(keyinan, 7, 2),
      { id: 'muxingli', name: '穆星禮', ch: '🪶', x: 10, y: 6, svc: ['talk'], title: '穆星禮　同年級的一年級生',
        lines: ['……筆記借你？可以，別弄皺。', '柯老師剛剛那句話，你也聽見了吧。', '我只是比較喜歡安靜的地方。'] }
    ]);
    D.CAMPS.ac_lib = scene('圖書館', '高高的書架一路排進陰影裡。最裡面那一排，是歷屆的畢業名冊。', [
      '##############',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '#######D######'], [7, 8], '📚', back(7, 9, 9, 3), [
      { id: 'roster', name: '畢業名冊', ch: '📜', x: 7, y: 4, svc: ['codex'], title: '畢業名冊　歷屆畢業生與牠們的契約獸',
        lines: ['每一屆的名冊都很厚。畢業生的名字後面寫著契約獸的名字——到了某一年以後，契約獸那一欄全是空白。',
                '去年的名冊裡，有幾個名字被人用筆輕輕圈了起來。',
                '名冊最後一頁蓋著學院的章，旁邊有一行小字：「已交付」。'] },
      { id: 'yanhui', name: '顏茴', ch: '📓', x: 10, y: 6, svc: ['talk'], title: '顏茴　同年級的一年級生',
        lines: ['噓——這裡要安靜。', '你也在查畢業生的事？……我什麼都沒說。', '我把每次試煉的排名都抄下來了，你要看嗎？'] }
    ]);
    D.CAMPS.ac_dine = scene('食堂', '長桌、熱湯和吵鬧的人聲。傳聞在這裡傳得最快。', [
      '##############',
      '#............#',
      '#............#',
      '#............#',
      'D............#',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      '##############'], [1, 4], '🍽️', back(0, 4, 14, 6), [at(wenhe, 5, 3), at(qishuo, 10, 6)]);
    D.CAMPS.ac_dorm = scene('宿舍小院', '小院裡有一棵老樹，房間的燈一盞一盞亮著。你的契約獸都住在這裡。', [
      '##############',
      '##..B.......##',
      '##..........##',
      '##..........##',
      '##..........D#',
      '##..........##',
      '##..........##',
      '##..........##',
      '##..........##',
      '##############'], [11, 4], '🛏️', back(12, 4, 4, 6), [at(meiyi, 4, 5)], { box: 'stash' });
    D.CAMPS.ac_hatch = scene('孵化廊', '一排排的蛋在架上微微發光，最裡面有幾個位子空著。', [
      '##############',
      '#TTTTTTTTTTTT#',
      '#............#',
      '#............#',
      '#............#',
      '#............D',
      '#............#',
      '#............#',
      '#TTTTTTTTTTTT#',
      '##############'], [12, 5], '🥚', back(13, 5, 13, 3), [at(egg, 6, 4)]);
    D.CAMPS.ac_craft = scene('工坊', '爐火、鐵砧和一整面牆的符石。鐵頰頭也不抬。', [
      '##############',
      '#............#',
      '#............#',
      '#............#',
      '#............#',
      'D............#',
      '#............#',
      '#............#',
      '#........B...#',
      '##############'], [1, 5], '🧰', back(0, 5, 5, 9), [at(tiejia, 8, 3)], { box: 'stash' });
    D.CAMPS.ac_gate = scene('校門外', '鐵門外的霧很濃，只有一盞橘色的燈在晃。', [
      '#######D######',
      '#............#',
      '#TT........TT#',
      '#TTT......TTT#',
      '#TT........TT#',
      '#............#',
      '#TTT......TTT#',
      '#TTTT....TTTT#',
      '#TTTTT..TTTTT#',
      '##############'], [7, 1], '🌲', back(7, 0, 9, 9), [at(laoyou, 7, 5)]);
    // 白天／晚上：這個月進過世界、回到學院以後就是晚上（睡覺＝結束這個月）。沒列的人白天晚上都在原處
    D.ACADEMY_SCENES = ['academy', 'ac_class', 'ac_lib', 'ac_dine', 'ac_dorm', 'ac_hatch', 'ac_craft', 'ac_gate'];
    D.NIGHT = {
      xiajin: ['ac_lib', 6, 4],        // 夜裡一個人站在畢業名冊前（伏筆）
      bairuoheng: ['academy', 13, 4],  // 學生會巡夜
      keyinan: ['ac_dine', 7, 6],      // 在食堂喝茶，嘴比白天鬆
      muxingli: ['academy', 11, 8],    // 坐在中庭看傳送點的光
      wenhe: ['ac_dorm', 8, 3],        // 同寮，回宿舍
      qishuo: ['ac_dorm', 9, 7]
    };
    // 晚上換了位置的人，說晚上的話（白天的台詞像「回來啦，先讓梅姨看看傷」放在夜裡的名冊前會不對）
    D.NIGHT_LINES = {
      xiajin: ['……啊，被你看到了。我只是在找一個名字。', '這本名冊，每一屆都比上一屆薄一點。', '你的獸今天也好好的吧？那就好。', '別跟會長說我這麼晚還在這裡。'],
      bairuoheng: ['熄燈前回宿舍。這是規則。', '晚上的門不會開，不用看了。', '……你也睡不著？', '巡夜而已。不用跟著我。'],
      keyinan: ['坐，茶還熱著。……咳。', '晚上別想太多，想多了睡不好。', '我年輕的時候，也帶過一隻很黏人的獸。', '畢業的學生？會寫信回來的。……大概吧。'],
      muxingli: ['傳送點的光，晚上會變顏色。你注意過嗎？', '這裡比較安靜。坐吧，別說話就好。', '我在算一件事。算完了再告訴你。'],
      wenhe: ['睡不著，出來陪牠看星星。', '你今天回來得好晚，我有點擔心。', '噓——牠睡著了。'],
      qishuo: ['……看什麼。我在練。', '晚上的小院比較安靜，適合想事情。', '你的獸今天表現還行。']
    };
    for (const id of ['ac_class', 'ac_lib', 'ac_dine', 'ac_dorm', 'ac_hatch', 'ac_craft', 'ac_gate'])
      D.AREAS[id] = { id, name: D.CAMPS[id].name, type: 'camp', w: 14, h: 10, mlvl: 0, monsters: [], camp: id, fixCamp: id };
  })();
  // ark M7：第二學期的兩個劇情事件（抉擇）。地點與時機由 engine 的 arkEvents 決定
  //   qs_core：第 5～7 月第一次探索系世界，在入口那一層遇到祁朔（三選一，不開打）
  //   wh_hurt：第 8 月試煉結束回學院，溫禾在中庭等主角（給 3 顆／1 顆／不給）
  // ai：給 AI 的結果（不寫數字）；fx.core：拿到這個世界的核心幾顆；fx.rage：在場的獸狂化 +；fx.pay：交出幾顆核心；need.cores：至少要有幾顆核心
  D.EVENTS.qs_core = { title: '抉擇　祁朔的虎', icon: '🐅', lb: '祁朔', choice: true,
    text: '前面的路口，祁朔和他的虎「烈」擋在中間。烈的前爪下壓著兩顆剛從怪物身上滾出來的核心，還在發光。\n「這兩顆我先看到的。」祁朔抱著手臂，「排行榜上你在我下面，資源也該照順序來。」',
    opts: [
      { t: '讓給他', d: '什麼都不損失。祁朔會記得你退了一步。', fx: { flag: 'qs_yield' }, ai: '主角退開一步，兩顆核心讓給了祁朔',
        log: '你退開一步。祁朔撿起兩顆核心，看了你一眼，沒說謝謝。' },
      { t: '硬搶回來', d: '兩顆核心都歸你；在場的獸狂化 +15。祁朔會記仇。', fx: { flag: 'qs_grab', core: 2, rage: 15 }, ai: '主角的獸撲上去，兩顆核心都被主角搶走；獸搶得太兇，眼神有點發紅。祁朔記仇了',
        log: '你的獸撲了上去。烈退開的時候，你連牠護著的那兩顆一起拿走了。' },
      { t: '跟他平分', d: '拿到 1 顆。祁朔欠你一次。', fx: { flag: 'qs_share', core: 1 }, ai: '主角提議一人一顆，祁朔不情願地把其中一顆踢過來，算欠主角一次',
        log: '「一人一顆。」祁朔愣了一下，把其中一顆踢了過來：「……下次我先拿。」' }
    ] };
  D.EVENTS.wh_hurt = { title: '抉擇　小雪', icon: '🐇', lb: '溫禾', choice: true,
    text: '試煉結束的那晚，溫禾抱著小雪在中庭等你。白兔的毛被血黏成一塊一塊，呼吸很淺。\n「梅姨說……要餵核心才撐得過今晚，可是我這次一顆都沒帶回來。」她的聲音在發抖，「你、你能不能借我一點？我以後一定還你。」',
    opts: [
      { t: '給她 3 顆核心', d: '小雪救回來了。溫禾之後會送你謝禮。', need: { cores: 3 }, fx: { flag: 'wh_saved', pay: 3 }, ai: '主角給了溫禾三顆核心，小雪撐過了這一晚',
        log: '溫禾接過核心的時候哭了出來。那一整晚，小雪的呼吸慢慢穩了下來。' },
      { t: '只給 1 顆', d: '小雪活下來，但傷得太重，退回了幼體。', need: { cores: 1 }, fx: { flag: 'wh_partial', pay: 1 }, ai: '主角只給了一顆核心，小雪活了下來，但傷得太重，退回了剛破殼時的幼體',
        log: '一顆核心撐住了小雪的命，卻撐不住牠長出來的一切。天亮時，牠又變回剛破殼時那麼小。' },
      { t: '沒辦法給', d: '小雪會死去。溫禾會把魂核拿去孵化廊重生，從此和你疏遠。', fx: { flag: 'wh_lost' }, ai: '主角沒有給核心。天亮前小雪在溫禾懷裡散成了光，留下一顆魂核',
        log: '溫禾沒有再說什麼。天亮前，小雪在她懷裡散成了光。' }
    ] };
  // ---- 第二學年的主線事件（Y2-M4）----
  //   ly_goods：第 3 月，校門外老鼬的店（可不理）
  //   qy_charm：第 5～7 月，系世界第 2 層入口那一層撿到秦嶼的契約符（秦嶼第 5 月起公告「已提前畢業」）
  //   qs_letter：第 8 月試煉後，祁朔拿著推薦信在中庭（結束這個月前一定要處理）
  //   br_ledger：第 10～11 月，圖書館，白若蘅讓主角看名冊（可不理）
  // aiIf／flagIf：看某個旗標決定結果（勸祁朔：第一學年硬搶過核心就勸不動）
  D.EVENTS.ly_goods = { title: '抉擇　老鼬的貨', icon: '🦡', lb: '老鼬', choice: true,
    text: '老鼬的店門口多了一個籠子。裡面縮著一隻成年的貓，項圈上的名牌被刮掉了，只剩「三年級」三個字。\n「新貨。」老鼬沒抬頭，「這學期第三隻了。想知道哪來的，拿東西來換。」',
    opts: [
      { t: '問情報（1 顆核心）', d: '老鼬會說這些獸是哪來的。', need: { cores: 1 }, fx: { flag: 'ly_info', pay: 1 }, ai: '主角用一顆核心換情報。老鼬說這學期收到好幾隻三年級學生的獸，送來的人都說是「在門裡走丟的」，可是獸身上沒有傷',
        log: '老鼬收下核心，壓低聲音：「三年級的。都說在門裡走丟了。……走丟的獸，身上不會這麼乾淨。」' },
      { t: '買下來放生（3 顆核心）', d: '那隻貓會被放回迷霧森林。', need: { cores: 3 }, fx: { flag: 'ly_free', pay: 3 }, ai: '主角用三顆核心把那隻貓買下來，帶到迷霧森林放走了；牠回頭看了主角很久',
        log: '你把貓帶到迷霧森林的門口。牠走進霧裡之前，回頭看了你很久。' },
      { t: '走開', d: '什麼都不問。', fx: { flag: 'ly_leave' }, ai: '主角看了籠子一眼，什麼都沒問就走開了',
        log: '你轉身離開。背後的籠子裡，那隻貓叫了一聲。' }
    ] };
  D.EVENTS.qy_charm = { title: '抉擇　秦嶼的契約符', icon: '🐢', lb: '契約符', choice: true,
    text: '路邊的瓦礫裡有東西在反光。是一張契約符，背面刻著「秦嶼」。旁邊散著幾片碎掉的龜甲。\n學院的公告說他「已提前畢業」。畢業的人，不會把契約符丟在門後面。',
    opts: [
      { t: '收下帶回去', d: '自己留著，誰都不說。', fx: { flag: 'qy_keep' }, ai: '主角把秦嶼的契約符收進口袋，決定誰都不說',
        log: '你把契約符收進口袋。它還帶著一點溫度。' },
      { t: '交給白若蘅', d: '學生會長也許知道些什麼。', fx: { flag: 'qy_hand' }, ai: '主角回學院後把契約符交給白若蘅；她收下時手抖了一下，只說「我會處理」',
        log: '白若蘅接過契約符，手抖了一下。「……我會處理。這件事，別再跟別人說。」' },
      { t: '放回原地', d: '當作沒看見。', fx: { flag: 'qy_leave' }, ai: '主角把契約符放回瓦礫裡，當作沒看見',
        log: '你把契約符放回原處。轉身的時候，覺得背後有什麼在看你。' }
    ] };
  D.EVENTS.qs_letter = { title: '抉擇　祁朔的推薦信', icon: '🐅', lb: '祁朔', choice: true,
    text: '試煉的名次公布後，祁朔在中庭攔住你，手上揮著一封蓋了院長章的信。\n「提前畢業推薦！全年級只有前三名拿得到。」他笑得眼睛都亮了，「明天一早就走。怎樣，羨慕吧？」',
    opts: [
      { t: '勸他別去', d: '看他願不願意聽你的。', fx: { flagIf: { flag: 'qs_grab', then: 'qs_gone', else: 'qs_stay' } },
        ai: '主角勸祁朔別去。祁朔想起去年那兩顆核心，冷笑一聲「你憑什麼管我」，隔天一早就提著行李走了',
        aiIf: { flag: 'qs_grab', else: '主角勸祁朔別去。祁朔本來不屑，但想起這一年主角沒佔過他便宜，猶豫了很久，最後把信塞回抽屜' },
        log: '你開口勸他。祁朔看著你，表情一點一點變了。' },
      { t: '告訴他你知道的事', d: '失蹤的學長姊、提前畢業的公告……把你看到的都說出來。', fx: { flag: 'qs_stay' }, ai: '主角把自己知道、懷疑的事都告訴祁朔：一個個「已提前畢業」卻沒人看到離開的學長姊，還有主角自己在學院裡看到的不對勁。祁朔聽完臉色發白，把推薦信撕了',
        log: '你把知道的事一件一件說出來。祁朔聽到一半，手上的信開始發抖。' },
      { t: '不管', d: '那是他自己的事。', fx: { flag: 'qs_gone' }, ai: '主角沒有多說什麼。隔天一早，祁朔提著行李、帶著他的虎烈離開了，之後再也沒有回來',
        log: '你只點了點頭。隔天一早，祁朔的床鋪空了。' }
    ] };
  D.EVENTS.br_ledger = { title: '白若蘅的名冊', icon: '📖', lb: '白若蘅', choice: true,
    text: '深夜的圖書館只開了一盞燈。白若蘅把畢業名冊攤在桌上，翻到最後一頁。\n「已交付」那一欄，去年畢業的每個名字旁邊，都蓋著同一個章。她的指尖停在「夏槿」上。\n「我只說一次。」她沒有看你，「你想問什麼？」',
    opts: [
      { t: '夏槿去了哪裡？', d: '', fx: { flag: 'br_ledger' }, ai: '主角問夏槿去了哪裡。白若蘅說「交付」的不是人，是獸；人去了哪裡，她也不知道——她只知道今年的畢業典禮之後，這一欄就輪到她自己這一屆',
        log: '「交付的是獸。」白若蘅闔上名冊，「人去了哪裡……我也不知道。」' },
      { t: '妳為什麼告訴我？', d: '', fx: { flag: 'br_ledger' }, ai: '主角問白若蘅為什麼告訴自己。她說因為主角的獸長得太快了，她不想明年在這一欄看到主角的名字',
        log: '「因為你的獸長得太快了。」她把燈調暗，「我不想明年在這裡看到你的名字。」' },
      { t: '什麼都不問，陪她看完', d: '', fx: { flag: 'br_ledger' }, ai: '主角什麼都沒問，陪白若蘅把名冊一頁一頁翻完。最後一頁是空白的，她說那是留給她自己這一屆的',
        log: '你們一頁一頁翻完。最後一頁是空白的。「那是留給我們這一屆的。」她說。' }
    ] };
  // 牧場外圍最深處：夏槿的白狐（救不出來；第三學年再處理）
  D.EVENTS.xj_fox = { title: '最深處的圍欄', icon: '🦊', lb: '白狐', choice: true,
    text: '最深處的那一格圍欄裡，有一隻白狐。尾巴比你記得的多了好幾條，毛被梳得很整齊，脖子上掛著一塊沒有字的牌子。\n牠本來趴著，看見你，慢慢站了起來，叫了一聲。那是夏槿的狐狸。牠認得你。',
    opts: [
      { t: '叫夏槿的名字', d: '', fx: { flag: 'fox_name' }, ai: '主角對著圍欄叫了夏槿的名字。白狐的耳朵動了一下，往圍欄外看了很久，像在等一個不會來的人',
        log: '你叫了夏槿的名字。白狐的耳朵動了一下，往你身後看了很久。' },
      { t: '把手伸進圍欄', d: '', fx: { flag: 'fox_touch' }, ai: '主角把手伸進圍欄。白狐把頭靠上主角的掌心，很輕地蹭了一下，然後退回原地；圍欄上的鎖，主角打不開',
        log: '白狐把頭靠上你的掌心，蹭了一下。圍欄的鎖紋絲不動。' },
      { t: '轉身離開', d: '', fx: { flag: 'fox_leave' }, ai: '主角在圍欄前站了一會兒，轉身離開。走出很遠，還聽得到白狐在背後叫',
        log: '你轉身離開。白狐在背後叫了一聲，又一聲。' }
    ] };
  // ---- 第三學年的主線事件（Y3-M4）----
  //   ly_boat：第 2～3 月，校門外，老鼬說他知道一條不經過碼頭的路（可不理）
  //   rec_letter：第 4 月試煉後，矚目（第二學年起試煉前三名累計 2 次）夠高才收到；結束這個月前一定要處理
  //   gb_beast／gb_turtle：第 5 月起第一次走到系世界第 3 層，野外深處有一隻被交付的究極體（深海郵輪是秦嶼的海龜）
  //   ky_truth：第 9～10 月，教室，柯以南把真相說完（可不理）
  D.EVENTS.ly_boat = { title: '抉擇　老鼬的船', icon: '🦡', lb: '老鼬', choice: true,
    text: '老鼬把店門拉下一半，招手要你進去。\n「三年級了啊。」他擦著一盞舊燈，「碼頭那艘渡船只載人回去，不載獸。我知道另一條路，不經過碼頭。船上還有一個空位——夠你，跟你的獸。」',
    opts: [
      { t: '用核心換那條路（3 顆）', d: '畢業典禮那天想帶著牠們走，會順利得多。', need: { cores: 3 }, fx: { flag: 'ly_boat', pay: 3 },
        ai: '主角用三顆核心向老鼬換了一條不經過碼頭的路：霧海裡有一艘沒有燈的小船，畢業典禮那晚會在學院的後岸等。老鼬說「上了船就別回頭，船只等到天亮」',
        log: '老鼬收下核心，在你掌心畫了一條線。「後岸。典禮那晚。船只等到天亮。」' },
      { t: '問他為什麼幫你', d: '', fx: { flag: 'ly_why' },
        ai: '主角問老鼬為什麼幫自己。老鼬沉默了很久，才說很多年前，他的契約主畢業了，他自己沒有被交出去——是逃出來的。他沒有說自己是什麼，只把那盞舊燈轉向主角，燈罩上有一道很舊的抓痕。這一次主角沒有用核心換那條路，船的事也沒有說定（老鼬只說位子留到典禮之前）',
        log: '「很多年前，有個人畢業了。」老鼬把燈轉過來，燈罩上有一道很舊的抓痕，「我沒有跟著被交出去。」' },
      { t: '不要', d: '', fx: { flag: 'ly_no' }, ai: '主角拒絕了老鼬的提議。老鼬聳聳肩：「位子我還留著。想通了再來——在典禮之前。」',
        log: '老鼬聳聳肩，把店門拉了回去。「位子我留著。典禮之前。」' }
    ] };
  D.EVENTS.rec_letter = { title: '抉擇　提前畢業推薦', icon: '✉️', lb: '推薦信', choice: true,
    text: '名次公布的那天晚上，你的宿舍門縫底下塞進一封蓋了院長章的信。\n「提前畢業推薦。」信上說，你的契約獸「已經長成」，學院邀請你明天一早到碼頭，提前完成交付，「這是學院給予學生的最高榮譽」。\n你的獸趴在床邊，看著那封信。',
    opts: [
      { t: '接受', d: '直接進入結局：明天一早交出契約，回到原本的世界。這個選擇不能反悔。', fx: { flag: 'rec_accept' }, confirm: '接受推薦就會直接走向「交出」的結局，遊戲在這裡結束。確定嗎？',
        ai: '主角接受了提前畢業推薦，決定明天一早到碼頭交出契約',
        log: '你把信摺好，放在枕頭底下。床邊的獸一整夜都沒有睡。' },
      { t: '拒絕', d: '下學期的配給會被扣掉一半，看守會開始在學院裡出現。', fx: { flag: 'rec_refuse' },
        ai: '主角把推薦信退了回去，拒絕提前畢業。隔天，學院裡開始出現方舟的機械牧犬「看守」，牠們在中庭、宿舍外安靜地走來走去，頭總是轉向主角那一邊；學生會通知主角，下學期的核心配給減半',
        log: '你把信塞回門縫。隔天一早，中庭多了一隻金屬的狗，安靜地坐著，頭轉向你這邊。' }
    ] };
  const gbOpts = who => [
    { t: '摸牠', d: '', fx: { flag: 'gb_touch' }, ai: `主角把手放在${who}身上。牠的身體是溫的，很慢很慢地呼吸；牠沒有睜眼，但主角放手的時候，牠周圍的地面輕輕震了一下，像在回應`,
      log: '牠的身體是溫的。你放手的時候，地面輕輕震了一下。' },
    { t: '翻牠的名牌', d: '', fx: { flag: 'gb_tag' }, ai: `主角翻過${who}脖子上的名牌：正面沒有字，背面只刻著一串編號和「交付」兩個字`,
      log: '名牌正面沒有字。背面刻著一串編號，和「交付」兩個字。' },
    { t: '離開', d: '', fx: { flag: 'gb_leave' }, ai: `主角在${who}面前站了一會兒，轉身離開；走出很遠回頭，崩塌還是停在牠的周圍`,
      log: '你轉身離開。走出很遠回頭，崩塌還停在牠的周圍。' }
  ];
  D.EVENTS.gb_beast = { title: '被交付的獸', icon: '🗿', lb: '巨獸', choice: true,
    text: '這一層的盡頭，整個世界都在往下塌——只有一個地方沒有。\n一隻巨大的獸蜷在那裡，大得像一座山丘，身體已經和地面長在一起，崩落的碎石落到牠身邊就停住了。牠閉著眼，脖子上掛著一塊沒有字的牌子。\n跟牧場外圍圍欄裡的那些一樣。',
    opts: gbOpts('那隻巨獸') };
  D.EVENTS.gb_turtle = { title: '被交付的獸', icon: '🐢', lb: '巨龜', choice: true,
    text: '船底最深的地方沒有水。\n一隻大得像礁石的海龜把整截斷掉的船身扛在背上，四肢和龍骨長在一起，海溝的水壓到牠身邊就停住了。牠閉著眼，殼上有一道你見過的裂紋——秦嶼的海龜，殼上就有這一道。\n脖子上掛著一塊沒有字的牌子。',
    opts: gbOpts('秦嶼的海龜') };
  D.EVENTS.ky_truth = { title: '柯以南的課後', icon: '🐕', lb: '柯以南', choice: true,
    text: '夜裡的教室只剩一盞燈。柯以南坐在講台邊，那隻老狗趴在他腳邊。\n「坐。」他沒有咳嗽，「這堂課，我每一屆只講一次。」\n他在黑板上畫了一艘船，船底掛著一扇一扇的門。「方舟不是學校。它是一台很老的機器，在崩塌的世界之間航行。長到最後一階的獸，會被放進那些世界裡，把它們撐住。學院，是它為了養獸蓋的。」\n「你們畢業以後，會被送回原本的世界。……然後慢慢忘記。」',
    opts: [
      { t: '有沒有別的路？', d: '', fx: { flag: 'ky_way' },
        ai: '主角問有沒有別的路。柯以南說方舟最深處有一顆「心」，那是它下指令的地方；打倒守在那裡的東西，方舟就會承認你是可以下指令的人——第九次試煉，學院會帶全年級下去。他說「能做什麼，我也不知道。從來沒有人走到那一步之後，還留下來告訴我」',
        log: '「方舟最深處有一顆心。」柯以南在船底畫了一個圈，「打倒守著它的東西，它會聽你的話。……能聽到什麼程度，我不知道。」' },
      { t: '你為什麼留下來？', d: '', fx: { flag: 'ky_why' },
        ai: '主角問柯以南為什麼留下來。他說很多年前他也是這裡的學生，他的獸被交付了；他不想回去之後把牠忘掉，所以選擇留在方舟上當老師，代價是再也不能離開。腳邊那隻老狗不是他當年的獸，是後來一隻沒有人要的幼體，他一直不肯讓牠長大',
        log: '「我不想忘記牠。」柯以南摸了摸腳邊的老狗，「所以我留下來了。這隻……我一直不讓牠長大。」' },
      { t: '你們都是共犯', d: '', fx: { flag: 'ky_blame' },
        ai: '主角說柯以南和學院的人都是共犯。柯以南沒有辯解，只說「對」；他說那些被撐住的世界裡也有人在活著，他到現在都不知道哪一邊比較重',
        log: '「對。」柯以南沒有辯解，「那些被撐住的世界裡，也有人活著。我到現在，還是算不清哪一邊比較重。」' }
    ] };
  // 方舟深處：打倒方舟之心之後，投放口前的圍欄（夏槿的白狐）
  D.EVENTS.ark_fox = { title: '投放口前的圍欄', icon: '🦊', lb: '白狐', choice: true,
    text: '方舟之心後面，是最大的那一扇投放口。門前只剩一格圍欄，裡面是夏槿的白狐，脖子上的牌子多了一串剛刻上去的編號。\n圍欄的鎖亮著綠燈。這一次，你打得開。',
    opts: [
      { t: '放牠走', d: '把牠送回牧場外圍的草地上。', fx: { flag: 'fox_free' }, ai: '主角打開圍欄，讓白狐走出來，把牠送上回牧場外圍的通道。白狐走了幾步回頭，看了主角很久，九條尾巴在綠燈裡慢慢擺動，然後走進了通道',
        log: '圍欄打開了。白狐走了幾步，回頭看了你很久，才走進通往草地的通道。' },
      { t: '讓牠跟著你', d: '如果畢業典禮那天你要逃，牠會跟你一起走。', fx: { flag: 'fox_follow' }, ai: '主角打開圍欄，白狐走出來，貼著主角的腳邊，像當年跟著夏槿那樣跟著主角走回學院',
        log: '圍欄打開了。白狐走出來，貼著你的腳邊，一步也不肯離開。' },
      { t: '不動', d: '讓方舟照它的安排。', fx: { flag: 'fox_left' }, ai: '主角看著亮著綠燈的鎖，最後沒有打開。白狐沒有叫，只是趴回原地，看著主角離開',
        log: '你沒有打開圍欄。白狐趴回原地，安靜地看著你走遠。' }
    ] };
  // ---- 結局（Y3-M5）----
  //   每隻獸的分數＝好感＋餵食份額（±feed）－狂化階段×rage－倒下（超過 free 次，每次 per，最多 max）＋本命獸 honmei；≥ stay 就選主角
  //   反抗：選主角的獸（究極體算 2）＋祁朔（留下）＋溫禾（小雪活著）；≥ win 成功、≥ esc 逃出去、更少就失敗
  D.ENDING = {
    stay: 50, feed: 15, rage: 10, downs: { free: 3, per: 3, max: 15 }, honmei: 10, resist: { win: 4, esc: 2 },
    routes: { handover: '交出', resist: '反抗', escape: '帶著逃' },
    routeDesc: {
      handover: '把契約交還給方舟。牠們會被放進崩塌的世界撐住它；你回到原本的世界，記憶慢慢模糊。',
      resist: '在台上拒絕解約，對看守和方舟出手。站在你身邊的夠不夠多，決定結果。',
      escape: '典禮開始前帶著牠們離開方舟。有老鼬的船或方舟的權限會順利得多。'
    },
    outcome: {
      handover: '契約交還了。牠們被一隻一隻帶向投放口。你回到原本的世界，記憶一天天模糊。',
      handover_early: '你接受了提前畢業推薦，沒有等到畢業典禮。天一亮，你就在碼頭交出了契約。',
      resist_win: '你在台上拒絕解約。選了你的獸站到你身邊，留下來的同學也一個一個站了起來——方舟停航了，學院所有的門同時打開，每個人自己決定要去哪裡。',
      resist_escape: '你在台上拒絕解約。看守撲了上來，你和選了你的獸殺出一條路，逃離了方舟；其他人留在台下。',
      resist_fail: '你在台上拒絕解約，可是站在你身邊的太少。看守把你壓在台上，契約被強制解除。你回到原本的世界，記憶模糊——但選了你的獸記得，你為牠們反抗過。',
      escape_clean: '典禮開始前，你帶著選了你的獸離開了方舟。天亮的時候，學院的燈在身後越來越小。',
      escape_cost: '你沒有船，也沒有方舟的權限，只能硬闖出去。有一隻獸留下來斷後，替你們擋住了看守。'
    },
    beast: {
      handover: ['交付前掙開看守回頭找你，最後還是被帶走了', '安靜地走向投放口，沒有回頭'],
      resist: ['站到了你身邊', '退到一邊，看著'],
      resist_fail: ['被帶走之前，一直看著你', '退到一邊，看著'],
      escape: ['跟你走了', '留在方舟上'],
      rearguard: '留下來斷後，擋住了看守'
    },
    fox: { free: '在牧場外圍的草地上，自由了', follow: '跟著你一起離開了方舟', follow_left: '跟著你走回學院，最後還是留在了方舟上', left: '被放進了投放口', none: '還關在牧場的圍欄裡' }
  };
  // 小雪的事之後，溫禾說的話跟著主角的選擇變（白天晚上都用這組）
  D.WENHE_AFTER = {
    wh_saved: ['小雪今天跳得好高！你看你看！', '下次進門，我的核心先分你，說好了喔。', '我跟小雪說，你是我們的恩人。牠聽懂了，真的。'],
    wh_partial: ['小雪又要從頭長一次了……沒關係，我們慢慢來。', '牠還記得我。就算忘了怎麼跳，也還記得我。', '謝謝你那天的那一顆。我知道你也不好過。'],
    wh_lost: ['……早。', '新的小雪很乖。牠不記得以前的事。', '你去忙吧，我自己可以的。']
  };
  // 給 AI 的「主角做過的選擇」（狀態的 done）
  D.ARK_FLAG_TXT = {
    qs_yield: '第二學期在門後把兩顆核心讓給了祁朔（他覺得主角退了一步）',
    qs_grab: '第二學期在門後從祁朔的虎爪下硬搶走兩顆核心（祁朔記仇）',
    qs_share: '第二學期在門後跟祁朔一人一顆平分了核心（祁朔欠主角一次）',
    wh_saved: '試煉後給了溫禾 3 顆核心，救活了她的兔子小雪',
    wh_partial: '試煉後只給溫禾 1 顆核心：小雪活下來，但退回了幼體',
    wh_lost: '試煉後沒有給溫禾核心：小雪死去，溫禾讓魂核在孵化廊重生成幼體，之後跟主角疏遠',
    wh_gift: '溫禾送了主角一張契約符・初，謝謝主角救了小雪'
  };
  D.ACADEMY = {
    months: 12, termLen: 4,
    // 每學期第 1～3 月探索開幾道門（第一學期教學：1、2、3；之後每月 3 道）
    doorsFirstTerm: [1, 2, 3], doors: 3,
    trials: ['branch', 'branch', 'arena'],   // 第 4、8、12 月：系世界加強版、系世界加強版、鬥技場
    trialsByYear: { 2: ['branch', 'branch', 'ranch'], 3: ['branch', 'branch', 'ark'] },    // 第二學年第 12 月：牧場外圍；第三學年第 12 月：方舟深處（畢業試煉）
    maxYear: 3,                              // 目前開放到第幾學年（第三學年做完改 3）
    auxYearUp: 4,                            // 輔助世界（迷霧森林、古代遺跡、廢棄醫院）每高一個學年，怪物 +4 級
    oldXp: { mul: 0.5 },                     // 舊淺層（比這學年開到的層淺）：經驗只給一半
    soulLeft: 3,                             // 魂核：接下來 3 次進世界內帶回魂燈芯
    guidanceXp: 0.5,                         // 柯以南的個別指導（每學期一次）：在場的獸得到下一級所需經驗的一半
    sellPer: 20,                             // 老鼬收購：每級 20 金幣
    // 試煉評分
    score: { boss: 300, turnBase: 300, kill: 2, capture: 50, faint: -80, arenaWin: 200 },
    // 排名 → 下學期配給的核心數
    ration: [[3, 6], [8, 4], [14, 2], [99, 1]],
    yearClass: 20                            // 全年級人數（含主角）
  };
  // 同年級的同學（面板模擬分數；power＝平均分數）
  D.CLASSMATES = [
    { name: '祁朔', power: 560 }, { name: '顏茴', power: 430 }, { name: '穆星禮', power: 470 }, { name: '溫禾', power: 230 },
    { name: '辛晏', power: 520 }, { name: '項澄', power: 410 }, { name: '岑野', power: 380 }, { name: '葛巧巧', power: 300 },
    { name: '卓聞舟', power: 490 }, { name: '房芷', power: 350 }, { name: '凌鷗', power: 440 }, { name: '杜衡', power: 330 },
    { name: '于小滿', power: 270 }, { name: '曹蕪', power: 400 }, { name: '霍青', power: 460 }, { name: '藍湘', power: 360 },
    { name: '易拙', power: 310 }, { name: '樊星', power: 420 }, { name: '韋芊', power: 290 }
  ];
  // 圖鑑稱號（看過的種類比例）
  // ======================================================================
  // 第二學年（Y2-M1）：學年交接、新生、NPC 的第二學年稱號與台詞
  // ======================================================================
  // 學年結束：log 與給 AI 的劇情
  D.YEAR_END = {
    1: { logs: ['🎓 第一學年結束。三年級的畢業典禮上，夏槿上台領了證書——之後，再也沒有人見過她。她的白狐不在畢業名單上。'],
         ai: '第一學年結束。三年級的畢業典禮上，學姊夏槿上台領了證書，之後再也沒有人見過她；她的白狐不在畢業名單上。學生會長白若蘅第一次對主角說：「別升得太快。」請演出典禮與之後的夜晚。' },
    2: { logs: ['🎓 第二學年結束。三年級的畢業典禮上，白若蘅領了證書。她走下台的時候，看了你一眼。'],
         ai: '第二學年結束。三年級的畢業典禮上，學生會長白若蘅上台領了證書；她走下台時看了主角一眼，什麼都沒說（主角已經在牧場外圍見過夏槿的白狐，知道「交付」的是獸，但不知道畢業的人去了哪裡）。請演出典禮與之後的夜晚，不要說破真相。' },
    // 第三學年：畢業典禮前的最後一晚（典禮本身由主角在宿舍按「畢業典禮」選擇）
    3: { logs: ['🎓 第九次試煉結束了。明天就是畢業典禮。'],
         ai: '畢業試煉「方舟深處」結束了，明天就是畢業典禮。請演出典禮前的最後一晚：宿舍小院、主角和契約獸、還留在學院裡的人；不要寫到典禮本身，也不要替主角決定明天要怎麼做（交出、反抗、或帶著牠們逃，由主角自己選）。' }
  };
  // 新生：主角在碼頭接到的學弟或學妹（性別跟主角相反）。{sen}＝新生叫主角「學長／學姊」
  D.FRESHMAN = {
    id: 'freshman', beast: '灰色幼狐', bname: '灰灰',
    m: { name: '季知行', who: '學弟' }, f: { name: '季知微', who: '學妹' }
  };
  // 第二學年的 NPC：稱號、白天／晚上台詞換掉第一學年的
  D.Y2_NPC = {
    bairuoheng: { title: '白若蘅　學生會長（三年級）', cond: { notFlag: 'y2_end' },
      lines: ['夏槿的位置？……沒有人會補上。門要怎麼挑，問我。', '今年的試煉更深。名次我照樣公布，你自己斟酌。', '排名前面的人，會被「看見」。我只說到這裡。', '別升得太快。這句話我去年說過了。'],
      night: ['巡夜。你也是？', '名冊又薄了一頁。……當我沒說。', '熄燈前回去。今年我不會每次都放過你。', '明年這個時候，我也不在這裡了。'] },
    wenhe: { title: '溫禾　同寮的二年級生' },
    qishuo: { title: '祁朔　同寮的二年級生', cond: { notFlag: 'qs_gone' },
      lines: ['今年的排行榜，我會在你上面。', '去年的帳，我記著。', '新生？別讓他們拖累你的名次。'],
      night: ['……看什麼。我在練。', '排名前三的人，聽說會有好事。', '你今年會去搶第一嗎？'] },
    muxingli: { title: '穆星禮　同年級的二年級生' },
    yanhui: { title: '顏茴　同年級的二年級生' },
    keyinan: { lines: ['坐、坐。今年講完全體……咳，講到哪了？', '你們這屆長得真快。……快，是好事。', '去年那個狐狸丫頭？畢業了，畢業了。', '核心餵雜了，獸會亂。今年更要小心。'] }
  };
  // 第三學年的 NPC（套在 Y2_NPC 之上）：穆星禮接學生會長、站白若蘅的位置；祁朔（留下的話）變盟友
  D.Y3_NPC = {
    muxingli: { title: '穆星禮　學生會長（三年級）', svc: ['board', 'talk'], at: ['academy', 6, 6], nightAt: ['academy', 13, 4],
      lines: ['會長？白學姊走之前推給我的。……我沒拒絕。', '名次照樣公布。要不要往前站，你自己決定。', '我算過了。每一屆排在前面的人，名冊上都少一點。', '畢業典禮的流程我拿到了。你想看的時候再來。'],
      night: ['巡夜。白學姊以前也走這條路。', '傳送點的光，最近越來越亮了。', '我算完了。……答案我不喜歡。', '回去睡。明天我還得在台上念名字。'] },
    wenhe: { title: '溫禾　同寮的三年級生' },
    qishuo: { title: '祁朔　同寮的三年級生',
      lines: ['欠你的那次，我還記著。', '今年的試煉，我跟你同一邊。', '烈最近睡不好。牠好像知道什麼。'],
      night: ['睡不著？我也是。', '畢業那天要是得打，叫我。', '去年那封信我還留著。撕成三片那張。'] },
    yanhui: { title: '顏茴　同年級的三年級生' },
    keyinan: { lines: ['三年級了啊……咳。今年講究極體。', '畢業典禮？你們會是最好看的一屆。', '別問我門的另一邊是什麼。上課。', '獸長到最後，會比你還懂你。'],
      night: ['坐，茶還熱著。……今年的茶比較苦。', '你們這一屆，我帶得最久。', '有些話，我等你再問一次。'] }
  };
  // 失蹤的三年級學長（第二學年第 1～4 月在中庭；第 5 月起公告「已提前畢業」）
  D.QINYU_NPC = { id: 'qinyu', name: '秦嶼', ch: '🐢', svc: ['talk'], title: '秦嶼　三年級（排名第一）', cond: { notFlag: 'qy_gone' },
    day: ['academy', 11, 6], night: ['ac_lib', 9, 3],   // 白天坐在夏槿以前的位置
    lines: ['學弟妹？探索之門要挑的話，先看自己的獸缺什麼核心。', '夏槿學姊以前也坐這張長椅。……你認識她？', '我的海龜慢，但牠從來沒讓我輸過。', '三年級了。再一年，就換我畢業。'],
    nightLines: ['我在找去年的畢業名單。……別跟會長說。', '白狐的名字不在上面。你不覺得奇怪嗎？', '如果哪天我沒回來，就當我先畢業了。', '回去睡吧。這裡太安靜了。'] };
  // 新生：白天在孵化廊（幼狐剛破殼），晚上在宿舍小院
  D.FRESHMAN_NPC = { ch: '🦊', svc: ['talk'], day: ['ac_hatch', 4, 5], night: ['ac_dorm', 4, 7],
    lines: ['{sen}，門要怎麼挑？我怕選錯。', '灰灰今天會叫我的名字了！……好吧，是會叫一聲。', '{sen}去年也是這樣過來的嗎？', '大家都說你很強。我也想變強。'],
    nightLines: ['{sen}還沒睡？灰灰一直往你那邊看。', '碼頭那天，謝謝你提著燈。', '學院晚上好安靜。……有點怕。'],
    // 第三學年：新生升二年級，灰灰化形了
    lines3: ['{sen}今年要畢業了喔……', '灰灰前幾天化形了！牠第一句話叫的是我的名字。', '{sen}畢業以後，還會記得這裡嗎？'],
    nightLines3: ['{sen}，畢業典禮那天我可以坐前面嗎？', '灰灰說你身上的味道變了。……是什麼意思？', '碼頭那盞燈，明年換我提了。'] };
  Object.assign(D.ARK_FLAG_TXT, {
    y1_end: '第一學年末，學姊夏槿畢業後就再也沒有消息，她的白狐不在畢業名單上',
    ly_info: '第二學年第一學期，主角花核心跟老鼬買了情報：老鼬這學期已經收到好幾隻三年級學生的獸，都說是「在門裡走丟的」',
    ly_free: '第二學年第一學期，主角用核心從老鼬那裡買下一隻三年級學生的獸，放回了迷霧森林',
    ly_leave: '第二學年第一學期，主角在老鼬的店裡看見一隻三年級學生的獸，沒有多問就走了',
    qy_gone: '三年級排名第一的學長秦嶼（本命獸是海龜）某次進門後沒回來，學院公告他「已提前畢業」。他生前一直在打聽夏槿和白狐的下落',
    qy_keep: '主角在門後撿到秦嶼的契約符，自己收著，沒有交出去',
    qy_hand: '主角在門後撿到秦嶼的契約符，交給了學生會長白若蘅；她收下時手抖了一下',
    qy_leave: '主角在門後看到秦嶼的契約符，把它留在原地',
    qs_stay: '祁朔收到「提前畢業推薦」，被主角攔下來，沒有去；他嘴上不服，但從此欠主角一次',
    qs_gone: '祁朔收到「提前畢業推薦」，興高采烈地去了，之後再也沒有回來；公告板上他的名字被劃掉了',
    br_ledger: '白若蘅在深夜的圖書館讓主角看了畢業名冊「已交付」那一欄：去年畢業的人，名字旁邊都蓋著同一個章。她只說到這裡',
    fox_seen: '第二學年末的試煉「牧場外圍」：學院其實蓋在一艘巨大的方舟上，船身外的圍欄裡關著成熟的化形獸。最深處的圍欄裡是夏槿的白狐，牠認得主角，但圍欄打不開',
    fox_name: '主角在圍欄前叫了夏槿的名字，白狐往主角身後看了很久',
    fox_touch: '主角把手伸進圍欄，白狐把頭靠上主角的掌心',
    fox_leave: '主角在白狐的圍欄前轉身離開',
    y2_end: '第二學年末，學生會長白若蘅畢業了；她走下台時看了主角一眼，什麼都沒說',
    gaze: '主角第二學年好幾次排進全年級前三，已經被學院「看見」了',
    ly_boat: '第三學年，主角用三顆核心向老鼬換了一條不經過碼頭的路：畢業典禮那晚，學院後岸會有一艘沒有燈的小船等到天亮，能載主角和獸',
    ly_why: '第三學年，老鼬告訴主角：很多年前他的契約主畢業了，他自己沒有被交出去，是逃出來的（他沒說自己是什麼）',
    ly_no: '第三學年，老鼬提議一條不經過碼頭的路，主角拒絕了；老鼬說位子留到畢業典禮之前',
    rec_accept: '主角接受了「提前畢業推薦」，要在碼頭提前交出契約',
    rec_refuse: '主角收到「提前畢業推薦」，拒絕了；之後學院裡開始出現方舟的機械牧犬「看守」盯著主角，核心配給被扣掉一半',
    rec_other: '第三學年第一學期末的提前畢業推薦寄給了學生會長穆星禮；他拒絕了，說「我算過了」',
    gb_seen: '主角在系世界第 3 層的深處看見一隻被交付的究極體：牠和崩塌中的世界長在一起，把崩塌撐住，脖子上掛著空白的牌子——交付的獸，是被放進崩塌的世界裡撐住它',
    gb_turtle: '那隻被交付、撐住沉船的巨龜，是秦嶼的海龜',
    ky_truth: '柯以南把真相告訴主角：方舟是一台在崩塌的世界之間航行的古老機器，學院是它為了養獸蓋的；長到究極體的獸會被放進崩塌的世界撐住它；畢業生被送回原本的世界、慢慢忘記',
    ky_way: '柯以南說方舟最深處有一顆「心」，打倒守著它的東西，方舟就會承認主角是可以下指令的人（第九次試煉會帶全年級下去）',
    ky_why: '柯以南說他當年的獸被交付了，他不想忘記牠，所以留在方舟上當老師、再也不能離開',
    ky_blame: '主角說柯以南是共犯；他只說「對」，說他算不清被撐住的世界和這裡哪一邊比較重',
    end_handover: '【已結局】主角在畢業典禮上交出了契約',
    end_handover_early: '【已結局】主角接受提前畢業推薦，在碼頭交出了契約',
    end_resist_win: '【已結局】主角在畢業典禮上反抗成功：方舟停航，學院所有的門都打開了',
    end_resist_escape: '【已結局】主角在畢業典禮上反抗，和選擇主角的獸一起逃離了方舟',
    end_resist_fail: '【已結局】主角在畢業典禮上反抗失敗，契約被強制解除',
    end_escape_clean: '【已結局】主角在畢業典禮前帶著選擇主角的獸離開了方舟',
    end_escape_cost: '【已結局】主角在畢業典禮前硬闖出方舟，有一隻獸留下來斷後',
    ark_auth: '畢業試煉「方舟深處」：主角打倒了方舟之心，方舟承認主角是可以下指令的人（所有的投放口、圍欄都亮起綠燈，主角打得開）',
    fox_free: '主角在方舟深處打開圍欄，把夏槿的白狐放回牧場外圍的草地',
    fox_follow: '主角在方舟深處打開圍欄，夏槿的白狐跟著主角回到學院，一步也不肯離開',
    fox_left: '主角在方舟深處沒有打開白狐的圍欄，讓方舟照它的安排',
    y3_open: '第三學年開學典禮上，院方光明正大地宣布：畢業典禮當天三年級要交還契約，獸「由方舟照顧」，說這是學院最高的榮譽',
    y2_dock: '第二學年開學前夜，主角提著燈去碼頭接了新生{fresh}（主角的{who}，本命獸是一隻灰色幼狐「灰灰」）'
  });
  D.CODEX_TITLES = [[0.25, '見習觀察員'], [0.5, '圖鑑收集者'], [0.75, '博物學者'], [1, '方舟的記錄者']];
  // 第 2 章營地：七泉驛（M8-1 先放主要服務；誰跟來／誰留下、私人地點在 M8-2）
  D.CAMPS.oasis = {
    name: '七泉驛',
    intro: '七座泉眼圍著一片棕櫚。商隊的駱駝跪在沙地上，帳篷之間飄著香料和黑琥珀的甜味。',
    map: [
      '##########################',
      '##########################',
      '##########################',
      '###....TT.B......TT....###',
      '###.TTTTT...W....TTTTT.###',
      '###.TTT............TTT.###',
      '###....................###',
      '###....................###',
      '###TT.####.#..#......TT###',
      '###TT.####..FF#..O...TT###',
      '###TT.####...........TT###',
      '###TT................TT###',
      '###TT................TT###',
      '###TTT...#......#...TTT###',
      '###TTTTTT........TTTTTT###',
      '############>.############',
      '##########################',
      '##########################'
    ],
    start: [12, 11], box: 'stash', tentPlaces: ['myroom', 'theirroom'],
    npcs: [
      { id: 'esther', name: '艾絲黛', ch: '🐪', x: 9, y: 4, svc: ['shop', 'stash', 'bribe', 'quest'],
        title: '艾絲黛　商隊領隊',
        lines: ['要買什麼？沙漠裡什麼都貴，水最貴，命第二。', '城門關了三天了。你要進城，得先有通行牌。',
                '我的商隊什麼都賣，除了我的人。'] },
      { id: 'kira', name: '綺菈', ch: '👑', x: 11, y: 6, svc: ['talk'], cond: { flag: 'kira_met', notFlag: ['kira_gone', 'kira_alive'] },
        title: '綺菈　逃出宮的女王',
        lines: ['叔叔說我是鑰匙。我現在只想知道，鑰匙能不能自己選要開哪扇門。', '這裡的水真好喝。宮裡的水都是甜的，甜得讓人想吐。',
                '你看我的眼神跟別人不一樣。別人在估價，你在……我也說不上來。'] },
      { id: 'nova', name: '諾瓦', ch: '⚕️', x: 5, y: 7, svc: ['purify'], heal: true,
        title: '諾瓦　沙地醫師',
        lines: ['坐下，讓我看看。……黑琥珀的味道我聞得出來，你喝過嗎？', '傷口好處理，心裡那個東西比較難。',
                '我也喝過，所以我知道那有多難戒。'] },
      { id: 'marin', name: '麥琳・朵恩', ch: '📖', x: 15, y: 6, svc: ['identify'],
        title: '麥琳・朵恩　流亡學者',
        lines: ['第二座封印在王宮底下。我賭上我的眼鏡。', '拿來，我看看。這裡的東西連沙子都帶著深淵的味道。'] },
      { id: 'kald', name: '卡爾德・灰鬃', ch: '🪓', x: 19, y: 7, svc: ['merc'],
        title: '卡爾德・灰鬃　傭兵隊長',
        lines: ['商路上的生意好做。要人手，說一聲。', '這裡的人喝那種黑色的糖水喝到發瘋。你別碰。'] },
      // 看第 1 章的結果跟來的人
      { id: 'iris', name: '伊蘿絲修女', ch: '🕯️', x: 8, y: 11, svc: ['purify'], heal: true, cond: { notFlag: ['c2_rescue', 'ch1_warden'] },
        title: '伊蘿絲修女　跟著商隊南下的修女',
        lines: ['這裡的人喝下去的東西，和修道院底下的是同一種黑。……我想找到能治好它的方法。', '願燭光護佑你。沙漠裡的傷口好得慢，別逞強。',
                '你身上的黑氣又濃了。諾瓦說他有辦法，我……我也想試試。', '我的禱詞碰不到你了。可是我還在這裡。'] },
      { id: 'leia', name: '蕾雅娜', ch: '🛡️', x: 15, y: 4, svc: ['quest'], cond: { anyFlag: ['c3_seal', 'leia_stays'] },
        title: '蕾雅娜・霍斯特　白燭騎士團殘部的聯絡人',
        lines: ['騎士團的殘部在城裡。他們要我替你帶句話：拍賣會那天，別擋他們的路。', '城裡的懸賞單上有你的畫像。我替你撕了兩張，剩下的你自己想辦法。',
                '封印一座、兩座……我們撐得了幾座？', '我跟你來，不是為了騎士團。……你知道的。'] },
      { id: 'mola', name: '墨菈', ch: '🕯️', x: 18, y: 11, svc: ['merc'], cond: { flag: 'ch1_warden' },
        title: '墨菈　暗祭司',
        lines: ['下城區的人在牆上畫你的樣子。他們叫你「第一個墮落的聖者」。', '這裡的黑琥珀，是從封印裡抽出來的。你聞得出來吧？'] },
      { id: 'faceless', name: '無面者', ch: '🎭', x: 20, y: 12, svc: ['faceless'], cond: { corr: 3, orFlag: ['c3_devour', 'ch1_warden'] },
        title: '無面者　黑市商人',
        lines: ['……', '……', '……', '商都的黑市比荒原熱鬧。結晶，我收。', '同類。這裡的貨，你會喜歡。', '主人。拍賣會的邀請函，我替你留了一張。'] }
    ]
  };
  // 私下相處（M7-4）：可以邀請到私人地點的人，與每座營地的私人地點
  D.PRIVATE = {
    who: { leia: 1, iris: 1, marin: 1, kald: 1, faceless: 1, xilo: 1, mola: 1, esther: 1, nova: 1, lala: 1, kira: 1 },
    places: {
      ash: [
        { id: 'mytent', name: '你的帳篷', see: '主角自己的帳篷，篝火的光透過帆布，外面的人聲聽得到、但看不見裡面' },
        { id: 'theirtent', name: '對方的帳篷', see: '對方自己的帳篷，擺著對方的私人物品' },
        { id: 'wall', name: '關卡城牆上的瞭望台', see: '城牆上的瞭望台，夜裡只有風和遠處荒原的灰燼，沒有人會上來' }
      ],
      oasis: [
        { id: 'myroom', name: '你在驛站的帳篷', see: '商隊撥給主角的帳篷，地上鋪著厚地毯，夜裡的沙漠很冷，駝鈴聲從外面傳進來' },
        { id: 'theirroom', name: '對方的帳篷', see: '對方自己的帳篷，擺著對方的私人物品，帳簾放下後外面看不見' },
        { id: 'bath', name: '綠洲的浴池', see: '泉眼旁被棕櫚樹圍住的浴池，夜裡沒有人，水是溫的，月光照在水面上' }
      ],
      abbey: [
        { id: 'cell', name: '空出來的僧房', see: '修道院裡一間空僧房，只有窄床、燭台和一扇能上鎖的門' },
        { id: 'library', name: '院長的書房', see: '院長原本的書房，滿牆的書和黑色燭火，門外沒有人敢靠近' },
        { id: 'belfry', name: '停擺的鐘樓', see: '停了的鐘樓頂端，看得見整片霜燭山谷' }
      ]
    }
  };  // ark M7：私下相處（化形後的契約獸、可邀的 NPC）：寢室白天晚上都行，其他地方只在晚上
  Object.assign(D.PRIVATE.who, { xiajin: 1, bairuoheng: 1, wenhe: 1, qishuo: 1, yanhui: 1, muxingli: 1, qinyu: 1, freshman: 1 });   // 第二學年：秦嶼、新生
  Object.assign(D.PRIVATE.places, {
    ac_dorm: [
      { id: 'myroom', name: '你的寢室', see: '宿舍小院裡主角自己的小屋，窄床、書桌和一扇關得上的門，窗外是老樹的影子' },
      { id: 'oldtree', name: '老樹下', night: true, see: '宿舍小院中央的老樹下，夜裡只有葉子的聲音，房間的燈一盞一盞熄了' }
    ],
    ac_lib: [{ id: 'stacks', name: '書庫深處', night: true, see: '圖書館最裡面的書架之間，燈照不到的地方，只聽得到紙頁和呼吸' }],
    ac_class: [{ id: 'emptyclass', name: '空教室', night: true, see: '夜裡沒有人的階梯教室，黑板上還留著白天的分支圖，月光從高窗照進來' }],
    academy: [{ id: 'belfry', name: '鐘樓頂', night: true, see: '中庭旁鐘樓的頂端，看得見整座島和霧海，風很大，沒有人會上來' }]
  });


  D.CAMPS.abbey = {
    name: '霜燭修道院',
    intro: '修道院的燭火換成了黑色。跪在長椅間的墮落者抬起頭，等你開口。',
    look: { T: '🪑', F: '🕯️', A: '⛧' },
    map: [
      '########################',
      '#..........TTTT........#',
      '#......#.TTTTTTTT.#....#',
      '#.TTTT.#..........#....#',
      '#......#..........#....#',
      '#........,,,,,,,,.....T#',
      '#..B.....,,,AF,,,.....T#',
      '#........,,,,,,,,.....T#',
      '#........,,,,,,,,......#',
      '#T...W...,,,,,,,,...O..#',
      '#T.......,,,,,,,,......#',
      '#T.......,,,,,,,,......#',
      '#........,,,,,,,,......#',
      '#........,,,,,,,,......#',
      '#.......#........#.....#',
      '#.TTTT..#........#.....#',
      '#.......#..#>.#..#.....#',
      '########################'
    ],
    start: [12, 8], box: 'stash',
    npcs: [
      { id: 'leia', name: '蕾雅娜', ch: '🛡️', x: 12, y: 4, svc: ['quest'], cond: { flag: 'leia_stays' },
        title: '蕾雅娜・霍斯特　墮落的哨站隊長',
        lines: ['我燒了一座村子，你吞了一座封印。我們誰也沒資格審判誰。', '……跪在這裡的人越來越多了。他們叫你「看守者」。'] },
      { id: 'mola', name: '墨菈', ch: '🕯️', x: 15, y: 7, svc: ['merc', 'quest'],
        title: '墨菈　暗祭司',
        lines: ['修道院是你的了。要人手，我替你找；要方向，我替你看。', '那些跪著的人，挑幾個能打的帶走吧。他們會很高興。'] },
      { id: 'faceless', name: '無面者', ch: '🎭', x: 20, y: 6, svc: ['shop', 'faceless'],
        title: '無面者　修道院的管事',
        lines: ['主人。', '補給都準備好了。結晶，照收。'] },
      { id: 'marin', name: '麥琳・朵恩', ch: '📖', x: 4, y: 14, svc: ['identify'],
        title: '麥琳・朵恩　留下來的學者',
        lines: ['我留下來不是因為忠誠，是因為你是我見過最有趣的研究對象。', '封印在你身上的紋路，每天都在長。'] },
      { id: 'aura', name: '奧菈婆婆', ch: '🔮', x: 20, y: 14, svc: ['respec'],
        title: '盲眼的奧菈婆婆　占卜師',
        lines: ['婆婆看不見你的臉，只看得見你的線。黑的，很長。'] }
    ]
  };
  // 取代院長
  D.WARDEN = {
    corrFloor: 70,                            // 腐化永久底線
    leiaStays: ['c1_absorb', 'c2_gift'],      // 有這些旗標之一，蕾雅娜留下；否則成為第 2 章的追殺者
    vassalMax: 8,
    lines: {
      leave: '伊蘿絲、赫德與卡爾德離開了灰燼哨站。你的營地，從此是霜燭修道院。',
      leiaStay: '蕾雅娜沒有走。「我早就沒有回頭路了。」',
      leiaHunt: '蕾雅娜帶著剩下的騎士離開了。她留下一句話：「下次見面，我會親手了結你。」',
      kneel: '跪著的{name}低下頭，讓出了路。',
      recruit: '{name}向你宣誓效忠。（第 2 章起可以當成傭兵帶出門）'
    }
  };
  // 營地服務規則（腐化階段影響）
  D.CAMP_RULES = {
    purifyDouble: 3,        // 侵蝕起淨化加倍
    purifyRefuse: 4,        // 墮落起伊蘿絲拒絕
    shopMarkup: { stage: 3, mul: 1.2 },
    faceless: { shardPrice: 50, gearCount: [2, 3], markup: 0.8 }
  };
  // 第 1 章主線（M4-4 會補完；flag 由引擎設：visit_<區域>、dead_<首領>）
  D.QUEST = {
    ch1: [
      { flag: 'note_scout', text: '到荒原找失聯的斥候。' },
      { flag: 'visit_swamp', text: '穿過荒原北邊的出口，前往黑沼。' },
      { flag: 'note_swamp', text: '在黑沼找到學者助手的下落。' },
      { flag: 'c1_done', text: '前往焚毀的鹿角村，看看那裡發生了什麼。' },
      { flag: 'visit_yard', text: '前往修道院外庭。' },
      { flag: 'dead_abbess', text: '深入修道院地下，找到院長。' },
      { flag: 'c3_done', text: '決定院長核心的下場。' }
    ],
    side: [
      { flag: 'dead_keeper', text: '（支線）荒原的墓窖：擊敗守墓人。' },
      { flag: 'c2_done', text: '（支線）鹿角村的地下水道：有人被困在深處。' }
    ]
  };
  // 第 2 章主線（委託頁）
  D.QUEST.ch2 = [
    { flag: 'note_caravan', text: '替艾絲黛查出流沙道上失蹤的商隊。' },
    { flag: 'visit_canal', text: '沿著流沙道往北，走到通往城牆底下的枯運河。' },
    { flag: 'visit_city', text: '從運河底爬進沉沙商都的下城區。' },
    { flag: 'c4_done', text: '找到下城區的黑琥珀倉庫，決定它的下場。' },
    { flag: 'visit_tombs', text: '穿過下城區，前往城外的王陵谷。' },
    { flag: 'kira_met', text: '在王陵谷最深處，找到逃出宮的女王。' },
    { flag: 'visit_sanct1', text: '進入金頂宮底下的沉沙聖所，追上攝政。' },
    { flag: 'dead_regent', text: '在聖所最深處擊敗攝政瓦洛斯。' },
    { flag: 'c6_done', text: '決定第二封印的下場。' }
  ];
  D.QUEST.side2 = [
    { flag: 'dead_thirster', text: '（支線）流沙道的乾井：井底那個喊渴的人。' },
    { flag: 'c5_done', text: '（支線）下城區的鹽礦：礦工的債。' }
  ];
  D.RARITY_VALUE = { normal: 1, magic: 2.5, rare: 5, unique: 12, corrupt: 8 };

  // 屬性（分支版本可以改這張表）
  D.ATTRS = [
    { key: 'str', name: '力量', hint: '物理傷害', apply: (s, v) => { s.physPct += v; } },
    { key: 'dex', name: '敏捷', hint: '命中、防禦', apply: (s, v) => { s.arAttr += v * 5; s.defAttr += v / 4; } },
    { key: 'vit', name: '體魄', hint: '生命', apply: (s, v) => { s.hpAttr += v * 2; } },
    { key: 'ene', name: '靈力', hint: '法力、法術傷害', apply: (s, v) => { s.mpAttr += v * 1.5; s.spellPct += v * 0.5; } }
  ];

  // 腐化值（以階段量表實作）
  D.CORRUPTION = {
    stages: ['純淨', '動搖', '沾染', '侵蝕', '墮落', '墮落者'],
    icons: ['🕯️', '🌘', '🩸', '🕸️', '😈', '⛧'],
    thresholds: [0, 10, 25, 45, 70, 100],
    max: 120, floorRatio: 0.5,
    effects: [
      { dmg: 0,  ls: 0, pot: 0,  oath: 0 },
      { dmg: 5,  ls: 0, pot: 0,  oath: 0 },
      { dmg: 10, ls: 2, pot: 0,  oath: 0 },
      { dmg: 15, ls: 4, pot: 15, oath: 20 },
      { dmg: 22, ls: 6, pot: 30, oath: 40, fallenPeace: true },
      { dmg: 30, ls: 8, pot: 45, oath: 60, fallenPeace: true }
    ],
    msgUp: ['', '你開始在夜裡聽見低語。', '低語越來越清楚，你的血有一瞬間是黑的。', '傷口癒合得太快了，快得不像人。', '墮落者看你的眼神，像在看同類。', '你已經聽不見自己的心跳，只聽得見它們的。'],
    corruptTurns: 30
  };

  D.POTIONS = {
    hp: { name: '小型生命藥水', ch: '🧪', heal: 30 },
    mp: { name: '小型法力藥水', ch: '💧', mana: 20 },
    // 第 2 章（M8-5）：不會出現在商店雜貨，只能撿、買黑市、劇情拿
    amber: { name: '黑琥珀', ch: '🟤', amber: true },
    cure:  { name: '麥琳的解藥', ch: '🩹', cure: 3 }
  };
  // 黑琥珀：喝下 turns 回合內傷害 +dmg%、每 actEvery 回合多動一次、掉寶率 +loot%、腐化 +corr；
  // 之後乾渴 thirst 回合：傷害 −thirstDmg%、不能再喝。腐化到 deepStage（墮落）以上：傷害改成 +deepDmg%，乾渴期間每回合扣 deepDrain 點生命
  D.AMBER = { turns: 30, dmg: 30, actEvery: 3, loot: 50, corr: 2, thirst: 10, thirstDmg: 10, deepStage: 4, deepDmg: 40, deepDrain: 1,
    addictDrop: 0.10, thirsterDrop: 2, blackPrice: 450, blackStock: 2 };
  // 懸賞（第 2 章）：stage 照 D.BOUNTY_STAGES；shop 商店倍率、hunter 進區域時遇到賞金獵人的機率、hunters 一次幾個
  D.BOUNTY = {
    max: 100,
    stages: [
      { min: 0,  name: '平民',     shop: 1,   hunter: 0,    hunters: 0 },
      { min: 20, name: '被注意',   shop: 1.1, hunter: 0.15, hunters: 1 },
      { min: 40, name: '通緝',     shop: 1.2, hunter: 0.30, hunters: 1 },
      { min: 70, name: '重金懸賞', shop: 1.4, hunter: 0.35, hunters: 2 }
    ],
    guardKill: 3, hunterCd: 60, sealCity: 70, bribeStep: 10, bribeBase: 500, bribeUp: 250, clearHalf: true,
    hunterNames: ['「斷指」卡辛', '雙刀的妮拉', '沙鷹巴爾', '啞巴索德', '黃巾的蕾菈', '老獵犬吉姆', '「三枚金幣」佩羅'],
    reward: 60   // 打倒賞金獵人：怪物等級 × 這個數字的金幣
  };

  // 升級所需經驗
  D.xpNeed = lvl => Math.floor(60 * Math.pow(lvl, 1.5));  // M7：1.6→1.5，升級經驗約少兩成，讓試煉輸一兩場也趕得上學年末化形
  D.MAX_LVL = 30;
  D.SKILL_MAX = 5;
  D.TIER_LVL = [1, 6, 12, 18, 24];
  D.HOTBAR = 6;

  // ---------- 職業 ----------
  // ark M1：物種（沿用「職業」結構；職業＝建立契約獸時的模板）。技能樹暫用暗黑的樹，M2 換成物種與分支的樹
  D.CLASSES = {
    fox:    { id: 'fox',    name: '狐', ch: '🦊', defName: '凜', defSex: '女', beastName: '小狐', base: { str: 12, dex: 22, vit: 14, ene: 32 }, dmg: [2, 4], dmgUp: 0.5,
      start: [], trees: ['fire'], desc: '法術、遠程。化形後是狐耳與尾巴，進化後會多出幾條尾巴。' },
    dog:    { id: 'dog',    name: '犬', ch: '🐕', defName: '凜', defSex: '男', beastName: '小犬', base: { str: 22, dex: 18, vit: 28, ene: 12 }, dmg: [2, 5], dmgUp: 0.6,
      start: [], trees: ['oath'], desc: '近戰、護衛。化形後是犬耳與尾巴。' },
    cat:    { id: 'cat',    name: '貓', ch: '🐈', defName: '凜', defSex: '女', beastName: '小貓', base: { str: 16, dex: 32, vit: 16, ene: 16 }, dmg: [2, 6], dmgUp: 0.7,
      start: [], trees: ['frost'], desc: '爆發、閃避。化形後是貓耳與尾巴。' },
    tiger:  { id: 'tiger',  name: '虎', ch: '🐅', defName: '凜', defSex: '男', beastName: '小虎', base: { str: 30, dex: 16, vit: 24, ene: 10 }, dmg: [3, 6], dmgUp: 0.8,
      start: [], trees: ['sword'], desc: '近戰、重擊。化形後是虎耳、虎紋與尾巴。' },
    hawk:   { id: 'hawk',   name: '鷹', ch: '🦅', defName: '凜', defSex: '男', beastName: '小鷹', base: { str: 14, dex: 30, vit: 16, ene: 20 }, dmg: [2, 5], dmgUp: 0.6,
      start: [], trees: ['frost'], desc: '遠程、機動。化形後是羽翼或羽飾。' },
    rabbit: { id: 'rabbit', name: '兔', ch: '🐇', defName: '凜', defSex: '女', beastName: '小兔', base: { str: 12, dex: 20, vit: 20, ene: 28 }, dmg: [1, 4], dmgUp: 0.4,
      start: [], trees: ['oath'], desc: '支援、回復。化形後是兔耳。' }
  };
  // 收服（ark M1）
  D.CAPTURE = { hpLine: 0.3, base: 0.40, perPct: 2, max: 0.90, fleeOnFail: 0.25 };

  D.TREES = {
    sword: { name: '劍技系', skills: ['bash', 'whirl', 'charge', 'rift', 'blades'] },
    oath:  { name: '誓約系', skills: ['resolve', 'might', 'mend', 'judgement', 'aegis'] },
    fire:  { name: '焚燼系', skills: ['fireball', 'firewall', 'blaze', 'pyre', 'meteor'] },
    frost: { name: '冰霜系', skills: ['icebolt', 'frostarmor', 'nova', 'blink', 'glacier'] },
    bow:     { name: '弓術系', skills: ['aimed', 'multishot', 'pierce', 'ember', 'rain'] },
    feather: { name: '灰羽系', skills: ['hawkeye', 'trap', 'roll', 'mark', 'crow'] },
    // 第三棵樹：所有職業共用，要先解鎖；需求看腐化階段、消耗生命
    fallen: { name: '墮落系', shared: true, skills: ['blackpact', 'rot', 'corpseblast', 'avatar', 'fiend'] }
  };

  // ---------- 技能 ----------
  // type：dir 方向／self 自身／proj 投射／tile 指定格／aura 光環／passive 被動
  // v(L)：該等級的數值；desc(L)：說明文字
  const up = (a, d, L) => a + d * (L - 1);
  const rng = (lo, hi, d, L) => `${up(lo, d, L)}–${up(hi, d, L)}`;
  const pct = x => Math.round(x * 100) + '%';
  D.SKILLS = {
    // 劍技系
    bash:   { name: '重擊', ch: '💥', tier: 1, req: [], type: 'dir', mp: 3,
      v: L => ({ mult: up(1.8, 0.2, L), ar: up(60, 15, L) }),
      desc: L => `對相鄰敵人造成 ${pct(up(1.8, 0.2, L))} 武器傷害，命中 +${up(60, 15, L)}` },
    whirl:  { name: '旋斬', ch: '🌀', tier: 2, req: ['bash'], type: 'self', mp: 6,
      v: L => ({ mult: up(1.1, 0.1, L) }),
      desc: L => `攻擊周圍 8 格所有敵人，${pct(up(1.1, 0.1, L))} 武器傷害` },
    charge: { name: '突進', ch: '⚡', tier: 3, req: ['bash'], type: 'dir', mp: 5,
      v: L => ({ steps: 4 + (L >= 3) + (L >= 5), mult: up(1.5, 0.15, L) }),
      desc: L => `直線衝刺最多 ${4 + (L >= 3) + (L >= 5)} 格，撞到敵人造成 ${pct(up(1.5, 0.15, L))} 並暈眩 1 回合` },
    rift:   { name: '裂地斬', ch: '🗡️', tier: 4, req: ['whirl'], type: 'dir', mp: 9,
      v: L => ({ mult: up(1.4, 0.15, L), len: 4 }),
      desc: L => `劍氣貫穿前方 4 格內所有敵人，${pct(up(1.4, 0.15, L))} 武器傷害` },
    blades: { name: '千刃', ch: '⚔️', tier: 5, req: ['rift', 'charge'], type: 'dir', mp: 14,
      v: L => ({ hits: 3 + (L >= 2) + (L >= 4), mult: up(0.7, 0.05, L) }),
      desc: L => `對相鄰敵人連擊 ${3 + (L >= 2) + (L >= 4)} 次，每次 ${pct(up(0.7, 0.05, L))}` },
    // 誓約系
    resolve:   { name: '堅守誓約', ch: '🛡️', tier: 1, req: [], type: 'passive', mp: 0,
      desc: L => `被動：防禦 +${15 * L}%，生命 +${5 * L}` },
    might:     { name: '戰意光環', ch: '🔥', tier: 2, req: [], type: 'aura', mp: 0,
      v: L => ({ pct: up(15, 10, L) }),
      desc: L => `光環：物理傷害 +${up(15, 10, L)}%（一次只能開一個光環）` },
    mend:      { name: '聖療', ch: '✨', tier: 3, req: ['resolve'], type: 'self', mp: 8, cd: 6,
      v: L => ({ pct: up(25, 5, L) }),
      desc: L => `回復最大生命 ${up(25, 5, L)}%，冷卻 6 回合` },
    judgement: { name: '審判光環', ch: '☀️', tier: 4, req: ['might'], type: 'aura', mp: 0,
      v: L => ({ lo: up(4, 3, L), hi: up(8, 3, L) }),
      desc: L => `光環：每回合對周圍 1 格的敵人造成神聖傷害 ${rng(4, 8, 3, L)}（＋角色等級的一半），對墮落系怪物 ×1.5` },
    aegis:     { name: '誓約之盾', ch: '🔰', tier: 5, req: ['mend', 'judgement'], type: 'self', mp: 12, cd: 12,
      v: L => ({ red: up(50, 5, L), turns: 3 }),
      desc: L => `3 回合內受到的傷害 −${up(50, 5, L)}%，並把 30% 反彈給攻擊者，冷卻 12 回合` },
    // 焚燼系
    fireball: { name: '火球', ch: '🔥', tier: 1, req: [], type: 'proj', mp: 3, range: 6, elem: 'fire',
      v: L => ({ lo: up(4, 3, L), hi: up(8, 3, L) }),
      desc: L => `射程 6，火焰傷害 ${rng(4, 8, 3, L)}` },
    firewall: { name: '灰燼之牆', ch: '🧱', tier: 2, req: ['fireball'], type: 'tile', mp: 8, range: 4, elem: 'fire',
      v: L => ({ lo: up(3, 2, L), hi: up(6, 2, L), turns: 4 }),
      desc: L => `4 格內生成 3 格火牆，持續 4 回合，站在上面的敵人每回合受火焰 ${rng(3, 6, 2, L)}` },
    blaze:    { name: '爆炎', ch: '💥', tier: 3, req: ['fireball'], type: 'proj', mp: 9, range: 6, elem: 'fire',
      v: L => ({ lo: up(6, 4, L), hi: up(12, 4, L) }),
      desc: L => `射程 6，命中後 3×3 爆炸，火焰傷害 ${rng(6, 12, 4, L)}` },
    pyre:     { name: '焚身', ch: '♨️', tier: 4, req: ['firewall'], type: 'passive', mp: 0,
      v: L => ({ pct: 12 * L, burn: up(20, 5, L) }),
      desc: L => `被動：火焰技能傷害 +${12 * L}%，${up(20, 5, L)}% 機率讓敵人燃燒 3 回合` },
    meteor:   { name: '隕火', ch: '☄️', tier: 5, req: ['blaze', 'pyre'], type: 'tile', mp: 18, cd: 8, range: 6, elem: 'fire',
      v: L => ({ lo: up(20, 8, L), hi: up(36, 8, L) }),
      desc: L => `6 格內指定一格，下一回合落下，5×5 範圍火焰傷害 ${rng(20, 36, 8, L)} 並燃燒，冷卻 8 回合` },
    // 冰霜系
    icebolt:    { name: '冰刺', ch: '❄️', tier: 1, req: [], type: 'proj', mp: 3, range: 6, elem: 'cold',
      v: L => ({ lo: up(3, 2, L), hi: up(6, 2, L) }),
      desc: L => `射程 6，冰冷傷害 ${rng(3, 6, 2, L)}，緩速 2 回合` },
    frostarmor: { name: '霜甲', ch: '🧊', tier: 2, req: [], type: 'self', mp: 7,
      v: L => ({ def: up(20, 10, L), turns: 20 }),
      desc: L => `20 回合內防禦 +${up(20, 10, L)}，近戰攻擊你的敵人會被緩速` },
    nova:       { name: '冰環', ch: '💠', tier: 3, req: ['icebolt'], type: 'self', mp: 8, cd: 4, elem: 'cold',
      v: L => ({ lo: up(4, 3, L), hi: up(8, 3, L), freeze: 1 + (L >= 3) + (L >= 5) }),
      desc: L => `周圍 8 格冰冷傷害 ${rng(4, 8, 3, L)}，凍結 ${1 + (L >= 3) + (L >= 5)} 回合，冷卻 4 回合` },
    blink:      { name: '閃現', ch: '✴️', tier: 4, req: ['frostarmor'], type: 'tile', mp: 9, cd: 3,
      v: L => ({ range: 5 + (L >= 2) + (L >= 4) }),
      desc: L => `瞬移到視野內 ${5 + (L >= 2) + (L >= 4)} 格內的空地，冷卻 3 回合` },
    glacier:    { name: '冰封之域', ch: '🌨️', tier: 5, req: ['nova', 'blink'], type: 'self', mp: 20, cd: 10, elem: 'cold',
      v: L => ({ lo: up(15, 6, L), hi: up(25, 6, L), r: 4 }),
      desc: L => `半徑 4 格內看得見的敵人受冰冷傷害 ${rng(15, 25, 6, L)} 並凍結 2 回合，冷卻 10 回合` },
    // 弓術系（bow：要拿弓才能用；傷害以武器傷害計算）
    aimed:     { name: '瞄準射擊', ch: '🎯', tier: 1, req: [], type: 'proj', mp: 2, bow: true,
      v: L => ({ mult: up(1.5, 0.15, L), ar: up(40, 10, L) }),
      desc: L => `射一箭 ${pct(up(1.5, 0.15, L))} 武器傷害，命中 +${up(40, 10, L)}` },
    multishot: { name: '多重箭', ch: '🪶', tier: 2, req: ['aimed'], type: 'proj', mp: 4, bow: true,
      v: L => ({ n: 3 + (L >= 3) + (L >= 5), mult: up(0.7, 0.05, L) }),
      desc: L => `朝目標方向扇形射出 ${3 + (L >= 3) + (L >= 5)} 箭，每箭 ${pct(up(0.7, 0.05, L))}` },
    pierce:    { name: '穿透箭', ch: '➶', tier: 3, req: ['aimed'], type: 'proj', mp: 5, bow: true,
      v: L => ({ mult: up(1.2, 0.12, L), len: 6 }),
      desc: L => `貫穿前方 6 格內所有敵人，${pct(up(1.2, 0.12, L))} 武器傷害` },
    ember:     { name: '燼羽箭', ch: '🔥', tier: 4, req: ['multishot'], type: 'proj', mp: 7, bow: true, elem: 'fire',
      v: L => ({ mult: 1, lo: up(4, 3, L), hi: up(8, 3, L) }),
      desc: L => `命中後 3×3 爆燃：火焰傷害 ${rng(4, 8, 3, L)}（吃物理傷害加成），並燃燒 3 回合` },
    rain:      { name: '箭雨', ch: '🌧️', tier: 5, req: ['pierce', 'ember'], type: 'tile', mp: 12, cd: 8, bow: true,
      v: L => ({ mult: up(0.6, 0.08, L), turns: 3 }),
      desc: L => `射程內指定一格，5×5 範圍連下 3 回合箭雨，每回合 ${pct(up(0.6, 0.08, L))} 武器傷害，冷卻 8 回合` },
    // 灰羽系
    hawkeye:   { name: '鷹眼', ch: '🦅', tier: 1, req: [], type: 'passive', mp: 0,
      v: L => ({ range: 1 + (L >= 4), ar: up(15, 5, L) }),
      desc: L => `被動：弓的射程 +${1 + (L >= 4)}，命中 +${up(15, 5, L)}%` },
    trap:      { name: '捕獸夾', ch: '🪤', tier: 2, req: [], type: 'tile', mp: 4, range: 4,
      v: L => ({ lo: up(4, 3, L), hi: up(8, 4, L), root: 2 + (L >= 4), max: 2 + (L >= 3) }),
      desc: L => `4 格內放一個陷阱，踩到的敵人受到 ${rng(4, 8, 3, L)} 傷害（吃物理加成）並定身 ${2 + (L >= 4)} 回合；最多同時 ${2 + (L >= 3)} 個` },
    roll:      { name: '翻滾', ch: '🤸', tier: 3, req: ['hawkeye'], type: 'dir', mp: 3, cd: 3,
      v: L => ({ steps: 2 + (L >= 3), dodge: L >= 5 }),
      desc: L => `往指定方向翻滾 ${2 + (L >= 3)} 格（可以從敵人旁邊擦過），冷卻 3 回合` },
    mark:      { name: '獵殺標記', ch: '🔖', tier: 4, req: ['trap'], type: 'tile', mp: 3, mark: true,
      v: L => ({ pct: up(30, 5, L), turns: 8, mana: 5 }),
      desc: L => `射程內的敵人受到的傷害 +${up(30, 5, L)}%，持續 8 回合；被標記的敵人死掉時回 5 法力` },
    crow:      { name: '灰鴉', ch: '🐦', tier: 5, req: ['roll', 'mark'], type: 'self', mp: 10, cd: 25,
      v: L => ({ hp: up(30, 10, L), lo: up(3, 2, L), hi: up(6, 3, L), turns: 20 }),
      desc: L => `召喚一隻灰鴉 20 回合：啄傷附近的敵人（${rng(3, 6, 2, L)}）、讓牠啄中的敵人緩速，並讓你視野 +2。冷卻 25 回合` },
    // 墮落系（corr：需要的腐化階段；hp：生命消耗；corrUse：每次施放累積的腐化）
    blackpact:   { name: '黑血契約', ch: '🩸', corr: 1, req: [], type: 'passive', mp: 0,
      v: L => ({ ls: 2 * L }),
      desc: L => `被動：生命竊取 +${2 * L}%` },
    rot:         { name: '腐蝕之觸', ch: '🦠', corr: 2, req: ['blackpact'], type: 'proj', mp: 0, hp: 4, corrUse: 0.3, range: 5, elem: 'dark',
      v: L => ({ lo: up(5, 3, L), hi: up(9, 3, L), turns: 3 }),
      desc: L => `射程 5，墮落傷害 ${rng(5, 9, 3, L)}，並腐蝕目標 3 回合（受到的傷害 +20%）` },
    corpseblast: { name: '屍爆', ch: '🦴', corr: 3, req: ['rot'], type: 'tile', mp: 0, hp: 6, corrUse: 0.4, range: 6, elem: 'dark',
      v: L => ({ pct: up(40, 8, L) }),
      desc: L => `引爆 6 格內一具屍體，周圍 3×3 的敵人受到屍體最大生命 ${up(40, 8, L)}% 的墮落傷害（怪物死後屍體留 20 回合）` },
    avatar:      { name: '墮落化身', ch: '😈', corr: 4, req: ['corpseblast'], type: 'self', mp: 0, hp: 12, cd: 30, corrUse: 0,
      v: L => ({ dmg: up(50, 5, L), ls: 10, turns: 10 }),
      desc: L => `10 回合內傷害 +${up(50, 5, L)}%、生命竊取 +10%，外觀改變；結束時腐化 +2。冷卻 30 回合` },
    fiend:       { name: '深淵爪牙', ch: '👾', corr: 5, req: ['avatar'], type: 'self', mp: 0, hp: 15, cd: 25, corrUse: 1,
      v: L => ({ hp: up(60, 25, L), lo: up(6, 3, L), hi: up(12, 4, L), turns: 20 }),
      desc: L => `召喚一隻墮落爪牙（生命 ${up(60, 25, L)}、傷害 ${rng(6, 12, 3, L)}）為你作戰 20 回合。冷卻 25 回合` }
  };
  // ======================================================================
  // ark M2：物種技能、五系分支、進化、核心、狂化、契約符、好感
  // 新技能多半用 as: '既有技能' 借用施放方式，只換名字、圖示、元素與數值
  // ======================================================================
  D.BRANCHES = {
    undead: { name: '亡靈系', ch: '💀', tree: 'br_undead', elem: 'dark', coreName: '屍核' },
    dragon: { name: '龍系',   ch: '🐉', tree: 'br_dragon', elem: 'fire', coreName: '獸血晶' },
    water:  { name: '水妖系', ch: '🌊', tree: 'br_water',  elem: 'cold', coreName: '潮汐珠' },
    bug:    { name: '蟲系',   ch: '🪲', tree: 'br_bug',    elem: 'poison', coreName: '蟲巢腺' },
    mech:   { name: '機甲系', ch: '⚙️', tree: 'br_mech',   elem: 'light', coreName: '動力核' }
  };
  D.BRANCH_IDS = Object.keys(D.BRANCHES);
  Object.assign(D.TREES, {
    sp_fox:    { name: '狐・天賦', species: true, skills: ['fox_fire', 'fox_step'] },
    sp_dog:    { name: '犬・天賦', species: true, skills: ['dog_bite', 'dog_bark'] },
    sp_cat:    { name: '貓・天賦', species: true, skills: ['cat_claw', 'cat_roll'] },
    sp_tiger:  { name: '虎・天賦', species: true, skills: ['tiger_pounce', 'roar'] },
    sp_hawk:   { name: '鷹・天賦', species: true, skills: ['hawk_dive', 'hawkeye'] },
    sp_rabbit: { name: '兔・天賦', species: true, skills: ['rab_heal', 'rab_hop'] },
    br_undead: { name: '亡靈系', branch: 'undead', skills: ['ud_bite', 'ud_fog', 'ud_soul', 'ud_blast', 'ud_army'] },
    br_dragon: { name: '龍系',   branch: 'dragon', skills: ['dr_breath', 'dr_scale', 'dr_awe', 'dr_rage', 'dr_fall'] },
    br_water:  { name: '水妖系', branch: 'water',  skills: ['wa_shot', 'wa_spring', 'wa_wave', 'surge', 'wa_vortex'] },
    br_bug:    { name: '蟲系',   branch: 'bug',    skills: ['bg_acid', 'bg_shell', 'bg_parasite', 'bg_swarm', 'bg_queen'] },
    br_mech:   { name: '機甲系', branch: 'mech',   skills: ['mc_claw', 'mc_field', 'mc_missile', 'turret', 'mc_over'] }
  });
  for (const k in D.CLASSES) D.CLASSES[k].trees = ['sp_' + k];
  // 物種技能：lvl＝學習需要的等級（Lv1／Lv4）；分支技能：tier 1–2 成長體、3 化形體、4 完全體、5 究極體
  Object.assign(D.SKILLS, {
    fox_fire:     { as: 'fireball', name: '狐火', ch: '🦊', lvl: 1, req: [], mp: 3, elem: 'fire' },
    fox_step:     { as: 'blink', name: '幻步', ch: '💨', lvl: 4, req: [], mp: 6 },
    dog_bite:     { as: 'bash', name: '撲咬', ch: '🐕', lvl: 1, req: [], mp: 2 },
    dog_bark:     { as: 'aegis', name: '守護吠', ch: '📢', lvl: 4, req: [], mp: 6, cd: 10,
      v: L => ({ turns: 4 + L, red: 10 + L * 5 }), desc: L => `對著敵人大吠，${4 + L} 回合內受到的傷害 −${10 + L * 5}%。冷卻 10 回合` },
    cat_claw:     { as: 'blades', name: '連爪', ch: '🐾', lvl: 1, req: [], mp: 4,
      v: L => ({ hits: 2 + Math.floor(L / 3), mult: up(0.6, 0.08, L) }), desc: L => `對相鄰敵人連抓 ${2 + Math.floor(L / 3)} 下，每下 ${pct(up(0.6, 0.08, L))} 傷害` },
    cat_roll:     { as: 'roll', name: '翻滾', ch: '🤸', lvl: 4, req: [], mp: 2 },
    tiger_pounce: { as: 'charge', name: '猛撲', ch: '🐅', lvl: 1, req: [], mp: 4 },
    roar:         { name: '震吼', ch: '🦁', lvl: 4, req: [], type: 'self', mp: 6, cd: 6, elem: 'phys',
      v: L => ({ lo: up(2, 2, L), hi: up(5, 3, L), stun: 1 + Math.floor(L / 3) }),
      desc: L => `朝四周咆哮：周圍 8 格的敵人受到 ${rng(2, 5, 2, L)} 傷害並暈眩 ${1 + Math.floor(L / 3)} 回合。冷卻 6 回合` },
    hawk_dive:    { as: 'charge', name: '俯衝', ch: '🦅', lvl: 1, req: [], mp: 4 },
    rab_heal:     { as: 'mend', name: '治癒', ch: '🐇', lvl: 1, req: [], mp: 5, cd: 5 },
    rab_hop:      { as: 'blink', name: '跳躍', ch: '🌙', lvl: 4, req: [], mp: 5 },
    // 亡靈系
    ud_bite:     { as: 'bash', name: '屍毒撕咬', ch: '🧟', tier: 1, req: [], mp: 4, rot: 3 },
    ud_fog:      { as: 'rot', name: '腐霧', ch: '🌫️', tier: 2, req: ['ud_bite'], mp: 6 },
    ud_soul:     { as: 'icebolt', name: '噬魂', ch: '👻', tier: 3, req: ['ud_fog'], mp: 8, elem: 'dark',
      v: L => ({ lo: up(6, 4, L), hi: up(12, 6, L) }), desc: L => `射出一縷黑魂，造成 ${rng(6, 12, 4, L)} 暗屬性傷害` },
    ud_blast:    { as: 'corpseblast', name: '屍爆', ch: '🦴', tier: 4, req: ['ud_soul'], mp: 10 },
    ud_army:     { as: 'fiend', name: '亡者大軍', ch: '☠️', tier: 5, req: ['ud_blast'], mp: 20 },
    // 龍系
    dr_breath:   { as: 'fireball', name: '龍息', ch: '🔥', tier: 1, req: [], mp: 4 },
    dr_scale:    { as: 'frostarmor', name: '龍鱗', ch: '🛡️', tier: 2, req: [], mp: 7 },
    dr_awe:      { as: 'roar', name: '龍威', ch: '🐲', tier: 3, req: ['dr_breath'], mp: 10, cd: 8,
      v: L => ({ lo: up(6, 4, L), hi: up(12, 5, L), stun: 2 }), desc: L => `龍的威壓：周圍 8 格敵人受到 ${rng(6, 12, 4, L)} 傷害並暈眩 2 回合。冷卻 8 回合` },
    dr_rage:     { as: 'avatar', name: '狂暴', ch: '😤', tier: 4, req: ['dr_scale'], mp: 12, cd: 25 },
    dr_fall:     { as: 'meteor', name: '隕龍擊', ch: '☄️', tier: 5, req: ['dr_awe', 'dr_rage'], mp: 18 },
    // 水妖系
    wa_shot:     { as: 'icebolt', name: '水彈', ch: '💧', tier: 1, req: [], mp: 3 },
    wa_spring:   { as: 'mend', name: '治癒之泉', ch: '⛲', tier: 2, req: [], mp: 8, cd: 6 },
    wa_wave:     { as: 'nova', name: '凍結波', ch: '💠', tier: 3, req: ['wa_shot'], mp: 9 },
    surge:       { name: '潮湧', ch: '🌊', tier: 4, req: ['wa_wave'], type: 'self', mp: 10, cd: 5, elem: 'cold',
      v: L => ({ lo: up(8, 4, L), hi: up(14, 6, L), push: 2 }),
      desc: L => `浪頭朝上下左右四個方向湧出：沿線各 3 格的敵人受到 ${rng(8, 14, 4, L)} 傷害並被推開 2 格。冷卻 5 回合` },
    wa_vortex:   { as: 'glacier', name: '漩渦', ch: '🌀', tier: 5, req: ['surge', 'wa_spring'], mp: 20 },
    // 蟲系
    bg_acid:     { as: 'icebolt', name: '酸液', ch: '🧪', tier: 1, req: [], mp: 3, elem: 'poison',
      v: L => ({ lo: up(3, 2, L), hi: up(7, 3, L) }), desc: L => `噴出酸液，造成 ${rng(3, 7, 2, L)} 毒素傷害` },
    bg_shell:    { as: 'frostarmor', name: '甲殼', ch: '🐚', tier: 2, req: [], mp: 6 },
    bg_parasite: { as: 'rot', name: '寄生', ch: '🪱', tier: 3, req: ['bg_acid'], mp: 7 },
    bg_swarm:    { as: 'crow', name: '蟲群', ch: '🦟', tier: 4, req: ['bg_parasite'], mp: 12 },
    bg_queen:    { as: 'fiend', name: '蟲后之怒', ch: '👑', tier: 5, req: ['bg_swarm', 'bg_shell'], mp: 20 },
    // 機甲系
    mc_claw:     { as: 'bash', name: '電擊爪', ch: '⚡', tier: 1, req: [], mp: 3, stun: 1 },
    mc_field:    { as: 'aegis', name: '力場護盾', ch: '🔰', tier: 2, req: [], mp: 8 },
    mc_missile:  { as: 'fireball', name: '飛彈', ch: '🚀', tier: 3, req: ['mc_claw'], mp: 8, elem: 'light' },
    turret:      { name: '自動砲台', ch: '🗼', tier: 4, req: ['mc_missile'], type: 'self', mp: 14, cd: 20,
      v: L => ({ hp: up(40, 15, L), lo: up(4, 2, L), hi: up(8, 3, L), turns: 15, range: 5 }),
      desc: L => `在旁邊架一座砲台（生命 ${up(40, 15, L)}），15 回合內自動射擊 5 格內的敵人，傷害 ${rng(4, 8, 2, L)}。冷卻 20 回合` },
    mc_over:     { as: 'whirl', name: '超載', ch: '💥', tier: 5, req: ['turret', 'mc_field'], mp: 16 }
  });
  // 別名技能：沒寫的欄位沿用原技能（施放方式、射程、數值），但不吃墮落系的生命／腐化代價
  for (const id in D.SKILLS) {
    const sk = D.SKILLS[id];
    if (!sk.as) continue;
    const b = D.SKILLS[sk.as];
    for (const k of ['type', 'range', 'elem', 'v', 'desc', 'mp', 'cd']) if (sk[k] === undefined && b[k] !== undefined) sk[k] = b[k];
    if (sk.hp === undefined) sk.hp = 0;
    sk.corrUse = 0; sk.corr = 0; sk.bow = false; sk.mark = false;
  }
  // 屍毒撕咬／電擊爪的附加效果寫進說明
  D.SKILLS.ud_bite.desc = L => `咬住相鄰敵人（${pct(up(1.8, 0.2, L))} 傷害），讓傷口腐爛 3 回合（期間受到傷害 +20%）`;
  D.SKILLS.mc_claw.desc = L => `通電的爪擊相鄰敵人（${pct(up(1.8, 0.2, L))} 傷害）並麻痺 1 回合`;

  // 進化：5 階，第 3 階化形
  D.EVO = {
    stages: ['幼體', '成長體', '化形體', '完全體', '究極體'],
    // need[i]＝進化到第 i 階的條件；cores＝任意核心總數，main＝主系核心數，aff＝好感
    need: [null, { lvl: 6, cores: 5 }, { lvl: 11, main: 15, aff: 50 }, { lvl: 20, main: 30 }, { lvl: 24, main: 45, year: 3 }],   // 究極體（第三學年才開放）Y3-M3：Lv28／主系 50 → Lv24／主系 45（三學年自動試玩 8 局年底 23～29 級、中位數 24；主系 45～113）
    attr: [0, 4, 10, 18, 28],          // 每項屬性的加成
    tierStage: [0, 1, 1, 2, 3, 4],     // 分支技能 tier → 需要的階段
    subMax: 2,                         // 副系只能學到第 2 層
    humanForm: 2                       // 第 2 階（化形體）起有人形
  };
  // 狂化：吃到不是主系／副系的核心會累積；選主系前不累積
  D.RAGE = { thresholds: [0, 20, 40, 60], max: 100, floorRatio: 0, stages: ['平穩', '躁動', '失控邊緣', '失控'],
    off: 4, disobey: [0, 0.10, 0.25, 0.40], month: -5, soothe: 30, sootheGold: 60 };
  // 好感：0–100
  D.AFF = { thresholds: [0, 20, 50, 80], stages: ['陌生', '熟悉', '信任', '親密'], feed: 1, boss: 3, idle: -3, start: 10, honmei: 20, ai: 2, aiCap: 6 };   // ai：AI 回報一次＋／－的分數；aiCap：每隻每月由 AI 加的上限
  // 契約獸的性格（給 AI 演出，不影響數值）
  D.TEMPERS = ['黏人', '高傲', '膽小', '好奇', '倔強', '溫吞', '愛撒嬌', '警戒心重', '貪吃', '安靜'];
  // 核心：怪物掉落；等級決定餵食經驗（等級 × 10）
  D.CORE = { lv: [2, 5, 9, 14, 20], tierName: ['一', '二', '三', '四', '五'], drop: 0.30, bossN: 3, xpPer: 10 };
  D.BRANCH_IDS.forEach(b => D.CORE.lv.forEach((lv, i) => {
    D.MATS['core_' + b + '_' + (i + 1)] = { name: `${D.BRANCHES[b].coreName}・${D.CORE.tierName[i]}階`, ch: D.BRANCHES[b].ch,
      price: 10 * (i + 1), core: b, clv: lv, desc: `${D.BRANCHES[b].name}的核心（核心等級 ${lv}）。餵給契約獸：經驗 +${lv * D.CORE.xpPer}，累積${D.BRANCHES[b].name}。` };
  }));
  // M3：輔助世界的素材
  D.MATS.rune = { name: '符石', ch: '🪨', price: 15, desc: '古代遺跡的符文石。工坊的鐵頰拿它做契約符（初 3 顆、中 6 顆、上 10 顆）。' };
  D.MATS.wick = { name: '魂燈芯', ch: '🕯️', price: 0, desc: '廢棄醫院深處那盞燈的燈芯。帶回學院，可以把魂核裡的獸喚回來。' };
  D.CHARM_RECIPE = [null, 3, 6, 10];
  // 契約符：每隻一張，壓低狂化累積
  D.CHARMS = [null, { name: '契約符・初', red: 20 }, { name: '契約符・中', red: 35 }, { name: '契約符・上', red: 50 }];
  [1, 2, 3].forEach(t => { D.MATS['charm' + t] = { name: D.CHARMS[t].name, ch: '📜', price: 80 * t, charm: t,
    desc: `繫在契約獸身上，狂化累積 −${D.CHARMS[t].red}%。每隻只能繫一張，換下來的會回到背包。` }; });

  // 墮落系解鎖
  D.FALLEN_TREE = { shardPrice: 10, unlockFlags: ['c3_devour', 'c2_gift', 'ch1_warden', 'fallen_tree'] };
  for (const t in D.TREES) D.TREES[t].skills.forEach(id => { D.SKILLS[id].id = id; D.SKILLS[id].tree = t; });
  D.TYPE_NAME = { dir: '方向', self: '自身', proj: '投射', tile: '指定格', aura: '光環', passive: '被動' };
})();
