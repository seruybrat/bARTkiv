import { performers } from "./performers";
import { skullShader } from "./skull";
import * as T from "three";

// Stage coordinates follow the lighting rig in the photographic set.
const fragmentShader = `
 varying vec2 v;
 uniform float time,beat,energy;
 uniform float channels[5];
 uniform sampler2D photo;
 float hash(vec2 p){
   vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float smoke(vec2 p){
   float sum=0.;
   for(int i=0;i<5;i++){
     sum+=noise(p)*exp2(float(-i-1));
     p=mat2(1.65,1.2,-1.2,1.65)*p+vec2(6.5,time*.076);
   }
   return sum;
 }
 ${skullShader}
 float light(vec2 p,float dx,float w){
   float d=p.x-p.y*dx;
   float width=.006+w*max(0.,p.y);
   float line=exp(-d*d/(width*width))*.011/(.05+width);
   return line*smoothstep(-.005,.02,p.y)*(1.-smoothstep(.28,.62,p.y))
    +.35*exp(-length(p*vec2(1.78,1.))*66.);
 }
 void main(){
   vec2 p=vec2(v.x,1.-v.y);
   vec3 c=texture2D(photo,v).rgb;
   float hit=exp(-fract(beat)*6.)*energy;
   float pan=sin(time*.32)*.18;
   vec2 wind=vec2(v.x*6.-time*.29,v.y*4.-time*.32);
   float haze=smoke(wind+vec2(noise(wind*1.45+time*.28),noise(wind*1.25-time*.32))*.72);
   float mist=smoothstep(.26,.92,haze);
   float beams=light(p-vec2(.145,.308),.27+pan,.13)
              +light(p-vec2(.296,.307),-.21-pan,.16)
              +light(p-vec2(.407,.307),.2-pan,.1)
              +light(p-vec2(.467,.307),-.25+pan,.11)
              +light(p-vec2(.589,.308),-.32+pan,.17)
              +light(p-vec2(.707,.308),-.27-pan,.12)
              +light(p-vec2(.857,.308),-.38-pan,.16);
   float players=0.;
   for(int i=0;i<4;i++){
    float x=vec4(.246,.388,.615,.754)[i];
    float lamp=vec4(.296,.407,.589,.707)[i];
    players+=channels[i]*light(p-vec2(lamp,.307),(x-lamp)/.28,.19);
   }
   players+=channels[4]*(light(p-vec2(.407,.307),.31,.14)+light(p-vec2(.589,.307),-.3,.14));
   // Mask the light behind the silhouettes using the brightness of the set.
   float back=smoothstep(.31,.83,c.r)*(1.-smoothstep(.60,.72,p.y));
   c*=.78+.045*sin(time*.68)+hit*.075;
   float curtain=smoke(vec2(v.x*8.+time*.22,v.y*3.-time*.24)+haze*1.15);
   c*=1.-.48*smoothstep(.38,.78,curtain);
   c+=vec3(.036,.043,.086)*(1.-smoothstep(.2,.63,p.y))*mist;
   // A dark solar disc refracted through high haze.
   vec2 q=(p-vec2(.5,.249))*vec2(1.7778,1.);
   float radius=length(q);
   float rim=abs(radius-.093);
   float veil=.4+.73*mist+.12*sin(atan(q.y,q.x)*6.-time*.4);
   c+=vec3(.94,.54,.215)*veil*(.47*exp(-rim*32.)+.29*exp(-rim*108.));
   c=mix(c,vec3(.009,.012,.023)+mist*.036,1.-smoothstep(.091,.094,radius));
   c+=vec3(1.,.75,.42)*exp(-rim*540.)*veil;
   c*=1.-.54*smoothstep(.41,1.,length((v-.5)*vec2(1.45,1.27)));
   c+=back*vec3(1.,.64,.21)*((beams+players*4.2)*(.36+mist*1.7)+.26*mist-.105);
   c+=vec3(.97,.42,.08)*mist*mist*.13*exp(-abs(p.y-.65)*17.);
   c*=1.-.58*smoothstep(.76,1.,p.y);
   if(radius<.096 || emergence>.0 && abs(q.x)<.37 && q.y<.35){
     c=apparition(c,q,mist);
   }
   gl_FragColor=vec4(c,1.);
 }`;

function crowd(scene) {
  const audience = [];
  const mat = new T.MeshBasicMaterial({ color: 0x010409 });
  const head = new T.SphereGeometry(1, 12, 10);
  const arm = new T.CylinderGeometry(0.68, 1, 1, 8);
  for (let i = 0; i < 54; i++) {
    const person = new T.Group();
    scene.add(person);
    const x = (i / 53) * 18 - 9;
    const y = -3.86 - Math.random() * 0.94;
    const depth = 3 + Math.random() * 3;
    const factor = 1 - depth / 16;
    person.scale.setScalar(factor * (0.87 + Math.random() * 0.51));
    person.position.set(x * factor, y * factor, depth);
    const skull = new T.Mesh(head, mat);
    skull.scale.set(0.17, 0.24, 0.21);
    person.add(skull);
    const shoulder = skull.clone();
    shoulder.position.y = -0.41;
    shoulder.scale.set(0.46, 0.34, 0.25);
    person.add(shoulder);
    const reach = new T.Group();
    person.add(reach);
    reach.position.set(0.22, -0.32, 0);
    if (i % 6 === 1) {
      const forearm = new T.Mesh(arm, mat);
      forearm.scale.set(0.108, 0.99, 0.1);
      forearm.position.y = 0.68;
      reach.add(forearm);
      const hand = new T.Mesh(head, mat);
      hand.scale.set(0.109, 0.145, 0.08);
      hand.position.y = 1.25;
      reach.add(hand);
      for (const sign of [-1, 1]) {
        const finger = new T.Mesh(arm, mat);
        finger.scale.set(0.029, 0.19, 0.029);
        finger.position.set(0.076 * sign, 1.42, 0);
        finger.rotation.z = -0.17 * sign;
        reach.add(finger);
      }
    }
    audience.push({ person, y: y * factor, reach });
  }
  return (time, beat, energy) =>
    audience.forEach(({ person, y, reach }, i) => {
      person.position.y =
        y +
        0.046 * Math.sin(time * 1.35 + i) +
        energy * 0.095 * Math.cos(beat * Math.PI * 2 + i * 0.19);
      reach.rotation.z = 0.22 * Math.sin(time * 1.03 + i) + 0.13;
      reach.scale.y = 0.79 + 0.15 * Math.sin(time * 1.35 + i) + energy * 0.14;
    });
}

export function stage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const camera = new T.PerspectiveCamera(
    (2 * Math.atan(4.5 / 16) * 180) / Math.PI,
    16 / 9,
    0.1,
    60,
  );
  camera.position.z = 16;
  const scene = new T.Scene();
  const photo = new T.TextureLoader().load(`${import.meta.env.BASE_URL}stage.png`);
  const uniforms = {
    gaze: { value: new T.Vector2() },
    emergence: { value: 0 },
    breath: { value: 0 },
    photo: { value: photo },
    time: { value: 0 },
    beat: { value: 0 },
    energy: { value: 0 },
    channels: { value: new Float32Array(5) },
  };
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(19, 10.6875),
    new T.ShaderMaterial({
      uniforms,
      fragmentShader,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    }),
  );
  backdrop.position.z = -3;
  const center = new T.Vector3();
  scene.add(backdrop);
  const key = new T.DirectionalLight(0xff992f, 6);
  key.position.set(-2, 3, -5);
  const edge = new T.DirectionalLight(0xffbd68, 4);
  edge.position.set(3, 2, -4);
  scene.add(key, edge, new T.AmbientLight(0xe4b3b0, 0.85));
  const play = performers(scene);
  const veil = new T.Mesh(
    new T.PlaneGeometry(17, 3.2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: backdrop.material.vertexShader,
      fragmentShader:
        fragmentShader.split(skullShader)[0] +
        `
    void main(){
      vec2 flow=v*vec2(9.,3.4)+vec2(-time*.44,-time*.23);
      float a=smoke(flow);
      float b=smoke(flow*1.55+vec2(a*1.7,a*.89-time*.16));
      float depth=abs(v.y-.39-.12*(a-.5));
      float fog=smoothstep(.26,.82,b*.71+a*.36)*exp(-depth*4.7);
      fog*=smoothstep(0.,.16,v.y)*(1.-smoothstep(.72,1.,v.y));
      gl_FragColor=vec4(mix(vec3(.12,.11,.17),vec3(1.,.57,.24),a),fog*.56);
    }`,
    }),
  );
  veil.position.set(0, -1.18, 1.6);
  scene.add(veil);
  const movement = crowd(scene);
  const sparks = new T.BufferGeometry();
  const pos = new Float32Array(840);
  for (let i = 0; i < pos.length; i++) pos[i] = Math.random();
  sparks.setAttribute("position", new T.BufferAttribute(pos, 3));
  const points = new T.Points(
    sparks,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float time; varying float glow;
   void main(){
    float age=fract(position.y+time*(.05+.08*position.z));
    vec3 p=vec3(position.x*16.-8.+sin(age*6.+position.x*40.)*.32,age*6.3-2.8,position.z*3.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=1.+position.z*3.+18.*pow(position.z,18.);
    glow=sin(age*3.14159)*(.46+.4*sin(time*1.88+position.x*300.))*(1.-.88*smoothstep(.85,1.,position.z));
   }`,
      fragmentShader: `varying float glow;void main(){gl_FragColor=vec4(1.,.53,.18,glow*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`,
    }),
  );
  points.frustumCulled = false;
  scene.add(points);
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(2400000 / (w * h))),
    );
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  let previous = 0;
  let start;
  return (time, beat, active, hover, mouse) => {
    start ??= time;
    const phase = (time - start) % 18;
    const ramp = (a,b) => T.MathUtils.smoothstep(phase,a,b);
    const emerging = ramp(3,6.4) - ramp(9.2,12.6);
    uniforms.emergence.value = emerging;
    uniforms.breath.value = ramp(6.4,6.84) - ramp(7.28,7.86)
      + ramp(7.91,8.18) - ramp(8.56,9.19);
    const dt = Math.min(0.07, time - previous);
    previous = time;
    camera.position.x = T.MathUtils.damp(
      camera.position.x,
      mouse.x * 1.03 + 0.18 * Math.sin(time * 0.21),
      2.4,
      dt,
    );
    camera.position.y = T.MathUtils.damp(
      camera.position.y,
      mouse.y * 0.51 + 0.086 * Math.sin(time * 0.32),
      2.4,
      dt,
    );
    camera.position.z = 15.58 + 0.12 * Math.cos(time * 0.28);
    camera.lookAt(0, 0, 0);
    // Project the eclipse to account for camera drift and horizontal scrolling.
    let yaw = 0, pitch = 0;
    if (mouse.tracking) {
      camera.updateMatrixWorld();
      center.set(0, (0.5 - 0.257 - emerging * .072) * 10.6875, backdrop.position.z).project(camera);
      const rect = canvas.getBoundingClientRect();
      const dx = (mouse.x + 0.5) * innerWidth - rect.left - (1 + center.x) * rect.width / 2;
      const dy = rect.top + (1 - center.y) * rect.height / 2 - (0.5 - mouse.y) * innerHeight;
      yaw = 0.76 * Math.tanh(dx / (rect.height * 0.37));
      pitch = 0.45 * Math.tanh(dy / (rect.height * 0.28));
    }
    const gaze = uniforms.gaze.value;
    gaze.x = T.MathUtils.damp(gaze.x, yaw, 4.8, dt);
    gaze.y = T.MathUtils.damp(gaze.y, pitch, 4.8, dt);
    play(time, beat, active, hover, dt);
    uniforms.time.value = time;
    uniforms.beat.value = beat;
    uniforms.energy.value = active.some(Boolean) ? 1 : 0;
    active.forEach((on, i) => {
      const v = uniforms.channels.value;
      v[i] = T.MathUtils.lerp(v[i], on ? 1 : 0, 0.12);
    });
    movement(time, beat, uniforms.energy.value);
    renderer.render(scene, camera);
  };
}
