import * as THREE from 'three';

const canvas=document.querySelector('#game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene();scene.background=new THREE.Color('#9aa9a7');scene.fog=new THREE.FogExp2('#aab6af',.0075);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);
scene.add(new THREE.HemisphereLight('#dce8dc','#55594e',2.1));
const sun=new THREE.DirectionalLight('#ffe1b1',3.2);sun.position.set(-38,60,-24);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;sun.shadow.bias=-.0002;scene.add(sun);
const fill=new THREE.DirectionalLight('#bed5d8',.7);fill.position.set(30,18,45);scene.add(fill);
const mat=(color,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const M={ground:mat('#697460'),concrete:mat('#bbb9a7'),light:mat('#d2cdbb'),edge:mat('#85877b'),dark:mat('#303b3a'),metal:mat('#aab5b2',.32,.76),rubber:mat('#222929',.9),grass:mat('#72806a'),bark:mat('#62584a'),leaf:mat('#68796a'),cream:mat('#e8ddc5'),skin:mat('#b98362'),pants:mat('#303b42'),shoes:mat('#d1c5a6'),coral:mat('#d57c63'),mint:mat('#9ac5aa'),navy:mat('#374f70'),yellow:mat('#cfda86'),glass:mat('#6c8585',.22,.5)};
const world=new THREE.Group();scene.add(world);
function box(parent,x,y,z,w,h,d,material,cast=true){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o}
function cyl(parent,x,y,z,r1,r2,len,material,axis='y',segments=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,len,segments),material);o.position.set(x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;else if(axis==='z')o.rotation.x=Math.PI/2;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function groundPlane(){const g=new THREE.Mesh(new THREE.PlaneGeometry(320,320),M.ground);g.rotation.x=-Math.PI/2;g.position.y=-.08;g.receiveShadow=true;world.add(g);}
groundPlane();
// Sweeping concrete plaza and its rideable sculpted transitions.
box(world,0,.01,0,92,.22,80,M.concrete);
// slab details, seams and painted spot lines
for(let x=-42;x<=42;x+=10)box(world,x,.124,0,.045,.008,76,mat('#aaa99b'));
for(let z=-36;z<=36;z+=12)box(world,0,.125,z,88,.008,.045,mat('#aaa99b'));
const rampDefs=[];
function ramp(x,z,w,len,height,dir=1,material=M.light){
  // Ramp rises along local +z; its smooth profile also drives wheel collision.
  const nx=12,nz=24,verts=[],inds=[];
  for(let iz=0;iz<=nz;iz++){const t=iz/nz;const y=height*(t*t*(3-2*t));for(let ix=0;ix<=nx;ix++){verts.push(x-w/2+w*ix/nx,.13+y,z+dir*len*t);}}
  for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const a=iz*(nx+1)+ix,b=a+nx+1;inds.push(a,b,a+1,b,b+1,a+1)}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(inds);geo.computeVertexNormals();const surf=new THREE.Mesh(geo,material);surf.material.side=THREE.DoubleSide;surf.receiveShadow=true;surf.castShadow=true;world.add(surf);
  box(world,x,.11,z+dir*len/2,w,.2,len, M.edge,false);
  // cover the base volume with the rideable top
  rampDefs.push({x,z,len,w,height,dir});
  for(const side of [-1,1]){const s=box(world,x+side*(w/2-.08),.23,z+dir*len/2,.14,.32,len,M.edge);s.position.y=.18;}
}
ramp(-22,-4,10,7,1.8,1);ramp(-22,4,10,7,1.8,-1);
ramp(22,-10,11,8,2.4,1);ramp(22,-2,11,8,2.4,-1);
ramp(0,-25,14,8,1.7,1);ramp(0,-17,14,8,1.7,-1);
ramp(0,16,13,7,1.5,1);ramp(0,23,13,7,1.5,-1);
// Broad ledges and manual pads.
function ledge(x,z,w,d,h=.65){box(world,x,h/2+.13,z,w,h,d,M.edge);box(world,x,h+.135,z,w-.12,.035,d-.12,M.light);}
ledge(-10,-10,8,1.15,.68);ledge(-10,-14,5,1.1,.92);ledge(10,8,8,1.2,.7);ledge(10,11,5,1.1,.98);ledge(30,5,9,1.2,.75);ledge(-31,11,8,1.2,.72);
// Copings and low rails: thin steel pipes, ideal for a clean approach.
function rail(x,z,length,axis='z',y=.75){const r=cyl(world,x,y,z,.055,.055,length,M.metal,axis,10);for(let s of [-1,1]){const px=x+(axis==='z'?0:s*length*.48),pz=z+(axis==='z'?s*length*.48:0);cyl(world,px,.35,pz,.035,.035,.8,M.metal,'y',8);}return {x,z,length,axis,y};}
const rails=[rail(-10,-5,7,'z',.8),rail(10,-8,7,'z',.82),rail(31,0,8,'x',.82),rail(-31,-3,7,'x',.77)];
// Banks, quarter-pipes and plaza wedges.
function wedge(x,z,w,d,h,rotation=0){const g=new THREE.BufferGeometry();const v=[-w/2,.13,-d/2,w/2,.13,-d/2,-w/2,.13+h,d/2,w/2,.13+h,d/2,-w/2,.13,d/2,w/2,.13,d/2];g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex([0,2,1,1,2,3,2,4,3,3,4,5,0,1,4,1,5,4]);g.computeVertexNormals();const m=new THREE.Mesh(g,M.light);m.material.side=THREE.DoubleSide;m.position.set(x,0,z);m.rotation.y=rotation;m.castShadow=true;m.receiveShadow=true;world.add(m);}
wedge(-33,21,10,6,1.7,.15);wedge(31,19,11,7,1.7,-.2);
// Circular bowl feature with segmented concrete wall; a sculptural pool to ride around.
const bowl=new THREE.Group();bowl.position.set(-3,.15,-1);world.add(bowl);
const ring=new THREE.Mesh(new THREE.RingGeometry(6.3,10.6,72,2),M.light);ring.rotation.x=-Math.PI/2;ring.position.y=.02;ring.receiveShadow=true;bowl.add(ring);
const bowlMat=mat('#a8a99a');
for(let i=0;i<72;i++){const a=i*Math.PI*2/72,b=(i+1)*Math.PI*2/72;const r0=6.3,r1=10.5,y0=-1.5,y1=.02;const v=[r0*Math.cos(a),y0,r0*Math.sin(a),r0*Math.cos(b),y0,r0*Math.sin(b),r1*Math.cos(a),y1,r1*Math.sin(a),r1*Math.cos(b),y1,r1*Math.sin(b)];const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex([0,2,1,1,2,3]);geo.computeVertexNormals();const m=new THREE.Mesh(geo,bowlMat);m.material.side=THREE.DoubleSide;m.receiveShadow=true;bowl.add(m);}
// Long curbs bordering the plaza.
for(const [x,z,w,d] of [[-45,-38,90,.55],[45,38,90,.55],[-45,0,.55,76],[45,0,.55,76]])box(world,x,.12,z,w,.24,d,M.edge);
// Street furniture, warm concrete planters and desert trees around the perimeter.
function tree(x,z,s=1){cyl(world,x,.8*s,z,.24*s,.34*s,1.6*s,M.bark);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25*s,1),M.leaf);crown.position.set(x,2.05*s,z);crown.castShadow=true;world.add(crown);const crown2=new THREE.Mesh(new THREE.IcosahedronGeometry(.84*s,1),mat('#819079'));crown2.position.set(x+.5*s,2.2*s,z+.35*s);crown2.castShadow=true;world.add(crown2);}
function planter(x,z){box(world,x,.22,z,3,.44,3,mat('#938e7c'));box(world,x,.46,z,2.72,.12,2.72,mat('#697963'));tree(x,z,.74);}
for(const p of [[-39,-28],[-32,29],[-10,31],[14,31],[39,28],[39,-28],[-39,8]])planter(...p);
// Perimeter low-rise industrial district and layered skyline.
const buildingMats=['#85877d','#9b9788','#747d77','#aa9d88'].map(c=>mat(c));
for(let i=0;i<21;i++){const side=i%2?1:-1;const z=-43+i*4.3;const h=5+(i*7%11);const w=3+(i*3%3);const b=box(world,side*(51+(i%3)*2),h/2-0.05,z,w,h,3.5,buildingMats[i%4]);b.castShadow=true;for(let yy=1.5;yy<h-1;yy+=2.2)for(let xx=-1;xx<=1;xx+=2){const win=box(world,side*(51+(i%3)*2)+xx*w*.22,yy,z-1.78,.44,.75,.04,M.glass,false);win.material= M.glass;}}
// distant industrial silhouettes
for(let i=0;i<19;i++){const x=(i-9)*12;const h=12+(i*19%21);const b=box(world,x,h/2-2,-72,8,h,5,mat(i%2?'#858d88':'#777f7a'),false);b.material.color.multiplyScalar(.77);}
// Scooter + rider, all bespoke low-poly geometry with moving suspension and wheels.
const scooter=new THREE.Group();scene.add(scooter);
const wheelGeo=new THREE.TorusGeometry(.19,.065,10,20);
function wheel(parent,z){const w=new THREE.Mesh(wheelGeo,M.rubber);w.rotation.y=Math.PI/2;w.position.set(0,.20,z);w.castShadow=true;parent.add(w);cyl(parent,0,.2,z,.055,.055,.14,M.metal,'x',12);return w;}
const rearWheel=wheel(scooter,-.52),frontWheel=wheel(scooter,.54);
const deck=new THREE.Group();scooter.add(deck);
const deckMesh=box(deck,0,.36,-.02,.18,.095,1.02,M.metal);deckMesh.material.metalness=.78;
box(deck,0,.416,-.02,.14,.016,.76,M.rubber,false);
cyl(deck,-.115,.36,-.02,.035,.035,.07,M.metal,'x',8);cyl(deck,.115,.36,-.02,.035,.035,.07,M.metal,'x',8);
const fork=new THREE.Group();fork.position.set(0,.2,.54);scooter.add(fork);
const stem=cyl(fork,0,.54,0,.035,.045,.78,M.metal,'y',10);stem.rotation.x=-.14;
box(fork,0,.94,.08,.72,.055,.075,M.metal);
for(const x of [-.34,.34])cyl(fork,x,.94,.08,.045,.045,.1,M.rubber,'x',8);
const rider=new THREE.Group();rider.position.set(0,.43,-.02);scooter.add(rider);
const riderTorso=new THREE.Group();riderTorso.position.set(0,.82,-.03);rider.add(riderTorso);
const riderShirt=mat('#d57c63');
const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.46,4,8),riderShirt);torso.rotation.x=-.20;torso.position.set(0,.02,-.03);torso.castShadow=true;riderTorso.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),M.skin);head.position.set(0,.39,.02);head.castShadow=true;riderTorso.add(head);
const helmet=new THREE.Mesh(new THREE.SphereGeometry(.195,12,8,0,Math.PI*2,0,Math.PI*.56),M.cream);helmet.position.set(0,.43,.01);helmet.castShadow=true;riderTorso.add(helmet);
const limbs=[];
function limb(parent,a,b,r,material){const mid=new THREE.Vector3().addVectors(a,b).multiplyScalar(.5),dir=new THREE.Vector3().subVectors(b,a);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.75,r,dir.length(),8),material);mesh.position.copy(mid);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;}
const upperArms=[],lowerArms=[],thighs=[],shins=[];
for(const s of [-1,1]){const shoulder=new THREE.Vector3(s*.2,.23,-.03),elbow=new THREE.Vector3(s*.28,.04,.28),hand=new THREE.Vector3(s*.32,.5,.49);upperArms.push(limb(riderTorso,shoulder,elbow,.09,riderShirt));lowerArms.push(limb(riderTorso,elbow,hand,.065,M.skin));const hip=new THREE.Vector3(s*.13,-.27,-.01),knee=new THREE.Vector3(s*.14,-.52,.22),foot=new THREE.Vector3(s*.14,-.65,.08);thighs.push(limb(riderTorso,hip,knee,.12,M.pants));shins.push(limb(riderTorso,knee,foot,.09,M.pants));const shoe=new THREE.Mesh(new THREE.BoxGeometry(.19,.11,.3),M.shoes);shoe.position.set(s*.14,-.65,.12);shoe.castShadow=true;riderTorso.add(shoe);}

const state={x:0,z:31,y:.14,yaw:Math.PI,vy:0,speed:0,onGround:true,air:0,airMax:0,score:0,combo:0,bailed:false,started:false,trickSpin:0,trickName:'',grind:0};
const keys={};let stickX=0,stickY=0,camYaw=0,camPitch=.18,camDistance=7,lastTime=performance.now(),toastTimer=0,landingTrick=false,crashCooldown=0;
const speedEl=document.querySelector('#speed'),airEl=document.querySelector('#airtime'),scoreEl=document.querySelector('#score'),comboText=document.querySelector('#comboText');
const trickToast=document.querySelector('#trickToast'),bailToast=document.querySelector('#bailToast');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function groundAt(x,z){let h=(Math.abs(x)<46&&Math.abs(z)<40)?.13:0;
 for(const r of rampDefs){if(Math.abs(x-r.x)>r.w/2||r.dir*(z-r.z)<0||r.dir*(z-r.z)>r.len)continue;const t=clamp(r.dir*(z-r.z)/r.len,0,1);h=Math.max(h,.13+r.height*t*t*(3-2*t));}
 return h;}
function groundNormal(x,z){const a=groundAt(x+.15,z),b=groundAt(x-.15,z),c=groundAt(x,z+.15),d=groundAt(x,z-.15);return new THREE.Vector3(-(a-b),.3,-(c-d)).normalize();}
function showToast(name,points,label='CLEAN LANDING'){document.querySelector('#trickName').textContent=name;document.querySelector('#scoreText').textContent='+'+points;document.querySelector('.toast-label').textContent=label;trickToast.classList.add('show');toastTimer=1.8;}
function startTrick(name,spin){if(state.bailed)return;state.trickName=name;state.trickSpin=spin;landingTrick=true;state.score+=25;}
function bail(){if(state.bailed)return;state.bailed=true;state.speed=0;state.vy=0;bailToast.classList.add('show');setTimeout(()=>bailToast.classList.remove('show'),2600);}
function reset(){state.x=0;state.z=31;state.y=groundAt(0,31);state.yaw=Math.PI;state.vy=0;state.speed=0;state.onGround=true;state.air=0;state.airMax=0;state.bailed=false;state.trickSpin=0;state.grind=0;landingTrick=false;bailToast.classList.remove('show');scooter.rotation.set(0,0,0);}
function pressAction(a){if(a==='hop'&&state.onGround&&!state.bailed){state.vy=6.1+Math.min(state.speed*.06,.8);state.onGround=false;state.air=0;state.airMax=0;state.grind=0;}
 if(a==='trickLeft')startTrick('BARSPIN',Math.PI*2);
 if(a==='trickRight')startTrick('TAILWHIP',-Math.PI*2);
 if(a==='flip')startTrick('BACKFLIP',Math.PI*2);
 if(a==='reset')reset();
}
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.repeat)return;if(e.code==='Space')pressAction('hop');if(e.code==='KeyQ')pressAction('trickLeft');if(e.code==='KeyE')pressAction('trickRight');if(e.code==='KeyF')pressAction('flip');if(e.code==='KeyR')reset();if(e.code==='KeyC')cycleCamera();if(e.code==='KeyM')toggleMap();});
window.addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastPointer={x:0,y:0};canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0){dragging=true;lastPointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;camYaw-=(e.clientX-lastPointer.x)*.004;camPitch=clamp(camPitch+(e.clientY-lastPointer.y)*.003,-.2,.7);lastPointer={x:e.clientX,y:e.clientY};});
canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('wheel',e=>camDistance=clamp(camDistance+e.deltaY*.006,5,11),{passive:true});
function cycleCamera(){camDistance=camDistance<6.5?9.6:camDistance>8.5?6:7.5;}
function toggleMap(){document.querySelector('#mapOverlay').classList.toggle('open');}
document.querySelector('#cameraBtn').onclick=cycleCamera;document.querySelector('#mapBtn').onclick=toggleMap;document.querySelector('#closeMap').onclick=toggleMap;
document.querySelector('#settingsBtn').onclick=()=>document.querySelector('#settingsModal').classList.add('open');
document.querySelector('#closeSettings').onclick=document.querySelector('#resumeBtn').onclick=()=>document.querySelector('#settingsModal').classList.remove('open');
document.querySelector('#cameraRange').oninput=e=>camDistance=+e.target.value;
document.querySelector('#riderSelect').onchange=e=>{const colors={coral:'#d57c63',mint:'#9ac5aa',blue:'#5279ac'};riderShirt.color.set(colors[e.target.value]);};
document.querySelector('#deckSelect').onchange=e=>{const colors={silver:'#aab5b2',gold:'#c6a76b',black:'#39413f'};M.metal.color.set(colors[e.target.value]);};
document.querySelector('#dropIn').onclick=()=>{state.started=true;document.querySelector('#intro').classList.add('hide');};
document.querySelector('#bailToast').onclick=reset;
// Touch joystick and action buttons work on phones and tablets without browser gestures.
const joy=document.querySelector('#joystick'),knob=joy.querySelector('.joy-knob');let joyPointer=null;
function updateJoy(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=35,len=Math.hypot(dx,dy),f=Math.min(1,max/len||0);stickX=dx*f/max;stickY=dy*f/max;knob.style.left=`calc(50% + ${stickX*30}px)`;knob.style.top=`calc(50% + ${stickY*30}px)`;}
joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(joyPointer);updateJoy(e);});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)updateJoy(e);});const releaseJoy=()=>{joyPointer=null;stickX=stickY=0;knob.style.left='50%';knob.style.top='50%';};joy.addEventListener('pointerup',releaseJoy);joy.addEventListener('pointercancel',releaseJoy);
for(const btn of document.querySelectorAll('.touch-btn')){const action=btn.dataset.action;btn.addEventListener('pointerdown',e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);if(action==='brake')keys.TouchBrake=true;else pressAction(action);});for(const ev of ['pointerup','pointercancel'])btn.addEventListener(ev,()=>{if(action==='brake')keys.TouchBrake=false;});}

function update(dt){
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)trickToast.classList.remove('show');}
 if(!state.started)return;
 if(state.bailed){if(keys.KeyR)reset();return;}
 const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-stickY;
 const steer=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stickX;
 const braking=keys.Space&& !state.onGround||keys.ShiftLeft||keys.TouchBrake;
 if(forward>0)state.speed=Math.min(14,state.speed+8.2*forward*dt);
 if(forward<0)state.speed=Math.max(-4,state.speed+8.5*forward*dt);
 state.speed*=Math.exp(-(braking?3.5:.55)*dt);if(Math.abs(state.speed)<.025)state.speed=0;
 const turnScale=.16+Math.min(Math.abs(state.speed)/8,1)*.78;
 state.yaw+=steer*turnScale*dt*Math.sign(state.speed||1);
 const dirX=Math.sin(state.yaw),dirZ=Math.cos(state.yaw);state.x+=dirX*state.speed*dt;state.z+=dirZ*state.speed*dt;
 // Soft world edge: leave the skatepark and cruise the empty service roads, but keep the session playable.
 if(Math.abs(state.x)>105||Math.abs(state.z)>105){state.x=clamp(state.x,-105,105);state.z=clamp(state.z,-105,105);state.speed*=.55;}
 const g=groundAt(state.x,state.z);const wasAirborne=!state.onGround;
 if(!state.onGround){state.vy-=16.4*dt;state.y+=state.vy*dt;state.air+=dt;state.airMax=Math.max(state.airMax,state.air);}
 const railTouch=rails.find(r=>{const dx=state.x-r.x,dz=state.z-r.z;const along=r.axis==='z'?Math.abs(dz)<r.length/2+.35:Math.abs(dx)<r.length/2+.35;return along&&Math.hypot(dx,dz)<.65&&state.y<r.y+.28&&state.y>r.y-.58&&Math.abs(state.speed)>1.5;});
 if(railTouch&&state.onGround){state.grind=Math.min(2,state.grind+dt);state.y=railTouch.y-.18;state.speed*=Math.exp(-.12*dt);state.onGround=true;}
 if(state.y<=g){if(!state.onGround){const impact=-state.vy;state.y=g;state.vy=0;state.onGround=true;if(state.air>.12){if(impact>10.4&&state.speed>5.5){bail();}else{const points=Math.round((state.airMax*120+Math.abs(state.trickSpin)*42+Math.abs(state.speed)*18)*(state.trickName?1.7:1));state.score+=points;state.combo++;showToast(state.trickName||'CLEAN AIR',points,state.trickName?'TRICK LANDED':'CLEAN LANDING');if(state.grind>.25){state.score+=Math.round(state.grind*170);showToast('50–50 GRIND',Math.round(state.grind*170),'LOCKED IN');}state.trickName='';landingTrick=false;state.trickSpin=0;}state.air=0;state.airMax=0;state.grind=0;}}
 else{state.y=g;state.onGround=true;}}
 if(state.y< -8){bail();}
 const slope=groundNormal(state.x,state.z);scooter.position.set(state.x,state.y,state.z);scooter.rotation.order='YXZ';scooter.rotation.y=state.yaw;
 const airborne=!state.onGround;const trickAmount=airborne?Math.sin((state.air||0)*Math.PI*2)*.12:0;
 scooter.rotation.x=airborne?clamp(-state.vy*.045,-.45,.45)+trickAmount:Math.atan2(slope.z,slope.y)*.45;
 scooter.rotation.z=(airborne?0:Math.atan2(-slope.x,slope.y)*.4)+clamp(-steer*.1,-.16,.16);
 deck.rotation.y=airborne?state.trickSpin*clamp(state.air/.55,0,1):0;
 riderTorso.rotation.z=-steer*.1+(airborne?Math.sin(state.air*7)*.08:0);riderTorso.rotation.x=airborne?-.22+Math.sin(state.air*4)*.1:-.12;
 const wheelSpin=state.speed*dt/.255;rearWheel.rotation.x+=wheelSpin;frontWheel.rotation.x+=wheelSpin;fork.rotation.y=steer*.23;
 // Soft follow cam with free orbit, low horizon and enough lead to read each landing.
 const cy=camPitch;const followYaw=state.yaw+camYaw;const horizontal=Math.cos(cy)*camDistance;
 const target=new THREE.Vector3(state.x,state.y+1.18,state.z);const desired=new THREE.Vector3(state.x-Math.sin(followYaw)*horizontal,state.y+2.05+Math.sin(cy)*camDistance,state.z-Math.cos(followYaw)*horizontal);
 camera.position.lerp(desired,1-Math.exp(-5*dt));camera.lookAt(target);
 speedEl.textContent=Math.round(Math.abs(state.speed)*3.6);airEl.textContent=state.onGround?'0.0':state.air.toFixed(1);scoreEl.textContent=String(state.score).padStart(6,'0');comboText.textContent=state.grind>.2?'50–50 GRIND':state.combo>1?`${state.combo} TRICK STREAK`:'KEEP IT FLOWING';
 document.querySelector('#coords').textContent=`${(34.02+state.z*.0003).toFixed(2)}° N  ${(118.28+state.x*.0003).toFixed(2)}° W`;
 document.querySelector('#spotLabel').textContent=state.grind>.2?'RAIL LINE':Math.abs(state.x)<15&&Math.abs(state.z)<12?'THE BOWL':Math.abs(state.x)<34&&Math.abs(state.z)<30?'THE YARD':'SOUTH DISTRICT';
}

camera.position.set(0,5.2,39);camera.lookAt(0,1,31);
function frame(now){const dt=Math.min((now-lastTime)/1000,.04);lastTime=now;update(dt);renderer.render(scene,camera);requestAnimationFrame(frame);}
requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);});
setTimeout(()=>document.querySelector('#loading').classList.add('done'),900);
