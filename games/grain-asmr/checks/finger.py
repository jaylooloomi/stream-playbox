from pathlib import Path
import time,sys,os,base64
root=Path(os.environ['TEMP'])/'grain-phone-again'
tag=sys.argv[1]
image=root/(tag+'.png')
if len(sys.argv)>2:
    old=image.stat().st_mtime_ns
    temp=root/(tag+'.tmp')
    temp.write_text(' '.join(sys.argv[2:]))
    temp.replace(root/(tag+'.txt'))
    start=time.monotonic()
    while image.stat().st_mtime_ns==old and time.monotonic()-start<6:time.sleep(.04)
print(base64.b64encode(image.read_bytes()).decode())
