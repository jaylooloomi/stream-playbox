import sys, subprocess, cv2, numpy as np
raw=sys.stdin.buffer.read()
for w,h in [(1280,720),(854,480),(640,360)]:
    args=["ffmpeg","-loglevel","error","-i","pipe:0"]
    stream=subprocess.check_output(args+["-vf",f"scale={w}:{h}:flags=bicubic","-pix_fmt","yuv420p","-c:v","libx264","-crf","30","-f","h264","pipe:1"],input=raw)
    decoded=subprocess.check_output(args+["-pix_fmt","gray","-f","rawvideo","pipe:1"],input=stream)
    image=np.frombuffer(decoded,dtype=np.uint8).reshape(h,w)
    link=cv2.QRCodeDetector().detectAndDecode(image)[0]
    if link != sys.argv[1]:
        raise RuntimeError(f"Incorrect QR payload at {h}p: {link!r}")
    print(f"{h}p decoded")
