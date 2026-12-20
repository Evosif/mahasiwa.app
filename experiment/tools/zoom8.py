from PIL import Image
im = Image.open("renders/v8.png")
im.crop((150, 380, 430, 720)).resize((840, 1020)).save("renders/v8_zoom_armL.png")
im.crop((250, 200, 800, 420)).resize((1100, 440)).save("renders/v8_zoom_hathat.png")
