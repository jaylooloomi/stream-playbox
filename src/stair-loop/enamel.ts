import * as T from "three";

// A single key and sky gradient evaluated at vertices, sharing the lake's
// animated colours. Footprints are drawn separately, in a single instanced pass.
export function makeEnamel(
  sun: T.DirectionalLight,
  sky: T.HemisphereLight,
  side?: T.Side,
) {
  return new T.ShaderMaterial({
    // The far side of a rounded edge recedes behind its silhouette. Estimate
    // its fractional coverage in screen pixels without multisampling the lake.
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.OneFactor,
    side: side ?? T.FrontSide,
    vertexColors: side !== undefined,
    uniforms: {
      key: { value: sun.color },
      zenith: { value: sky.color },
      bounce: { value: sky.groundColor },
    },
    vertexShader: `
    uniform vec3 key,zenith,bounce;
    varying vec4 tint;
    void main(){
      vec4 p=vec4(position,1.);
      vec3 n=normal;
      #ifdef USE_INSTANCING
        mat3 basis=mat3(instanceMatrix);
        n=basis*(n/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
        p=instanceMatrix*p;
        vec3 base=instanceColor;
      #else
        vec3 base=color;
      #endif
      n=normalize(n);
      vec3 world=p.xyz;
      vec3 lightDir=normalize(vec3(-1.,2.,1.));
      vec3 eye=normalize(cameraPosition-world);
      vec3 halfDir=normalize(lightDir+eye);
      float shine=pow(max(0.,dot(halfDir,n)),24.);
      float rim=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),3.);
      vec3 diffuse=mix(bounce,zenith,.5+.5*n.y)*.62+key*.71*max(0.,dot(n,lightDir));
      vec3 linear=base*diffuse+key*(.15*shine+.044*rim);
      vec3 rgb=mix(12.92*linear,1.055*pow(linear,vec3(1./2.4))-.055,step(vec3(.0031308),linear));
      tint=vec4(rgb,dot(n,eye));
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    varying vec4 tint;
    void main(){
      float edge=max(.0001,fwidth(tint.w));
      float coverage=smoothstep(-.2*edge,1.45*edge,abs(tint.w));
      // Keep a minimum coverage on very small or nearly tangent parts
      // (hat trim and rails) that would otherwise vanish for a frame.
      gl_FragColor=vec4(tint.rgb,max(.32,coverage));
    }`,
  });
}
