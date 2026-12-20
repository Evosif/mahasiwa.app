from PIL import Image
im = Image.open("renders/flatV2_big.png")
im.crop((620, 430, 930, 740)).resize((930, 930)).save("renders/flatV2_zoom_r.png")
im.crop((280, 700, 760, 960)).resize((960, 520)).save("renders/flatV2_zoom_bottom.png")
