from PIL import Image
im = Image.open("renders/v9b.png")
im.crop((380, 480, 760, 760)).resize((1140, 840)).save("renders/v9b_zoom_br.png")
im.crop((80, 280, 300, 540)).resize((660, 780)).save("renders/v9b_zoom_armL.png")
