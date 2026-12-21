// Trace the skull in local space. The same transforms project both nostrils.
export const skullShader = `
uniform vec2 gaze;
uniform float emergence,breath;
float fuse(float a,float b,float softness){
 float h=max(softness-abs(a-b),0.)/softness;
 return min(a,b)-h*h*softness*.25;
}
float bone(vec3 p,vec3 r){
 return (length(p/r)-1.)*min(r.x,min(r.y,r.z));
}
float taper(vec3 p,vec3 a,vec3 b,float r,float endRadius){
 vec3 ab=b-a;
 float u=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
 return length(p-a-u*ab)-mix(r,endRadius,u);
}
float horn(vec3 p){
 vec3 a=vec3(.39,.39,-.05),b=vec3(.69,.54,-.12);
 vec3 c=vec3(.864,.756,-.13),d=vec3(.913,1.,-.015);
 vec3 e=vec3(.81,1.28,.22);
 float h=taper(p,a,b,.183,.128);
 h=fuse(h,taper(p,b,c,.128,.091),.067);
 h=fuse(h,taper(p,c,d,.091,.046),.046);
 h=fuse(h,taper(p,d,e,.046,.002),.029);
 return h+.004*sin((p.y+.49*p.x)*77.)*(1.-smoothstep(.87,1.16,p.y));
}
float cranium(vec3 p){
 p.x=abs(p.x);
 float d=bone(p-vec3(0,.23,-.09),vec3(.57,.594,.62));
 d=fuse(d,bone(p-vec3(.175,-.084,.21),vec3(.335,.315,.306)),.096);
 d=fuse(d,bone(p-vec3(.398,-.209,.35),vec3(.131,.112,.127)),.055);
 d=fuse(d,bone(p-vec3(0,-.339,.389),vec3(.293,.179,.163)),.056);
 d=fuse(d,bone(p-vec3(0,-.415,.43-.7*p.x*p.x),vec3(.32,.086,.095)),.038);
 d=fuse(d,bone(p-vec3(.22,.082+.14*p.x,.394),vec3(.248,.085,.143)),.065);
 vec3 eye=p-vec3(.249,-.064+.12*p.x,.481);
 float hollow=bone(eye,vec3(.183,.166,.212));
 float nose=bone(p-vec3(.033,-.237,.532),vec3(.052,.136,.143))+.24*(p.y+.237);
 d=-fuse(-d,min(hollow,nose),.03);
 vec3 tooth=p-vec3(.04,-.506,.495-.97*p.x*p.x);
 tooth.x-=.078*clamp(floor(p.x/.078),0.,3.);
 d=fuse(d,bone(tooth,vec3(.037,.072,.047)),.01);
 if(p.y>.03)d=fuse(d,horn(p),.065);
 return d;
}
vec3 fire(vec2 uv,vec2 origin,vec2 axis,float side){
 vec2 delta=uv-origin;
 float t=dot(delta,axis);
 float x=dot(delta,vec2(-axis.y,axis.x));
 float warmth=exp(-length(delta)*8.);
 if(t<0.||t>1.52||abs(x)>.58)return vec3(.96,.21,.01)*warmth;
 vec2 flow=vec2(x*6.+side*23.,t*4.-time*6.4);
 float swirl=smoke(flow);
 float flicker=smoke(flow*2.2+swirl*2.);
 float range=breath*(.99+.41*swirl);
 float spread=.027+t*(.08+.13*flicker);
 x+=t*(swirl-.5)*.37;
 float plume=exp(-x*x/(spread*spread))*(1.-smoothstep(.12,1.0,t/max(range,.001)));
 float heat=plume*(.58+.83*flicker);
 return vec3(1.,.18,.008)*(warmth+heat*1.9)
       +vec3(1.,.73,.12)*smoothstep(.15,.81,heat)
       +vec3(.5,.61,.65)*smoothstep(.62,.98,heat);
}
vec3 apparition(vec3 background,vec2 q,float mist){
 float yaw=gaze.x,pitch=gaze.y;
 vec2 coord=(q-vec2(0.,.008+.072*emergence))/mix(.068,.146,emergence);
 vec2 uv=vec2(coord.x,-coord.y+.034*sin(time*.52));
 vec3 p=vec3(uv,1.55);
 vec3 dir=vec3(0,0,-1);
 mat2 rx=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch));
 mat2 ry=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
 p.yz=rx*p.yz; dir.yz=rx*dir.yz;
 p.xz=ry*p.xz; dir.xz=ry*dir.xz;
 float portal=mix(1.-smoothstep(.088,.094,length(q)),1.,smoothstep(.0,.34,emergence));
 vec3 result=background;
 for(int i=0;i<58;i++){
  if(length(uv)>1.56||portal==0.)break;
  float d=cranium(p);
  if(d<.003){
   vec2 e=vec2(.006,0.);
   vec3 n=normalize(vec3(cranium(p+e.xyy),cranium(p+e.yxy),cranium(p+e.yyx))-d);
   float light=max(0.,dot(n,normalize(vec3(-.55,.85,.38))));
   float occlusion=smoothstep(.245,.49,p.z+.25*p.y);
   float ash=.78+.22*noise(p.xy*58.);
   float exposure=.55+.23*sin(time*.48)+.33*mist+emergence*1.42;
   float edge=pow(1.-max(0.,dot(n,-dir)),3.);
   vec3 boneColor=vec3(.24,.163,.101)*(.12+.88*light)*ash*exposure*mix(.19,1.,occlusion);
   float horns=smoothstep(.46,.62,abs(p.x))*smoothstep(.24,.58,p.y);
   boneColor=mix(boneColor,vec3(.22,.132,.059)*(.2+light)*exposure,horns);
   boneColor+=vec3(1.,.53,.16)*edge*(.08+.48*emergence);
   boneColor+=vec3(1.,.24,.03)*breath*exp(-length(p-vec3(0,-.24,.55))*4.);
   result=mix(background,vec3(.012,.009,.014)+boneColor,portal);
   break;
  }
  p+=dir*d*.86;
  if(dot(p,dir)>1.4)break;
 }
 if(breath>0.){
  for(int i=0;i<2;i++){
   float side=i==0?-1.:1.;
   vec3 nose=vec3(side*.042,-.248,.531);
   vec3 jet=vec3(side*.31,-.86,.76);
   nose.xz=nose.xz*ry; nose.yz=nose.yz*rx;
   jet.xz=jet.xz*ry; jet.yz=jet.yz*rx;
   vec3 flame=fire(uv,nose.xy,normalize(jet.xy),side);
   result+=flame*breath;
  }
 }
 return result;
}
`;
