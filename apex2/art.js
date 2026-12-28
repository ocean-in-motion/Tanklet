/* Operation Apex (rebuild): artwork, copied unchanged from the original Apex so every vehicle and weapon looks the same. */
// AGM-65D Maverick (IR guided): fat body, dark seeker dome, long wings, small tail fins
function drawAGM65(x,y,a){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(1.25,1.25);
  const fl=6+Math.random()*5;ctx.fillStyle='rgba(255,170,60,.85)';ctx.beginPath();ctx.moveTo(-10,-2);ctx.lineTo(-10-fl,0);ctx.lineTo(-10,2);ctx.fill();ctx.fillStyle='#fff6d0';ctx.beginPath();ctx.ellipse(-10.5,0,1.8,1.1,0,0,7);ctx.fill();
  ctx.fillStyle='#5b666c';ctx.beginPath();ctx.moveTo(-6,-2.6);ctx.lineTo(1,-2.6);ctx.lineTo(-4,-8);ctx.lineTo(-7.5,-8);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-6,2.6);ctx.lineTo(1,2.6);ctx.lineTo(-4,8);ctx.lineTo(-7.5,8);ctx.closePath();ctx.fill();
  ctx.fillStyle='#4a5459';ctx.fillRect(-10.5,-5,2.6,10);
  const g=ctx.createLinearGradient(0,-3,0,3);g.addColorStop(0,'#8f9ba1');g.addColorStop(.5,'#c3ccd0');g.addColorStop(1,'#7d898f');ctx.fillStyle=g;rr(-10,-3,15,6,1.2);ctx.fill();ctx.strokeStyle='#2f383d';ctx.lineWidth=.9;ctx.stroke();
  ctx.fillStyle='#e0b23a';ctx.fillRect(-1.5,-3,1.2,6);
  ctx.fillStyle='#1d2427';ctx.beginPath();ctx.moveTo(5,-3);ctx.quadraticCurveTo(9.5,-3,9.5,0);ctx.quadraticCurveTo(9.5,3,5,3);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(180,220,255,.55)';ctx.beginPath();ctx.ellipse(7.2,-1,1.3,.8,0,0,7);ctx.fill();ctx.restore()}
function drawJetFlares(){for(const f of JF){const k=f.t/f.T,fl=.7+.3*Math.sin(clock*40+f.x);ctx.save();ctx.globalAlpha=Math.min(1,k*1.6);
    const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,14);g.addColorStop(0,`rgba(255,250,220,${.95*fl})`);g.addColorStop(.35,'rgba(255,190,80,.6)');g.addColorStop(1,'rgba(255,120,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,14,0,7);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(f.x,f.y,2.6,0,7);ctx.fill();ctx.restore()}}
// top-down fighter jet (F-35 style), smaller than a tank because it's up high
const JET_HALF=[[15.5,0],[13.4,-0.65],[11.2,-1.4],[8,-2.1],[5.2,-2.55],[5.2,-5],[2.6,-5.15],[-3,-5.15],[-8.2,-12.5],[-11.6,-12.5],[-13.5,-5.1],[-14.2,-4.5],[-17.6,-8],[-20.2,-8],[-20.6,-2.6],[-17.9,-1.7],[-18.4,0]];
function jetPath(c){c.beginPath();JET_HALF.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));for(let i=JET_HALF.length-1;i>=0;i--){const[x,y]=JET_HALF[i];c.lineTo(x,-y)}c.closePath()}
function drawJetAt(c,x,y,h,acc,alpha,sc=1){c.save();c.globalAlpha=alpha*.3;c.translate(x+9,y+13);c.rotate(h);c.scale(.82*sc,.82*sc);c.fillStyle='#000';jetPath(c);c.fill();c.restore();
  c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(h);c.scale(sc,sc);
  const g=c.createLinearGradient(0,-13,0,13);g.addColorStop(0,'#58646b');g.addColorStop(.5,'#8e9aa1');g.addColorStop(1,'#58646b');c.fillStyle=g;jetPath(c);c.fill();
  c.strokeStyle='#262e33';c.lineWidth=1.1;c.lineJoin='round';c.stroke();
  c.fillStyle=acc;for(const sg of[-1,1]){c.beginPath();c.moveTo(-17.6,sg*8);c.lineTo(-20.2,sg*8);c.lineTo(-20.3,sg*6.6);c.lineTo(-16.2,sg*6.6);c.closePath();c.fill();c.beginPath();c.moveTo(-8.2,sg*12.5);c.lineTo(-11.6,sg*12.5);c.lineTo(-11.9,sg*10.9);c.lineTo(-7.2,sg*10.9);c.closePath();c.fill()}c.fillStyle='rgba(38,46,51,.55)';c.strokeStyle='#262e33';c.lineWidth=.6;for(const sg of[-1,1]){c.beginPath();c.moveTo(-11.6,sg*3.3);c.lineTo(-12.7,sg*3);c.lineTo(-19.6,sg*5.2);c.lineTo(-18.7,sg*5.7);c.closePath();c.fill();c.stroke()}c.fillStyle='#3a4247';c.beginPath();c.ellipse(-18.2,0,1.1,1.8,0,0,7);c.fill();
  for(const sg of[-1,1]){c.fillStyle='#10161a';c.beginPath();c.moveTo(5.3,sg*2.6);c.lineTo(5.3,sg*4.95);c.lineTo(4.4,sg*4.9);c.lineTo(4.4,sg*2.75);c.closePath();c.fill();c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=.6;c.beginPath();c.moveTo(4.4,sg*2.7);c.lineTo(-11,sg*3);c.stroke()}
  const cg=c.createLinearGradient(4.8,0,11.8,0);cg.addColorStop(0,'#7a5a1f');cg.addColorStop(1,'#e6c36a');c.fillStyle=cg;c.beginPath();c.ellipse(8.3,0,3.5,1.3,0,0,7);c.fill();
  c.fillStyle=`rgba(${40+Math.random()*70|0},${205+Math.random()*40|0},238,.9)`;c.beginPath();c.ellipse(-20.2,0,2.2+Math.random()*1.4,1.5,0,0,7);c.fill();c.restore()}
// the dark ring outside the battlefield
// cartoon top-down utility helicopter (Black Hawk style), nose points +x
function heliShape(c){c.beginPath();c.moveTo(16,0);c.quadraticCurveTo(15,-6.5,8,-7);c.lineTo(-8,-6.5);c.quadraticCurveTo(-12,-5,-13,-2.2);c.lineTo(-31,-1.6);c.lineTo(-31,1.6);c.lineTo(-13,2.2);c.quadraticCurveTo(-12,5,-8,6.5);c.lineTo(8,7);c.quadraticCurveTo(15,6.5,16,0);c.closePath()}
function drawHeliAt(c,x,y,h,acc,alpha,sc=1,t=null){const rot=(t&&t._rot!=null?t._rot:clock*26),tw=t&&t.tow!=null?t.tow:TOW_MAX;
  c.save();c.globalAlpha=alpha*.28;c.translate(x+5,y+7);c.rotate(h);c.scale(.9*sc,.9*sc);c.fillStyle='#000';heliShape(c);c.fill();c.fillRect(-3,-14,5,28);c.beginPath();c.arc(1,0,22,0,7);c.globalAlpha=alpha*.07;c.fill();c.restore();
  c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(h);c.scale(sc,sc);c.lineJoin='round';
  // stub wings: Hellfire rails (two each) and a rocket pod
  c.fillStyle='#4e5a46';c.strokeStyle='#20271d';c.lineWidth=1;c.beginPath();c.rect(-4,-15,5,30);c.fill();c.stroke();
  for(const sg of[-1,1]){c.fillStyle='#2d352a';c.beginPath();c.rect(-5,sg*7.5-1.8,8,3.6);c.fill();c.stroke();c.fillStyle='#14181a';c.beginPath();c.arc(3,sg*7.5,1.3,0,7);c.fill()}
  for(const sg of[-1,1])for(let k=0;k<2;k++){const n=sg<0?k:2+k,full=n<tw;c.fillStyle=full?'#97a37c':'#3a4436';c.beginPath();c.rect(-6,sg*(11.5+k*3)-1.3,9,2.6);c.fill();c.stroke();if(full){c.fillStyle='#e0b23a';c.fillRect(2.2,sg*(11.5+k*3)-1.3,.9,2.6)}}
  // tail boom, stabilizer, tail rotor
  c.fillStyle='#55634c';c.fillRect(-30,-6.5,4,13);c.strokeRect(-30,-6.5,4,13);c.fillStyle=acc;c.fillRect(-30,-6.5,4,3);c.fillRect(-30,3.5,4,3);
  const g=c.createLinearGradient(0,-7,0,7);g.addColorStop(0,'#46523f');g.addColorStop(.5,'#71806a');g.addColorStop(1,'#46523f');c.fillStyle=g;heliShape(c);c.fill();c.stroke();
  c.fillStyle=acc;c.fillRect(-20,-1.7,6,3.4);
  c.save();c.translate(-31,3.2);c.rotate(rot*1.7);c.strokeStyle='rgba(30,36,28,.8)';c.lineWidth=1.3;c.beginPath();c.moveTo(-4,0);c.lineTo(4,0);c.moveTo(0,-4);c.lineTo(0,4);c.stroke();c.restore();
  // cockpit glass and engine humps
  const cg=c.createLinearGradient(8,0,16,0);cg.addColorStop(0,'#1f3d4a');cg.addColorStop(1,'#8fd3e6');c.fillStyle=cg;c.beginPath();c.moveTo(9,-5.5);c.quadraticCurveTo(15.5,-4.5,15.5,0);c.quadraticCurveTo(15.5,4.5,9,5.5);c.closePath();c.fill();
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=.7;c.beginPath();c.moveTo(10,-3.5);c.lineTo(14,-2);c.stroke();
  c.fillStyle='#3c4836';c.strokeStyle='#20271d';c.lineWidth=.9;c.beginPath();c.ellipse(-3,-2.6,5,2.2,0,0,7);c.fill();c.stroke();c.beginPath();c.ellipse(-3,2.6,5,2.2,0,0,7);c.fill();c.stroke();
  // main rotor: soft disc plus 4 blades
  c.fillStyle='rgba(210,225,215,.10)';c.beginPath();c.arc(1,0,23,0,7);c.fill();
  c.save();c.translate(1,0);c.rotate(rot);for(let i=0;i<4;i++){c.rotate(Math.PI/2);c.fillStyle='rgba(28,34,26,.82)';c.beginPath();c.moveTo(2,-1.4);c.lineTo(23,-1.1);c.lineTo(23,1.1);c.lineTo(2,1.4);c.closePath();c.fill()}
  c.fillStyle='#1c2219';c.beginPath();c.arc(0,0,2.6,0,7);c.fill();c.fillStyle=acc;c.beginPath();c.arc(0,0,1.2,0,7);c.fill();c.restore();
  c.restore()}
// AGM-114 Hellfire: laser-guided; the Hawk keeps a laser spot on the target and the missile homes on it
function drawTOW(b){const a=Math.atan2(b.vy,b.vx),o=b.owner;
  if(b.wired&&o&&o.alive){const ap=towAim(o);if(ap){ctx.save();if(o!==P)ctx.globalAlpha=.55;ctx.strokeStyle='rgba(255,60,60,.35)';ctx.lineWidth=.8;ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(ap.x,ap.y);ctx.stroke();ctx.setLineDash([]);
    const pl=.6+.4*Math.sin(clock*20);const g=ctx.createRadialGradient(ap.x,ap.y,0,ap.x,ap.y,9);g.addColorStop(0,`rgba(255,80,80,${.9*pl})`);g.addColorStop(1,'rgba(255,0,0,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(ap.x,ap.y,9,0,7);ctx.fill();ctx.fillStyle='#ff4040';ctx.beginPath();ctx.arc(ap.x,ap.y,1.8,0,7);ctx.fill();ctx.restore()}}
  ctx.save();ctx.translate(b.x,b.y);ctx.rotate(a);const fl=6+Math.random()*6;ctx.fillStyle='rgba(255,180,70,.9)';ctx.beginPath();ctx.moveTo(-9,-1.7);ctx.lineTo(-9-fl,0);ctx.lineTo(-9,1.7);ctx.fill();
  ctx.fillStyle='#4f5a44';for(const sg of[-1,1]){ctx.beginPath();ctx.moveTo(-8,sg*2.2);ctx.lineTo(-4.5,sg*2.2);ctx.lineTo(-6.5,sg*5.2);ctx.lineTo(-8.5,sg*5.2);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(2,sg*2.2);ctx.lineTo(4,sg*2.2);ctx.lineTo(3,sg*3.8);ctx.lineTo(2,sg*3.8);ctx.closePath();ctx.fill()}
  const g2=ctx.createLinearGradient(0,-2.3,0,2.3);g2.addColorStop(0,'#66734f');g2.addColorStop(.5,'#97a37c');g2.addColorStop(1,'#5f6b49');ctx.fillStyle=g2;ctx.strokeStyle='#283022';ctx.lineWidth=.7;rr(-9,-2.3,17,4.6,2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#e0b23a';ctx.fillRect(-1,-2.3,1,4.6);ctx.fillStyle='#1f2a2e';ctx.beginPath();ctx.arc(8,0,2.3,-Math.PI/2,Math.PI/2);ctx.fill();ctx.fillStyle='rgba(255,120,120,.8)';ctx.beginPath();ctx.arc(8.8,0,.9,0,7);ctx.fill();ctx.restore()}
// cartoon top-down M1 Abrams: long hull, wide flat turret, long gun
function drawAbramsAt(c,x,y,body,tur,acc,alpha,sc=1,trd=0){c.save();c.globalAlpha=alpha;c.translate(x,y);c.scale(sc,sc);
  c.save();c.rotate(body);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(2,2,21,14,0,0,7);c.fill();
  // tracks
  c.fillStyle='#22282b';c.beginPath();c.roundRect?c.roundRect(-19,-14,38,7,3):c.rect(-19,-14,38,7);c.fill();c.beginPath();c.roundRect?c.roundRect(-19,7,38,7,3):c.rect(-19,7,38,7);c.fill();
  c.fillStyle='#4a5357';const off=((trd||0)%5+5)%5;for(let k=-18+off;k<18;k+=5){c.fillRect(k,-14,1.8,7);c.fillRect(k,7,1.8,7)}
  // hull with side skirts
  const g=c.createLinearGradient(0,-9,0,9);g.addColorStop(0,'#a8925e');g.addColorStop(.5,'#cdb57e');g.addColorStop(1,'#a08a58');c.fillStyle=g;c.strokeStyle='#4a3e24';c.lineWidth=1;
  c.beginPath();c.moveTo(-17,-9);c.lineTo(15,-9);c.lineTo(19,-5);c.lineTo(19,5);c.lineTo(15,9);c.lineTo(-17,9);c.closePath();c.fill();c.stroke();
  c.fillStyle='rgba(0,0,0,.18)';c.fillRect(-16,-9,30,1.6);c.fillRect(-16,7.4,30,1.6);c.fillStyle='#8c784a';c.fillRect(-17,-5,3,10);
  c.restore();
  // turret (turns on its own)
  c.save();c.rotate(tur);
  c.fillStyle='#8f7b4c';c.fillRect(8,-1.8,25,3.6);c.fillStyle='#7a6840';c.fillRect(17,-2.6,5,5.2);c.fillStyle='#2b2418';c.fillRect(32,-1.4,2.2,2.8);
  const tg=c.createLinearGradient(0,-8,0,8);tg.addColorStop(0,'#b59d66');tg.addColorStop(.5,'#d8c18a');tg.addColorStop(1,'#ab9460');c.fillStyle=tg;c.strokeStyle='#4a3e24';c.lineWidth=1;
  c.beginPath();c.moveTo(-10,-8);c.lineTo(5,-8.5);c.lineTo(11,-4);c.lineTo(11,4);c.lineTo(5,8.5);c.lineTo(-10,8);c.lineTo(-12,5);c.lineTo(-12,-5);c.closePath();c.fill();c.stroke();
  c.fillStyle=acc;c.fillRect(-12,-5,2.4,10);c.fillStyle='#7d6b42';c.beginPath();c.arc(-3,-3.6,2.6,0,7);c.fill();c.stroke();c.beginPath();c.arc(-3,4,2,0,7);c.fill();
  c.fillStyle='rgba(255,255,255,.25)';c.fillRect(-8,-6.5,12,2);c.restore();
  c.restore()}
function drawDart(b){const a=Math.atan2(b.vy,b.vx);ctx.save();ctx.translate(b.x,b.y);ctx.rotate(a);ctx.fillStyle='rgba(255,210,120,.35)';ctx.fillRect(-14,-1,12,2);
  ctx.fillStyle='#e9eef0';ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-1.3);ctx.lineTo(-5,1.3);ctx.closePath();ctx.fill();ctx.fillStyle='#ff9f43';ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(-8.5,-2.6);ctx.lineTo(-7,0);ctx.lineTo(-8.5,2.6);ctx.closePath();ctx.fill();ctx.restore()}
function drawRocket(b){const a=Math.atan2(b.vy,b.vx);ctx.save();ctx.translate(b.x,b.y);ctx.rotate(a);const fl=5+Math.random()*5;ctx.fillStyle='rgba(255,190,80,.9)';ctx.beginPath();ctx.moveTo(-6,-1.2);ctx.lineTo(-6-fl,0);ctx.lineTo(-6,1.2);ctx.fill();
  ctx.fillStyle='#d6dacd';ctx.strokeStyle='#2b3226';ctx.lineWidth=.6;rr(-6,-1.3,11,2.6,1.2);ctx.fill();ctx.stroke();ctx.fillStyle='#8a2f2f';ctx.fillRect(3,-1.3,2,2.6);ctx.restore()}
