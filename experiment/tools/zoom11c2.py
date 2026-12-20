from PIL import Image
im = Image.open("renders/v11_c2.png")
im.crop((480, 360, 760, 600)).resize((840, 720)).save("renders/v11c2_zoom_r.png")
im.crop((60, 220, 340, 560)).resize((840, 1020)).save("renders/v11c2_zoom_l.png")
