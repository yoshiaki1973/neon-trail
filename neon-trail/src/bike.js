// バイクの造形
import * as THREE from 'three';
import {V,loft,strip,rod,ball,slab,both,merge} from './geo.js';
import {buildRider,leather} from './rider.js';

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
  const paint=merge([cowl,belly,tank,tail,fender]);

  const engine=loft([[.3,.52,.18,.15,6],[-.22,.48,.18,.15,6]],{rows:2});
  const fins=[];for(let i=0;i<6;i++)fins.push(slab(.02,.36+i*.045,0,.4,.014,.36,.12));
  const seat=loft([[-.16,.86,.03,.09],[-.3,.885,.035,.12],[-.46,.925,.025,.1]],{rows:12});
  const carbon=merge([engine,seat,
    both(s=>[rod(V(-.90,.688,s*.2),V(-.934,.7024,s*.2),.05),rod(V(-.2,.42,s*.13),V(-.72,.335,s*.13),.045,.03),slab(-.46,.42,s*.13,.5,.05,.03,.16),
      rod(V(.42,1.0,s*.2),V(.42,1.0,s*.335),.018),rod(V(.42,1.0,s*.335),V(.42,1.0,s*.35),.022), // グリップ
      strip([V(.47,1.01,s*.2),V(.482,1.005,s*.25),V(.478,1.0,s*.325)],.005), // レバー
      rod(V(-.27,.325,s*.15),V(-.27,.325,s*.262),.011), // ステップ
      rod(V(.62,.95,s*.15),V(.52,1.1,s*.30),.008),ball(V(.52,1.12,s*.33),.03,.03,.06)]), // ミラー
    rod(V(.42,1.0,-.28),V(.42,1.0,.28),.014),
    slab(-.84,.72,0,.02,.2,.15,-.5),slab(.93,.68,0,.16,.012,.26,.12)]);
  const pipe=s=>[rod(V(-.25,.40,s*.17),V(-.5,.52,s*.19),.026,.03),rod(V(-.5,.52,s*.19),V(-.93,.70,s*.2),.05,.062,24)];
  const metal=merge([both(pipe),fins,
    both(s=>[rod(V(.72,.33,s*.1),V(.62,.6,s*.1),.028),rod(V(.62,.6,s*.1),V(.48,.98,s*.1),.021),slab(.6,.33,s*.095,.06,.1,.035,.2)]),
    rod(V(-.72,.335,-.17),V(-.72,.335,.17),.022),rod(V(.72,.33,-.13),V(.72,.33,.13),.018),
    rod(V(-.3,.72,0),V(-.42,.42,0),.035)]);

  const screen=loft([[.84,.92,.02,.06],[.68,1.0,.07,.135],[.52,1.08,.07,.14],[.44,1.12,.05,.12]],{rows:16});

  const line=(g,a,b,ang0,ang1,r)=>both(s=>{const p=[];for(let i=0;i<=14;i++){const t=i/14,q=g.point(a+(b-a)*t,ang0+(ang1-ang0)*t,.004);q.z*=s;p.push(q);}return strip(p,r);});
  const glow=merge([line(cowl,.2,.92,.35,-.75,.009),line(belly,.16,.86,-.25,.3,.009),line(tail,.2,.92,.25,.1,.007),
    both(s=>new THREE.TorusGeometry(.052,.007,8,28).rotateY(Math.PI/2).rotateZ(-.4).translate(-.935,.703,s*.2))]);
  const white=merge([both(s=>slab(.885,.805,s*.085,.07,.018,.075,-.35)),both(s=>slab(.93,.765,s*.045,.03,.012,.05,-.35))]);
  const red=merge([slab(-1.0,1.03,0,.025,.022,.12,-.3),both(s=>slab(-.93,.995,s*.065,.12,.012,.012,-.42))]);
  G={...buildRider(),paint,carbon,metal,screen,glow,white,red,front:wheel(.33,.13,[1,-1]),rear:wheel(.335,.2,[1])};
}

const shared={
  carbon:new THREE.MeshPhysicalMaterial({color:0x11141a,metalness:.35,roughness:.42,clearcoat:.5,clearcoatRoughness:.3}),
  metal:new THREE.MeshStandardMaterial({color:0xaab2bf,metalness:1,roughness:.24}),
  tire:new THREE.MeshStandardMaterial({color:0x0c0d0f,roughness:.82}),
  suit:leather({color:0x15171c,roughness:.46}),
  gear:leather({color:0x0e0f13,roughness:.52},.35),
  light:leather({color:0xb4bac4,roughness:.42},.4),
  armor:new THREE.MeshPhysicalMaterial({color:0x1b1e25,metalness:.45,roughness:.32,clearcoat:.8,clearcoatRoughness:.15}),
  seam:new THREE.MeshStandardMaterial({color:0x3a3f49,roughness:.7}),
  visor:new THREE.MeshPhysicalMaterial({color:0x0b0d14,metalness:.9,roughness:.06,clearcoat:1,iridescence:.6,iridescenceIOR:1.6}),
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
  add(body,G.paint,paint);add(body,G.riderPaint,paint);
  add(body,G.accent,leather({color:c.clone().multiplyScalar(.34),roughness:.42},.5));add(body,G.glow,glow);
  for(const k of ['carbon','metal','suit','gear','light','armor','seam','visor','screen','white','red'])add(body,G[k],shared[k]);
  const wheels=[];
  for(const [k,x,y] of [['front',.72,.33],['rear',-.72,.335]]){
    const w=new THREE.Group();w.position.set(x,y,0);
    add(w,G[k].tire,shared.tire);add(w,G[k].rim,rim);add(w,G[k].metal,shared.metal);add(w,G[k].glow,glow);body.add(w);wheels.push(w);
  }
  body.rotation.y=Math.PI/2;body.scale.setScalar(1.75);body.position.z=.55; // 前輪の先端を判定位置に近づける
  root.rotation.order='YXZ';root.userData.wheels=wheels;return root;
}
