// ライダーの造形：レーシングスーツ、ヘルメット、グローブ、ブーツ
import * as THREE from 'three';
import {V,loft,strip,rod,ball,slab,merge} from './geo.js';
const S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

function outward(g,center){ // 面の向きを外側にそろえる
  g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal;let d=0;
  for(let i=0;i<p.count;i+=3){const c=center(i);d+=(p.getX(i)-c.x)*n.getX(i)+(p.getY(i)-c.y)*n.getY(i)+(p.getZ(i)-c.z)*n.getZ(i);}
  if(d<0){const q=g.index.array;for(let i=0;i<q.length;i+=3){const t=q[i];q[i]=q[i+1];q[i+1]=t;}g.computeVertexNormals();}
  return g;
}
// 中心線に沿って太さの変わる体の部位。pts: [x,y,z, 幅, 厚み]
function sweep(pts,{side=V(0,0,1),ripple=()=>0}={}){
  const curve=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),false,'centripetal');
  const cr=(k,u)=>{const f=u*(pts.length-1),i=Math.min(Math.floor(f),pts.length-2),t=f-i,g=j=>pts[Math.max(0,Math.min(pts.length-1,j))][k],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
    return Math.max(.003,.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t));};
  const frame=u=>{const T=curve.getTangent(u),B=side.clone().addScaledVector(T,-side.dot(T)).normalize();return {C:curve.getPoint(u),B,N:new THREE.Vector3().crossVectors(B,T),w:cr(3,u),d:cr(4,u)};};
  const point=(u,a,out=0,f=frame(u))=>{const r=out+ripple(u,a);return f.C.clone().addScaledVector(f.B,Math.cos(a)*(f.w+r)).addScaledVector(f.N,Math.sin(a)*(f.d+r));};
  const grid=(u0,u1,a0,a1,out,rows,seg,closed)=>{
    const pos=[],ix=[],cs=[],row=closed?seg:seg+1;
    for(let i=0;i<=rows;i++){const u=u0+(u1-u0)*i/rows,f=frame(u);
      for(let j=0;j<row;j++){const e=!closed&&(i===0||i===rows||j===0||j===seg),v=Math.abs(i/rows*2-1),k=closed?1:.25+.75*(1-v**5)**.4;
      pos.push(...point(u,(a0+a1)/2+(a1-a0)*(j/seg-.5)*k,e?-.004:out,f));cs.push(f.C);}}
    for(let i=0;i<rows;i++)for(let j=0;j<seg;j++){const a=i*row+j,b=i*row+(j+1)%row,c=a+row,d=b+row;ix.push(a,b,c,b,d,c);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);return outward(g,i=>cs[i]);};
  return {point,body:(rows=40,seg=24)=>grid(0,1,0,Math.PI*2,0,rows,seg,true),
    panel:(u0,u1,a0,a1,out=.006,rows=16,seg=8)=>grid(u0,u1,a0,a1,out,Math.max(rows,12),seg,false),
    seam:(u0,u1,a0,a1=a0,r=.0022)=>strip(Array.from({length:13},(_,i)=>{const t=i/12;return point(u0+(u1-u0)*t,a0+(a1-a0)*t,.001);}),r),
    ring:(u,out,r)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:18},(_,i)=>point(u,i/18*Math.PI*2,out)),true),36,r,6,true)};
}
const mirror=g=>{const q=g.clone(),p=q.attributes.position,n=q.attributes.normal,ix=q.index.array;
  for(let i=0;i<p.count;i++){p.setZ(i,-p.getZ(i));n.setZ(i,-n.getZ(i));}
  for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}return q;};
const pair=(...gs)=>gs.flat(9).flatMap(g=>[g,mirror(g)]);
// 任意の向きに置く楕円体（プロテクターなど）
const pad=(c,dir,sx,sy,sz)=>new THREE.SphereGeometry(1,14,9).scale(sx,sy,sz).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(1,0,0),dir.clone().normalize())).translate(c.x,c.y,c.z);

export function buildRider(){
  const suit=[],accent=[],light=[],armor=[],paint=[],visor=[],seam=[],boot=[],PI=Math.PI;

  // ---- 胴体（前傾） ----
  const fold=(c,w,n,h)=>u=>h*Math.exp(-(((u-c)/w)**2))*Math.sin(u*n);
  const waist=fold(.36,.085,150,.0035);
  const torso=sweep([[-.50,.935,0,.075,.055],[-.45,.955,0,.145,.10],[-.36,1.01,0,.158,.118],[-.24,1.09,0,.140,.108],[-.11,1.165,0,.158,.118],[.02,1.225,0,.178,.122],[.12,1.262,0,.158,.105],[.20,1.295,0,.092,.078],[.25,1.325,0,.064,.062]],
    {ripple:(u,a)=>waist(u)*(Math.sin(a)>0?1:.3)});
  suit.push(torso.body(72,40));
  pair(torso.panel(.45,.74,-.30,.42,.005,16,8)).forEach(g=>accent.push(g));
  pair(torso.panel(.46,.74,.44,.52,.0075,16,3)).forEach(g=>light.push(g));
  seam.push(...pair(torso.seam(.1,.28,1.1,1.25),torso.seam(.44,.84,.60,.75)),torso.seam(.06,.30,PI/2));
  armor.push(torso.ring(.285,.003,.006));                  // 腰のジッパーと襟

  // ---- 腕 ----
  const elbowF=fold(.52,.10,120,.0032);
  const arm=sweep([[.055,1.262,.125,.075,.07],[.085,1.25,.19,.074,.072],[.10,1.16,.255,.062,.06],[.115,1.075,.30,.052,.052],[.145,1.005,.325,.05,.052],[.225,.99,.315,.053,.05],[.30,1.0,.292,.043,.041],[.352,1.012,.277,.034,.033]],
    {side:V(.15,.35,1).normalize(),ripple:u=>elbowF(u)+fold(.24,.05,150,.002)(u)});
  suit.push(...pair(arm.body(64,24)));
  accent.push(...pair(arm.panel(.18,.42,-.75,.75)));light.push(...pair(arm.panel(.425,.455,-.8,.8,.006,4,8),arm.panel(.70,.84,-.55,.55)));
  seam.push(...pair(arm.seam(.12,.95,1.5),arm.seam(.12,.95,-1.6)));
  // 肩カップ、肘スライダー
  const cap=k=>new THREE.SphereGeometry(1,28,12,0,PI*2,0,PI*.42).scale(.090*k,.056*k,.084*k).rotateX(.80).rotateZ(.1).translate(.086,1.279,.204);
  paint.push(...pair(cap(1.06)));armor.push(...pair(cap(1.0).translate(0,-.006,.002),pad(V(.112,.985,.362),V(.5,-.3,.1),.045,.022,.016),pad(V(.225,.965,.348),V(1,.05,-.2),.055,.018,.014)));

  // ---- グローブ：ハンドルを握る指 ----
  const bx=.42,by=1.0;
  const glove=[pad(V(.378,1.026,.268),V(1,.05,-.1),.043,.019,.046),rod(V(.315,1.005,.287),V(.352,1.014,.276),.047,.038,20),ball(V(.352,1.014,.276),.037,.03,.038)];
  for(let i=0;i<4;i++){const z=.236+i*.0215,r=[.0098,.0106,.0102,.0088][3-i],a=[2.45,1.45,.35,-.75,-1.7].map(t=>V(bx+Math.cos(t)*.031,by+Math.sin(t)*.031,z));
    for(let j=0;j<4;j++){glove.push(rod(a[j],a[j+1],r*1.05,r,9),ball(a[j+1],r*1.03));}
    armor.push(...pair(pad(V(.404,1.041,z),V(1,-.25,0),.013,.006,.0085)));}
  glove.push(rod(V(.375,1.008,.228),V(.402,.972,.222),.012,.0105,9),rod(V(.402,.972,.222),V(.432,.966,.226),.0105,.009,9),ball(V(.402,.972,.222),.011),ball(V(.432,.966,.226),.009));
  boot.push(...pair(glove));
  armor.push(...pair(pad(V(.366,1.044,.27),V(1,-.05,0),.02,.007,.03)));light.push(...pair(new THREE.TorusGeometry(.0425,.004,6,28).rotateY(PI/2-.25).rotateZ(.2).translate(.335,1.01,.281)));

  // ---- 脚 ----
  const kneeF=fold(.47,.075,140,.004),hipF=fold(.12,.06,120,.003);
  const leg=sweep([[-.42,.965,.075,.10,.105],[-.34,.955,.125,.104,.108],[-.20,.90,.180,.092,.098],[-.05,.825,.226,.077,.082],[.045,.765,.246,.066,.070],[.035,.70,.246,.060,.066],[-.07,.625,.237,.062,.070],[-.18,.54,.227,.055,.062],[-.255,.475,.219,.044,.048]],
    {side:V(.1,.25,1).normalize(),ripple:(u,a)=>kneeF(u)+hipF(u)});
  suit.push(...pair(leg.body(76,28)));
  accent.push(...pair(leg.panel(.16,.40,-.35,.62,.006,20,8)));light.push(...pair(leg.panel(.18,.40,-.52,-.40,.006,20,3),leg.panel(.40,.425,-.52,.62,.006,4,8)));
  seam.push(...pair(leg.seam(.08,.95,PI*.62),leg.seam(.08,.95,-PI*.6)));
  // 膝カップとニースライダー
  armor.push(...pair(pad(V(.088,.765,.258),V(.35,.8,.05),.062,.022,.05),pad(V(.055,.742,.318),V(.5,.8,.0),.044,.034,.012)));
  paint.push(...pair(pad(V(.057,.743,.326),V(.5,.8,0),.028,.021,.008)));

  // ---- ブーツ ----
  const shaft=sweep([[-.155,.565,.229,.064,.071],[-.215,.51,.223,.058,.064],[-.275,.452,.217,.048,.053],[-.312,.40,.213,.046,.054],[-.322,.372,.212,.042,.05]],{side:V(.1,.2,1).normalize()});
  const foot=loft([[-.385,.375,.02,.022],[-.365,.385,.042,.037],[-.31,.392,.052,.043],[-.24,.378,.045,.042],[-.17,.362,.033,.046],[-.11,.352,.026,.042],[-.075,.348,.012,.022]],{rows:28,seg:24,z:.213});
  const sole=loft([[-.388,.338,.008,.022,4],[-.35,.336,.013,.040,4],[-.26,.340,.009,.036,4],[-.16,.331,.010,.048,4],[-.072,.334,.007,.02,4]],{rows:20,seg:20,z:.213});
  boot.push(...pair(shaft.body(30,24),foot));armor.push(...pair(sole,shaft.ring(.02,.002,.006),ball(V(-.318,.402,.262),.024,.024,.008),
    pad(V(-.10,.353,.254),V(1,-.1,-.15),.03,.012,.007),pad(V(-.375,.385,.213),V(.1,1,0),.03,.012,.03)));
  light.push(...pair(shaft.panel(.12,.60,-.5,.5,.006,14,8)));paint.push(...pair(shaft.panel(.05,.62,PI*.25,PI*.75,.010,14,8)));
  armor.push(...pair(shaft.ring(.42,.007,.004),shaft.ring(.72,.007,.004),slab(-.262,.468,.270,.026,.016,.008,.8)));

  // ---- ヘルメット ----
  const C=V(.355,1.445,0),tilt=.10;
  const shape=(g,k=1)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const low=S(.15,.75,-y),front=S(-.1,.7,x),rear=S(0,.8,-x);
      x*=1+.17*low*front-.10*low*rear;z*=1-.17*low-.06*front;y=y<0?y*.93:y;                    // あごを前へ、首元を絞る
      x-=.10*rear*S(.1,.7,y)*(1-S(.75,1,y));                                                 // 後頭部を流線形に
      if(y<-.80)y=-.80-(y+.80)*.15;
      p.setXYZ(i,x*.152*k,y*.150*k,z*.127*k);}
    g.rotateZ(tilt).translate(C.x,C.y,C.z);g.computeVertexNormals();return g;};
  const patch=(k,ph,dph,th,dth,a=28,b=16)=>shape(new THREE.SphereGeometry(1,a,b,PI+ph,dph,th,dth),k);
  const at=(ph,th,k)=>{const g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([-Math.cos(PI+ph)*Math.sin(th),Math.cos(th),Math.sin(PI+ph)*Math.sin(th)],3));
    const p=g.attributes.position;g.setAttribute('normal',p.clone());g.computeVertexNormals=()=>{};shape(g,k);return V(p.getX(0),p.getY(0),p.getZ(0));};
  paint.push(shape(new THREE.SphereGeometry(1,64,44)));
  // シールドの開口部：ゴム枠、シールド、支点
  const A=1.12,T0=1.12,T1=1.80,rim=[];
  for(let i=0;i<=16;i++)rim.push([-A+2*A*i/16,T0]);for(let i=1;i<=5;i++)rim.push([A+.05*Math.sin(i/6*PI),T0+(T1-T0)*i/6]);
  for(let i=0;i<=16;i++)rim.push([A-2*A*i/16,T1]);for(let i=1;i<=5;i++)rim.push([-A-.05*Math.sin(i/6*PI),T1-(T1-T0)*i/6]);
  armor.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim.map(([p,t])=>at(p,t,1.006)),true),110,.0048,6,true));
  visor.push(patch(1.016,-A,2*A,T0,T1-T0,40,14));
  armor.push(...pair(new THREE.CylinderGeometry(.017,.019,.010,22).rotateX(PI/2).translate(...at(-A-.17,1.44,1.02))));
  // 塗り分け、通気口、リアスポイラー。縁は帽体に沈めて段差を自然に見せる
  const decal=(p0,p1,c0,c1,w,k=1.009,shapeOf=t=>Math.sin(PI*Math.min(1,t*1.02))**.55,n=26,m=6)=>{ // 横方向に走る先細りの帯
    const g=new THREE.PlaneGeometry(1,1,n,m),q=g.attributes.position;
    for(let i=0;i<q.count;i++){const t=q.getX(i)+.5,v=q.getY(i)*2,ph=p0+(p1-p0)*t,th=c0+(c1-c0)*t+v*w*Math.max(.03,shapeOf(t)),e=t<.001||t>.999||Math.abs(v)>.999;
      q.setXYZ(i,...at(ph,th,e?.994:k));}
    return outward(g,()=>C);};
  const round=t=>(1-Math.abs(t*2-1)**4)**.35;
  light.push(...pair(decal(-1.15,-3.05,1.98,1.42,.13),decal(-.62,-2.75,.92,1.02,.055)));
  armor.push(...pair(decal(-1.25,-2.95,2.22,1.80,.045)),
    decal(-.13,.13,.62,.62,.36,1.007,t=>.72+.28*Math.sin(PI*t)),                       // 頭頂の帯
    ...pair(decal(-.26,-.62,2.10,2.04,.075,1.004,round,12,4)),decal(-.17,.17,2.12,2.12,.095,1.013,round,12,4), // あごの通気口
    ...pair(decal(-.30,-.55,.80,.84,.05,1.03,round,12,5)),                              // 額の通気口
    decal(PI-.55,PI+.55,.98,.98,.24,1.055,round,26,8),decal(PI-.36,PI+.36,1.40,1.40,.07,1.03,round,18,4)); // 後部の整流板
  // 首と襟
  suit.push(sweep([[.19,1.285,0,.085,.075],[.25,1.335,0,.066,.063],[.32,1.375,0,.066,.064]]).body(12,20));
  const collar=sweep([[.175,1.275,0,.098,.086],[.215,1.305,0,.086,.077],[.262,1.338,0,.078,.071],[.268,1.342,0,.066,.060]]);
  suit.push(collar.body(14,26));seam.push(collar.ring(.62,.001,.0028));
  armor.push(shape(new THREE.SphereGeometry(1,40,4,0,PI*2,2.36,.22),1.012));                // 帽体下端のゴム縁

  return {suit:merge(suit),accent:merge(accent),light:merge(light),armor:merge(armor),riderPaint:merge(paint),visor:merge(visor),seam:merge(seam),gear:merge(boot)};
}

// 革の質感：しわと表面の粒を凹凸として加える
export function leather(params,wrinkle=1){
  const m=new THREE.MeshPhysicalMaterial({roughness:.5,metalness:.02,clearcoat:.18,clearcoatRoughness:.45,...params});
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vO;
float lh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ln3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(lh(i),lh(i+vec3(1,0,0)),f.x),mix(lh(i+vec3(0,1,0)),lh(i+vec3(1,1,0)),f.x),f.y),mix(mix(lh(i+vec3(0,0,1)),lh(i+vec3(1,0,1)),f.x),mix(lh(i+vec3(0,1,1)),lh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float skin(vec3 p,float g){float w=ln3(p*vec3(16.,30.,13.)+ln3(p*9.)*1.6);return smoothstep(0.,1.,1.-abs(w*2.-1.))*.0017*${wrinkle.toFixed(2)}+ln3(p*330.)*.0005*g;}`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 ox=dFdx(vO),oy=dFdy(vO);float g=1.-smoothstep(.0008,.003,length(ox)+length(oy)),g2=1.-smoothstep(.006,.02,length(ox)+length(oy));
float h0=skin(vO,g),hx=(skin(vO+ox,g)-h0)*1.75*g2,hy=(skin(vO+oy,g)-h0)*1.75*g2;
vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));}`);
  };
  m.customProgramCacheKey=()=>'leather'+wrinkle;return m;
}
