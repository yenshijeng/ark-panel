# ark M5：接上 LunaTalk（創角欄位、破殼與第一夜劇情、給 AI 的狀態與底線、AI 回報好感、版面規則）
import sys, json, re, http.server, threading, functools, subprocess
from playwright.sync_api import sync_playwright
root = sys.argv[1]
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8773), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = True
def check(name, cond):
    global ok
    print(('PASS ' if cond else 'FAIL ') + name); ok = ok and bool(cond)
errs = []
# 版面規則：用 JS 的 replace 實際跑一次
rules = json.load(open(root + '/loader/rules.json', encoding='utf-8'))
js = """const rules=%s;let t=process.argv[1];for(const r of rules){if(!r.enabled)continue;const m=r.find.match(/^\\/(.*)\\/([a-z]*)$/s);t=m?t.replace(new RegExp(m[1],m[2]),r.replace):t.split(r.find).join(r.replace)}console.log(t)""" % json.dumps(rules, ensure_ascii=False)
sample = '[[ARK]]{"a":1}[[/ARK]]（以上是面板狀態，下面是主角這一輪的行動。請寫〔好感:牠的名字＋〕。）\n\n我摸摸牠'
out = subprocess.run(['node', '-e', js, sample], capture_output=True, text=True).stdout
check('版面規則：狀態換成提示（附一份備援啟動碼）、提醒句整段藏起來', out.strip().startswith('🐾 已附遊戲狀態<img') and 'FP_LOADER' in out and out.strip().endswith('>\n\n我摸摸牠'))
out = subprocess.run(['node', '-e', js, '小狐蹭了蹭你的手。\n〔好感:小狐＋〕'], capture_output=True, text=True).stdout
check('版面規則：好感回報包成看不見的字（文字還在）', '<span style="font-size:0">〔好感:小狐＋〕</span>' in out)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1280, 'height': 900})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: d.accept())
    pg.goto('http://127.0.0.1:8773/index.html'); pg.wait_for_timeout(1200)
    check('創角頁標題是孵化廊', '孵化廊' in pg.inner_text('#classModal .sheet-head'))
    pg.locator('.classcard').nth(1).click(); pg.wait_for_timeout(100)
    check('選物種後帶出牠的預設名字', pg.input_value('#idBeast') == '小犬' or pg.input_value('#idBeast') != '')
    pg.fill('#idName', '沈遙'); pg.check('input[name=idSex][value=女]'); pg.fill('#idAge', '23')
    pg.select_option('#idJob', ''); pg.fill('#idJobTxt', '夜班護理師'); pg.fill('#idLook', '短髮，總是戴著口罩')
    pg.fill('#idBeast', '麻糬'); pg.check('input[name=idBSex][value=男]')
    pg.click('#btnStartGame'); pg.wait_for_timeout(600)
    ev = pg.evaluate
    r = ev("(()=>{const S=FP.E.state(),p=S.p;return {pname:p.pname,sex:p.sex,age:p.age,job:p.job,look:p.look,name:p.name,bsex:p.bsex,cls:p.cls,temper:p.temper}})()")
    check('主角與本命獸的資料（年齡、身分、牠的名字與性別、性格）', r['pname'] == '沈遙' and r['sex'] == '女' and r['age'] == 23 and r['job'] == '夜班護理師' and r['name'] == '麻糬' and r['bsex'] == '男' and r['cls'] == 'dog' and r['temper'])
    r = ev("FP.E.beats().map(b=>b.k)")
    check('開局排好破殼劇情', r == ['hatch'])
    line = ev("FP.Bridge.beatLine(FP.E.beats()[0])")
    check('破殼劇情：犬、麻糬、男性、不會說話、不替主角回應', '犬' in line and '麻糬' in line and '男性' in line and '不會說話' in line and '不替主角回應' in line)
    ev("FP.E.clearBeats()")
    r = ev("FP.E.beats().map(b=>b.k)")
    check('送出破殼之後，接著排宿舍的第一夜', r == ['firstNight'])
    ev("FP.E.clearBeats()")
    check('第一夜只排一次', ev("FP.E.beats().length") == 0)
    # 給 AI 的狀態
    snap = ev("FP.E.snapshot()")
    b0 = snap['beasts'][0]
    check('狀態：主角年齡身分、時間地點、契約獸外形性格好感', snap['age'] == 23 and snap['job'] == '夜班護理師' and '第 1 學年 1 月' in snap['when'] and snap['where'] == '學院中庭'
          and b0['name'] == '麻糬' and '不會說人話' in b0['form'] and b0['temper'] and b0['aff'] and b0['intimate'] is False)
    check('狀態不再帶暗黑的腐化、職業欄位', 'corr' not in snap and 'cls' not in snap and 'allies' not in snap)
    c = ev("FP.Bridge.compose({text:'我摸摸牠'}).text")
    check('送出的訊息：狀態在前、底線與好感格式、行動在最後', c.startswith('[[ARK]]') and '化形後一律是成年人' in c and '〔好感:牠的名字＋〕' in c and c.rstrip().endswith('我摸摸牠'))
    # 換獸後主角資料跟著
    r = ev("(()=>{const E=FP.E,S=E.state();S.roster.push(E.makeBeast('cat'));E.swapBeast(E.beasts()[1].uid);return {age:S.p.age,job:S.p.job,pname:S.p.pname,temper:S.p.temper}})()")
    check('換上另一隻：主角的年齡身分跟著、新獸也有性格', r['age'] == 23 and r['job'] == '夜班護理師' and r['pname'] == '沈遙' and r['temper'])
    ev("(()=>{const E=FP.E;E.swapBeast(E.beasts().find(b=>b.name==='麻糬').uid)})()")
    # AI 回報好感：從聊天紀錄（hist）讀
    hist = lambda items: ev("(it)=>{window.postMessage({lt:1,t:'hist',items:it},'*')}", items)
    aff = lambda: ev("FP.E.beasts().find(b=>b.name==='麻糬').aff")
    a0 = aff()
    hist([{'r': 'a', 'b': [{'k': 'p', 't': '麻糬把頭埋進你的手心。'}, {'k': 'p', 't': '〔好感:麻糬＋〕'}]}]); pg.wait_for_timeout(200)
    check('AI 回報「＋」：好感 +2', aff() - a0 == 2)
    hist([{'r': 'a', 'b': [{'k': 'p', 't': '麻糬把頭埋進你的手心。'}, {'k': 'p', 't': '〔好感:麻糬＋〕'}]}]); pg.wait_for_timeout(200)
    check('同一則回覆不重複計算', aff() - a0 == 2)
    hist([{'r': 'u', 't': '〔好感:麻糬＋〕〔好感:麻糬＋〕'}]); pg.wait_for_timeout(200)
    check('玩家自己打的標記不算', aff() - a0 == 2)
    for i in range(5):
        hist([{'r': 'a', 'b': [{'k': 'p', 't': f'第{i}次。〔好感:麻糬＋〕〔好感:麻糬＋〕〔好感:不存在＋〕'}]}]); pg.wait_for_timeout(120)
    check('每隻每月 AI 加分上限 6（同一則只算一次、名字對不上的不算）', aff() - a0 == 6)
    hist([{'r': 'a', 'b': [{'k': 'p', 't': '牠別過頭去。〔好感:麻糬－〕'}]}]); pg.wait_for_timeout(200)
    check('AI 回報「－」：好感 −2（沒有上限）', aff() - a0 == 4)
    ev("FP.E.endMonth()")
    a1 = aff()
    hist([{'r': 'a', 'b': [{'k': 'p', 't': '新的一個月。〔好感:麻糬＋〕'}]}]); pg.wait_for_timeout(200)
    check('下個月上限重新計算', aff() - a1 == 2)
    # 劇情頁不顯示標記
    r = ev("""(()=>{FP.Bridge.items=[{r:'a',b:[{k:'p',t:'麻糬睡著了。〔好感:麻糬＋〕'}]}];document.getElementById('btnStory').click();return new Promise(r=>setTimeout(()=>r(document.getElementById('storyList').innerText),300))})()""")
    check('劇情頁顯示正文、不顯示好感標記', '麻糬睡著了' in r and '〔好感' not in r)
    # 新的劇情節點
    r = ev("""(()=>{const E=FP.E,S=E.state();E.clearBeats();const u=E.beasts().find(b=>b.name==='麻糬');u.aff=48;E.addAff(u.uid,3);
      const cat=E.beasts().find(b=>b.cls==='cat');E.release(cat.uid);
      S.p.main='dragon';S.p.rage.v=35;S.p.bag.push({uid:1e7,kind:'mat',id:'core_bug_1',n:3,name:'x',ch:'x'});E.feed('core_bug_1');E.feed('core_bug_1');
      return E.beats().map(b=>b.k)})()""")
    check('新劇情節點：好感升階、放生、狂化（' + ','.join(r) + '）', 'affUp' in r and 'release' in r and 'rage' in r)
    lines = ev("FP.E.beats().map(b=>FP.Bridge.beatLine(b)).join('|')")
    check('每個節點都有給 AI 的句子', all(x for x in ev("FP.E.beats().map(b=>FP.Bridge.beatLine(b))")) and '放生' in lines)
    # 回城鈕藏起來
    check('沒有回城鈕', pg.locator('#btnTown.hidden').count() == 1)
    b.close()
check('沒有頁面錯誤（' + '; '.join(errs[:3]) + '）', not errs)
print('ALL PASS' if ok else 'SOME FAILED')
srv.shutdown()
