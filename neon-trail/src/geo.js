// 形を作るための共通部品。設計単位はメートル、x=前方 y=上 z=右
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// 断面 [x, 中心y, 半高, 半幅, 角の丸み] をなめらかにつないだ曲面
export function loft(secs,{rows=36,seg=32,z=0}={}){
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
export const strip=(pts,r=.008)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),36,r,6);
export function rod(a,b,r1,r2=r1,seg=14){
  const g=new THREE.CylinderGeometry(r2,r1,a.distanceTo(b),seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()));
  const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z);
}
export const ball=(p,sx,sy=sx,sz=sx)=>new THREE.SphereGeometry(1,sx<.03?10:20,sx<.03?7:14).scale(sx,sy,sz).translate(p.x,p.y,p.z);
export const slab=(x,y,z,l,h,w,tilt=0)=>new THREE.BoxGeometry(l,h,w).rotateZ(tilt).translate(x,y,z);
export const both=f=>[f(1),f(-1)];
export const merge=list=>mergeGeometries(list.flat(9).map(g=>{const q=g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);return q;}));

