# Gera os ícones e as telas de abertura a partir das imagens grandes: python3 -I tools/icones.py icone.png abertura.png
import sys, os
from PIL import Image
ico, ab = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB')
os.makedirs('public/icons', exist_ok=True); os.makedirs('public/aberturas', exist_ok=True)
for n, s in (('apple-180', 180), ('icone-192', 192), ('icone-512', 512)): ico.resize((s, s), Image.LANCZOS).save(f'public/icons/{n}.png', optimize=True)
PHONES = [(375, 667, 2), (414, 896, 2), (375, 812, 3), (390, 844, 3), (393, 852, 3), (402, 874, 3), (414, 896, 3), (420, 912, 3), (428, 926, 3), (430, 932, 3), (440, 956, 3)]
PADS = [(744, 1133, 2), (768, 1024, 2), (810, 1080, 2), (820, 1180, 2), (834, 1112, 2), (834, 1194, 2), (834, 1210, 2), (1024, 1366, 2), (1032, 1376, 2)]
for w, h, r in PHONES + PADS:
    for o in (['portrait', 'landscape'] if (w, h, r) in PADS else ['portrait']):
        W, H = (w * r, h * r) if o == 'portrait' else (h * r, w * r); s = int(min(min(w, h) * .58, 260) * r)
        im = Image.new('RGB', (W, H), '#0B0716'); im.paste(ab.resize((s, s), Image.LANCZOS), ((W - s) // 2, (H - s) // 2)); im.quantize(64, dither=0).save(f'public/aberturas/{w}x{h}@{r}-{o}.png', optimize=True)
