from PIL import Image
im = Image.open("renders/v11.png")
im.crop((650, 440, 920, 720)).resize((810, 840)).save("renders/v11_zoom_armR.png")
im.crop((250, 660, 770, 960)).resize((1040, 600)).save("renders/v11_zoom_bottom.png")
