import * as T from "three";

// A single key and sky gradient evaluated at vertices, sharing the lake's
// animated colours. Keep soft contact on the actual deck at both heights.
export function makeEnamel(
  sun: T.DirectionalLight,
  sky: T.HemisphereLight,
  contacts?: { centers: T.Vector3[]; active: { value: number } },
  side: T.Side = T.FrontSide,
) {
  return new T.ShaderMaterial({
    side,
    vertexColors: !!contacts,
    uniforms: {
      key: { value: sun.color },
      zenith: { value: sky.color },
      bounce: { value: sky.groundColor },
      centers: { value: contacts?.centers },
      activeCount: contacts?.active ?? { value: 0 },
    },
    defines: contacts ? { SLOTS: contacts.centers.length } : {},
    vertexShader: `
    uniform vec3 key,zenith,bounce;
    varying vec3 tint,world;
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
      world=p.xyz;
      vec3 lightDir=normalize(vec3(-1.,2.,1.));
      vec3 eye=normalize(cameraPosition-world);
      vec3 halfDir=normalize(lightDir+eye);
      float shine=pow(max(0.,dot(halfDir,n)),24.);
      float rim=pow(1.-abs(clamp(dot(n,eye),-1.,1.)),3.);
      vec3 diffuse=mix(bounce,zenith,.5+.5*n.y)*.62+key*.71*max(0.,dot(n,lightDir));
      tint=base*diffuse+key*(.15*shine+.044*rim);
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `
    varying vec3 tint,world;
    #ifdef SLOTS
      uniform vec3 centers[SLOTS];
      uniform int activeCount;
    #endif
    void main(){
      vec3 light=tint;
      #ifdef SLOTS
        float nearest=1.;
        for(int i=0;i<SLOTS;i++){
          if(i>=activeCount) break;
          vec3 delta=(centers[i]-world)*vec3(2.,2.8,2.);
          nearest=min(nearest,dot(delta,delta));
        }
        light*=1.-.56*(1.-nearest)*(1.-nearest);
      #endif
      gl_FragColor=vec4(light,1.);
      #include <colorspace_fragment>
    }`,
  });
}
