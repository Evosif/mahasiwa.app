from PIL import Image
im = Image.open("renders/v7.png")
im.crop((260, 660, 760, 960)).resize((1000, 600)).save("renders/v7_zoom_bottom.png")
im.crop((280, 60, 780, 380)).resize((1000, 640)).save("renders/v7_zoom_hat.png")
