// Source of games/ink-drop/art/*.webp. Baked by ink-drop-stage.py, never shipped.
export const fragment = `
precision highp float;
uniform vec2 size;
float asp;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
vec3 stars(vec2 p,float n,float cut){vec2 g=floor(p*n),f=fract(p*n)-.5;float h=hash(g);
 vec2 o=(vec2(hash(g+7.),hash(g+13.))-.5)*.7;
 return h>cut?mix(vec3(.6,.85,1.),vec3(1.,.8,.75),hash(g+3.))*smoothstep(.12,.0,length(f-o))*(h-cut)/(1.-cut):vec3(0);}
vec4 planet(vec2 p,vec2 c,float r,vec3 a,vec3 b,vec3 rim,vec2 sun,float seed){
 vec2 q=(p-c)/r;float d=length(q);
 float edge=smoothstep(1.,1.-.006/r,d);
 vec3 n=vec3(q,sqrt(max(0.,1.-d*d)));
 vec3 l=normalize(vec3(sun,.42));
 float lit=smoothstep(-.12,.95,dot(n,l));
 vec2 s=q/(.55+.45*n.z);
 float band=fbm(vec2(s.x*1.3+seed,s.y*5.+fbm(s*2.6+seed)*1.7));
 vec3 col=mix(a,b,smoothstep(.28,.72,band))*(.03+.62*lit);
 col+=rim*pow(1.-n.z,3.2)*(.1+.95*lit);
 return vec4(col,edge);}
void main(){
 vec2 uv=gl_FragCoord.xy/size;vec2 p=(gl_FragCoord.xy-.5*size)/size.y;
 asp=size.x/size.y;float tall=step(asp,1.);float nx=p.x*1.778/asp;
 float w=fbm(p*1.7+vec2(3.1,1.7));
 float n=fbm(p*2.3+w*1.9);
 vec3 col=vec3(.012,.018,.052);
 col+=vec3(.02,.26,.4)*pow(n,2.1)*smoothstep(.25,-.85,nx)*1.35;
 col+=vec3(.42,.05,.25)*pow(fbm(p*2.1-w*1.6+9.),2.1)*smoothstep(-.25,.85,nx)*1.35;
 col+=stars(p,34.,.86)*.8+stars(p+4.,82.,.9)*.5;
 vec2 gp=mix(vec2(-.9,-.42),vec2(-.2,-.47),tall);float gr=mix(.4,.2,tall);
 col+=vec3(.05,.42,.6)*.2*exp(-3.6*max(0.,length(p-gp)-gr));
 vec4 a=planet(p,gp,gr,vec3(.03,.2,.36),vec3(.22,.72,.86),vec3(.35,.95,1.),normalize(vec2(.6,.8)),2.);
 col=mix(col,a.rgb,a.a);
 vec2 rc=mix(vec2(.83,.3),vec2(.2,.41),tall);float rs=mix(1.,.55,tall);
 vec2 r=mat2(.93,.37,-.37,.93)*(p-rc)/rs;float ring=length(r*vec2(1.,3.7));
 float bands=smoothstep(.26,.275,ring)*smoothstep(.43,.42,ring)*(.45+.55*noise(vec2(ring*95.,1.)));
 vec3 dust=vec3(1.,.56,.68)*bands*.62;
 if(r.y>0.)col+=dust;
 col+=vec3(.6,.08,.3)*.14*exp(-6.*max(0.,length(p-rc)-.17*rs));
 vec4 b=planet(p,rc,.17*rs,vec3(.32,.05,.2),vec3(.98,.46,.52),vec3(1.,.6,.75),normalize(vec2(-.75,.55)),7.);
 col=mix(col,b.rgb,b.a);
 if(r.y<=0.)col=mix(col,dust*1.2+col*.35,bands*.85);
 // Keep the play column quiet so blocks and small text stay readable.
 col*=mix(mix(.42,.6,tall),1.,smoothstep(.12,.66,abs(nx)));
 col+=(hash(gl_FragCoord.xy)-.5)/200.;
 gl_FragColor=vec4(pow(max(col,0.),vec3(.8)),1.);
}`;
