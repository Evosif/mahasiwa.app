from PIL import Image
im = Image.open("renders/v6.png")
im.crop((250, 650, 800, 980)).resize((1100, 660)).save("renders/v6_zoom_bottom.png")
im.crop((60, 380, 330, 720)).resize((810, 1020)).save("renders/v6_zoom_arm.png")
