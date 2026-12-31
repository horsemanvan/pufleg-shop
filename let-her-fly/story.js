// The opening of "Let her fly": the true story of how Pufleg began, told in one small valley.
// Facts come from the teacher who lived it. Do not add details to it.
import * as THREE from 'three'
export const LINES=[
'High in the mountains of Morocco, rain is rare. When it comes, it stays half an hour and leaves.',
'One morning it rained for five hours. I stopped my lesson, and the whole class went out to look at it.',
'That is when a ladybug came out from behind a tree. The children called to her: “Lalla Mighran! Lalla Mighran!”',
'“She walks across your hand,” a student told me, “and then she flies. Where she lands, you will meet the love of your life.”',
'I never forgot her. Today she is on your hand.']
const TIME=[5200,6200,6800,7600,1e9]
const V=THREE.Vector3,mix=THREE.MathUtils.lerp,ss=THREE.MathUtils.smoothstep
let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)}
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)}
const ridge=(x,y)=>{let a=1,s=0;for(let o=0;o<5;o++){s+=a*(1-Math.abs(2*noise(x,y)-1))**2;x=x*2.03+9;y=y*2.03+4;a*=.48}return s}
const TREE=new V(1.15,0,-3.2)
// a dry valley in front, mountains behind
const height=(x,z)=>{const far=ss(-z,7,17),near=noise(x*.7+5,z*.7)*.28+noise(x*2.4,z*2.4)*.06;return near-.2+far*(ridge(x*.13+3,z*.13)*3.1-.9)+ss(Math.abs(x),2.5,9)*(1-far)*1.3*noise(x*.4,z*.4+8)}
export function makeStory(bug,glow,hand){let hx=0,hy=0
 const S=new THREE.Scene,C=new THREE.PerspectiveCamera(42,1,.05,90),sky=new THREE.Color,F=S.fog=new THREE.FogExp2(0,.05)
 // sky: a soft dome that goes from rain to first light
 const SU={a:{value:new THREE.Color},b:{value:new THREE.Color},w:{value:0}}
 S.add(new THREE.Mesh(new THREE.SphereGeometry(60,32,24),new THREE.ShaderMaterial({uniforms:SU,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 a,b;uniform float w;varying vec3 p;void main(){float y=clamp(p.y*1.7+.12,0.,1.);vec3 c=mix(b,a,pow(y,.55));c+=w*vec3(1.,.55,.25)*pow(max(dot(p,normalize(vec3(-.35,.13,-1.))),0.),14.)*.9;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})))
 const g=new THREE.PlaneGeometry(44,34,220,170);g.rotateX(-Math.PI/2);g.translate(0,0,-11);const P=g.attributes.position,col=new Float32Array(P.count*3),c0=new THREE.Color('#a4684a'),c1=new THREE.Color('#5b3437'),c2=new THREE.Color('#e2b48a'),c=new THREE.Color
 for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),h=height(x,z);P.setY(i,h);c.copy(c0).lerp(c1,noise(x*1.3,z*1.3)*.8).lerp(c2,ss(h,1.2,3.4)*.7);c.toArray(col,i*3)}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals()
 const land=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1});S.add(new THREE.Mesh(g,land))
 // stones
 const st=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07,1),new THREE.MeshStandardMaterial({color:0x8a5d4a,roughness:1}),160),o=new THREE.Object3D
 for(let i=0;i<160;i++){const x=(rnd()-.5)*9,z=-rnd()*7+1.6;o.position.set(x,height(x,z)+.01,z);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.scale.set(.4+rnd()*1.3,.3+rnd()*.6,.4+rnd()*1.2);o.updateMatrix();st.setMatrixAt(i,o.matrix)}S.add(st)
 // one small dry-land tree: bent trunk, branches, thousands of little leaves
 const T=new THREE.Group,bark=new THREE.MeshStandardMaterial({color:0x4b2f28,roughness:1});TREE.y=height(TREE.x,TREE.z)-.05;T.position.copy(TREE);S.add(T);const tips=[]
 const limb=(a,d,l,r,n)=>{const m=a.clone().addScaledVector(d,l*.5).add(new V((rnd()-.5)*l*.35,0,(rnd()-.5)*l*.35)),b=a.clone().addScaledVector(d,l);T.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a,m,b]),8,r,7),bark));if(!n){tips.push(b,m);return}for(let i=0;i<3;i++)limb(b,d.clone().multiplyScalar(.55).add(new V(rnd()*2-1,.25+rnd()*.35,rnd()*2-1).multiplyScalar(.8)).normalize(),l*.68,r*.6,n-1)}
 limb(new V,new V(-.22,1,.05).normalize(),.62,.045,3)
 const lg=new THREE.CircleGeometry(.03,5);lg.scale(.55,1.25,1);const L=2600,lv=new THREE.InstancedMesh(lg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,side:THREE.DoubleSide}),L),lc=new THREE.Color
 for(let i=0;i<L;i++){const t=tips[i%tips.length],q=new V().randomDirection().multiplyScalar(.05+.19*Math.sqrt(rnd()));q.y*=.6;o.position.copy(t).add(q);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.scale.setScalar(.6+rnd()*.8);o.updateMatrix();lv.setMatrixAt(i,o.matrix);lv.setColorAt(i,lc.set('#6f8a4a').lerp(new THREE.Color('#b9b06a'),rnd()*.6))}T.add(lv)
 // rain: streaks, and little rings where it lands
 const N=1500,rp=new Float32Array(N*6),rs=Array.from({length:N},()=>[(Math.random()-.5)*7,Math.random()*4.4,1.6-Math.random()*8,5+Math.random()*2.5]),rg=new THREE.BufferGeometry;rg.setAttribute('position',new THREE.BufferAttribute(rp,3));const rm=new THREE.LineBasicMaterial({color:0xcfe0ff,transparent:true,opacity:0,depthWrite:false,fog:false}),rain=new THREE.LineSegments(rg,rm);rain.frustumCulled=false;S.add(rain)
 const rings=Array.from({length:46},()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xdfeaff,transparent:true,depthWrite:false}));m.userData.t=Math.random();S.add(m);return m})
 // golden dust that follows her
 const M=260,dp=new Float32Array(M*3),dl=new Float32Array(M),dg=new THREE.BufferGeometry;dg.setAttribute('position',new THREE.BufferAttribute(dp,3));dg.setAttribute('a',new THREE.BufferAttribute(dl,1));const dm=new THREE.ShaderMaterial({uniforms:{m:{value:glow},px:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float a;varying float o;uniform float px;void main(){o=a;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=px*.022*(.4+a)/-v.z;gl_Position=projectionMatrix*v;}',fragmentShader:'uniform sampler2D m;varying float o;void main(){gl_FragColor=vec4(vec3(1.,.74,.36)*texture2D(m,gl_PointCoord).a*o*o*.42,1.);}'}),dust=new THREE.Points(dg,dm);dust.frustumCulled=false;S.add(dust);let di=0
 const hemi=new THREE.HemisphereLight(0xffffff,0x5a3a30,1),sun=new THREE.DirectionalLight(0xffc48a,1),fill=new THREE.DirectionalLight(0xfff0dc,1.6);sun.position.set(-6,4,-7);fill.position.set(2,3,6);S.add(hemi,sun,fill,bug.group);const G=bug.group
 let beat=0,t0=0,w=0,rn=0,last=0,leave=0,done=null;const cp=new V(0,.95,2.4),cl=new V(0,.9,-6),q=new THREE.Quaternion,pos=new V,prev=new V
 const A=[['#26304a','#8a7f93'],['#1c2536','#4f5d78'],['#5a5f86','#f0b48c'],['#514f7e','#ffbf86'],['#2a2350','#ff9e74']].map(r=>r.map(x=>new THREE.Color(x)))
 const path=new THREE.CatmullRomCurve3([new V(1.32,.5,-3.75),new V(1.75,.95,-3.2),new V(1.0,1.45,-2.0),new V(-.3,1.15,-1.0),new V(-.05,1.04,.1),new V(.02,1.0,.8)])
 return{S,C,get beat(){return beat},next(now){if(beat<LINES.length-1){beat++;t0=now;return true}return false},go(b,now){beat=b;t0=now},leave(now,f){leave=now;done=f},
 frame(R,now,W,H){if(!t0){t0=now;last=now;SU.a.value.copy(A[0][0]);SU.b.value.copy(A[0][1])}const dt=Math.min(.05,(now-last)/1000),t=(now-t0)/1000,s=now/1000,wide=W/H>1;last=now;let turned=false
  if(now-t0>TIME[beat]){beat++;t0=now;turned=true}
  const k=1-Math.exp(-dt*1.1);SU.a.value.lerp(A[beat][0],k);SU.b.value.lerp(A[beat][1],k);w=mix(w,beat>1?1:0,k);rn=mix(rn,beat==1?1:beat==0&&t>3.4?.25:0,1-Math.exp(-dt*(beat>1?1.6:1.2)));SU.w.value=w;F.color.copy(SU.b.value).multiplyScalar(.85);F.density=mix(.052,.034,w)
  hemi.color.copy(SU.a.value).lerp(new THREE.Color('#fff'),.45);hemi.intensity=mix(1.5,1.3,w);sun.intensity=mix(.7,4.2,w);land.roughness=mix(1,.55,Math.max(rn,w*.4))
  // the camera walks out of the class, towards the tree, then meets her
  const cam=[[0,1.15,2.6,0,1.35,-6],[.25,.85,1.9,.35,1.0,-6],[.5,.85,1.1,.75,.95,-3],[0,.95,2.2,0,1.12,-2],[0,.95,2.05,0,1.12,-2]][beat],e=1-Math.exp(-dt*.85);cp.lerp(pos.set(cam[0]+Math.sin(s*.25)*.05,cam[1],cam[2]-(beat<2?t*.05:0)+(wide?-.2:0)),e);cl.lerp(pos.set(cam[3],cam[4],cam[5]),e)
  C.aspect=W/H;C.fov=wide?36:46;C.setViewOffset(W,H,0,wide?0:H*.07,W,H);C.updateProjectionMatrix();C.position.copy(cp);C.lookAt(cl);C.updateMatrixWorld()
  rain.visible=rn>.01;rm.opacity=.34*rn;rs.forEach((r,i)=>{r[1]-=r[3]*dt;if(r[1]<-.1){r[1]=3.6+Math.random();r[0]=(Math.random()-.5)*7}const j=i*6;rp[j]=r[0];rp[j+1]=r[1];rp[j+2]=r[2];rp[j+3]=r[0]-.012;rp[j+4]=r[1]+.17;rp[j+5]=r[2]});rg.attributes.position.needsUpdate=true
  rings.forEach(m=>{const u=m.userData;u.t+=dt*1.9;if(u.t>1){u.t=0;const x=(Math.random()-.5)*4,z=1-Math.random()*4.5;m.position.set(x,height(x,z)+.02,z)}m.scale.setScalar(.01+u.t*.07);m.material.opacity=(1-u.t)*.6*rn;m.visible=rn>.02})
  T.rotation.z=Math.sin(s*1.1)*.012*(1+rn*2)
  G.visible=beat>1;if(beat>1){const p=beat==2?ss(t,.5,6.2):1;path.getPoint(p,pos);if(turned&&beat==2){G.position.copy(pos);prev.copy(pos)}pos.y+=Math.sin(s*1.9)*.02;pos.x+=Math.sin(s*1.1)*.03;if(beat>2){hx=mix(hx,hand.x*.26,.08);hy=mix(hy,hand.y*.2,.08);pos.x+=hx;pos.y+=hy}let d=path.getTangent(Math.min(.999,p));
   const to=cp.clone().sub(pos).normalize(),f=beat==2?ss(p,.8,1):1;d.lerp(to.clone().addScaledVector(new V(1,0,0),-.45),f);const x=d.normalize(),z=new V(0,1,0).multiplyScalar(1-.1*f).addScaledVector(to,.55*f);z.addScaledVector(x,-z.dot(x)).normalize();const y=z.clone().cross(x);q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));G.quaternion.slerp(q,1-Math.exp(-dt*6));
   if(leave){const v=(now-leave)/1000;pos.y+=v*v*2.6;pos.z+=v*.5;}
   G.position.copy(pos);G.scale.setScalar(wide?.1:.074);bug.wings.forEach(({hinge,s:a})=>hinge.rotation.x=-a*(.2+(.5+Math.sin(now*.05)*.9)*.9));bug.legs.forEach(v=>v.rotation.x=Math.sin(now*.012+v.userData.phase)*.35)
   for(let i=0;i<2;i++){const j=di++%M;dp[j*3]=pos.x+(Math.random()-.5)*.12;dp[j*3+1]=pos.y-.03+(Math.random()-.5)*.1;dp[j*3+2]=pos.z-.1;dl[j]=1}}
  for(let i=0;i<M;i++){dl[i]=Math.max(0,dl[i]-dt*.55);dp[i*3+1]-=dt*.05}dg.attributes.position.needsUpdate=dg.attributes.a.needsUpdate=true;dm.uniforms.px.value=H*R.getPixelRatio()
  R.render(S,C);if(leave&&now-leave>900){const f=done;leave=0;f()}
  return turned}}}
