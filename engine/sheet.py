import sys,glob
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+'/*.jpg')); ims=[Image.open(f).resize((270,480)) for f in fs]
n=len(ims); cols=min(n,6); rows=(n+cols-1)//cols
W=Image.new('RGB',(270*cols,480*rows)); [W.paste(im,((i%cols)*270,(i//cols)*480)) for i,im in enumerate(ims)]; W.save(sys.argv[2])
