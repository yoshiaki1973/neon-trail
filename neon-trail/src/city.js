// 夜の都市・空・濡れた路面・光の壁
import * as THREE from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
export const HAZE=new THREE.Color(0x0b1024);
export const U={time:{value:0},fogK:{value:.0052},haze:{value:HAZE},focus:{value:new THREE.Vector3()},
  bikes:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,0))},dirs:{value:[0,1,2,3].map(()=>new THREE.Vector2(0,-1))},cols:{value:[0,1,2,3].map(()=>new THREE.Color())},mirror:{value:1}};
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
`;
const FOG=`uniform float fogK;uniform vec3 haze;vec3 fogit(vec3 c,vec3 w){float d=distance(w,cameraPosition)*fogK;return mix(haze,c,exp(-d*d));}`;
const pick=(...k)=>Object.fromEntries(k.map(n=>[n,U[n]]));

export function environment(renderer){ // 車体に映り込むネオン照明
  const s=new THREE.Scene();s.background=new THREE.Color(0x05070f);
  const lamp=(c,i,x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
  lamp(0xcfe2ff,9,0,9,0,3,9);lamp(0xffffff,6,-5,7,5,1.2,6);lamp(0x36b8ff,6,-9,2.5,-2,7,2);lamp(0xff4fa8,5,9,2.5,2,7,2);
  lamp(0xffa35c,4,2,1.5,-10,10,1);lamp(0x5a7dff,4,-2,1.5,10,10,1.4);
  const g=new THREE.Mesh(new THREE.CircleGeometry(30,24),new THREE.MeshBasicMaterial({color:0x04050a}));g.rotation.x=-Math.PI/2;g.position.y=-3;s.add(g);
  const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.02).texture;p.dispose();return t;
}

export function makeSky(scene){
  const m=new THREE.Mesh(new THREE.SphereGeometry(850,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:pick('time','haze'),
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:NOISE+`varying vec3 d;uniform float time;uniform vec3 haze;void main(){vec3 n=normalize(d);float y=max(n.y,0.);
      vec3 c=mix(haze*1.5,vec3(.004,.007,.022),smoothstep(0.,.55,y));
      c+=vec3(.20,.05,.17)*exp(-y*9.)*(.5+.5*sin(atan(n.x,n.z)+2.4));c+=vec3(.02,.12,.2)*exp(-y*8.)*(.5-.5*sin(atan(n.x,n.z)+2.4));
      vec2 p=n.xz/(y+.18);float cl=smoothstep(.48,.85,fbm(p*1.3+time*.006));
      vec2 sp=vec2(atan(n.x,n.z)*110.,n.y*150.);vec2 id=floor(sp);float r=h21(id);
      c+=step(.985,r)*smoothstep(.35,.0,length(fract(sp)-.5))*(.4+r*.6)*smoothstep(.08,.4,y)*(1.-cl);
      c+=cl*mix(vec3(.10,.05,.13),vec3(.02,.03,.06),smoothstep(0.,.5,y))*.8;
      float a=distance(n,normalize(vec3(-.42,.40,-.82)));float disc=smoothstep(.046,.0435,a);
      c+=disc*vec3(.92,.88,.80)*(.35+.9*fbm(n.xy*46.))*(1.-cl*.6)+vec3(.16,.2,.32)*exp(-a*11.)*.6;
      gl_FragColor=vec4(c,1.);}`}));
  scene.add(m);
}

export function makeCity(scene){
  let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const list=[],signs=[],beacons=[];
  for(let ring=0;ring<6;ring++){
    const d=88+ring*30,step=ring<1?17:21;
    for(let side=0;side<4;side++)for(let t=-d-6;t<=d+6;t+=step){
      if(ring&&R()<.1)continue;
      const w=10+R()*6,dp=10+R()*7,h=ring?22+R()*R()*(55+ring*17):11+R()*24;
      const o=t+(R()-.5)*3,q=d+R()*5;
      const [x,z,sx,sz]=side===0?[o,-q,w,dp]:side===1?[q,o,dp,w]:side===2?[o,q,w,dp]:[-q,o,dp,w];
      list.push([x,z,sx,h,sz]);
      if(R()<.4)list.push([x+(R()-.5)*3,z+(R()-.5)*3,sx*.55,h+3+R()*9,sz*.55]); // 段付きの上層部
      if(h>46)beacons.push(x,h+1,z);
      if(!ring&&Math.abs(t)<d-8&&R()<.62)signs.push([side,o,q-dp/2,h]);
    }
  }
  const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
  const size=new Float32Array(list.length*3),sd=new Float32Array(list.length);
  const mat=new THREE.ShaderMaterial({uniforms:pick('time','fogK','haze'),
    vertexShader:`attribute vec3 size;attribute float sd;varying vec3 p,n,w,sz;flat varying float s;void main(){sz=size;s=sd;n=normal;p=position*size;vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:NOISE+FOG+`uniform float time;varying vec3 p,n,w,sz;flat varying float s;void main(){
      vec3 c=vec3(.012,.016,.03);
      if(n.y<.5){
        bool ax=abs(n.x)>.5;float u=(ax?p.z:p.x)+50.,half_=(ax?sz.z:sz.x)*.5,e=half_-abs(u-50.);
        vec2 cs=s<.33?vec2(1.5,2.6):s<.66?vec2(3.1,2.2):vec2(1.05,3.2);
        vec2 q=vec2(u,p.y)/cs,id=floor(q),f=fract(q),fw=fwidth(q);
        float r=h21(id+floor(s*91.)+(ax?17.:0.)),fl=h21(vec2(id.y,floor(s*77.)));
        float lit=step(fl>.8?.35:.72,r);
        vec2 b=smoothstep(vec2(.12),vec2(.12)+fw+.02,f)*smoothstep(vec2(.12),vec2(.12)+fw+.02,1.-f);
        float win=b.x*b.y,far=smoothstep(.35,1.1,max(fw.x,fw.y));
        float k=h21(id*1.7+s*31.);
        vec3 warm=vec3(1.,.66,.34),cool=vec3(.5,.78,1.),tone=mix(warm,cool,step(.52,fract(s*5.3+k*.35)));
        c+=vec3(.010,.013,.022)*(.6+.8*n.x*n.x)+vec3(.006,.012,.022)*win;             // 外壁とガラス
        c+=mix(lit*win*(.35+k*1.1),.17,far)*tone*smoothstep(1.,3.5,p.y)*step(.8,e)*.95;
        vec3 neon=s<.3?vec3(.05,.75,1.):s<.55?vec3(1.,.12,.5):s<.75?vec3(1.,.45,.1):vec3(.35,.3,1.);
        if(fract(s*13.7)>.80)c+=neon*(smoothstep(.24,.12,e)*.9+smoothstep(.36,.2,sz.y-p.y)*1.1); // 縁のネオン
        c+=neon*exp(-p.y*.16)*.16;                                                     // 街路の照り返し
      } else c+=vec3(.01,.014,.025);
      gl_FragColor=vec4(fogit(c,w),1.);}`});
  const im=new THREE.InstancedMesh(g,mat,list.length),m4=new THREE.Matrix4();
  list.forEach(([x,z,sx,h,sz],i)=>{m4.makeScale(sx,h,sz).setPosition(x,0,z);im.setMatrixAt(i,m4);size.set([sx,h,sz],i*3);sd[i]=R();});
  g.setAttribute('size',new THREE.InstancedBufferAttribute(size,3));g.setAttribute('sd',new THREE.InstancedBufferAttribute(sd,1));
  im.frustumCulled=false;scene.add(im);

  // 看板（架空の店名）
  const words=['夜光','電脳食堂','零番街','麺','雷電','深夜営業','NOVA','酒場','未来堂','KAIRO','銀河','書店'];
  const tint=['#35e0ff','#ff4a9e','#ffb04a','#8d7bff','#ff5a4a','#5dffb0'];
  const tex=words.map((t,i)=>{
    const c=document.createElement('canvas');c.width=128;c.height=128*Math.max(2,t.length)*.86|0;const x=c.getContext('2d'),col=tint[i%6];
    x.fillStyle='#070a14';x.fillRect(0,0,c.width,c.height);x.strokeStyle=col;x.lineWidth=5;x.strokeRect(7,7,c.width-14,c.height-14);
    x.fillStyle=col;x.shadowColor=col;x.shadowBlur=14;x.textAlign='center';x.textBaseline='middle';x.font='bold 82px "Yu Gothic","Noto Sans CJK JP",sans-serif';
    const n=t.length;[...t].forEach((ch,j)=>x.fillText(ch,64,c.height*(j+.5)/n+(j-(n-1)/2)*-6));
    const q=new THREE.CanvasTexture(c);q.colorSpace=THREE.SRGBColorSpace;q.anisotropy=8;q.ratio=c.height/c.width;return q;});
  const mats=tex.map(t=>new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.7,1.7,1.7)}));
  signs.forEach(([side,o,q,h],i)=>{
    const k=(i*5+side*2)%words.length,w=3+R()*1.6,H=w*tex[k].ratio,y=Math.min(h-H/2-1,6+H/2+R()*5);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,H),mats[k]);
    const off=q-.35;if(side===0)m.position.set(o,y,-off);else if(side===1){m.position.set(off,y,o);m.rotation.y=-Math.PI/2;}
    else if(side===2){m.position.set(o,y,off);m.rotation.y=Math.PI;}else{m.position.set(-off,y,o);m.rotation.y=Math.PI/2;}
    scene.add(m);});

  // 航空障害灯と空の車列
  const dots=(arr,color,size)=>{const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));
    const p=new THREE.Points(b,new THREE.PointsMaterial({color,size,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));p.frustumCulled=false;scene.add(p);return p;};
  const red=dots(beacons,new THREE.Color(4,.2,.15),1.6);
  const lanes=[[-104,26,0,1],[104,33,0,-1],[-103,30,1,-1],[104,22,1,1]],per=22,cars=[],flow=[];
  lanes.forEach(([c,y,ax,dir],l)=>{for(let i=0;i<per;i++)flow.push({c,y:y+R()*2,ax,dir,t:R()*520,v:16+R()*10});});
  const head=dots(new Array(flow.length*3).fill(0),new THREE.Color(2.4,2.6,3),1.1),rear=dots(new Array(flow.length*3).fill(0),new THREE.Color(3,.25,.2),1.1);
  return time=>{red.material.opacity=.35+.65*Math.max(0,Math.sin(time*2.2));
    const a=head.geometry.attributes.position,b=rear.geometry.attributes.position;
    flow.forEach((f,i)=>{const t=((f.t+time*f.v)%520)-260,p=t*f.dir,r=(t-2.4)*f.dir;f.ax?a.setXYZ(i,p,f.y,f.c):a.setXYZ(i,f.c,f.y,p);f.ax?b.setXYZ(i,r,f.y,f.c):b.setXYZ(i,f.c,f.y,r);});
    a.needsUpdate=b.needsUpdate=true;};
}

export function makeFloor(scene,HALF){
  const f=new Reflector(new THREE.PlaneGeometry(700,700),{textureWidth:1024,textureHeight:640,clipBias:.003,shader:{name:'Wet',
    uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},...Object.fromEntries(['time','fogK','haze','mirror','bikes','dirs','cols'].map(k=>[k,{value:null}]))},
    vertexShader:`uniform mat4 textureMatrix;varying vec4 r;varying vec3 w;void main(){r=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:NOISE+FOG+`uniform sampler2D tDiffuse;uniform float time,mirror;uniform vec4 bikes[4];uniform vec2 dirs[4];uniform vec3 cols[4];varying vec4 r;varying vec3 w;
      float line(float x,float width){float f=fwidth(x);float d=abs(fract(x-.5)-.5);return smoothstep(width+f,width,d)*min(1.,width*2./max(f,1e-4)+.12);}
      void main(){vec2 p=w.xz;float dist=distance(w,cameraPosition);
        float arena=step(max(abs(p.x),abs(p.y)),${HALF+1}.);
        float grain=vn(p*9.)*.6+vn(p*23.)*.4,fade=exp(-dist*.05);
        float wet=smoothstep(.38,.62,fbm(p*.11+3.));
        vec2 slab=p/4.+.5;float seam=max(line(slab.x,.006),line(slab.y,.006));
        vec3 base=vec3(.012,.014,.019)*(1.+(grain-.5)*1.3*fade)*mix(1.,.55,wet);
        vec3 V=normalize(cameraPosition-w);float fr=.10+.90*pow(1.-max(V.y,0.),4.);
        vec2 uv=r.xy/r.w;float rough=mix(1.,.18,wet);
        uv+=(vec2(vn(p*5.),vn(p*5.+40.))-.5)*.012*rough*fade;
        vec3 m=vec3(0.);float t=0.;
        for(int i=-4;i<=4;i++){float k=float(i),q=exp(-k*k*.12);m+=min(texture2D(tDiffuse,uv+vec2(0.,k*.0075*rough)).rgb,vec3(4.))*q;t+=q;}
        m/=t;m=mix(haze*.7,m,mirror);
        vec3 c=base+m*fr*mix(.42,.9,wet)*(1.-seam*.5*arena);
        float major=max(line(p.x/20.+.5,.0022),line(p.y/20.+.5,.0022));
        c+=arena*(seam*vec3(.015,.06,.105)+major*vec3(.03,.24,.46));
        for(int i=0;i<4;i++){if(bikes[i].w>0.){vec2 d=p-bikes[i].xy;float l=dot(d,dirs[i]),s=length(d-dirs[i]*l);
          c+=cols[i]*.085/(1.+dot(d,d)*.30)*bikes[i].w;
          float beam=smoothstep(1.2,3.,l)*exp(-l*.10)*exp(-pow(s/(.5+l*.20),2.));
          c+=vec3(.55,.62,.75)*beam*.34*(.6+.5*grain)*bikes[i].w;}}
        gl_FragColor=vec4(fogit(c,w),1.);}`}});
  const u=f.material.uniforms;for(const k of ['time','fogK','haze','mirror','bikes','dirs','cols'])u[k]=U[k];
  f.rotation.x=-Math.PI/2;scene.add(f);
  const render=f.onBeforeRender;
  f.setQuality=q=>{U.mirror.value=q?1:0;f.onBeforeRender=q?render:()=>{};f.getRenderTarget().setSize(...(q>1?[1024,640]:[512,320]));};
  return f;
}

export function makeArena(scene,HALF){
  const L=HALF*2+2,E=HALF+1;
  const base=new THREE.MeshStandardMaterial({color:0x2a303c,metalness:.75,roughness:.42}),dark=new THREE.MeshStandardMaterial({color:0x12151c,metalness:.6,roughness:.5});
  const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(.25,1.5,2.6)});
  const field=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:pick('time','focus'),
    vertexShader:`varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`varying vec3 w;uniform float time;uniform vec3 focus;void main(){float u=w.x+w.z,h=clamp((w.y-1.1)/3.4,0.,1.);
      float near=exp(-distance(w.xz,focus.xz)*.09);
      vec2 q=vec2(u,w.y)*1.4;float a=abs(fract(q.x+q.y)-.5),b=abs(fract(q.x-q.y)-.5);float ln=smoothstep(.06+fwidth(q.x),.0,min(a,b))*exp(-distance(w,cameraPosition)*.02);
      float s=pow(1.-h,2.)*.10+ln*(.05+near*.55)*(1.-h)+near*.10*(1.-h)+smoothstep(.04,.0,abs(h-fract(time*.2)))*.03;
      gl_FragColor=vec4(vec3(.12,.65,1.)*s,1.);}`});
  const add=(g,m,x,y,z)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);scene.add(q);};
  for(const [x,z,r] of [[0,-E,0],[0,E,0],[-E,0,1],[E,0,1]]){
    const B=(l,h,t)=>r?new THREE.BoxGeometry(t,h,l):new THREE.BoxGeometry(l,h,t),o=(k)=>r?[x+Math.sign(x)*k,z]:[x,z+Math.sign(z)*k];
    let p=o(.55);add(B(L+2,.95,.9),base,p[0],.475,p[1]);p=o(.45);add(B(L+2,.12,.5),dark,p[0],1.02,p[1]);
    p=o(.06);add(B(L,.05,.05),lamp,p[0],.86,p[1]);add(B(L,.04,.05),lamp,p[0],.08,p[1]);
    p=o(.4);const f=new THREE.Mesh(new THREE.PlaneGeometry(L,3.4),field);f.position.set(p[0],2.8,p[1]);if(r)f.rotation.y=Math.PI/2;scene.add(f);
  }
  const pts=[];for(let t=-E;t<=E;t+=E/3)pts.push([t,-E-.7],[t,E+.7],[-E-.7,t],[E+.7,t]);
  const inst=(g,m,y)=>{const q=new THREE.InstancedMesh(g,m,pts.length),M=new THREE.Matrix4();pts.forEach(([x,z],i)=>q.setMatrixAt(i,M.makeTranslation(x,y,z)));q.frustumCulled=false;scene.add(q);};
  inst(new THREE.CylinderGeometry(.35,.75,6,6),base,3);inst(new THREE.CylinderGeometry(.42,.42,.12,6),lamp,5.2);inst(new THREE.CylinderGeometry(.36,.36,.5,6),lamp,6.2);
}

export function trailMaterials(color){
  const c=new THREE.Color(color);
  const wall=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...pick('time','fogK','haze'),c:{value:c}},
    vertexShader:`varying vec3 w;varying float yy;void main(){yy=position.y+.5;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:NOISE+FOG+`varying vec3 w;varying float yy;uniform vec3 c;uniform float time;void main(){float u=w.x+w.z,y=clamp(yy,0.,1.);
      float s=.24+.3*pow(y,5.)+.3*pow(1.-y,4.)+.22*vn(vec2(u*.8-time*3.,y*5.))+.35*smoothstep(.04,0.,abs(fract(u*.25)-.5))*(1.-y*.5);
      vec3 q=c*s;gl_FragColor=vec4(fogit(q,w),.6+.25*pow(y,4.));}`});
  return [wall,new THREE.MeshBasicMaterial({color:c.clone().multiplyScalar(1.15)})];
}
