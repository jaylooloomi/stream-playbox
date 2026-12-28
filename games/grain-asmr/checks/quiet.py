"""Wait until other work leaves room, then start the long run. Gives up honestly."""
import psutil,sys,time
end=time.time()+float(sys.argv[1])*60
while time.time()<end:
    v=psutil.cpu_percent(45)
    if v<float(sys.argv[2] if len(sys.argv)>2 else 70):print('quiet enough',v,flush=True);sys.exit(0)
print('never quiet, last',v,flush=True)
