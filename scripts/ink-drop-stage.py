"""Bake the original star field shader (ink-drop-stage.js) to two WebP files.

Compiling it at runtime stalled the GT 710 stream machine for 3.8 seconds.
"""

import base64
import io
import re
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
source = (root / "scripts/ink-drop-stage.js").read_text("utf8")
shader = re.search(r"`(.*?)`", source, re.S).group(1)
draw = """([code,w,h])=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('webgl',{preserveDrawingBuffer:true}),p=g.createProgram();
 for(const [t,s] of [[g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[g.FRAGMENT_SHADER,code]]){
  const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);
  if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));g.attachShader(p,o);}
 g.linkProgram(p);g.useProgram(p);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
 g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
 g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
 g.viewport(0,0,w,h);g.uniform2f(g.getUniformLocation(p,'size'),w,h);
 g.drawArrays(g.TRIANGLES,0,3);return c.toDataURL('image/png').split(',')[1];}"""
with sync_playwright() as p:
    browser = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page()
    for name, w, h in (("wide", 1920, 1080), ("tall", 1080, 1920)):
        png = base64.b64decode(page.evaluate(draw, [shader, w, h]))
        target = root / f"games/ink-drop/art/{name}.webp"
        Image.open(io.BytesIO(png)).convert("RGB").save(target, quality=84, method=6)
        print(target.name, target.stat().st_size)
    browser.close()
