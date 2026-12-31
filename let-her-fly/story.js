// The opening of "Let her fly": the true story of how Pufleg began, told over real film.
// Facts come from the teacher who lived it. Do not add details to it.
// Films: Pexels licence. They are stock landscapes, not the real village: never name them as the place.
import * as THREE from 'three'
export const LINES=[
'I teach children, deep in the mountains of Morocco. Rain is rare there. It stays half an hour, and leaves.',
'One morning it rained for five hours. We all went outside, just to look at it.',
'Then, from behind a tree, a ladybug came out. The children called to her: “Lalla Mighran! Lalla Mighran!”',
'“She walks across your hand,” a student told me, “and then she flies. Where she lands, you will meet the love of your life.”',
'I never forgot her. Now she is on your hand.']
const TIME=[6000,5600,7200,8200,1e9],FILM=[0,1,2,3,3]
const V=THREE.Vector3,mix=THREE.MathUtils.lerp,ss=THREE.MathUtils.smoothstep
// a soft studio around the ladybug, so her shell reflects light like the real thing
export function studio(R,warm='#ffd9a8',cool='#8fb0ff'){const S=new THREE.Scene,g=new THREE.SphereGeometry(10,24,16);S.add(new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.10,.07,.06),vec3(.62,.58,.55),smoothstep(-.6,.9,p.z+p.y*.4)),1.);}'})));[[warm,9,[-5,5,6],[4,2.4]],['#ffffff',7,[3,2,8],[1.6,3]],[cool,3,[7,-3,2],[2,5]]].forEach(([c,k,p,s])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(...s),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);S.add(m)});const G=new THREE.PMREMGenerator(R),t=G.fromScene(S,.03).texture;G.dispose();return t}
// where she goes, as points on the picture (0 to 1 from the top left): portrait film, landscape film
const PATH={2:{p:[[.55,.60],[.66,.56],[.80,.47],[.66,.36],[.40,.33],[.30,.43],[.47,.47]],w:[[.525,.60],[.58,.57],[.66,.45],[.55,.30],[.38,.34],[.33,.48],[.42,.52]]},3:{p:[[.44,.70],[.38,.58],[.33,.45],[.345,.32],[.372,.19],[.375,.135]],w:[[.50,.72],[.485,.55],[.452,.38],[.455,.24],[.462,.12],[.463,.085]]}}
export function makeStory(bug,glow,hand,R){
 const wideNow=()=>innerWidth/innerHeight>.8,k=wideNow()?'w':'p',S=new THREE.Scene,C=new THREE.OrthographicCamera(-1,1,1,-1,.1,20);C.position.z=10
 const load=new THREE.TextureLoader,films=[1,2,3,4].map(n=>{const v=document.createElement('video');Object.assign(v,{muted:true,loop:true,playsInline:true,preload:n==1?'auto':'none',src:`film/${n}${k}.mp4`});v.setAttribute('playsinline','');v.setAttribute('muted','');const still=load.load(`film/${n}${k}.jpg`),t=new THREE.VideoTexture(v);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return{v,still,t,get tex(){return v.readyState>1&&v.videoWidth?t:still}}})
 const AR=k=='w'?16/9:9/16,U={a:{value:null},b:{value:null},m:{value:0},za:{value:new THREE.Vector4(1,1,0,0)},zb:{value:new THREE.Vector4(1,1,0,0)},dim:{value:0}}
 S.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:'uniform sampler2D a,b;uniform float m,dim;uniform vec4 za,zb;varying vec2 u;void main(){vec3 A=texture2D(a,(u-.5)*za.xy+za.zw).rgb,B=texture2D(b,(u-.5)*zb.xy+zb.zw).rgb;vec3 c=mix(A,B,m);float v=smoothstep(1.25,.35,length((u-.5)*vec2(1.1,1.3)));c*=mix(.62,1.,v);gl_FragColor=vec4(c*(1.-dim),1.);}'})))
 S.children[0].frustumCulled=false;S.children[0].renderOrder=-1
 // how a film fills the screen, and where a point of it lands
 let asp=1;const view=(z,cx,cy)=>{const s=asp>AR?[1,AR/asp]:[asp/AR,1];return[s[0]/z,s[1]/z,cx,1-cy]}
 const at=(uv,w,o)=>o.set(((uv[0]-w[2])/w[0])*2*asp,((1-uv[1]-w[3])/w[1])*2,0)
 const G=bug.group;bug.heart.visible=false;S.add(G);S.environment=studio(R);S.environmentIntensity=.75
 const key=new THREE.DirectionalLight(0xffd6a0,2.2),rim=new THREE.DirectionalLight(0xffb060,1.4);key.position.set(-3,4,6);rim.position.set(4,3,-1.5);S.add(key,rim,new THREE.AmbientLight(0xfff0e0,.35))
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;varying vec2 u;void main(){gl_FragColor=vec4(.08,.02,.0,o*smoothstep(.5,.08,length(u)));}'}));S.add(sh)
 const M=90,dp=new Float32Array(M*3),dl=new Float32Array(M),dg=new THREE.BufferGeometry;dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('a',new THREE.BufferAttribute(dl,1));const dm=new THREE.ShaderMaterial({uniforms:{m:{value:glow},px:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float a;varying float o;uniform float px;void main(){o=a;gl_PointSize=px*(.004+.009*a);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D m;varying float o;void main(){gl_FragColor=vec4(vec3(1.,.80,.5)*texture2D(m,gl_PointCoord).a*o*.5,1.);}'}),dust=new THREE.Points(dg,dm);dust.frustumCulled=false;S.add(dust);let di=0
 const curves={};for(const n of[2,3])curves[n]=new THREE.CatmullRomCurve3(PATH[n][k].map(([x,y])=>new V(x,y,0)))
 let beat=0,t0=0,last=0,leave=0,done=null,cur=0,prev=0,cut=-1e9,ang=0,px=0,py=0;const p=new V,q=new V,e=new THREE.Euler
 const start=n=>{const f=films[n];if(!f)return;f.v.preload='auto';f.v.play().catch(()=>{})};start(0)
 const zoom=(n,t)=>n==3?[1,.5,.5]:[[1.0+t*.012,.5,.5],[1.04+t*.01,.5,.5],[1.0+t*.016,.52,.5]][n]
 return{S,C,get beat(){return beat},wake(){start(cur)},next(now){if(beat<LINES.length-1){beat++;t0=now}},go(b,now){beat=b;t0=now},leave(now,f){if(!leave){leave=now;done=f}},stop(){films.forEach(f=>{f.v.pause();f.v.removeAttribute('src');f.v.load();f.t.dispose();f.still.dispose()});S.environment.dispose()},
 near(x,y){q.copy(G.position).project(C);return beat==4&&Math.hypot((q.x+1)/2*innerWidth-x,(1-q.y)/2*innerHeight-y)<110},
 frame(R,now,W,H){if(!t0){t0=now;last=now}const dt=Math.min(.05,(now-last)/1000);last=now;let turned=false;if(now-t0>TIME[beat]){beat++;t0=now;turned=true}
  const t=(now-t0)/1000;asp=W/H;C.left=-asp;C.right=asp;C.updateProjectionMatrix()
  if(FILM[beat]!=cur){prev=cur;cur=FILM[beat];cut=now;const v=films[cur].v;try{v.currentTime=0}catch{}start(cur)}if(t>1.5&&films[cur+1]&&films[cur+1].v.preload=='none'){films[cur+1].v.preload='auto';films[cur+1].v.load()}
  const m=ss((now-cut)/1000,0,1.1),za=view(...zoom(prev,TIME[prev]/1000+(now-cut)/1000)),zb=view(...zoom(cur,FILM[beat]==3?0:t));U.a.value=films[prev].tex;U.b.value=films[cur].tex;U.m.value=cut<0?1:m;U.za.value.set(...za);U.zb.value.set(...zb);if(m==1&&prev!=cur){films[prev].v.pause()}
  const phone=k=='p',n=beat>2?3:beat;G.visible=beat>1;sh.visible=false
  if(beat==2){const u=ss(t,.7,6.6),c=curves[2];c.getPoint(u,p);c.getTangent(Math.min(.999,u+.001),q);const grow=ss(u,0,.75);at([p.x,p.y],zb,G.position);G.position.y+=Math.sin(now/260)*.006*grow;ang=turn(ang,Math.atan2(-q.y/AR,q.x),t<.8?1:.12);G.visible=t>.7;const sc=mix(.006,phone?.066:.058,grow);G.scale.setScalar(sc);e.set(-.42+Math.sin(now/310)*.06,Math.sin(now/420)*.10,ang);flap(now,1);trail(sc)}
  if(beat>2){const u=beat>3?1:walk(t),c=curves[3];c.getPoint(u,p);c.getTangent(Math.min(.999,u),q);at([p.x,p.y],zb,G.position);const sc=(phone?.088:.066),moving=beat==3&&walk(t+.05)>walk(t);if(beat==3&&t<.05)ang=Math.PI/2;ang=turn(ang,Math.atan2(-q.y/AR,q.x)+(moving?Math.sin(now/95)*.045:Math.sin(now/900)*.10),.12);G.scale.setScalar(sc*mix(.92,1,m));G.visible=m>.35;e.set(-.30,Math.sin(now/95)*(moving?.05:.0),ang);flap(now,beat==4&&!leave?Math.max(0,Math.sin(now/520)-.72)*2.2:0);bug.legs.forEach(l=>l.rotation.x=Math.sin(now*(moving?.022:.002)+l.userData.phase)*(moving?.5:.1))
   sh.visible=!leave&&G.visible;sh.position.copy(G.position).add(q.set(-sc*.25,-sc*.35,-1));sh.scale.set(sc*4.2,sc*4.2,1);sh.material.uniforms.o.value=.55
   if(beat==4){px=mix(px,hand.x,.06);py=mix(py,hand.y,.06);e.y+=px*.35;e.x-=py*.25}
   if(leave){const v=(now-leave)/1000,f=v*v;G.position.x+=Math.sin(v*4.2)*.12*v;G.position.y+=f*.55;G.position.z=2;G.scale.multiplyScalar(1+f*4.5);e.x+=v*.5;e.z+=Math.sin(v*5)*.25;flap(now,1);trail(sc*2)}}
  G.rotation.set(0,0,0);G.rotateX(e.x);G.rotateY(e.y);G.rotateZ(e.z)
  key.color.set(cur==3?0xffe2b0:0xffd6a0);key.intensity=cur==3?.9:2.6;rim.intensity=cur==3?3.2:1.2;S.environmentIntensity=cur==3?.42:.85
  for(let i=0;i<M;i++){dl[i]=Math.max(0,dl[i]-dt*.8);dp[i*3+1]-=dt*.03}dg.attributes.position.needsUpdate=dg.attributes.a.needsUpdate=true;dm.uniforms.px.value=H*R.getPixelRatio()
  const ex=R.toneMappingExposure;R.toneMappingExposure=1;R.render(S,C);R.toneMappingExposure=ex;if(leave&&now-leave>1000){const f=done;done=null;leave=Infinity;f?.()}
  return turned}}
 function turn(a,b,k){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k}
 // she walks, stops to look around, walks again
 function walk(t){return mix(0,.42,ss(t,.5,2.7))+mix(0,.33,ss(t,3.3,5.0))+mix(0,.25,ss(t,5.7,7.4))}
 function flap(now,f){bug.wings.forEach(({hinge,s})=>{hinge.rotation.x=-s*(.08+f*(.75+Math.sin(now*.07)*.75));const w=Math.min(1,f*2);hinge.scale.set(1,.28+.72*w,1)});if(f==1)bug.legs.forEach(l=>l.rotation.x=.35+Math.sin(now*.01+l.userData.phase)*.12)}
 function trail(sc){if(Math.random()<.5){const j=di++%M;dp[j*3]=G.position.x+(Math.random()-.5)*sc;dp[j*3+1]=G.position.y+(Math.random()-.5)*sc;dp[j*3+2]=-.5;dl[j]=1}}
}
