# python3 thpost.py raw_dir media/th : crops each raw 3D still (transparent background) around the figure and puts it
# on the dark studio stage used across the app, 256x256 webp (an optional third argument sets another size, e.g. 640 for big cards)
import sys,os
from PIL import Image,ImageFilter,ImageDraw
src=sys.argv[1];dst=sys.argv[2];os.makedirs(dst,exist_ok=True);S=int(sys.argv[3]) if len(sys.argv)>3 else 256
def stage(n):
    bg=Image.new('RGB',(n,n),(5,5,5));g=Image.new('L',(n,n),0);d=ImageDraw.Draw(g)
    d.ellipse((-n*0.2,-n*0.35,n*1.2,n*0.95),fill=255);g=g.filter(ImageFilter.GaussianBlur(n*0.18))
    return Image.composite(Image.new('RGB',(n,n),(30,30,34)),bg,g)
ST=stage(S*2)
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'):continue
    im=Image.open(os.path.join(src,f)).convert('RGBA');a=im.split()[3]
    box=a.point(lambda v:255 if v>20 else 0).getbbox()
    if not box:continue
    x0,y0,x1,y1=box;cx,cy=(x0+x1)/2,(y0+y1)/2;side=max(x1-x0,y1-y0)*1.14
    big=Image.new('RGBA',(im.width*3,im.height*3),(0,0,0,0));big.paste(im,(im.width,im.height))
    cx+=im.width;cy+=im.height
    cr=big.crop((int(cx-side/2),int(cy-side/2),int(cx+side/2),int(cy+side/2))).resize((S*2,S*2),Image.LANCZOS)
    out=ST.copy().convert('RGBA');out.alpha_composite(cr)
    out.convert('RGB').resize((S,S),Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8,40,2)).save(os.path.join(dst,f[:-4]+'.webp'),'WEBP',quality=82,method=6)
