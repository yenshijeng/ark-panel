// ark-panel（方舟御獸學院，由 fallen-panel 分支）— 版本設定
var FP = window.FP = window.FP || {};
FP.CONFIG = {
  game: 'ark',             // 遊戲代號：存檔命名空間（lt-store）、雲端存檔、排行榜都用它
  saveKey: 'save.v1',      // 存檔鍵名
  saveVersion: 1,          // 存檔格式版本（ark 從 1 開始）
  party: { rosterMax: 3, deployMax: 1 },   // 契約位 3、一次上場 1 隻（M1 起生效）
  ch2: false,              // 暗黑第 2 章的開關，ark 不用（M1～M3 換資料時移除）
  // 測試用功能：正式上架前全部改成 false
  debug: {
    levelUp: false         // 頁尾「測試：升5級」按鈕
  }
};

// ---------- 圖片（ark M6）----------
// 契約獸 beast_<物種>_0（幼體）／_1（成長體）／_<m|f>_h（化形）；NPC npc_<id>；首領 boss_<type>；怪物 mon/mon_<type>
FP.IMG = {
  base: 'img/',
  ext: '.webp',
  npc: { xiajin: 'npc_xiajin', bairuoheng: 'npc_bairuoheng', keyinan: 'npc_keyinan', meiyi: 'npc_meiyi', tiejia: 'npc_tiejia',
         wenhe: 'npc_wenhe', qishuo: 'npc_qishuo', laoyou: 'npc_laoyou', egg: '' },
  // 劇情頁【名字】→ 頭像（契約獸的名字由 ui.js 另外比對）
  who: { '夏槿': 'npc_xiajin', '白若蘅': 'npc_bairuoheng', '柯以南': 'npc_keyinan', '梅姨': 'npc_meiyi', '鐵頰': 'npc_tiejia',
         '溫禾': 'npc_wenhe', '祁朔': 'npc_qishuo', '老鼬': 'npc_laoyou', '顏茴': 'npc_yanhui', '穆星禮': 'npc_muxingli',
         '屠夫': 'boss_butcher', '暴牙': 'boss_tyrant', '船長': 'boss_captain', '巢衛': 'boss_nestguard', '熔爐監工': 'boss_foreman' },
  // 區域名稱（含）→ 劇情頁背景；由上往下比
  bg: [['鬥技場', 'bg_arena'], ['迷霧森林', 'bg_mist'], ['喪屍圍城', 'bg_zb'], ['商店街', 'bg_zb'], ['恐龍島', 'bg_dn'], ['海岸叢林', 'bg_dn'],
       ['深海郵輪', 'bg_sh'], ['甲板', 'bg_sh'], ['太空站', 'bg_sp'], ['居住區', 'bg_sp'], ['機械廢墟', 'bg_mc'], ['工廠', 'bg_mc'],
       ['古代遺跡', 'bg_rn'], ['廢棄醫院', 'bg_hp'], ['方舟學院', 'bg_academy']]
};
// 地磚材質：沿用暗黑的（img/tex/）
FP.IMG.tex = { 'f-floor': 'tx_wild_f', 'f-wall': 'tx_wild_w', 'sw-floor': 'tx_swamp_f', 'sw-wall': 'tx_swamp_w', 'r-floor': 'tx_ruin_f', 'r-wall': 'tx_ruin_w',
  'd-floor': 'tx_crypt_f', 'd-wall': 'tx_crypt_w', 's-floor': 'tx_sewer_f', 's-wall': 'tx_sewer_w', 'y-floor': 'tx_yard_f', 'y-wall': 'tx_yard_w',
  'a-floor': 'tx_abbey_f', 'a-wall': 'tx_abbey_w', 'c-floor': 'tx_camp_f', 'c-ash': 'tx_camp_f', 'c-wall': 'tx_camp_w', 'water': 'tx_swamp_water', 'water-s': 'tx_sewer_water',
  'sa-floor': 'tx_sand_f', 'sa-wall': 'tx_sand_w', 'we-floor': 'tx_well_f', 'we-wall': 'tx_well_w', 'ca-floor': 'tx_canal_f', 'ca-wall': 'tx_canal_w', 'ci-floor': 'tx_city_f', 'ci-wall': 'tx_city_w', 'mi-floor': 'tx_mine_f', 'mi-wall': 'tx_mine_w', 'to-floor': 'tx_tomb_f', 'to-wall': 'tx_tomb_w', 'pa-floor': 'tx_palace_f', 'pa-wall': 'tx_palace_w' };
// 學院 8 個場景的手繪俯視圖（img/scene_*.webp，大小＝格數×64）；有圖的場景格子透明、只留門和互動標記
FP.IMG.camp = { academy: 'scene_academy', ac_class: 'scene_ac_class', ac_lib: 'scene_ac_lib', ac_dine: 'scene_ac_dine', ac_dorm: 'scene_ac_dorm', ac_hatch: 'scene_ac_hatch', ac_craft: 'scene_ac_craft', ac_gate: 'scene_ac_gate' };
// 斜角視角（沿用斷誓者 M10）：學院場景要有斜角版的圖才切斜角，沒有就維持俯視；key 跟 FP.IMG.camp 一樣
FP.IMG.campIso = { academy: 'scene_academy_iso', ac_class: 'scene_ac_class_iso', ac_lib: 'scene_ac_lib_iso', ac_dine: 'scene_ac_dine_iso', ac_dorm: 'scene_ac_dorm_iso', ac_hatch: 'scene_ac_hatch_iso', ac_craft: 'scene_ac_craft_iso', ac_gate: 'scene_ac_gate_iso' };
// 有正面、側面（_s，朝右）、背面（_b）三張圖的全身立繪；列在這裡的才照移動方向換圖
FP.IMG.dirs = new Set(['beast_cat_0','beast_cat_1','beast_cat_f_h','beast_cat_m_h','beast_dog_0','beast_dog_1','beast_dog_f_h','beast_dog_m_h','beast_fox_0','beast_fox_1','beast_fox_f_h','beast_fox_m_h','beast_hawk_0','beast_hawk_1','beast_hawk_f_h','beast_hawk_m_h','beast_rabbit_0','beast_rabbit_1','beast_rabbit_f_h','beast_rabbit_m_h','beast_tiger_0','beast_tiger_1','beast_tiger_f_h','beast_tiger_m_h','boss_butcher','boss_captain','boss_foreman','boss_nestguard','boss_tyrant','mon_ankylo','mon_bedthing','mon_bloatz','mon_drowned','mon_ghost','mon_guarddog','mon_headnurse','mon_hugger','mon_patrol','mon_ptero','mon_raptor','mon_runner','mon_sharkman','mon_snake','mon_spitter','mon_wanderer','mon_worker']);
FP.IMG.mon = { butcher: 'boss_butcher', tyrant: 'boss_tyrant', captain: 'boss_captain', nestguard: 'boss_nestguard', foreman: 'boss_foreman' };
// 地圖上的全身立繪：img/full/；列在這裡的才用立繪（tools/ark_img.py 產生）
FP.IMG.full = new Set(/*FULL*/["beast_cat_0","beast_cat_1","beast_cat_f_h","beast_cat_m_h","beast_dog_0","beast_dog_1","beast_dog_f_h","beast_dog_m_h","beast_fox_0","beast_fox_1","beast_fox_f_h","beast_fox_m_h","beast_hawk_0","beast_hawk_1","beast_hawk_f_h","beast_hawk_m_h","beast_rabbit_0","beast_rabbit_1","beast_rabbit_f_h","beast_rabbit_m_h","beast_tiger_0","beast_tiger_1","beast_tiger_f_h","beast_tiger_m_h","boss_butcher","boss_captain","boss_foreman","boss_nestguard","boss_tyrant","mon_ankylo","mon_arrowTower","mon_bedthing","mon_bloatz","mon_drowned","mon_ghost","mon_guarddog","mon_headnurse","mon_hugger","mon_patrol","mon_ptero","mon_raptor","mon_runner","mon_sharkman","mon_snake","mon_spitter","mon_statue","mon_tentacleS","mon_wanderer","mon_welder","mon_wisp","mon_worker","npc_bairuoheng","npc_keyinan","npc_laoyou","npc_meiyi","npc_muxingli","npc_qishuo","npc_tiejia","npc_wenhe","npc_xiajin","npc_yanhui"]);
FP.fullPic = file => {
  if (!file || !FP.IMG.full.size) return '';
  const b = String(file).split('/').pop();
  return FP.IMG.full.has(b) ? 'full/' + b : '';
};
FP.IMG.merc = {};
FP.img = function (file) { const I = FP.IMG; return I.base && file ? I.base + file + I.ext : ''; };

// 圖示（M7-8）：img/icon/<key>.webp；列在這裡的才用圖，其他照舊顯示 emoji
// 物品 it_<底材>、it_pot_hp／it_pot_mp、it_<素材>、it_gold、it_shrine；技能 sk_<技能>
FP.IMG.icons = new Set(['it_gold','it_pot_hp','it_pot_mp','sk_aegis','sk_avatar','sk_bash','sk_blades','sk_blink','sk_charge','sk_corpseblast','sk_crow','sk_fiend','sk_fireball','sk_frostarmor','sk_glacier','sk_hawkeye','sk_icebolt','sk_judgement','sk_mend','sk_meteor','sk_nova','sk_roll','sk_rot','sk_trap','sk_whirl']);
FP.itemKey = it => !it ? '' : it.kind === 'gold' ? 'it_gold' : it.kind === 'pot' ? 'it_pot_' + it.type : it.kind === 'mat' ? 'it_' + it.id : it.base ? 'it_' + it.base : '';
FP.ico = (key, ch) => FP.IMG.base && key && FP.IMG.icons.has(key) ? `<i class="icn ic-${key}"></i>` : (ch || '');
