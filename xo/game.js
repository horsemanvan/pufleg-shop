// XO, my love. Noughts and crosses on a love letter: Lalla Mighran draws the kisses, he draws the hugs.
import * as THREE from 'three'
import {buildLadybug,loveHeartTexture} from './ladybug.js'
// the game's public address: links sent to a friend lead here. Change it when the game moves to pufleg.com.
const HOME_URL='https://horsemanvan.github.io/pufleg-shop/xo/'
const $=i=>document.getElementById(i),V=THREE.Vector3,mix=THREE.MathUtils.lerp,ss=THREE.MathUtils.smoothstep,calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const STAKES=['a love letter','breakfast in bed','a slow dance','a coffee','a long hug']
const LOST=['You lost the game, not your love.|Someone is still waiting for you.','It was only a game. Your love is real,|and it is still waiting for you.','Don’t be sad. Somewhere,|your love is waiting for you.']
const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
// ---- the game itself. moves is a list of squares; even moves are kisses (X), odd moves are hugs (O)
let g={mode:'demo',id:'',moves:[],names:['',''],stake:0,me:0},busy=false,over=null,round=0
const side=i=>i%2,board=m=>{const b=Array(9).fill(-1);m.forEach((c,i)=>b[c]=side(i));return b}
const winner=m=>{const b=board(m),l=LINES.find(l=>b[l[0]]>=0&&l.every(c=>b[c]==b[l[0]]));return l?{side:b[l[0]],line:l}:m.length==9?{side:-1}:null}
const think=()=>{const b=board(g.moves),me=side(g.moves.length),free=b.map((v,i)=>v<0?i:-1).filter(i=>i>=0),hit=s=>free.find(c=>LINES.some(l=>l.includes(c)&&l.every(k=>k==c||b[k]==s)));const w=hit(me);if(w!=null)return w;const d=hit(1-me);if(d!=null&&Math.random()<.78)return d;if(b[4]<0&&Math.random()<.6)return 4;return free[Math.random()*free.length|0]}
// a game travels inside its link: #xo-id-moves-stake-name-name (letters are written as hex)
const hex=s=>[...new TextEncoder().encode(s)].map(b=>b.toString(16).padStart(2,'0')).join(''),unhex=h=>{try{return new TextDecoder().decode(new Uint8Array((h.match(/../g)||[]).map(x=>parseInt(x,16)))).slice(0,12)}catch{return''}}
const link=()=>HOME_URL+'#xo-'+g.id+'-'+g.moves.join('')+'-'+g.stake+'-'+hex(g.names[0])+'-'+hex(g.names[1])
function read(h){const m=/^#xo-([a-z0-9]{4,8})-([0-8]{1,9})-(\d)-([0-9a-f]*)-([0-9a-f]*)$/.exec(h);if(!m)return null;const mv=[...m[2]].map(Number);if(new Set(mv).size!=mv.length||+m[3]>=STAKES.length)return null;for(let i=1;i<mv.length;i++)if(winner(mv.slice(0,i)))return null;return{mode:'link',id:m[1],moves:mv,stake:+m[3],names:[unhex(m[4]),unhex(m[5])]}}
const mem=(k,v)=>{try{if(v===undefined)return localStorage[k];localStorage[k]=v}catch{}}
const name=s=>g.names[s]||(g.mode=='bug'?(s==g.me?'You':'Lalla Mighran'):s?'Hug':'Kiss')
// ---- sound
let AC,quiet=false;const song=new Audio;song.loop=true;song.volume=.5
function note(f,t,v=.09,l=2.2){if(!AC||quiet)return;for(const[m,k]of[[1,1],[2,.35],[3.01,.12]]){const o=AC.createOscillator(),a=AC.createGain(),T=AC.currentTime+t;o.frequency.value=f*m;a.gain.setValueAtTime(0,T);a.gain.linearRampToValueAtTime(v*k,T+.012);a.gain.exponentialRampToValueAtTime(.0001,T+l/m);o.connect(a).connect(AC.destination);o.start(T);o.stop(T+l)}}
const wake=()=>{try{AC??=new AudioContext;AC.resume()}catch{}if(!song.src)song.src='love.mp3';if(!quiet)song.play().catch(()=>{})}
document.addEventListener('visibilitychange',()=>document.hidden?song.pause():AC&&wake())
// ---- the scene: a letter on dark red cloth. The paper lies flat, z points up to the reader
const R=new THREE.WebGLRenderer({canvas:$('sky'),antialias:true,preserveDrawingBuffer:true});R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap
const S=new THREE.Scene,C=new THREE.PerspectiveCamera(30,1,.1,60);S.background=new THREE.Color('#2a060f')
S.add(new THREE.HemisphereLight(0xfff0e2,0x8a3a40,1.5));const sun=new THREE.DirectionalLight(0xffe2bd,3.1);sun.position.set(-4,5,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:20});sun.shadow.radius=5;sun.shadow.bias=-.0006;S.add(sun)
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},tex=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
{const p=new THREE.PlaneGeometry(26,20,190,150),a=p.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),d=Math.max(Math.abs(x)-1.7,Math.abs(y)-2.5,0),f=Math.min(1,d);a.setZ(i,-.06+f*(.16*Math.sin(x*1.1+y*.8+Math.sin(y*1.3))+.10*Math.sin(x*2.3-y*1.7+Math.sin(x*1.9)*1.4)-.05))}p.computeVertexNormals();const m=new THREE.Mesh(p,new THREE.MeshPhysicalMaterial({color:0x8f1830,roughness:.62,sheen:1,sheenColor:new THREE.Color('#ff7f8c'),sheenRoughness:.4}));m.receiveShadow=true;S.add(m)}
const PW=3.8,PH=5.4,BY=.42,W=1140,H=1620,px=W/PW,pc=canvas(W,H),pt=tex(pc),X=x=>(x+PW/2)*px,Y=y=>(PH/2-y)*px
// the same soft fibres every time
const grain=(()=>{const c=canvas(W,H),q=c.getContext('2d');q.fillStyle='#fbeed8';q.fillRect(0,0,W,H);for(let i=0;i<2600;i++){q.strokeStyle=Math.random()<.5?'#e9d3ae30':'#ffffff38';q.lineWidth=1+Math.random()*1.5;const x=Math.random()*W,y=Math.random()*H,a=Math.random()*6;q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+Math.cos(a)*14,y+Math.sin(a)*14,x+Math.cos(a+.5)*30,y+Math.sin(a+.5)*30);q.stroke()}const v=q.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.68);v.addColorStop(0,'#d9a86a00');v.addColorStop(1,'#c98d4f55');q.fillStyle=v;q.fillRect(0,0,W,H);return c})()
{const s=new THREE.Shape,n=60,e=(i,l)=>(Math.sin(i*2.7+l)*.5+Math.sin(i*5.3+l*2))*.010,pts=[];[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a,b,c,d],l)=>{for(let i=0;i<n;i++){const t=i/n;pts.push([mix(a,c,t)*PW/2+(a==c?e(i,l):0),mix(b,d,t)*PH/2+(b==d?e(i,l):0)])}});pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const f=new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}),u=f.attributes.uv,p=f.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/PW+.5,p.getY(i)/PH+.5);const m=new THREE.Mesh(f,[new THREE.MeshStandardMaterial({map:pt,roughness:.9}),new THREE.MeshStandardMaterial({color:0xe8cfa6,roughness:1})]);m.position.z=-.03;m.receiveShadow=m.castShadow=true;S.add(m)}
// rose petals on the cloth
{const pg=new THREE.PlaneGeometry(1,1,22,22);{const a=pg.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)*2,v=a.getY(i)+.5,w=.13+.34*Math.sin(Math.PI*Math.min(1,v*.62+.06)),y=.86*v-.43-(v**6)*(u*u*.16-.05+.09*Math.exp(-u*u*30)),e=u*u;a.setXYZ(i,u*w*(1-.25*v**7),y,.04+.13*e*(.5+v*.5)+.12*v*v*v-.04*Math.sin(v*3)+.012*Math.sin(u*9+v*5)*e)}pg.computeVertexNormals()}[[-2.15,2.2],[2.2,1.75],[2.35,-.4],[-2.3,-.9],[2.3,-3],[-1.75,-2.95],[-2.9,.7],[2.95,2.7],[3.3,-1.7],[-3.6,-2],[-3.4,2.6],[2.05,3]].forEach(([x,y],i)=>{const m=new THREE.Mesh(pg,new THREE.MeshPhysicalMaterial({color:['#e8506a','#d12f4e','#f08a94'][i%3],roughness:.5,sheen:.6,sheenColor:new THREE.Color('#ffd0d0'),side:THREE.DoubleSide}));m.position.set(x,y,.1);m.rotation.set(Math.sin(i*3)*.22,Math.sin(i*7)*.22,i*2.1,'XYZ');m.scale.setScalar(.8+.4*Math.abs(Math.sin(i*5)));m.castShadow=m.receiveShadow=true;S.add(m)})}
// ---- what is written on the letter
let note_='',noteAt=0,signed='XO, my love',dear='Hello, you'
function write(p){const q=pc.getContext('2d');q.drawImage(grain,0,0);q.fillStyle=q.strokeStyle='#4a1520';q.textBaseline='alphabetic';const hand=(t,x,y,s,al,max)=>{q.textAlign=al;do{q.font=s+'px "La Belle Aurore",cursive'}while(q.measureText(t).width>max&&(s-=4)>20);q.fillText(t,x,y)}
 hand(dear,X(-1.5),Y(2.18),108,'left',900)
 q.lineCap='round';q.lineWidth=8;q.globalAlpha=.8;for(const k of[-.5,.5]){q.beginPath();q.moveTo(X(k-.012),Y(BY+1.42));q.bezierCurveTo(X(k+.03),Y(BY+.5),X(k-.03),Y(BY-.5),X(k+.012),Y(BY-1.42));q.stroke();q.beginPath();q.moveTo(X(-1.42),Y(BY+k+.012));q.bezierCurveTo(X(-.5),Y(BY+k-.03),X(.5),Y(BY+k+.03),X(1.42),Y(BY+k-.012));q.stroke()}q.globalAlpha=1
 let left=Math.floor(note_.length*p);const rows=note_.split('|');q.font='78px "La Belle Aurore",cursive';let z=78;while(z>40&&rows.some(t=>q.measureText(t).width>1000)){z-=2;q.font=z+'px "La Belle Aurore",cursive'}
 rows.forEach((t,i)=>{const w=q.measureText(t).width;q.textAlign='left';q.fillText(t.slice(0,Math.max(0,left)),W/2-w/2,Y(-1.80-i*.27));left-=t.length+1})
 hand(signed,X(1.45),Y(-2.44),80,'right',900);pt.needsUpdate=true}
// the last words always come to the one who lost, from the one who loves them anyway
const tellNote=(t,lost)=>{if(lost!=null){const n=g.names[lost];dear=g.mode=='bug'&&lost!=g.me?'Dear Lalla,':'Dear '+(n||'you')+',';signed=g.mode=='bug'&&lost!=g.me?'XO, me':'XO, Lalla Mighran'}note_=t;noteAt=performance.now()}
// ---- the two of them, the originals
const SHE=buildLadybug({female:true}),HE=buildLadybug(),BUG=[SHE,HE],Z0=.15,SC=.2
const REST=[[-1.35,-1.36,.35],[1.35,-1.36,Math.PI-.35]]
BUG.forEach((b,i)=>{b.heart.visible=false;b.group.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});b.group.scale.setScalar(SC);S.add(b.group);b.pos=new V(REST[i][0],REST[i][1],Z0);b.ang=REST[i][2];b.fly=0;b.mood=null;b.moodT=-9e9})
const at=c=>[(c%3)-1,BY+1-(c/3|0)]
const INK=[new THREE.MeshPhysicalMaterial({color:0xb3122f,roughness:.3,clearcoat:.7}),new THREE.MeshPhysicalMaterial({color:0xc98a1e,roughness:.3,metalness:.45,clearcoat:.6})]
const marks=new THREE.Group;S.add(marks)
const curve=(pts,z=.03)=>new THREE.CatmullRomCurve3(pts.map(([x,y])=>new V(x,y,z)))
function strokes(c,s){const[x,y]=at(c),r=.3;if(!s)return[curve([[x-r,y+r],[x-.06,y+.03],[x+r*1.05,y-r]]),curve([[x+r,y+r*1.05],[x+.03,y-.04],[x-r*1.05,y-r*.95]])];const n=26;return[new THREE.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>{const a=Math.PI*.6-i/n*Math.PI*2.06;return new V(x+Math.cos(a)*(.31+i*.0006),y+Math.sin(a)*.32,.03)}))]}
function ribbon(cv,m,w=.05){const G=new THREE.TubeGeometry(cv,64,w,10),e=new THREE.Mesh(G,m);G.scale(1,1,.6);e.castShadow=true;for(const u of[0,1]){const q=new THREE.Mesh(new THREE.SphereGeometry(w,14,10),m);q.position.copy(cv.getPoint(u));q.position.z*=.6;q.scale.z=.6;q.visible=false;e.add(q)}e.userData.n=G.index.count;G.setDrawRange(0,0);marks.add(e);return e}
const grow=(e,k)=>{e.children.forEach((q,i)=>q.visible=i?k>=1:k>0);e.geometry.setDrawRange(0,Math.floor(e.userData.n*Math.min(1,k)/60)*60)}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
let run=0
// one bug flies to a square and draws there with her own feet
function tween(ms,f){const id=run;return new Promise(r=>{const t0=performance.now();jobs.push(n=>{if(id!=run){r(false);return true}const k=Math.min(1,(n-t0)/ms);f(k);if(k==1){r(true);return true}})})}
let jobs=[]
const ease=k=>k*k*(3-2*k)
async function goTo(b,x,y,ang,ms=620){const p=b.pos.clone(),q=new V(x,y,Z0),d=q.clone().sub(p),a0=b.ang,h=Math.atan2(d.y,d.x),turn=(a,c,k)=>a+Math.atan2(Math.sin(c-a),Math.cos(c-a))*k;return tween(calm?200:ms,k=>{const e=ease(k);b.pos.lerpVectors(p,q,e);b.pos.z=Z0+Math.sin(Math.PI*e)*.7;b.fly=Math.sin(Math.PI*k)**.4;b.ang=k<.7?turn(a0,h,ss(k,0,.3)):turn(h,ang,ss(k,.7,1))})}
async function follow(b,cv,ms,e){return tween(calm?200:ms,k=>{const u=ease(k),p=cv.getPointAt(u),t=cv.getTangentAt(u);b.pos.set(p.x,p.y,Z0);b.ang=Math.atan2(t.y,t.x);b.walk=1;b.fly=0;if(e)grow(e,u);if(Math.random()<.4)puff(p,e?.material.color||GOLD)})}
async function draw(c,s,fast){const cs=strokes(c,s),es=cs.map(k=>ribbon(k,INK[s]));if(fast){es.forEach(e=>grow(e,1));return true}const b=BUG[s];for(let i=0;i<cs.length;i++){const p=cs[i].getPointAt(0),t=cs[i].getTangentAt(0);if(!await goTo(b,p.x,p.y,Math.atan2(t.y,t.x),i?260:620))return false;note(s?440:587.3,0,.08);note(s?554.4:740,.16,.07);if(!await follow(b,cs[i],s?820:400,es[i]))return false}navigator.userActivation?.hasBeenActive&&navigator.vibrate?.(14);note(s?659.3:880,0,.09);goTo(b,...REST[s]);return true}
// ---- gold dust and hearts
const N=500,dp=new Float32Array(N*3).fill(-99),dv=new Float32Array(N*3),dc=new Float32Array(N*3),dl=new Float32Array(N),dg=new THREE.BufferGeometry,GOLD=new THREE.Color('#ffc65c');let di=0;for(const[n,a,k]of[['position',dp,3],['c',dc,3],['a',dl,1]])dg.setAttribute(n,new THREE.BufferAttribute(a,k))
const dm=new THREE.ShaderMaterial({uniforms:{px:{value:1}},transparent:true,depthWrite:false,vertexShader:'attribute float a;attribute vec3 c;varying vec3 q;varying float o;uniform float px;void main(){q=c;o=a;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=px*.05*(.3+a)/-v.z;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec3 q;varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(q,smoothstep(1.,.3,d)*min(1.,o*1.6));}'}),dust=new THREE.Points(dg,dm);dust.frustumCulled=false;S.add(dust)
function puff(p,c,v=.5){const j=di++%N;dp[j*3]=p.x+(Math.random()-.5)*.08;dp[j*3+1]=p.y+(Math.random()-.5)*.08;dp[j*3+2]=(p.z||0)+.08;const d=new V().randomDirection().multiplyScalar(v*Math.random());dv[j*3]=d.x;dv[j*3+1]=d.y;dv[j*3+2]=Math.abs(d.z)+.2;(Math.random()<.5?c:GOLD).toArray(dc,j*3);dl[j]=1}
const HT=loveHeartTexture(),hearts=Array.from({length:18},()=>{const h=new THREE.Sprite(new THREE.SpriteMaterial({map:HT,transparent:true,depthWrite:false}));h.visible=false;S.add(h);return h});let hi=0
const love=(p,n)=>{for(let i=0;i<n;i++){const h=hearts[hi++%hearts.length];h.userData={t:-i*.09,x:p.x,y:p.y,a:Math.random()*6.3,s:.2+Math.random()*.25}}}
// ---- the two endings: somebody wins, or nobody loses. Either way they meet
async function finish(w){const id=run;if(w.side<0){await wait(350);if(id!=run)return;focus=new V(0,BY,0);goTo(SHE,-.33,BY,0,800);if(!await goTo(HE,.33,BY,Math.PI,800))return;love(new V(0,BY,.6),10);tune();await dance(new V(0,BY,0));if(id!=run)return;focus=null;return tellNote('Nobody lost.|That is how love should be.')}
 const a=at(w.line[0]),b=at(w.line[2]),d=new V(b[0]-a[0],b[1]-a[1]).normalize().multiplyScalar(.4),cv=curve([[a[0]-d.x,a[1]-d.y],[(a[0]+b[0])/2,(a[1]+b[1])/2],[b[0]+d.x,b[1]+d.y]],.09),B=BUG[w.side],L=BUG[1-w.side],p=cv.getPointAt(0),t=cv.getTangentAt(0),e=ribbon(cv,new THREE.MeshStandardMaterial({color:0xffcf6a,emissive:0xc97a12,emissiveIntensity:.5,roughness:.3,metalness:.4}),.045)
 await wait(300);if(id!=run)return;if(!await goTo(B,p.x,p.y,Math.atan2(t.y,t.x)))return;[587.3,740,880,1174.7].forEach((f,i)=>note(f,i*.14,.08));if(!await follow(B,cv,900,e))return;L.mood='sad';L.moodT=performance.now();await wait(500);if(id!=run)return
 const q=L.pos,s=q.x<0?1:-1;focus=new V(q.x+s*.3,q.y,0);if(!await goTo(B,q.x+s*.62,q.y,s>0?Math.PI:0,900))return;L.ang=s>0?0:Math.PI;L.mood=null;love(new V(q.x+s*.3,q.y,.6),9);tune();B.mood=L.mood='hop';B.moodT=L.moodT=performance.now();await wait(1700);if(id!=run)return;focus=null;tellNote(LOST[round%LOST.length],1-w.side)}
const tune=()=>[587.3,587.3,740,880,1174.7,880,1174.7,1480].forEach((f,i)=>note(f,i*.2,.06,2))
async function dance(o){await tween(calm?300:3800,k=>{const a=ease(k)*Math.PI*4;BUG.forEach((b,i)=>{const t=a+(i?0:Math.PI);b.pos.set(o.x+Math.cos(t)*.36,o.y+Math.sin(t)*.36,Z0+Math.abs(Math.sin(k*30+i))*.12);b.ang=t+Math.PI;b.fly=.5});if(Math.random()<.06)love(new V(o.x,o.y,.6),1)})}
// ---- each frame
let view={k:1},focus=null,tx=0,ty=0,ax=0,ay=0;const near=new V;let nk=0;addEventListener('pointermove',e=>{ax=e.clientX/innerWidth*2-1;ay=1-e.clientY/innerHeight*2});addEventListener('deviceorientation',e=>{if(e.gamma!=null){ax=Math.max(-1,Math.min(1,e.gamma/30));ay=Math.max(-1,Math.min(1,(45-e.beta)/30))}});const cells=[]
function fit(w,h){const wide=w>=900&&w>=h,ui=$('ui').offsetHeight,room=wide?h:h-Math.max(0,ui-40),tilt=.40+ty*.12;tx=mix(tx,calm?0:ax,.05);ty=mix(ty,calm?0:-ay,.05);nk=mix(nk,focus?1:0,.045);if(focus)near.lerp(focus,.12);C.fov=30;C.aspect=w/h;const t=Math.tan(C.fov*Math.PI/360),need=Math.max((PH+.25)/2/t*h/Math.max(room,h*.42),(PW+.25)/2/(t*(wide?w*.56:w)/h))*(wide?1.1:1);view.d=mix(view.d||need,need,.12);const sx=wide?-w*.2:0,sy=wide?0:-(h-room)/2;view.y=mix(view.y??sy,sy,.12);C.setViewOffset(w,h,-sx,-view.y,w,h);{const D=view.d*mix(1,.52,nk),T=tilt+nk*.28,X0=near.x*nk,Y0=near.y*nk;C.position.set(X0+Math.sin(tx*.16)*D,Y0-Math.sin(T)*D,Math.cos(T)*D);C.lookAt(X0,Y0,0)}C.updateProjectionMatrix();C.updateMatrixWorld()
 cells.forEach((b,c)=>{const[x,y]=at(c),p=(a,d)=>{const v=new V(x+a,y+d,0).project(C);return[(v.x+1)/2*w,(1-v.y)/2*h]},l=p(-.48,.48),r=p(.48,-.48);b.style.cssText=`left:${l[0]}px;top:${l[1]}px;width:${r[0]-l[0]}px;height:${r[1]-l[1]}px`})}
let last=0,wrote=-1
function pose(b,i,now,dt){const s=now/1000,m=(now-b.moodT)/1000,g=b.group;g.position.copy(b.pos);let sc=SC;if(!b.fly&&!b.walk)g.position.z+=Math.max(0,Math.sin(s*1.6+i*2))*.012;g.rotation.set(0,0,b.ang);if(b.mood=='sad')g.rotateZ(Math.sin(m*9)*.12*Math.max(0,1-m/1.2));if(b.mood=='hop')g.position.z+=Math.abs(Math.sin(m*9))*.3*Math.max(0,1-m/.9);g.scale.set(sc,sc,sc*(b.mood=='sad'?.86:1));const f=b.fly||0;b.wings.forEach(({hinge,s:q})=>hinge.rotation.x=-q*(.12+f*(.6+Math.sin(now*.06)*.9)));b.legs.forEach(l=>l.rotation.x=Math.sin(now*(b.walk?.03:.004)+l.userData.phase)*(b.walk?.45:.08));b.walk=0;b.fly=f<.02?0:f*Math.exp(-dt*7)}
function frame(now){requestAnimationFrame(frame);const w=innerWidth,h=innerHeight,q=R.getSize(new THREE.Vector2);if(q.x!=w||q.y!=h){R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(w,h,false);view.d=0}const dt=Math.min(.05,(now-last)/1000);last=now
 fit(w,h);jobs=jobs.filter(j=>!j(now));BUG.forEach((b,i)=>pose(b,i,now,dt))
 const p=note_?Math.min(1,(now-noteAt)/1900):1,k=note_+dear+signed+Math.floor(p*note_.length);if(k!==wrote){wrote=k;write(p)}
 for(let i=0;i<N;i++)if(dl[i]>0){dl[i]-=dt*1.1;for(let a=0;a<3;a++)dp[i*3+a]+=dv[i*3+a]*dt;if(dl[i]<=0)dp[i*3+2]=-99}for(const a of['position','a','c'])dg.attributes[a].needsUpdate=true;dm.uniforms.px.value=h*R.getPixelRatio()*1.9
 hearts.forEach(e=>{const d=e.userData;if(d.s==null)return;d.t+=dt*.62;const t=d.t;e.visible=t>0&&t<1;if(e.visible){e.position.set(d.x+Math.cos(d.a)*.75*ss(t,0,1),d.y+t*.9+Math.sin(d.a)*.3*t,.5+t*.8);e.scale.setScalar(d.s*2*ss(t,0,.2));e.material.opacity=1-ss(t,.6,1)}})
 if(talker){const v=talker.pos.clone();v.y+=.42;v.project(C);const e=$('say'),z=e.offsetWidth;e.style.transform=`translate(${Math.min(w-z-10,Math.max(10,(v.x+1)/2*w-z/2))}px,${(1-v.y)/2*h-e.offsetHeight}px)`}
 R.render(S,C)}
// ---- the screens
const show=id=>['home','setup','play','card'].forEach(x=>$(x).hidden=x!=id)
function clear(){run++;focus=null;busy=false;over=null;note_='';marks.traverse(m=>m.geometry?.dispose());marks.clear();BUG.forEach((b,i)=>{b.mood=null;goTo(b,...REST[i])})}
const label=()=>{const b=board(g.moves);cells.forEach((e,c)=>{e.disabled=g.mode!='demo'&&(busy||!!over||b[c]>=0||!mine());e.setAttribute('aria-label',['Top','Middle','Bottom'][c/3|0]+' '+['left','middle','right'][c%3]+': '+(b[c]<0?'empty':b[c]?'hug':'kiss'))})}
const mine=()=>g.mode=='two'||side(g.moves.length)==g.me
const say=(a,b='')=>{$('status').textContent=a;$('sub').textContent=b}
const owes=()=>'The loser owes '+STAKES[g.stake]+'.'
function turn(){$('end').hidden=true;$('send').hidden=true;const s=side(g.moves.length),what=s?'a hug':'a kiss';if(g.mode=='link'){const o=g.names[1-g.me]||'them';if(mine())say(g.moves.length?(g.names[1-g.me]||'Someone')+' sent you '+(s?'a kiss':'a hug')+'. Your turn.':'Your turn. Tap a square to leave a kiss.',owes());else{say('Now send it to '+o+'.','They answer, and send it back to you.');$('share').textContent='Send your '+(s?'kiss':'hug')+' to '+o;$('send').hidden=false}}
 else if(g.mode=='bug')say(mine()?'Your turn. Leave '+what+'.':'Lalla Mighran is thinking.');else say(name(s)+', leave '+what+'.',owes());label()}
async function move(c){if(busy||over||board(g.moves)[c]>=0)return;const id=run+0;busy=true;const s=side(g.moves.length);g.moves.push(c);if(g.mode=='link')mem('xo-'+g.id,g.me+g.moves.join(''));label();const ok=await draw(c,s);if(!ok||id!=run)return;busy=false;after()}
function after(){const w=winner(g.moves);if(w)return end(w);if(g.mode=='demo')return;turn();if(g.mode=='bug'&&!mine()){busy=true;label();const id=run;setTimeout(()=>{if(id!=run)return;busy=false;move(think())},900)}}
function end(w){over=w;round=g.moves.reduce((a,b,i)=>a+b*(i+1),0);label();finish(w);tally('finish');const lost=1-w.side;$('send').hidden=true;$('end').hidden=false;$('find').hidden=false;
 if(w.side<0)say('Nobody lost.',g.mode=='bug'?'You and Lalla Mighran think alike.':'Then you both owe '+STAKES[g.stake]+'.')
 else if(g.mode=='two')say(name(w.side)+' wins.',name(lost)+' owes '+STAKES[g.stake]+', and there is a note on the letter.')
 else if(w.side==g.me)say('You won.',g.mode=='bug'?'She is happy for you. Read what she wrote.':(g.names[lost]||'They')+' owes you '+STAKES[g.stake]+'. Send the letter, there is a note in it.')
 else say('It’s all right. Read the letter.',g.mode=='link'?'You owe '+(g.names[w.side]||'them')+' '+STAKES[g.stake]+'. Your love is still waiting.':'Your love is still waiting for you.')
 if(g.mode=='link'&&side(g.moves.length-1)==g.me){$('share').textContent='Send the letter to '+(g.names[1-g.me]||'them');$('send').hidden=false;$('find').hidden=true}
 $('find').textContent=w.side<0||(g.mode!='two'&&w.side==g.me)?'Let her find where love is waiting':'Find who is waiting for me'}
function begin(o){g={id:Math.random().toString(36).slice(2,8).padEnd(5,'x'),moves:[],names:['',''],stake:0,me:0,...o};clear();dear=g.mode=='bug'?'Dear you,':g.names[1]?'Dear '+g.names[1]+',':'Hello, you';signed='XO, '+(g.mode=='bug'?'Lalla Mighran':g.names[0]||'me');show('play');tally('start');after()}
// the front page plays by itself
async function demo(){clear();const id=run;g={mode:'demo',moves:[],names:['',''],stake:0,me:0};dear='Hello, you';signed='XO, my love';label();await wait(900);for(const c of[4,0,2,6,3,5,1,7,8]){if(id!=run)return;g.moves.push(c);if(!await draw(c,side(g.moves.length-1)))return;await wait(250)}if(id!=run)return;await finish({side:-1});await wait(3500);if(id==run)demo()}
function open_(o){const m=mem('xo-'+o.id),me=m?+m[0]:side(o.moves.length);const old=m&&m.length-1>o.moves.length?[...m.slice(1)].map(Number):null;g={...o,me};if(old)g.moves=old;clear();dear='Dear '+(g.names[1]||'you')+',';signed='XO, '+(g.names[0]||'me');mem('xo-'+g.id,me+g.moves.join(''));show('play');busy=true;label();const id=run,l=g.moves.length-1;g.moves.slice(0,l).forEach((c,i)=>draw(c,side(i),true));say(side(l)==me?'Welcome back.':(g.names[1-me]||'Someone')+' sent you '+(side(l)?'a hug':'a kiss')+'.',owes());$('send').hidden=$('end').hidden=true;tally('open');setTimeout(async()=>{if(id!=run||!await draw(g.moves[l],side(l)))return;busy=false;after()},900)}
let setMode='link';const setup=m=>{setMode=m;$('na').placeholder=m=='two'?'Kiss: name':'Your name';$('nb').placeholder=m=='two'?'Hug: name':'Their name';$('start').textContent=m=='two'?'Start':'Write the letter';show('setup')}
STAKES.forEach((t,i)=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',i==0);b.onclick=()=>{[...$('stakes').children].forEach(x=>x.setAttribute('aria-pressed',x==b));$('stakes').dataset.v=i};$('stakes').append(b)})
for(let c=0;c<9;c++){const b=document.createElement('button');b.onclick=()=>{wake();if(g.mode=='demo'){if($('home').hidden)return;bugRound=1;begin({mode:'bug',me:0});move(c)}else if(mine())move(c)};$('grid').append(b);cells.push(b)}
let bugRound=0,sayT,talker=null,pat=0;const PAT=[['That tickles!','No peeking at my next move.','I love love letters.','Write it like you mean it.'],['She draws the best kisses.','One hug, coming up.','I only came for her.','Is she looking at me?']];
// tap a ladybug and it answers
$('sky').onclick=e=>{const hit=BUG.map(b=>{const v=b.pos.clone().project(C);return Math.hypot((v.x+1)/2*innerWidth-e.clientX,(1-v.y)/2*innerHeight-e.clientY)}),i=hit[0]<hit[1]?0:1;if(hit[i]>58)return;wake();const b=BUG[i];b.mood='hop';b.moodT=performance.now();love(b.pos,3);note(i?587.3:880,0,.08,1);note(i?740:1174.7,.1,.06,1.2);talker=b;$('say').textContent=PAT[i][pat++%4];$('say').classList.add('on');clearTimeout(sayT);sayT=setTimeout(()=>$('say').classList.remove('on'),2200)};
const bug=()=>begin({mode:'bug',me:bugRound++%2})
$('toFriend').onclick=()=>{wake();setup('link')};$('toTwo').onclick=()=>{wake();setup('two')};$('toBug').onclick=()=>{wake();bug()};$('back').onclick=()=>show('home')
$('start').onclick=()=>{const n=['na','nb'].map(i=>$(i).value.trim());mem('xoName',n[0]);begin({mode:setMode,names:n,stake:+($('stakes').dataset.v||0)})}
// a rematch: whoever answered last time writes the new letter
$('again').onclick=()=>{if(g.mode=='bug')return bug();if(g.mode=='two')return begin({mode:'two',names:[g.names[1],g.names[0]],stake:g.stake});const n=g.me?[g.names[1],g.names[0]]:g.names;history.replaceState?.(null,'',location.pathname);begin({mode:'link',names:[...n],stake:g.stake})}
$('na').value=mem('xoName')||''
$('mute').onclick=()=>{quiet=!quiet;$('mute').setAttribute('aria-pressed',quiet);quiet?song.pause():wake()}
// ---- sending
const words=()=>{const l=side(g.moves.length-1),to=g.names[1-g.me];if(over)return(to?to+', our':'Our')+' letter is finished. '+(over.side<0?'Nobody lost.':'I won, but there is a note in it for you.')+' 🐞';return(to?to+', I':'I')+' sent you '+(l?'a hug':'a kiss')+' 🐞 It is your move. '+owes()}
const tell=(id,t)=>{const o=$(id).textContent;$(id).textContent=t;setTimeout(()=>$(id).textContent=o,2400)}
const copy=async()=>{tally('share');try{await navigator.clipboard.writeText(words()+' '+link());tell('copy','Copied. Paste it')}catch{tell('copy','Copying is blocked')}}
$('share').onclick=async()=>{if(navigator.share)try{tally('share');await navigator.share({text:words(),url:link()});return}catch(e){if(e.name=='AbortError')return}copy()}
$('copy').onclick=copy;$('wa').onclick=()=>{tally('share');$('wa').href='https://wa.me/?text='+encodeURIComponent(words()+' '+link())}
let file=null;const snap=(w=1080,h=1350)=>{const pr=R.getPixelRatio();R.setPixelRatio(1);R.setSize(w,h,false);C.aspect=w/h;C.clearViewOffset();const d=(PH+.95)/2/Math.tan(Math.PI/12);C.position.set(0,-.16-Math.sin(.24)*d,Math.cos(.24)*d);C.lookAt(0,-.16,0);C.updateProjectionMatrix();R.render(S,C);const c=canvas(w,h),q=c.getContext('2d');q.drawImage(R.domElement,0,0);q.textAlign='center';q.fillStyle='#fff4e2';q.shadowColor='#2a060f';q.shadowBlur=18;q.font='500 32px Jost,sans-serif';q.fillText('XO, my love. A little game by Pufleg',w/2,h-22);R.setPixelRatio(pr);R.setSize(innerWidth,innerHeight,false);return c}
$('pic').onclick=()=>{const c=snap();$('img').src=c.toDataURL('image/jpeg',.9);c.toBlob(b=>file=new File([b],'our-letter.jpg',{type:'image/jpeg'}),'image/jpeg',.92);show('card');tally('share')}
$('closepic').onclick=()=>show('play');$('sendpic').onclick=async()=>{if(file&&navigator.canShare?.({files:[file]}))try{await navigator.share({files:[file],text:'X is a kiss, O is a hug. Play it with someone you like: '+HOME_URL});return}catch(e){if(e.name=='AbortError')return}tell('sendpic','Press and hold the picture to save it')}
// anonymous counts (start, finish, share, open). COUNT is empty, so nothing is sent until an address is set here.
const COUNT='';function tally(what){if(COUNT)try{navigator.sendBeacon(COUNT+'xo-'+what)}catch{}}
const boot=()=>{const o=read(location.hash);o?open_(o):demo()};addEventListener('hashchange',boot)
window.__g={spot:i=>{const v=BUG[i].pos.clone().project(C);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},get g(){return g},get over(){return over},get busy(){return busy},snap,link,begin,read}
requestAnimationFrame(frame);Promise.race([Promise.all([document.fonts.load('40px "La Belle Aurore"'),document.fonts.load('32px Jost')]),wait(2500)]).finally(()=>{wrote=-1;boot()})
document.fonts.ready.then(()=>wrote=-1)
