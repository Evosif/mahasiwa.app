from PIL import Image
im = Image.open("renders/v7.png")
im.crop((80, 350, 360, 700)).resize((840, 1050)).save("renders/v7_zoom_armL.png")
im.crop((700, 450, 950, 720)).resize((750, 810)).save("renders/v7_zoom_armR.png")
