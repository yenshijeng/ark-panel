/* 產生卡片的版面規則：loader/rules.json
 * 用法：node tools/build-rules.js
 * 版面規則只放一小段啟動碼：載入 GitHub Pages 上的 loader/loader.js（每 10 分鐘換一次快取參數）。
 * 之後改載入器或面板只要 push，不必重送版面規則。
 * 寫進卡片時 mountTrigger 一定要設 [[ARK_PANEL]]、mountLayer under：不設的話啟動碼只在開場白裡，
 * 長對話開場白被平台卸掉後按鈕就消失（2026-12-25 玩家回報）。ark-state 也帶一份啟動碼當備援。 */
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');
var LOADER = 'https://yenshijeng.github.io/ark-panel/loader/loader.js';
var js = "this.onerror=null;window.FP_LOADER=1;if(!window.FPL&&!document.getElementById('fp-ld')){var s=document.createElement('script');s.id='fp-ld';s.src='" + LOADER + "?v='+Math.floor(Date.now()/600000);s.onload=function(){s.remove()};s.onerror=function(){s.remove()};document.head.appendChild(s)}";
var rules = [
  { id: 'ark-panel', name: '方舟御獸學院面板載入器 v1.0', find: '[[ARK_PANEL]]',
    replace: '<span hidden></span><img src="data:," alt="" style="display:none" onerror="' + js + '">', enabled: true },
  { id: 'ark-state', name: '藏起面板狀態', find: '/\\[\\[ARK\\]\\][\\s\\S]*?\\[\\[\\/ARK\\]\\]/g', replace: '🐾 已附遊戲狀態<img src="data:," alt="" style="display:none" onerror="' + js + '">', enabled: true },
  { id: 'ark-tail', name: '藏起面板提醒句', find: '/（以上是面板狀態[\\s\\S]*?）/g', replace: '', enabled: true },
  { id: 'ark-aff', name: '藏起好感回報（字留著給面板讀）', find: '/(〔好感[:：][^〔〕<>&]{1,12}〕)/g', replace: '<span style="font-size:0">$1</span>', enabled: true }
];
var out = path.join(root, 'loader/rules.json');
fs.writeFileSync(out, JSON.stringify(rules, null, 2));
console.log('寫入', path.relative(root, out), fs.statSync(out).size, 'bytes');
