import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';

import {makeBike} from './bike.js';
import {U,HAZE,environment,makeSky,makeCity,makeFloor,makeArena,trailMaterials} from './city.js';

const HALF=60, N=HALF*2+1;            // grid cells -HALF..HALF
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]]; // N E S W (x,z)
const COLORS=[0x39ff88,0xff2bd6,0xffd23f,0x8a6bff];
const NAMES=['あなた','マゼンタ','イエロー','パープル'];
const STARTS=[[0,40,0],[0,-40,2],[-40,0,1],[40,0,3]];
const $=id=>document.getElementById(id);

const renderer=new THREE.WebGLRenderer({powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();
scene.background=HAZE;scene.fog=new THREE.FogExp2(HAZE,.0052);
scene.environment=environment(renderer);scene.environmentIntensity=.85;
const camera=new THREE.PerspectiveCamera(64,1,0.1,1800);
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.42,.55,.85);
composer.addPass(bloom);composer.addPass(new OutputPass());
const moon=new THREE.DirectionalLight(0xa9c4ff,1.5);moon.position.set(-4,6,-7);scene.add(moon);
const fill=new THREE.DirectionalLight(0xffb48a,.7);fill.position.set(6,4,8);scene.add(fill);
makeSky(scene);const cityTick=makeCity(scene),floor=makeFloor(scene,HALF);makeArena(scene,HALF);
const box=new THREE.BoxGeometry(1,1,1);

// ---- 画質（自動は処理が重いと段階的に下げる） ----
let quality=2,slow=0,frames=0;
function resize(){
  const r=Math.min(devicePixelRatio,[.8,1,1.5][quality]);
  renderer.setPixelRatio(r);composer.setPixelRatio(r);renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
function setQuality(q){quality=q;floor.setQuality(q);slow=frames=0;resize();}
function watchSpeed(ms){
  if($('quality').value!=='auto'||quality===0||ms>400)return;
  frames++;slow+=ms;
  if(frames>=90){if(slow/frames>25)setQuality(quality-1);else slow=frames=0;}
}
$('quality').addEventListener('change',()=>setQuality($('quality').value==='auto'?2:+$('quality').value));
addEventListener('resize',resize);setQuality(2);

let occ, bikes=[], state='title', acc=0, round=0, wins=0, losses=0, camDir=new THREE.Vector3(0,0,-1), camMode=0, count=0, sparks=[];
const idx=(x,z)=>(z+HALF)*N+(x+HALF);
const free=(x,z)=>Math.abs(x)<=HALF&&Math.abs(z)<=HALF&&!occ[idx(x,z)];
const world=new THREE.Group();scene.add(world);

function newSegment(b){
  const wall=new THREE.Mesh(box,b.wallMat), edge=new THREE.Mesh(box,b.edgeMat);
  world.add(wall,edge);b.seg={x:b.x,z:b.z,wall,edge};b.parts.push(wall,edge);
}
function stretch(b,px,pz){
  const s=b.seg,dx=px-s.x,dz=pz-s.z,lx=Math.abs(dx)+.1,lz=Math.abs(dz)+.1;
  s.wall.position.set(s.x+dx/2,.55,s.z+dz/2);s.wall.scale.set(lx,1,lz);
  s.wall.visible=s.edge.visible=lx+lz>.3;s.edge.position.set(s.x+dx/2,1.08,s.z+dz/2);s.edge.scale.set(lx+.01,.045,lz+.01);
}
const models=COLORS.map(makeBike),trails=COLORS.map(trailMaterials);
function reset(){
  world.clear();sparks=[];occ=new Uint8Array(N*N);acc=0;
  const enemies=+$('enemies').value;
  bikes=STARTS.slice(0,1+enemies).map(([x,z,d],i)=>{
    const b={id:i,x,z,d,alive:true,wait:0,queue:[],parts:[],mesh:models[i],
      yaw:-d*Math.PI/2};
    [b.wallMat,b.edgeMat]=trails[i];
    occ[idx(x,z)]=i+1;world.add(b.mesh);newSegment(b);stretch(b,x,z);place(b,0);return b;
  });
  camDir.set(0,0,-1);snap=true;
}
function place(b,f){
  const [dx,dz]=DIRS[b.d],px=b.x+dx*f,pz=b.z+dz*f;
  b.px=px;b.pz=pz;b.mesh.position.set(px,0,pz);
  return [px,pz];
}

// ---- CPU ----
function space(x,z,limit){ // flood fill size
  if(!free(x,z))return 0;
  const seen=new Set([idx(x,z)]),st=[[x,z]];
  while(st.length&&seen.size<limit){
    const [cx,cz]=st.pop();
    for(const [dx,dz] of DIRS){const nx=cx+dx,nz=cz+dz,k=idx(nx,nz);if(free(nx,nz)&&!seen.has(k)){seen.add(k);st.push([nx,nz]);}}
  }
  return seen.size;
}
function think(b){
  const lv=+$('level').value, me=bikes[0];
  if(lv===0&&Math.random()<.93){const [fx,fz]=DIRS[b.d];if(free(b.x+fx,b.z+fz))return;}  // 反応が鈍い
  let best=null,bs=-1e9;
  for(const turn of [0,1,3]){
    const d=(b.d+turn)%4,[dx,dz]=DIRS[d],nx=b.x+dx,nz=b.z+dz;
    if(!free(nx,nz))continue;
    let run=0;while(run<25&&free(b.x+dx*(run+1),b.z+dz*(run+1)))run++;
    let s=space(nx,nz,[15,400,1500][lv])*10+run*[1,.6,.4][lv]+(turn===0?[14,8,5][lv]:0)+Math.random()*[30,8,2][lv];
    if(lv>0&&me.alive){ // cut in front of the player
      const [mx,mz]=DIRS[me.d],tx=me.x+mx*10,tz=me.z+mz*10;
      s-=(Math.abs(tx-nx)+Math.abs(tz-nz))*(lv===2?.5:.2);
    }
    if(lv>0&&bikes.some(o=>o!==b&&o.alive&&Math.abs(o.x-nx)+Math.abs(o.z-nz)===1))s-=5000;
    if(s>bs){bs=s;best=d;}
  }
  if(best!==null)b.d=best;
}

function crash(b){
  b.alive=false;world.remove(b.mesh);
  for(let i=0;i<60;i++){
    const m=new THREE.Mesh(box,b.edgeMat);m.scale.setScalar(.1+Math.random()*.25);m.position.set(b.px,.8,b.pz);
    world.add(m);sparks.push({m,v:new THREE.Vector3(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(22),t:1.4});
  }
  b.parts.forEach(p=>world.remove(p));
  // remove the loser's walls from the grid
  for(let i=0;i<occ.length;i++)if(occ[i]===b.id+1)occ[i]=0;
  boom();
}
function step(){
  const alive=bikes.filter(b=>b.alive);
  for(const b of alive){
    const old=b.d;
    if(b.id===0&&!window.autoPlay){ if(b.queue.length)b.d=(b.d+b.queue.shift())%4; }
    else think(b);
    if(b.d!==old){stretch(b,b.x,b.z);newSegment(b);}
  }
  const me=bikes[0],lv=+$('level').value;
  if(me.alive){
    const [dx,dz]=DIRS[me.d];
    if(!free(me.x+dx,me.z+dz)&&me.wait<[5,3,0][lv]){me.wait++;alive.splice(alive.indexOf(me),1);}
    else me.wait=0;
  }
  const next=alive.map(b=>[b.x+DIRS[b.d][0],b.z+DIRS[b.d][1]]);
  const dead=alive.filter((b,i)=>!free(...next[i])||next.some((n,j)=>j!==i&&n[0]===next[i][0]&&n[1]===next[i][1]));
  alive.forEach((b,i)=>{if(!dead.includes(b)){[b.x,b.z]=next[i];occ[idx(b.x,b.z)]=b.id+1;}});
  dead.forEach(crash);
  const rest=bikes.filter(b=>b.alive);
  if(!bikes[0].alive||rest.length===1){
    const won=bikes[0].alive;
    if(won)wins++;else if(rest.length)losses++;
    state='over';overAt=performance.now();
    show(won?'勝利':rest.length?'敗北':'引き分け','Enter またはスタートで次のラウンド');
  }
}

// ---- sound ----
let ac,hum,humGain,muted=false;
function audio(){
  if(ac){ac.resume();return;}
  ac=new AudioContext();hum=ac.createOscillator();humGain=ac.createGain();
  const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=500;
  hum.type='sawtooth';hum.frequency.value=70;humGain.gain.value=0;hum.connect(f).connect(humGain).connect(ac.destination);hum.start();
}
function beep(freq,dur,type='square',vol=.08){
  if(!ac||muted)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(vol,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);
  o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+dur);
}
const boom=()=>{beep(90,.6,'sawtooth',.25);beep(45,.8,'square',.2);};

// ---- UI ----
let overAt=0,snap=true,paused=false;
function show(t,s){$('title').textContent=t;$('sub').textContent=s;$('menu').className='over';$('menu').style.display='flex';}
function start(){
  if(state==='count'||state==='play'||performance.now()-overAt<700)return;
  audio();reset();round++;state='count';count=3;paused=false;$('menu').style.display='none';beep(440,.15);
}
function turn(t){ if((state==='play'||state==='count')&&!paused&&bikes[0].queue.length<2){bikes[0].queue.push(t);beep(t===1?660:550,.05);} }
addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='ArrowLeft'||e.code==='KeyA')turn(3);
  else if(e.code==='ArrowRight'||e.code==='KeyD')turn(1);
  else if(e.code==='Enter')start();
  else if(e.code==='KeyC')camMode=(camMode+1)%3;
  else if(e.code==='KeyM')muted=!muted;
  else if(e.code==='KeyP'&&state==='play')paused=!paused;
});
renderer.domElement.addEventListener('pointerdown',e=>turn(e.clientX<innerWidth/2?3:1));
$('go').onclick=()=>{$('go').blur();start();};
document.querySelectorAll('select').forEach(s=>s.onchange=()=>{s.blur();if(state!=='play'&&state!=='count'){reset();}});

// ---- radar ----
const radar=$('radar'),rc=radar.getContext('2d');
function drawRadar(){
  const s=radar.width/N;rc.clearRect(0,0,radar.width,radar.width);
  for(let i=0;i<occ.length;i++)if(occ[i]){rc.fillStyle='#'+COLORS[occ[i]-1].toString(16).padStart(6,'0');rc.fillRect((i%N)*s,Math.floor(i/N)*s,s+.5,s+.5);}
  for(const b of bikes)if(b.alive){rc.fillStyle='#fff';rc.fillRect((b.x+HALF)*s-2,(b.z+HALF)*s-2,5,5);}
}

let last=performance.now();
function frame(now){
  watchSpeed(now-last);const dt=Math.min((now-last)/1000,.1);last=now;
  if(state==='count'){
    const before=Math.ceil(count);count-=dt*1.4;
    if(count<=0){state='play';beep(880,.3);$('count').textContent='';}
    else{$('count').textContent=Math.ceil(count);if(Math.ceil(count)!==before)beep(440,.15);}
  }
  if(state==='play'&&!paused){
    const speed=+$('speed').value;
    acc+=dt*speed;
    while(acc>=1&&state==='play'){acc-=1;step();}
    for(const b of bikes)if(b.alive){
      const [dx,dz]=DIRS[b.d];
      const [px,pz]=place(b,free(b.x+dx,b.z+dz)?Math.min(acc,1):0);
      const off=Math.min(1.45,Math.abs(px-b.seg.x)+Math.abs(pz-b.seg.z));stretch(b,px-dx*off,pz-dz*off);
      b.mesh.userData.wheels.forEach(w=>w.rotation.z-=dt*speed/.58);
    }
  }
  if(humGain){humGain.gain.value=(state==='play'&&!paused&&!muted)?.04:0;}
  for(const p of sparks){p.t-=dt;p.v.y-=30*dt;p.m.position.addScaledVector(p.v,dt);if(p.m.position.y<.1){p.m.position.y=.1;p.v.y*=-.4;}if(p.t<=0)world.remove(p.m);}
  sparks=sparks.filter(p=>p.t>0);

  // 旋回時に車体を傾ける
  for(const b of bikes){
    let e=-b.d*Math.PI/2-b.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));if(snap)e=0,b.yaw=-b.d*Math.PI/2;
    if(!paused)b.yaw+=e*(1-Math.exp(-dt*13));
    b.mesh.rotation.y=b.yaw;b.mesh.rotation.z=THREE.MathUtils.clamp(e*.6,-.75,.75);
  }
  U.time.value=now/1000%10000;cityTick(U.time.value);
  for(let i=0;i<4;i++){const b=bikes[i],v=U.bikes.value[i];if(b&&b.alive){v.set(b.px,b.pz,0,1);U.dirs.value[i].set(-Math.sin(b.yaw),-Math.cos(b.yaw));U.cols.value[i].set(COLORS[i]);}else v.w=0;}

  const me=bikes[0],[dx,dz]=DIRS[me.d],k=snap?1:1-Math.exp(-dt*7);
  camDir.lerp(new THREE.Vector3(dx,0,dz),k);if(camDir.lengthSq()<.01)camDir.set(dz,0,-dx);camDir.normalize();
  const p=new THREE.Vector3(me.px,0,me.pz),right=new THREE.Vector3(-camDir.z,0,camDir.x);
  U.focus.value.copy(p);
  const top=camMode===2&&state!=='title';U.fogK.value=scene.fog.density=top?.0015:.0052;
  $('score').hidden=$('radar').hidden=state==='title';
  if(state==='title'){ // タイトルではバイクの周りを回る
    const a=now/1000*.22+.6,wide=innerWidth>820;
    camera.position.set(p.x+Math.sin(a)*5.4,1.35+.45*Math.sin(a*.7),p.z-Math.cos(a)*5.4);
    const side=new THREE.Vector3(Math.cos(a),0,Math.sin(a)).multiplyScalar(wide?1.5:0);
    camera.lookAt(p.x+side.x,wide?1.15:.3,p.z+side.z);
  }else if(top){camera.position.set(0,135,45);camera.lookAt(0,0,0);}
  else{
    const [back,up,off,ahead]=camMode===0?[6.1,2.75,1.35,6]:[15,12,0,7];
    camera.position.copy(p).addScaledVector(camDir,-back).addScaledVector(right,off).setY(up);
    camera.lookAt(p.clone().addScaledVector(camDir,ahead).addScaledVector(right,off*.25).setY(1.15));
  }
  snap=false;
  $('score').textContent=`勝ち ${wins}　負け ${losses}　残り ${bikes.filter(b=>b.alive&&b.id).length}台`;
  drawRadar();composer.render();
  requestAnimationFrame(frame);
}
reset();requestAnimationFrame(frame);
window.game=()=>({state,wins,losses,alive:bikes.map(b=>b.alive),pos:bikes.map(b=>[b.x,b.z,b.d])});
