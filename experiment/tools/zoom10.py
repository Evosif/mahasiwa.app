from PIL import Image
im = Image.open("renders/v10.png")
im.crop((90, 300, 330, 700)).resize((720, 1200)).save("renders/v10_zoom_armL.png")
im.crop((440, 640, 880, 800)).resize((1100, 400)).save("renders/v10_zoom_armR.png")
