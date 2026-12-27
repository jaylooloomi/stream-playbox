from pathlib import Path
from PIL import Image
import numpy as np,json
root=Path(__file__).resolve().parent.parent/'evidence'/'harvest'
out={}
for file in ['vintage.png','before-15.jpg','board1.png','board2.png','board3.png','board4.png','board5.png']:
    c=np.asarray(Image.open(root/file))[65:360,350:930,:3]
    mask=(c[:,:,0]>110)&(c[:,:,1]>75)
    out[file]=dict(warmPixels=int(mask.sum()),fraction=round(float(mask.mean()),4))
(root/'density.json').write_text(json.dumps(out,indent=2)+'\n')
print(out)
