"""ark 圖片處理：python3 tools/ark_img.py <ComfyUI 輸出資料夾 ark_m6> <repo> <挑選.json>
挑選.json：{"beast_fox_0": 1, ...}（每個名字用第幾張種子；沒列的用 0）
- 立繪（綠幕）：去背、去綠邊、裁到人物外框、放進 256×384 → img/full/<名字>.webp；同一張的頭部裁成 256×256 頭像（深色漸層底）→ img/<名字>.webp
  怪物放 img/mon/ 與 img/full/（頭像檔名 mon/mon_x，立繪 full/mon_x）
- 背景 bg_*：縮成 540×960 → img/bg_*.webp
- 封面 ark_cover：941×1672 jpg（另存 img/ark_cover.jpg）
"""
import sys, os, json, glob, re
from PIL import Image, ImageFilter
import numpy as np

src, repo = sys.argv[1], sys.argv[2]
pick = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else {}
os.makedirs(os.path.join(repo, 'img/full'), exist_ok=True)
os.makedirs(os.path.join(repo, 'img/mon'), exist_ok=True)

def find(name, si):
    fs = sorted(glob.glob(os.path.join(src, f'{name}_{si}_[0-9][0-9][0-9][0-9][0-9]_.png')))
    return fs[-1] if fs else None

def key_green(im):
    """背景色取四邊中位數；只把「跟背景色接近、且跟外框連通」的像素當背景，避免吃掉綠色皮膚的怪物"""
    from scipy import ndimage
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    h, w, _ = a.shape
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bgc = np.median(border, axis=0)
    dist = np.sqrt(((a - bgc) ** 2).sum(-1))
    # 色相：背景綠與地上的綠色影子色相接近，但亮度不同；黃綠色皮膚（膨脹喪屍等）色相偏離，不會被當背景
    import colorsys
    hb = colorsys.rgb_to_hsv(*(bgc / 255))[0] * 360
    rf, gf, bf = [a[..., i].astype(np.float32) for i in range(3)]
    mx = np.maximum(np.maximum(rf, gf), bf); mn = np.minimum(np.minimum(rf, gf), bf)
    dlt = np.maximum(mx - mn, 1)
    hue = np.where(mx == gf, 120 + 60 * (bf - rf) / dlt, np.where(mx == rf, (60 * (gf - bf) / dlt) % 360, 240 + 60 * (rf - gf) / dlt))
    greenish = (np.abs(hue - hb) < 14) & (gf > rf + 18) & (gf > bf + 18)
    loose = (dist < 70) | greenish
    lab, _ = ndimage.label(loose)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    edge = edge[edge > 0]
    conn = np.isin(lab, edge)
    alpha = np.clip((dist - 28) / (70 - 28), 0, 1)
    alpha = np.where(conn, np.where(greenish, 0.0, alpha), 1.0)
    # 被人物包住的背景色洞（手臂和身體間）：與背景色極接近且面積夠大才挖掉
    holes = ((dist < 22) | (greenish & (dist < 45))) & ~conn
    hl, hn = ndimage.label(holes)
    if hn:
        sizes = ndimage.sum(holes, hl, range(1, hn + 1))
        big = np.isin(hl, np.nonzero(sizes > 150)[0] + 1)
        alpha = np.where(big, 0.0, alpha)
    solid = alpha > 0.5
    cl, cn = ndimage.label(solid)
    if cn > 1:
        cs = ndimage.sum(solid, cl, range(1, cn + 1))
        keep = np.isin(cl, np.nonzero(cs >= max(cs.max() * 0.02, 60))[0] + 1)
        alpha = np.where(solid & ~keep, 0.0, alpha)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.maximum(r, b)
    edgezone = alpha < 0.999
    near = ndimage.binary_dilation(edgezone, iterations=2)
    g2 = np.where(near & (g > m), np.minimum(g, m + 6), g)
    out = np.dstack([r, g2, b]).clip(0, 255).astype(np.uint8)
    al = (alpha * 255).astype(np.uint8)
    rgba = Image.fromarray(np.dstack([out, al]), 'RGBA')
    a2 = rgba.split()[3].filter(ImageFilter.GaussianBlur(0.5))
    rgba.putalpha(a2)
    return rgba

ANIMAL = {'mon_ankylo','mon_ptero','mon_raptor','mon_snake','mon_guarddog','mon_wisp','mon_bedthing','mon_welder','mon_tentacleS','boss_tyrant','mon_arrowTower'}

def sprite(name, si, mon=False):
    f = find(name, si)
    if not f: print('缺', name, si); return False
    rgba = key_green(Image.open(f))
    bb = rgba.split()[3].point(lambda v: 255 if v > 40 else 0).getbbox()
    if not bb: print('空', name); return False
    fig = rgba.crop(bb)
    W, H = 256, 384
    sc = min((W - 8) / fig.width, (H - 6) / fig.height)
    fig2 = fig.resize((max(1, int(fig.width * sc)), max(1, int(fig.height * sc))), Image.LANCZOS)
    can = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    can.paste(fig2, ((W - fig2.width) // 2, H - fig2.height - 3), fig2)
    base = name if not mon else name
    can.save(os.path.join(repo, 'img/full', base + '.webp'), 'WEBP', quality=88, method=6)
    # 頭像：人物外框上方，寬度＝外框寬與高的 0.42 取小；動物（寬大於高）取整隻
    x0, y0, x1, y1 = bb
    w, h = x1 - x0, y1 - y0
    animal = (name.startswith('beast_') and not name.endswith('_h')) or name in ANIMAL
    if animal: side = int(max(w, h) * 0.92); cx, cy = (x0 + x1) // 2, y0 + side // 2
    elif w > h * 0.8: side = max(w, h); cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    else: side = int(min(w * 1.05, h * 0.42)); cx = (x0 + x1) // 2; cy = y0 + side // 2 + int(h * 0.02)
    side = max(side, 80)
    box = (cx - side // 2, cy - side // 2, cx + side // 2, cy + side // 2)
    head = rgba.crop(box).resize((256, 256), Image.LANCZOS)
    bg = Image.new('RGBA', (256, 256))
    grad = np.zeros((256, 256, 4), np.uint8)
    yy = np.linspace(0, 1, 256)[:, None]
    grad[..., 0] = (52 - 30 * yy).astype(np.uint8); grad[..., 1] = (58 - 32 * yy).astype(np.uint8); grad[..., 2] = (82 - 40 * yy).astype(np.uint8); grad[..., 3] = 255
    bg = Image.fromarray(grad, 'RGBA'); bg.alpha_composite(head)
    out = os.path.join(repo, 'img', ('mon/' if name.startswith('mon_') else '') + name + '.webp')
    bg.convert('RGB').save(out, 'WEBP', quality=86, method=6)
    return True

def background(name, si):
    f = find(name, si)
    if not f: print('缺', name, si); return False
    Image.open(f).convert('RGB').resize((540, 960), Image.LANCZOS).save(os.path.join(repo, 'img', name + '.webp'), 'WEBP', quality=80, method=6)
    return True

RX = re.compile(r'^(.+)_(\d)_\d{5}_\.png$')
names = sorted({RX.match(os.path.basename(p)).group(1) for p in glob.glob(os.path.join(src, '*.png')) if RX.match(os.path.basename(p))})
full = []
for n in names:
    si = pick.get(n, 0)
    if n.startswith('bg_'): background(n, si)
    elif n == 'ark_cover':
        f = find(n, si)
        if f: Image.open(f).convert('RGB').resize((941, 1672), Image.LANCZOS).save(os.path.join(repo, 'img/ark_cover.jpg'), 'JPEG', quality=88)
    else:
        if sprite(n, si): full.append(n)
print(json.dumps(full))
