import * as T from 'three';
import { bubblePosition, type Point } from './design';

export const bubbleCount = 30;

// The orthographic view uses the same local coordinates as the touch solver.
// A smooth ramp lifts the loose film by 24 units across a 116-unit bend.
const profile = `
  uniform vec2 blade;
  float distanceToBlade(vec2 p) {
    return (600. - p.y - blade.x - p.x * blade.y) * inversesqrt(1. + blade.y*blade.y);
  }
`;

const contactLight =
  profile +
  `
  float bladeLight(vec2 point, float d) {
    // The rubber lip ends 55 units below a handle centered 50 above front.
    // Resolve both distances in the tilted blade's coordinate frame.
    float invLength=inversesqrt(1.+blade.y*blade.y);
    vec2 delta=vec2(point.x,600.-point.y-blade.x+50.);
    float along=dot(delta,vec2(1.,blade.y))*invLength;
    float lip=d+50.*invLength-55.;
    float coverage=1.-smoothstep(274.,296.,abs(along));
    float contact=1.-smoothstep(0.,12.,abs(lip));
    float penumbra=1.-smoothstep(0.,49.,abs(lip-6.));
    return 1.-coverage*(.36*contact+.33*penumbra);
  }
`;

export function screenFilm(stage: T.Group, wallpaper: T.Texture) {
  const blade = new T.Vector2();
  const uniforms = { blade: { value: blade }, paper: { value: wallpaper } };
  const film = new T.Mesh(
    // The bend spans 116 units; retain at least three rows across it.
    // Refraction and the blade shadow are evaluated per pixel.
    new T.PlaneGeometry(600, 1200, 4, 36),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader:
        profile +
        `
      varying vec2 point;
      void main(){
        point=position.xy;
        float lift=24.*smoothstep(0.,116.,distanceToBlade(point));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.+lift,1.);
      }`,
      fragmentShader:
        contactLight +
        `
      varying vec2 point;
      uniform sampler2D paper;
      void main(){
        float d=distanceToBlade(point);
        float t=clamp(d/116.,0.,1.);
        float slope=1.24138*t*(1.-t);
        vec2 uv=point/vec2(600.,1200.)+.5;
        vec2 offset=vec2(blade.y,-1.)*slope*vec2(.043,.022);
        vec4 ink=texture2D(paper,uv+offset);
        float loose=smoothstep(0.,94.,d);
        vec3 color=mix(ink.rgb,vec3(.48,.72,.86),loose*.31);
        // Reflection of a long softbox in the bend and the unbent glass.
        float axis=point.x-.43*point.y+96.+slope*480.;
        float windowLight=1.-smoothstep(88.,138.,abs(axis));
        color=mix(color,vec3(1.),windowLight*(.12+.19*loose));
        float band=d-66.-point.x*.035*blade.y;
        color*=bladeLight(point,d);
        color=mix(color,vec3(.91,1.,1.),.52*exp(-band*band/154.)+.29*exp(-band*band/17.));
        color+=vec3(.06,.11,.13)*exp(-abs(d-93.)*.32);
        gl_FragColor=vec4(color,ink.a);
        #include <colorspace_fragment>
      }`,
    }),
  );
  const air = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 filmPoint;
      varying vec2 localPoint;
      varying vec2 sampleUV;
      void main(){
        localPoint=position.xy;
        vec4 p=instanceMatrix*vec4(position,1.);
        filmPoint=p.xy;
        sampleUV=(p.xy+.28*(instanceMatrix[3].xy-p.xy))/vec2(600.,1200.)+.5;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
      fragmentShader:
        contactLight +
        `
      uniform sampler2D paper;
      varying vec2 filmPoint;
      varying vec2 localPoint;
      varying vec2 sampleUV;
      void main(){
        float r=length(localPoint);
        float aa=clamp(fwidth(r),.055,.55);
        if(r>1.)discard;
        vec3 color=mix(texture2D(paper,sampleUV).rgb,vec3(.54,.82,.95),.31);
        color*=1.-.58*smoothstep(.66-aa*.45,.94,r);
        float spec=1.-smoothstep(.04,.15+aa*.38,abs(r-.69));
        color+=spec*vec3(.97,1.,1.)*smoothstep(.29,.98,dot(localPoint,vec2(-.78,1.)));
        color+=.66*(1.-smoothstep(.045,.15,length(localPoint-vec2(.44,-.43))));
        color*=bladeLight(filmPoint,distanceToBlade(filmPoint));
        gl_FragColor=vec4(color,1.-smoothstep(1.-aa,1.,r));
        #include <colorspace_fragment>
      }`,
    }),
    bubbleCount,
  );
  film.layers.set(1);
  air.layers.set(1);
  film.renderOrder = 1;
  air.renderOrder = 2;
  air.frustumCulled = false;
  air.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stage.add(film, air);
  const transform = new T.Object3D();
  // Where each bubble was last drawn, to burst it at the glass edge.
  const seen = new Map<Point, { x: number; y: number; r: number }>();
  return {
    show(active: boolean) {
      seen.clear();
      film.visible = air.visible = active;
    },
    push(
      bubbles: (Point & { r: number })[], front: number, tilt: number,
      popped?: (x: number, y: number, r: number) => void,
    ) {
      blade.set(front, tilt / 300);
      transform.rotation.z = -Math.atan(blade.y);
      air.count = 0;
      for (const bubble of bubbles) {
        const { x, y, r, compression } = bubblePosition(bubble, front, tilt);
        if (r <= 0) {
          const at = seen.get(bubble);
          if (at && seen.delete(bubble)) popped?.(at.x, at.y, bubble.r);
          continue;
        }
        seen.set(bubble, { x: x - 300, y: 600 - y, r });
        transform.position.set(x - 300, 600 - y, 28);
        transform.scale.set(
          r * (1 + compression * 0.28),
          r * (1 - compression * 0.28),
          1,
        );
        transform.updateMatrix();
        air.setMatrixAt(air.count++, transform.matrix);
      }
      air.instanceMatrix.needsUpdate = true;
      return air.count;
    },
  };
}
