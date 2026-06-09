from PIL import Image
path = r'c:\Users\sribh\Desktop\perfume\essencia-frontend\public\assets\bottles\home_spinning.png'
im = Image.open(path)
print(im.size, im.mode)
print('center', im.getpixel((im.width//2, im.height//2)))
print('corner', im.getpixel((0,0)))
