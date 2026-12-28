// バイクとライダーの造形。設計単位はメートル、x=前方 y=上 z=右
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// 断面 [x, 中心y, 半高, 半幅, 角の丸み] をなめらかにつないだ曲面
function loft(secs,{rows=36,seg=32,z=0}={}){
  const cr=(a,b,c,d,t)=>.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  const at=u=>{const f=Math.min(u*(secs.length-1),secs.length-1.0001),i=Math.floor(f),t=f-i,g=k=>secs[Math.max(0,Math.min(secs.length-1,k))];
    return [0,1,2,3,4].map(k=>{const q=j=>g(j)[k]??2.4;const v=cr(q(i-1),q(i),q(i+1),q(i+2),t);return k===2||k===3?Math.max(v,.004):v;});};
  const point=(u,a,out=0)=>{const [x,y,h,w,n]=at(u),c=Math.cos(a),s=Math.sin(a),p=2/n;
    return V(x,y+(h+out)*Math.sign(s)*Math.abs(s)**p,z+(w+out)*Math.sign(c)*Math.abs(c)**p);};
  const pos=[],ix=[];
  for(let r=0;r<=rows;r++)for(let s=0;s<seg;s++)pos.push(...point(r/rows,s/seg*Math.PI*2));
  for(let r=0;r<rows;r++)for(let s=0;s<seg;s++){const a=r*seg+s,b=r*seg+(s+1)%seg,c=a+seg,d=b+seg;ix.push(a,b,c,b,d,c);}
  for(const r of [0,rows]){const c=pos.length/3,p=at(r/rows);pos.push(p[0],p[1],z);
    for(let s=0;s<seg;s++){const a=r*seg+s,b=r*seg+(s+1)%seg;r?ix.push(a,b,c):ix.push(b,a,c);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);
  // 前→後ろの並びなら面が裏返るので補正
  if(secs[0][0]<secs[secs.length-1][0]){const q=g.index.array;for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+1];q[i+1]=t;}}
  g.computeVertexNormals();g.point=point;return g;
}
const strip=(pts,r=.008)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),36,r,6);
function rod(a,b,r1,r2=r1,seg=14){
  const g=new THREE.CylinderGeometry(r2,r1,a.distanceTo(b),seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()));
  const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z);
}
const ball=(p,sx,sy=sx,sz=sx)=>new THREE.SphereGeometry(1,24,18).scale(sx,sy,sz).translate(p.x,p.y,p.z);
const slab=(x,y,z,l,h,w,tilt=0)=>new THREE.BoxGeometry(l,h,w).rotateZ(tilt).translate(x,y,z);
const both=f=>[f(1),f(-1)];
const merge=list=>mergeGeometries(list.flat(9).map(g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q;}));

function wheel(R,w,discs){
  const prof=[];for(let i=0;i<=18;i++){const t=(i/18*2-1)*Math.PI/2;prof.push(new THREE.Vector2(R-.085*(1-Math.cos(t)),w/2*Math.sin(t)));}
  prof.unshift(new THREE.Vector2(R-.11,-w/2*.8));prof.push(new THREE.Vector2(R-.11,w/2*.8));
  const tire=new THREE.LatheGeometry(prof,56).rotateX(Math.PI/2);
  const rr=R-.105,rim=[],metal=[];
  rim.push(new THREE.CylinderGeometry(rr,rr,w*.8,48,1,true).rotateX(Math.PI/2),both(s=>new THREE.TorusGeometry(rr,.012,8,48).translate(0,0,s*w*.4)));
  rim.push(new THREE.CylinderGeometry(.045,.045,w*.9,20).rotateX(Math.PI/2));
  for(let i=0;i<5;i++)for(const o of [-.13,.13]){const a=i/5*Math.PI*2;rim.push(rod(V(Math.cos(a)*.03,Math.sin(a)*.03,0),V(Math.cos(a+o)*rr,Math.sin(a+o)*rr,0),.016,.01,8));}
  for(const s of discs)metal.push(new THREE.RingGeometry(.09,.155,40).translate(0,0,s*w*.52),new THREE.RingGeometry(.09,.155,40).rotateY(Math.PI).translate(0,0,s*w*.52),
    new THREE.CylinderGeometry(.155,.155,.006,40,1,true).rotateX(Math.PI/2).translate(0,0,s*w*.52));
  const glow=both(s=>new THREE.TorusGeometry(rr+.012,.0055,6,64).translate(0,0,s*(w*.4+.008)));
  return {tire:merge([tire]),rim:merge(rim),metal:merge(metal),glow:merge(glow)};
}

let G;
function build(){
  const cowl=loft([[.98,.78,.02,.03],[.9,.80,.08,.11],[.74,.83,.15,.18],[.55,.82,.2,.215],[.34,.77,.22,.215],[.14,.72,.17,.18],[.02,.70,.08,.12]]);
  const belly=loft([[.52,.50,.05,.07],[.42,.48,.16,.17],[.2,.43,.21,.205],[-.05,.37,.18,.195],[-.28,.31,.1,.15],[-.44,.28,.03,.07]]);
  const tank=loft([[.36,.90,.05,.08],[.25,.94,.12,.16],[.08,.95,.135,.185],[-.1,.90,.12,.15],[-.24,.84,.07,.09]]);
  const tail=loft([[-.28,.80,.04,.10],[-.45,.85,.075,.135],[-.65,.92,.075,.12],[-.85,1.0,.05,.08],[-1.02,1.055,.012,.035]]);
  const fender=new THREE.TorusGeometry(.365,.075,10,30,1.9).scale(1,1,1.05).rotateZ(.75).translate(.72,.33,0);
  const paint=merge([cowl,belly,tank,tail,fender,
    // ライダーのヘルメットと肩
    ball(V(.36,1.43,0),.155,.14,.125),both(s=>ball(V(.10,1.265,s*.205),.085,.06,.07))]);

  const engine=loft([[.3,.52,.18,.15,6],[-.22,.48,.18,.15,6]],{rows:2});
  const fins=[];for(let i=0;i<6;i++)fins.push(slab(.02,.36+i*.045,0,.4,.014,.36,.12));
  const seat=loft([[-.16,.86,.03,.09],[-.3,.885,.035,.12],[-.46,.925,.025,.1]],{rows:12});
  const carbon=merge([engine,seat,
    both(s=>[rod(V(-.90,.688,s*.2),V(-.934,.7024,s*.2),.05),rod(V(-.2,.42,s*.13),V(-.72,.335,s*.13),.045,.03),slab(-.46,.42,s*.13,.5,.05,.03,.16),
      slab(.3,1.02,s*.27,.12,.02,.03,-.2),   // グリップ
      rod(V(.62,.95,s*.15),V(.52,1.1,s*.30),.008),ball(V(.52,1.12,s*.33),.03,.03,.06)]), // ミラー
    rod(V(.42,1.0,-.28),V(.42,1.0,.28),.014),
    slab(-.84,.72,0,.02,.2,.15,-.5),slab(.93,.68,0,.16,.012,.26,.12)]);
  const pipe=s=>[rod(V(-.25,.40,s*.17),V(-.5,.52,s*.19),.026,.03),rod(V(-.5,.52,s*.19),V(-.93,.70,s*.2),.05,.062,24)];
  const metal=merge([both(pipe),fins,
    both(s=>[rod(V(.72,.33,s*.1),V(.62,.6,s*.1),.028),rod(V(.62,.6,s*.1),V(.48,.98,s*.1),.021),slab(.6,.33,s*.095,.06,.1,.035,.2)]),
    rod(V(-.72,.335,-.17),V(-.72,.335,.17),.022),rod(V(.72,.33,-.13),V(.72,.33,.13),.018),
    rod(V(-.3,.72,0),V(-.42,.42,0),.035)]);

  const torso=loft([[-.5,.97,.08,.12],[-.38,1.03,.13,.165],[-.18,1.13,.135,.175],[.02,1.22,.13,.2],[.16,1.27,.1,.17],[.25,1.32,.05,.08]]);
  const limb=(a,b,c,r1,r2,r3)=>[rod(a,b,r1,r2,18),rod(b,c,r2,r3,18),ball(a,r1),ball(b,r2*1.04),ball(c,r3)];
  const suit=merge([torso,rod(V(.22,1.28,0),V(.33,1.38,0),.065),
    both(s=>[limb(V(.1,1.24,s*.2),V(.2,1.0,s*.3),V(.36,1.02,s*.27),.068,.052,.04),
      limb(V(-.36,.97,s*.11),V(.06,.76,s*.245),V(-.3,.44,s*.215),.1,.075,.05)])]);
  const boots=merge([both(s=>[ball(V(.3,1.03,s*.27),.06,.045,.045),
    loft([[-.36,.42,.07,.05],[-.27,.38,.07,.055],[-.14,.355,.035,.05],[-.08,.345,.015,.03]],{rows:12,seg:18,z:s*.215}),
    loft([[.16,.77,.05,.03],[.1,.76,.085,.05],[.0,.72,.05,.03]],{rows:12,seg:18,z:s*.285})]),
    loft([[.2,1.24,.02,.07],[.05,1.33,.06,.1],[-.1,1.28,.05,.08],[-.2,1.2,.02,.03]],{rows:16})]);
  const visor=new THREE.SphereGeometry(1,28,14,-.95+Math.PI,1.9,1.05,.72).scale(.162,.146,.132).translate(.36,1.43,0);
  const screen=loft([[.84,.92,.02,.06],[.68,1.0,.07,.135],[.52,1.08,.07,.14],[.44,1.12,.05,.12]],{rows:16});

  const line=(g,a,b,ang0,ang1,r)=>both(s=>{const p=[];for(let i=0;i<=14;i++){const t=i/14,q=g.point(a+(b-a)*t,ang0+(ang1-ang0)*t,.004);q.z*=s;p.push(q);}return strip(p,r);});
  const glow=merge([line(cowl,.2,.92,.35,-.75,.009),line(belly,.16,.86,-.25,.3,.009),line(tail,.2,.92,.25,.1,.007),
    both(s=>new THREE.TorusGeometry(.052,.007,8,28).rotateY(Math.PI/2).rotateZ(-.4).translate(-.935,.703,s*.2)),
    strip([V(.24,1.518,0),V(.30,1.559,0),V(.37,1.570,0),V(.43,1.555,0)],.005)]);
  const white=merge([both(s=>slab(.885,.805,s*.085,.07,.018,.075,-.35)),both(s=>slab(.93,.765,s*.045,.03,.012,.05,-.35))]);
  const red=merge([slab(-1.0,1.03,0,.025,.022,.12,-.3),both(s=>slab(-.93,.995,s*.065,.12,.012,.012,-.42))]);
  G={paint,carbon,metal,suit,boots,visor,screen,glow,white,red,front:wheel(.33,.13,[1,-1]),rear:wheel(.335,.2,[1])};
}

const shared={
  carbon:new THREE.MeshPhysicalMaterial({color:0x11141a,metalness:.35,roughness:.42,clearcoat:.5,clearcoatRoughness:.3}),
  metal:new THREE.MeshStandardMaterial({color:0xaab2bf,metalness:1,roughness:.24}),
  tire:new THREE.MeshStandardMaterial({color:0x0c0d0f,roughness:.82}),
  suit:new THREE.MeshStandardMaterial({color:0x14161c,roughness:.55,metalness:.1}),
  boots:new THREE.MeshPhysicalMaterial({color:0x23272f,roughness:.35,clearcoat:.6}),
  visor:new THREE.MeshPhysicalMaterial({color:0x050608,metalness:.9,roughness:.08,clearcoat:1}),
  screen:new THREE.MeshPhysicalMaterial({color:0x0a1018,metalness:.2,roughness:.05,transparent:true,opacity:.55,clearcoat:1}),
  white:new THREE.MeshBasicMaterial({color:new THREE.Color(6,6.6,8)}),
  red:new THREE.MeshBasicMaterial({color:new THREE.Color(6,.25,.15)}),
};
export function makeBike(color){
  if(!G)build();
  const c=new THREE.Color(color);
  const paint=new THREE.MeshPhysicalMaterial({color:c.clone().multiplyScalar(.42),metalness:.55,roughness:.3,clearcoat:1,clearcoatRoughness:.05});
  const glow=new THREE.MeshBasicMaterial({color:c.clone().multiplyScalar(1.7)});
  const rim=new THREE.MeshStandardMaterial({color:c.clone().lerp(new THREE.Color(0x20242c),.75),metalness:.9,roughness:.3});
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const add=(p,g,m)=>{const q=new THREE.Mesh(g,m);p.add(q);return q;};
  add(body,G.paint,paint);add(body,G.glow,glow);
  for(const k of ['carbon','metal','suit','boots','visor','screen','white','red'])add(body,G[k],shared[k]);
  const wheels=[];
  for(const [k,x,y] of [['front',.72,.33],['rear',-.72,.335]]){
    const w=new THREE.Group();w.position.set(x,y,0);
    add(w,G[k].tire,shared.tire);add(w,G[k].rim,rim);add(w,G[k].metal,shared.metal);add(w,G[k].glow,glow);body.add(w);wheels.push(w);
  }
  body.rotation.y=Math.PI/2;body.scale.setScalar(1.75);body.position.z=.55; // 前輪の先端を判定位置に近づける
  root.rotation.order='YXZ';root.userData.wheels=wheels;return root;
}
