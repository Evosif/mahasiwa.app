from PIL import Image
from collections import Counter
import os

for f in ["refs/ref1.webp","refs/ref2.jpg","refs/ref3.jpg"]:
    im = Image.open(f)
    print(f, im.size, im.mode)

ref1 = Image.open("refs/ref1.webp").convert("RGB")
W,H = ref1.size
cols, rows = 6, 6
cw, ch = W/cols, H/rows
picks = [(0,0),(2,0),(0,2),(2,2),(3,3),(1,4),(4,1),(2,4)]
os.makedirs("refs/crops", exist_ok=True)
for (c,r) in picks:
    box = (int(c*cw), int(r*ch), int((c+1)*cw), int((r+1)*ch))
    ref1.crop(box).save(f"refs/crops/cell_{r}_{c}.png")

def palette(f, n=14):
    im = Image.open(f).convert("RGB")
    im.thumbnail((200,200))
    q = im.quantize(colors=n, method=Image.MEDIANCUT).convert("RGB")
    cnt = Counter(q.getdata())
    out = [('#%02X%02X%02X' % c, round(k/sum(cnt.values())*100,1)) for c,k in cnt.most_common(n)]
    return out

for f in ["refs/ref2.jpg","refs/ref3.jpg"]:
    print(f, palette(f))
