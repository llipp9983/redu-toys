"""REDU TOYS asset pipeline: source PNGs -> web-sized WebP. Run from redu_toys/:  python -I tools/build_assets.py"""
import os, re, shutil, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent          # redu_toys/
BASE = ROOT.parent                                     # 레두들 인스타그램/
SRC = BASE / 'site_assets_src'
FIX = SRC / 'REDOODLE_All_Brand_Assets_FIXED_v2'
EXT = SRC / 'REDOODLE_Extra_Design_Assets_v1'
CAFE = BASE / 'src_extract' / 'REDU_CAFE_Alpha_v031'
BRAND = ROOT / 'assets' / 'brand'
WORKS = ROOT / 'works'
made = []


def webp(src, dst, box, q=82):
    """Fit src inside box=(w,h) (never upscale), keep alpha, save WebP."""
    im = Image.open(src)
    im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
    if im.mode == 'RGBA':
        bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()  # trim empty margins
        if bb:
            im = im.crop(bb)
    im.thumbnail(box, Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, 'WEBP', quality=q, method=6)
    made.append(dst)


def slug(name):
    return re.sub(r'^\d+_', '', Path(name).stem).lower().replace('_', '-')


# brand
logo = FIX / '03_기업형_로고_브랜드_에셋'
webp(logo / '01_Main_Logo_FullColor_v2_repaired.png', BRAND / 'logo-main.webp', (900, 900))
webp(logo / '02_Horizontal_Logo_FullColor_v2_repaired.png', BRAND / 'logo-horizontal.webp', (720, 720))
webp(logo / '04_R_Symbol_v2_repaired.png', BRAND / 'r-symbol.webp', (256, 256))
ch = FIX / '02_캐릭터_투명_PNG_에셋'
for n, f in (('front', '01_front'), ('side', '02_side'), ('back', '03_back')):
    webp(ch / f'REDU_{f}_v2_repaired.png', BRAND / f'redu-{n}.webp', (900, 900))
webp(EXT / '06_Redu_Mascot_Sticker' / 'REDU_Fullbody_WhiteOutline_2048.png', BRAND / 'redu-full.webp', (900, 900))
for p in sorted((EXT / '01_Doodle_Stickers').glob('*.png')):
    webp(p, BRAND / f'st-{slug(p.name)}.webp', (240, 240))
for p in sorted((EXT / '02_Labels_Badges').glob('*.png')):
    webp(p, BRAND / f'lb-{slug(p.name)}.webp', (360, 360))
for i, p in enumerate(sorted((FIX / '05_레두_소개_카드뉴스').glob('*.png')), 1):
    webp(p, BRAND / f'intro-{i:02d}.webp', (720, 900))
# favicon = Redu's face from the header (home button) logo
fav = Image.open(BRAND / 'logo-horizontal.webp').convert('RGBA').crop((0, 0, 230, 234))
sq = Image.new('RGBA', (234, 234), (0, 0, 0, 0)); sq.paste(fav, (2, 0))
sq.resize((64, 64), Image.LANCZOS).save(ROOT / 'favicon.png')
touch = Image.new('RGBA', (180, 180), (255, 246, 230, 255)); touch.alpha_composite(sq.resize((180, 180), Image.LANCZOS))
touch.convert('RGB').save(ROOT / 'apple-touch-icon.png')

# works
lab = WORKS / 'redu-lab-001'
(lab / 'game').mkdir(parents=True, exist_ok=True)
shutil.copy2(CAFE / 'index.html', lab / 'game' / 'index.html')   # self-contained: assets are inlined
webp(CAFE / 'preview.png', lab / 'thumb.webp', (900, 900))
d3 = WORKS / 'redu-design-003'
for i, p in enumerate(sorted((BASE / 'design003_work' / 'src').glob('0*.png')), 1):
    webp(p, d3 / 'slides' / f'{i:02d}.webp', (1080, 1350))
webp(BASE / 'design003_work' / 'src' / '01_Cover.png', d3 / 'thumb.webp', (720, 900))
shutil.copy2(BASE / 'REDU_DESIGN_003_릴스' / 'REDU_DESIGN_003_Superpowers_카드뉴스영상.mp4', d3 / 'video.mp4')
p2 = WORKS / 'redu-play-002'
for i, p in enumerate(sorted((BASE / 'play002_work' / 'carousel').glob('0*.png')), 1):
    webp(p, p2 / 'slides' / f'{i:02d}.webp', (1080, 1350))
webp(BASE / 'play002_work' / 'carousel' / '01_Cover.png', p2 / 'thumb.webp', (720, 900))

tot = sum(f.stat().st_size for f in made)
for f in made:
    print(f'{f.relative_to(ROOT)}  {f.stat().st_size // 1024}KB')
print(f'IMAGES {len(made)} files {tot / 1048576:.2f} MB')
sys.exit(0 if tot <= 3 * 1048576 else 1)
