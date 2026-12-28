/* =====================================================================
   OPERATION APEX (rebuild) — in honor of Alexander
   ---------------------------------------------------------------------
   How it fits together:
   • VEH is the one table for the three vehicles. Buttons, keys 1-4, help
     text, tips, start spots, movement and weapons all come from it.
   • JET is the run. It is made fresh by apexRun() and thrown away by
     apexEnd(), so nothing leaks from one run into the next.
   • A player's vehicle is written in one place only: setCraft(). The host
     decides both vehicles before a level loads; the partner's screen
     learns them from the host's snapshot flags (heli / gtk).
   • Co-op: the partner picks a vehicle before the first level loads. The
     host runs everything; the partner sends button presses and sees its
     own gun rounds, darts and rockets at once.
   The battle engine (enemy tanks, walls, bullets, mines) is shared with
   the main game and reads: JET, JETG, t.jet, t.heli, t.gtk, b.air, b.gun,
   b.tow, b.rkt, b.dart, VM, JB, JF, jetFlareTgt, jetEngine, jetCrash.
   ===================================================================== */

/* ---------- names the rest of the game reads ---------- */
var JET=null,JETG=false;
const JB=[],JF=[],VM=[];
let JCRAFT=['jet','heli','tank'].includes(LS.get('apexCraft','jet'))?LS.get('apexCraft','jet'):'jet';
const AXBEST={jet:'jetBest',heli:'heliBest',tank:'tankBest'};
const axBestOf=c=>+LS.get(AXBEST[c]||'jetBest','0')||0;
let jetBest=Math.max(axBestOf('jet'),axBestOf('heli'),axBestOf('tank'));

/* ---------- numbers (same as the original Apex) ---------- */
const JET_SPD=205,JET_TURN=2.5,JET_MIS_MAX=3,JET_PAIR_GAP=.35,JET_PAIR_RL=3.5,JET_BOMB_CD=1.8,JET_ST_DUR=2.6,JET_ST_CD=9,JET_FL_DUR=2,JET_FL_CD=7;
const HELI_SPD=101,HELI_DRIFT=40,HELI_TURN=3,HELI_ACC=150,TOW_SPD=235,TOW_TURN=2.6,TOW_MAX=4,TOW_RANGE=W,TOW_RLD=1.6,TOW_FUSE=30,TOW_BLAST=56;
const RKT_SPD=380,RKT_CD=2.6,RKT_LIFE=1,RKT_BLAST=30,VM_CD=12,VM_ARM=1,VM_LIFE=20,VM_FUSE=22,VM_BLAST=34;
const TK_ST_DUR=6,TK_ST_CD=12,TK_IR_DUR=5,TK_IR_CD=10,DART_CD=.35,DART_SPD=450,TK_SPD_X=1.3;
const GUN_SPD=560,JET_HIT=24,JET_WS=.7;

/* ---------- airspace and camera ---------- */
const jetSc=()=>(innerWidth>=900&&matchMedia("(hover:hover) and (pointer:fine)").matches)?JET_WS:.86;
const JCAM={x:null,y:null};
const jetOn=()=>!!(JET||JETG);
function jetBounds(){const k=JET_WS,ox=W*(1-k)/2,oy=H*(1-k)/2,pad=14;return {x0:(pad-ox)/k,y0:(pad-oy)/k,x1:(W-pad-ox)/k,y1:(H-pad-oy)/k}}
const heliSafe=(x,y)=>x<0||y<0||x>W||y>H;
function jetView(){const s=jetSc(),fx=W*(1-JET_WS)/2,fy=H*(1-JET_WS)/2;
  if(s<=JET_WS+1e-6)return {s,ox:W*(1-s)/2,oy:H*(1-s)/2};
  const ax0=-fx/JET_WS,ay0=-fy/JET_WS,ax1=(W-fx)/JET_WS,ay1=(H-fy)/JET_WS,vw=W/s,vh=H/s;
  // follow your vehicle; once you're out, your partner; with nobody left, the middle
  const me=(P&&P.alive)?P:tanks.find(t=>t.isP&&t!==P&&t.alive)||null;
  let tx=me?me.x+Math.cos(me.body||0)*40:W/2,ty=me?me.y+Math.sin(me.body||0)*40:H/2;
  tx=Math.max(ax0+vw/2,Math.min(ax1-vw/2,tx));ty=Math.max(ay0+vh/2,Math.min(ay1-vh/2,ty));
  if(JCAM.x==null||Math.abs(JCAM.x-tx)>400){JCAM.x=tx;JCAM.y=ty}
  return {s,ox:W/2-JCAM.x*s,oy:H/2-JCAM.y*s,tx,ty}}
function jetCamStep(){const v=jetView();if(v.tx==null)return;JCAM.x+=(v.tx-JCAM.x)*.12;JCAM.y+=(v.ty-JCAM.y)*.12}

/* ---------- a player's vehicle: written here and nowhere else ---------- */
const craftOf=t=>!t?null:t.gtk?'tank':t.heli?'heli':t.jet?'jet':null;
function setCraft(t,c){t.gtk=c==='tank'?1:0;t.heli=c==='heli';t.jet=c==='tank'?0:1}
const myCraft=()=>craftOf(P)||(JET?JET.c1:JCRAFT)||'jet';
// every timer a vehicle uses, back to its start
function resetGear(t){Object.assign(t,{cd:0,cdMx:1,msN:0,gcd:0,heat:0,over:0,bcd:0,stealth:0,stCd:0,flCd:0,ncol:t.jet?3:0,
  tow:TOW_MAX,trl:0,rl:0,hov:0,rkCd:0,vmCd:0,hurt:0,dmgT:null,spd:null,_hpx:null,_rot:0,dcd:0,_jx:null,_gx:null});if(t.pw)t.pw.armor=false}

/* ---------- the three vehicles ---------- */
const AXI={ // button icons (same pictures as before)
  missile:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke-linejoin="round"><path d="M19 5l-9 9-3-1-2 2 3 1 1 3 2-2-1-3 9-9z" fill="#a9b3b8" stroke="#eaf6f8" stroke-width="1.4"/><path d="M5 19l-2 2" stroke="#ffb35c" stroke-width="2.2" stroke-linecap="round"/></svg>',
  stealth:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#c4f7fd" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c5 0 8.5 4.2 9.5 7-.4 1.1-1.2 2.5-2.4 3.8M6.6 6.6C4.6 8 3.1 10 2.5 12c1 2.8 4.5 7 9.5 7 1.8 0 3.4-.5 4.8-1.3"/></svg>',
  flares:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke-linecap="round"><path d="M12 13l-6 7M12 13l-2 8M12 13l2 8M12 13l6 7" stroke="#ffb35c" stroke-width="1.8"/><circle cx="6" cy="20" r="1.6" fill="#ffe08a"/><circle cx="10" cy="21" r="1.6" fill="#ffe08a"/><circle cx="14" cy="21" r="1.6" fill="#ffe08a"/><circle cx="18" cy="20" r="1.6" fill="#ffe08a"/><path d="M12 3l2 6-2 3-2-3z" fill="#c4d0d6"/></svg>',
  bomb:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke-linejoin="round"><path d="M12 3v3" stroke="#3a2203" stroke-width="2" stroke-linecap="round"/><path d="M9 6h6l-1 2h-4z" fill="#3a2203"/><rect x="8.5" y="8" width="7" height="11" rx="3.5" fill="#3a2203"/><path d="M8.5 13h7" stroke="#d8b43a" stroke-width="1.4"/></svg>',
  rockets:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke-linecap="round"><path d="M4 8h11M4 12h13M4 16h11" stroke="#d6dacd" stroke-width="2.2"/><path d="M15 8l3 0M17 12l3 0M15 16l3 0" stroke="#ff8f6b" stroke-width="2.2"/></svg>',
  volcano:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none"><circle cx="7" cy="15" r="3" fill="#55603f" stroke="#1d2418" stroke-width="1.2"/><circle cx="16" cy="11" r="3" fill="#55603f" stroke="#1d2418" stroke-width="1.2"/><circle cx="14" cy="19" r="2.4" fill="#55603f" stroke="#1d2418" stroke-width="1.2"/><path d="M12 3v4M9 5l3-2 3 2" stroke="#3a2203" stroke-width="1.8" stroke-linecap="round"/></svg>',
  ir:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#ff8a7a" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="#ff5a4a" stroke="none"/></svg>',
  dart:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke-linecap="round"><path d="M4 20L17 7" stroke="#e9eef0" stroke-width="2.2"/><path d="M17 7l3-3M15 5l4 0M19 9l0-4" stroke="#ff9f43" stroke-width="2"/><path d="M4 20l2.5-1M4 20l1-2.5" stroke="#ff9f43" stroke-width="2"/></svg>'};
AXI.hellfire=AXI.missile; // the Hawk's Hellfire uses the same missile picture as before
const VEH={
  jet:{name:'Lightning II',sub:'Fast · missiles · bomb · stealth',air:true,
    slots:[{el:'jmi',act:'missile',label:'AGM-65D'},{el:'jst',act:'stealth',label:'Stealth'},{el:'jfl',act:'flares',label:'Flares'},{el:'jbo',act:'bomb',label:'Bomb'}],
    help:['<b>Always flying.</b> Steer with the stick. It turns slowly, and bounces off the airspace edge if you don\'t turn in time.','<b>Tap or hold the battlefield</b> to fire the machine gun straight ahead. It takes 3 hits to stop a tank, and it overheats if you hold it too long.','<b>AGM-65D</b> fires IR-guided Maverick missiles at the nearest tank, two at a time.','<b>Bomb</b> drops a GBU-49 Paveway II.','<b>Stealth</b> makes you invisible for a few seconds.','<b>Flares</b> pop hot decoys behind you. Tanks lock onto them, and their shots burn up in them.','In co-op, don\'t fly into your partner!'],
    tipPC:'Click or hold to fire · WASD to fly · 1–4 for Missile, Stealth, Flares, Bomb',tip:'Tap or hold to fire the gun · steer with the stick'},
  heli:{name:'Hawk',sub:'Slow · hovers · Hellfires · rockets · mines',air:true,
    slots:[{el:'jmi',act:'hellfire',label:'Hellfire'},{el:'jst',act:'rockets',label:'Rockets'},{el:'jfl',act:'flares',label:'Flares'},{el:'jbo',act:'volcano',label:'Volcano'}],
    help:['<b>Slow and steady.</b> Steer with the stick. Let go over the dark <b>safe airspace</b> around the battlefield to hover. Over the battlefield it keeps drifting forward.','<b>Tap or hold the battlefield</b> to fire the machine gun straight ahead.','<b>Hellfire</b> is laser guided. Keep your finger or mouse on a tank and the red laser dot leads the missile in. It blows up near a tank and hits a wide area. One in the air at a time.','<b>4 Hellfires.</b> Hover in the safe airspace to reload them, one at a time.','<b>Rockets</b> fire a salvo of 4 unguided rockets straight ahead.','<b>Volcano</b> scatters 6 anti-tank mines around you. They arm in a second, only hurt enemy tanks, and self-destruct after 20 seconds.','<b>Flares</b> pop hot decoys behind you.','<b>Takes 2 hits.</b> The first hit damages it: it stalls, bursts away, then flies a little slower. In co-op, don\'t fly into your partner!'],
    tipPC:'Click or hold to fire · WASD to fly · let go over the dark airspace to hover · 1–4 for weapons',tip:'Tap or hold to fire · let go of the stick over the dark airspace to hover'},
  tank:{name:'Abrams',sub:'Ground · shots · darts · bomb · infrared',air:false,
    slots:[{el:'jdt',act:'dart',label:'Darts'},{el:'jst',act:'stealth',label:'Stealth'},{el:'jir',act:'ir',label:'Infrared'},{el:'jbo',act:'bomb',label:'Bomb'}],
    help:['<b>M1 Abrams.</b> Drive with the stick at regular Tanklet speed. It stays on the battlefield, and planes fly over it.','<b>Tap the battlefield</b> to fire regular Tanklet shots.','<b>Darts</b> fire fast shots that fly straight and don\'t bounce. They never run out.','<b>Bomb</b> lays the regular Tanklet bomb.','<b>Stealth</b> hides you for 6 seconds. Tanks lose track of you and their shots pass through.','<b>Infrared</b> turns everything red for 5 seconds so you can spot ghost tanks and planes in stealth.','One hit takes you down.'],
    tipPC:'Click to fire · WASD to drive · 1–4 for Darts, Stealth, Infrared, Bomb',tip:'Tap to fire · drive with the stick'}};
// where each vehicle starts a level (the map already put the player on its start square)
function spawnAt(t,c){const B=jetBounds(),mid={x:W/2,y:H/2};
  if(c==='heli'){t.x=B.x0+24;t.y=Math.max(B.y0+30,Math.min(B.y1-30,t.y));t.body=t.tur=t.aimA=0;t.spd=0;
    const o=t===P?P2:P;if(o&&o.heli&&Math.abs(o.x-t.x)<40&&Math.abs(o.y-t.y)<50)t.y=Math.max(B.y0+30,Math.min(B.y1-30,o.y+(o.y<H/2?60:-60)))}
  else if(c==='jet'){t.body=t.tur=t.aimA=ang(t,mid)+(t===P2?.6:0)}}

/* ---------- guns, missiles, bombs and powers (the host runs these) ---------- */
const live=t=>(phase==='play'||phase==='won')&&!paused&&t&&t.alive;
function axGun(t,quiet){if(!live(t)||t.gtk||(t.gcd||0)>0)return;if(t.over){if(!quiet&&t===P)play('empty');return}
  t.gcd=t.heli?.17:.075;t.heat=(t.heat||0)+(t.heli?.094:.07);
  if(t.heat>=1){t.heat=1;t.over=1;puff(t.x,t.y,8,'#9aa4aa');if(t===P){play('empty');if(!window.__hotTold){window.__hotTold=1;toast('Gun overheated! Let it cool.')}}}
  const a=t.body+(Math.random()-.5)*.05,x=t.x+Math.cos(t.body)*16,y=t.y+Math.sin(t.body)*16;
  bullets.push({x,y,vx:Math.cos(a)*GUN_SPD,vy:Math.sin(a)*GUN_SPD,b:0,owner:t,age:0,trail:0,air:1,gun:1});
  parts.push({x,y,vx:0,vy:0,life:.06,max:.06,r:4,c:'#fff3c4',g:0});ovPlay('jet_gun',()=>play('shot',t===P?.45:.25),t===P?.8:.5);if(t===P)buzz(4)}
const AXDO={
  missile(t){if(t.cd>0||bullets.filter(b=>b.owner===t&&b.air&&b.missile).length>=JET_MIS_MAX)return false;
    if((t.cd||0)<-(JET_PAIR_RL-JET_PAIR_GAP))t.msN=0;t.msN=(t.msN||0)+1;if(t.msN>=2){t.msN=0;t.cd=t.cdMx=JET_PAIR_RL}else t.cd=t.cdMx=JET_PAIR_GAP;
    const a=t.body,x=t.x+Math.cos(a)*14,y=t.y+Math.sin(a)*14;bullets.push({x,y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,b:0,owner:t,age:0,trail:0,missile:1,air:1});
    muzzleFx(x,y,a);emit({e:'f',x:r1(x),y:r1(y),a:r2(a)});ovPlay('jet_missile',()=>{if(!sp('missile',t===P?.6:.4))play('shot')},t===P?1:.6);if(t===P)buzz(10)},
  hellfire(t){if(t.tow==null)t.tow=TOW_MAX;if(t.tow<=0||bullets.some(b=>b.tow&&b.owner===t&&b.wired)){if(t===P&&t.tow<=0)toast('Out of Hellfires. Hover in the dark safe airspace to reload.');return false}
    t.tow--;t.tside=-(t.tside||1);const h=t.body,sd=t.tside,x=t.x+Math.cos(h)*4-Math.sin(h)*sd*13,y=t.y+Math.sin(h)*4+Math.cos(h)*sd*13;
    bullets.push({x,y,lx:x,ly:y,vx:Math.cos(h)*TOW_SPD*.6,vy:Math.sin(h)*TOW_SPD*.6,b:0,owner:t,age:0,trail:0,missile:0,air:1,tow:1,wired:1,side:sd});
    puff(x,y,6,'#cfd6da');emit({e:'f',x:r1(x),y:r1(y),a:r2(h)});ovPlay('jet_missile',()=>{if(!sp('missile',t===P?.6:.4))play('shot')},t===P?1:.6);if(t===P)buzz(10)},
  stealth(t){if((t.stCd||0)>0)return false;const tk=!!t.gtk;t.stealth=tk?TK_ST_DUR:JET_ST_DUR;t.stCd=tk?TK_ST_CD:JET_ST_CD;puff(t.x,t.y,tk?12:10,'#8a969c');
    ovPlay('jet_stealth',()=>{if(!sp('smoke',t===P?.8:.5))osc(900,300,.3,'sine',.05)},t===P?1:.6);if(t===P)buzz(20)},
  flares(t){if((t.flCd||0)>0)return false;t.flCd=JET_FL_CD;flareBurst(t.x,t.y,t.body,true);emit({e:'jfl',x:r1(t.x),y:r1(t.y),a:r2(t.body)});
    ovPlay('jet_flares',()=>{if(!sp('missile',t===P?.4:.3))osc(1600,500,.25,'sawtooth',.05)},t===P?1:.6);if(t===P)buzz([10,20,10])},
  bomb(t){if(t.gtk){if(!layMine(t))return false;return}if(phase!=='play')return false;if((t.bcd||0)>0)return false;
    t.bcd=JET_BOMB_CD;const b={x:t.x,y:t.y,vx:Math.cos(t.body)*JET_SPD*.45,vy:Math.sin(t.body)*JET_SPD*.45,t:.9,T:.9,owner:t};JB.push(b);
    ovPlay('jet_bomb',()=>play('drop'),t===P?1:.6);if(t===P)buzz(15);emit({e:'gb',x:r1(b.x),y:r1(b.y),vx:r1(b.vx),vy:r1(b.vy)})},
  rockets(t){if((t.rkCd||0)>0)return false;t.rkCd=RKT_CD;
    for(let i=0;i<4;i++)setTimeout(()=>{if(!t.alive||!jetOn())return;const sd=i%2?1:-1,h=t.body+(Math.random()-.5)*.04,x=t.x+Math.cos(h)*4-Math.sin(h)*sd*7.5,y=t.y+Math.sin(h)*4+Math.cos(h)*sd*7.5;
      bullets.push({x,y,vx:Math.cos(h)*RKT_SPD,vy:Math.sin(h)*RKT_SPD,b:0,owner:t,age:0,trail:0,air:1,rkt:1});puff(x,y,3,'#cfd6da');ovPlay('heli_rockets',()=>play('shot',t===P?.5:.3),t===P?.9:.5)},i*90);
    if(t===P)buzz([6,30,6,30,6])},
  volcano(t){if((t.vmCd||0)>0)return false;t.vmCd=VM_CD;const h=t.body;
    for(let i=0;i<6;i++){const sd=i%2?1:-1,along=(i>>1)-1,a=h+sd*Math.PI/2+(Math.random()-.5)*.5,s=70+Math.random()*60;
      VM.push({x:t.x+Math.cos(h)*along*8,y:t.y+Math.sin(h)*along*8,vx:Math.cos(a)*s+Math.cos(h)*(t.spd||0)*.5,vy:Math.sin(a)*s+Math.sin(h)*(t.spd||0)*.5,t:0,arm:VM_ARM,own:t})}
    while(VM.length>24)VM.shift();puff(t.x,t.y,8,'#9aa4a0');ovPlay('heli_volcano',()=>play('drop'),t===P?1:.6);if(t===P)buzz(14)},
  dart(t){if((t.dcd||0)>0)return false;const a=t.tur||0,x=t.x+Math.cos(a)*20,y=t.y+Math.sin(a)*20;
    bullets.push({x,y,vx:Math.cos(a)*DART_SPD,vy:Math.sin(a)*DART_SPD,b:0,owner:t,age:0,trail:0,dart:1,fast:1});t.recoil=1;t.dcd=DART_CD;
    muzzleFx(x,y,a);emit({e:'f',x:r1(x),y:r1(y),a:r2(a)});play('shot',t===P?.55:.35);if(t===P)buzz(6)}};
// which buttons each vehicle may use (anything else is ignored)
const AXACTS={jet:['missile','stealth','flares','bomb'],heli:['hellfire','rockets','flares','volcano'],tank:['dart','stealth','ir','bomb']};
// the host's partner: its shots leave from where its vehicle really is right now
function axAtPartner(t,fn){const i=NET.inp;if(!(NET.mode==='host'&&t===P2&&i&&i.x!=null&&i.wc===NET.wc))return fn();
  const sv={x:t.x,y:t.y,body:t.body,tur:t.tur,aimA:t.aimA},age=Math.min(.3,Math.max(0,(performance.now()-(NET.inpT||0))/1000+(NET.rtt||120)/2000));
  t.x=i.x+(i.vx||0)*age;t.y=i.y+(i.vy||0)*age;if(i.b!=null){t.body=i.b;t.tur=t.aimA=t.jet?i.b:(i.tu!=null?i.tu:t.tur)}
  try{return fn()}finally{Object.assign(t,sv)}}
// host or solo: do a button for a player (yours, or the partner's when its press arrives)
function axDo(t,act){if(!live(t))return;const c=craftOf(t);if(!c||!AXACTS[c].includes(act))return;
  if(act==='ir'){if(t===P)tankIR();return}
  const r=axAtPartner(t,()=>AXDO[act](t));if(r===false&&t===P)play('empty')}

/* ---------- the partner's own screen: cooldowns shown right away ---------- */
const GCD={};const gcdLeft=k=>Math.max(0,(GCD[k]||0)-performance.now())/1000;
const GMS={n:0,until:0,mx:1};
function guestPress(act){if(!P||!P.alive||!(phase==='play'||phase==='won'))return;const c=craftOf(P);if(!c||!AXACTS[c].includes(act))return;
  if(act==='ir'){tankIR();return}
  const now=performance.now(),cdOf={stealth:c==='tank'?TK_ST_CD:JET_ST_CD,flares:JET_FL_CD,bomb:c==='jet'?JET_BOMB_CD:0,rockets:RKT_CD,volcano:VM_CD,dart:DART_CD};
  if(act==='missile'){if(now<GMS.until){play('empty');return}if(now-GMS.until>(JET_PAIR_RL-JET_PAIR_GAP)*1000)GMS.n=0;GMS.n++;GMS.mx=GMS.n>=2?JET_PAIR_RL:JET_PAIR_GAP;if(GMS.n>=2)GMS.n=0;GMS.until=now+GMS.mx*1000}
  else if(act==='hellfire'){if((P.tow??TOW_MAX)<=0){play('empty');toast('Out of Hellfires. Hover in the dark safe airspace to reload.');return}}
  else{if(gcdLeft(act)>0){play('empty');return}if(cdOf[act])GCD[act]=now+cdOf[act]*1000}
  if(act==='bomb'&&c==='tank'){netAct({a:'b'});return}
  netAct({a:'u',id:act});echoShot(act)}
// your own darts, rockets and gun rounds appear on your screen at once (the host still decides the hits)
const ECHO=[];
function echoShot(act){const me=P;if(!me)return;
  if(act==='dart'){const a=me.tur||0;ECHO.push({x:me.x+Math.cos(a)*20,y:me.y+Math.sin(a)*20,vx:Math.cos(a)*DART_SPD,vy:Math.sin(a)*DART_SPD,b:0,owner:me,age:0,trail:0,dart:1,fast:1,lg:1})}
  if(act==='rockets')for(let i=0;i<4;i++)setTimeout(()=>{if(!P||!P.alive)return;const sd=i%2?1:-1,h=P.body,x=P.x+Math.cos(h)*4-Math.sin(h)*sd*7.5,y=P.y+Math.sin(h)*4+Math.cos(h)*sd*7.5;
    ECHO.push({x,y,vx:Math.cos(h)*RKT_SPD,vy:Math.sin(h)*RKT_SPD,b:0,owner:P,age:0,trail:0,air:1,rkt:1,lg:1})},i*90)}
function echoStep(dt){const me=P&&P.role===2?P:null;if(!JETG||!me){ECHO.length=0;return}
  // hide the host's copies of my quick shots; my own copies are already on screen
  bullets=bullets.filter(b=>!(b.owner===me&&(b.gun||b.rkt||b.dart)));
  if(me.jet&&!me.gtk){me._lg=Math.max(0,(me._lg||0)-dt);me._heat=Math.max(0,(me._heat||0)-dt*(me.over?.68:.45));
    if(me.alive&&pad.main!==null&&(phase==='play'||phase==='won')&&!netPaused&&!me.over&&me._lg<=0){me._lg=me.heli?.17:.075;me._heat=Math.min(1,(me._heat||0)+(me.heli?.094:.07));
      const a=me.body+(Math.random()-.5)*.05,x=me.x+Math.cos(me.body)*16,y=me.y+Math.sin(me.body)*16;
      ECHO.push({x,y,vx:Math.cos(a)*GUN_SPD,vy:Math.sin(a)*GUN_SPD,b:0,owner:me,age:0,trail:0,air:1,gun:1,lg:1});parts.push({x,y,vx:0,vy:0,life:.06,max:.06,r:4,c:'#fff3c4',g:0})}}
  for(let k=ECHO.length-1;k>=0;k--){const b=ECHO[k];b.age+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
    let hit=b.gun?b.age>.6:b.rkt?b.age>RKT_LIFE:b.age>2.5;if(!hit&&b.dart&&solid(b.x,b.y))hit=true;
    if(!hit)for(const t of tanks)if(t.alive&&!t.isP&&Math.hypot(t.x-b.x,t.y-b.y)<(t.s&&t.s.boss?23:17)){hit=true;break}
    if(hit){ECHO.splice(k,1);if(b.gun)for(let q=0;q<4;q++)parts.push({x:b.x,y:b.y,vx:(Math.random()-.5)*160,vy:(Math.random()-.5)*160,life:.25,max:.25,r:1.8,c:'#ffd36e',g:0});else puff(b.x,b.y,b.rkt?6:3,'#cfd6da')}}
  for(const b of ECHO)bullets.push(b)}

/* ---------- Infrared (your own screen only) ---------- */
const TIR={on:0,cd:0,last:0};
function tankIR(){if(TIR.cd>0||TIR.on>0){play('empty');return}TIR.on=TK_IR_DUR;TIR.cd=TK_IR_CD;osc(220,880,.25,'sine',.05);buzz(12)}

/* ---------- flares, falling bombs, Volcano mines, Hellfire, rockets ---------- */
function flareBurst(x,y,h,real){for(let i=0;i<6;i++){const a=h+Math.PI+(i-2.5)*.38,s=120+Math.random()*60;JF.push({x:x-Math.cos(h)*14,y:y-Math.sin(h)*14,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:JET_FL_DUR,T:JET_FL_DUR,real})}}
function jetFlareTgt(e){let b=null,bd=1e9;for(const f of JF){if(!f.real||f.t<.2)continue;const d=Math.hypot(f.x-e.x,f.y-e.y);if(d<bd){bd=d;b=f}}if(!b)return null;
  if(!players().some(p=>p.alive&&p.jet&&Math.hypot(p.x-b.x,p.y-b.y)<260))return null;return {x:b.x,y:b.y,alive:1,flare:1}}
function flaresStep(dt){for(const f of JF){f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=Math.pow(.18,dt);f.vy*=Math.pow(.18,dt);
    if(Math.random()<dt*30)parts.push({x:f.x,y:f.y,vx:(Math.random()-.5)*10,vy:(Math.random()-.5)*10,life:.5,max:.5,r:2.5,c:'#cfd6da',g:0,smoke:1});
    if(f.real)for(const b of bullets)if(!b.dead&&!b.owner.isP&&Math.hypot(b.x-f.x,b.y-f.y)<18){b.dead=1;puff(b.x,b.y,8,'#ffe08a')}}
  for(let i=JF.length-1;i>=0;i--)if(JF[i].t<=0)JF.splice(i,1)}
function bombsStep(dt,real){for(const b of JB){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=Math.pow(.25,dt);b.vy*=Math.pow(.25,dt);
    if(b.t<=0){b.done=1;if(real)explode({x:b.x,y:b.y,owner:b.owner,fuse:0,age:9})}}
  for(let i=JB.length-1;i>=0;i--)if(JB[i].done)JB.splice(i,1)}
function heliBlast(x,y,R,own,big){missileFx(x,y);if(big)missileFx(x,y);shake=Math.max(shake||0,big?4:2.5);emit({e:'mh',x:r1(x),y:r1(y)});try{sp('missile_hit',big?.8:.55)}catch(e){}
  for(const e of tanks)if(e.alive&&!e.isP&&Math.hypot(e.x-x,e.y-y)<R){KILLCTX={owner:own,bank:0,missile:true};kill(e);KILLCTX=null}}
function volcanoStep(dt){for(const m of VM){m.t+=dt;m.vx*=Math.pow(.02,dt);m.vy*=Math.pow(.02,dt);const nx=m.x+m.vx*dt,ny=m.y+m.vy*dt;if(!solid(nx,m.y))m.x=nx;else m.vx=0;if(!solid(m.x,ny))m.y=ny;else m.vy=0;
    m.arm=Math.max(0,m.arm-dt);if(m.arm<=0&&!m.dead&&tanks.some(e=>e.alive&&!e.isP&&Math.hypot(e.x-m.x,e.y-m.y)<VM_FUSE)){m.dead=1;heliBlast(m.x,m.y,VM_BLAST,m.own,true)}
    if(m.t>VM_LIFE&&!m.dead){m.dead=1;puff(m.x,m.y,8,'#9aa4a0')}}
  for(let i=VM.length-1;i>=0;i--)if(VM[i].dead)VM.splice(i,1)}
// Hellfire: steered by its pilot's laser spot while wired
function towAim(o){if(o===P)return aimPt;if(NET.mode==='guest'&&o===P2)return NET.hostAim||null;if(NET.mode==='host'&&o===P2){const i=NET.inp;return i&&i.aim?i.aim:null}return null}
function towBlast(b){missileFx(b.x,b.y);missileFx(b.x,b.y);for(let k=0;k<14;k++){const a=k/14*6.28;parts.push({x:b.x,y:b.y,vx:Math.cos(a)*150,vy:Math.sin(a)*150,life:.35,max:.35,r:3,c:'#ffd38a',g:0})}shake=Math.max(shake||0,5);
  emit({e:'mh',x:r1(b.x),y:r1(b.y)});try{sp('missile_hit',.9)}catch(e){}
  for(const e of tanks)if(e.alive&&!e.isP&&Math.hypot(e.x-b.x,e.y-b.y)<TOW_BLAST){KILLCTX={owner:b.owner,bank:0,missile:true};kill(e);KILLCTX=null}}
function towStep(dt){for(const b of bullets)if(b.tow&&!b.dead){const o=b.owner;b.missile=0;
    if(b.wired){const gone=!o||!o.alive,far=Math.hypot(b.x-(b.lx??b.x),b.y-(b.ly??b.y))>TOW_RANGE;if(gone||far){b.wired=0;b.cut=0;if(far&&o===P&&o.alive)toast('Hellfire out of range')}}
    let s0=Math.hypot(b.vx,b.vy);s0+=Math.min(TOW_SPD-s0,dt*300);let a=Math.atan2(b.vy,b.vx);
    if(b.wired){const ap=towAim(o);if(ap)a=turn(a,Math.atan2(ap.y-b.y,ap.x-b.x),TOW_TURN*Math.max(.32,1-b.age/2.4),dt)}
    else{b.cut=(b.cut||0)+dt;s0*=Math.pow(.25,dt);if(b.cut>.45){b.dead=1;b._exp=1;puff(b.x,b.y,10,'#cfd6da');continue}}
    b.vx=Math.cos(a)*s0;b.vy=Math.sin(a)*s0;if(b.age>9){b.dead=1;b._exp=1;puff(b.x,b.y,10,'#cfd6da');continue}
    if(b.age>.12&&tanks.some(e=>e.alive&&!e.isP&&Math.hypot(e.x-b.x,e.y-b.y)<TOW_FUSE)){b.dead=1;b._exp=1;towBlast(b)}}}

/* ---------- flying (jet and Hawk) ---------- */
function axFly(t,inp,dt){const mx=inp.mx||0,my=inp.my||0,m=Math.hypot(mx,my);t.hold=!!inp.hold;
  if(t.heli){if(t.spd==null)t.spd=HELI_SPD*.6;if(m>.2)t.body=turn(t.body,Math.atan2(my,mx),HELI_TURN,dt);
    if(t.hurt){t.dmgT=(t.dmgT==null?0:t.dmgT)+dt}else t.dmgT=null;const dm=t.dmgT==null?1:t.dmgT<.45?.45:t.dmgT<1.7?1.75:.72;
    const want=(m>.2?HELI_SPD*Math.min(1,m):heliSafe(t.x,t.y)?0:HELI_DRIFT)*dm,acc=t.dmgT!=null&&t.dmgT<1.7?HELI_ACC*2.4:HELI_ACC;
    t.spd+=Math.max(-acc*dt,Math.min(acc*dt,want-t.spd));t.x+=Math.cos(t.body)*t.spd*dt;t.y+=Math.sin(t.body)*t.spd*dt}
  else{if(m>.2)t.body=turn(t.body,Math.atan2(my,mx),JET_TURN,dt);t.x+=Math.cos(t.body)*JET_SPD*dt;t.y+=Math.sin(t.body)*JET_SPD*dt}
  const B=jetBounds();let hit=0;
  if(t.x<B.x0){t.x=B.x0;t.body=Math.PI-t.body;hit=1}else if(t.x>B.x1){t.x=B.x1;t.body=Math.PI-t.body;hit=1}
  if(t.y<B.y0){t.y=B.y0;t.body=-t.body;hit=1}else if(t.y>B.y1){t.y=B.y1;t.body=-t.body;hit=1}
  if(hit){if(t.heli)t.spd*=.4;if(t===P)buzz(t.heli?10:12)}
  t.tur=t.aimA=t.body;t.mv=0;
  t.cd-=dt;t.gcd=Math.max(0,(t.gcd||0)-dt);t.ncol=Math.max(0,(t.ncol||0)-dt);t.heat=Math.max(0,(t.heat||0)-dt*(t.over?.68:.45));if(t.over&&t.heat<=0)t.over=0;
  t.bcd=Math.max(0,(t.bcd||0)-dt);t.flCd=Math.max(0,(t.flCd||0)-dt);
  if(t.heli)t.stealth=0;else{t.stCd=Math.max(0,(t.stCd||0)-dt);t.stealth=Math.max(0,(t.stealth||0)-dt)}
  if(t.hold&&NET.mode!=='guest')axGun(t,true)}
// host, every frame: timers that run for each vehicle whether it moves or not
function axTick(t,dt){if(!t||!t.alive)return;
  if(t.heli){t.rkCd=Math.max(0,(t.rkCd||0)-dt);t.vmCd=Math.max(0,(t.vmCd||0)-dt);if(t.tow==null)t.tow=TOW_MAX;t._rot=(t._rot||0)+dt*26;
    const v=t._hpx!=null?Math.hypot(t.x-t._hpx,t.y-t._hpy)/Math.max(dt,1e-3):99;t._hpx=t.x;t._hpy=t.y;
    if(heliSafe(t.x,t.y)&&v<14&&t.tow<TOW_MAX){t.hov=(t.hov||0)+dt;if(t.hov>.6){t.trl=1;t.rl=(t.rl||0)+dt;if(t.rl>=TOW_RLD){t.rl=0;t.tow++;if(t===P){play('pickup',.35);buzz(8)}}}}else{t.hov=0;t.rl=0;t.trl=0}}
  if(t.gtk){t.stealth=Math.max(0,(t.stealth||0)-dt);t.stCd=Math.max(0,(t.stCd||0)-dt);t.dcd=Math.max(0,(t.dcd||0)-dt)}}

/* ---------- mid-air collision (co-op) ---------- */
function segDist(ax,ay,bx,by,cx,cy,dx,dy){const ux=bx-ax,uy=by-ay,vx=dx-cx,vy=dy-cy;let best=1e9;
  for(let i=0;i<=6;i++){const t=i/6;best=Math.min(best,Math.hypot(ax+ux*t-(cx+vx*t),ay+uy*t-(cy+vy*t)))}return best}
const bothFlying=()=>P&&P2&&P.alive&&P2.alive&&P.jet&&P2.jet&&!P.gtk&&!P2.gtk&&!(P.ncol>0)&&!(P2.ncol>0);
function jetTouch(){if(dist(P,P2)<JET_HIT)return true;
  if(P._jx!=null&&P2._jx!=null&&segDist(P._jx,P._jy,P.x,P.y,P2._jx,P2._jy,P2.x,P2.y)<JET_HIT)return true;
  const inp=NET.inp||{};if(NET.mode==='host'&&inp.x!=null&&inp.wc===NET.wc){const age=Math.min(.25,(performance.now()-(NET.inpT||0))/1000+.05);if(Math.hypot(P.x-(inp.x+(inp.vx||0)*age),P.y-(inp.y+(inp.vy||0)*age))<JET_HIT)return true}
  return false}
let AXCRASH=0;
function jetCrash(){AXCRASH=1;try{for(const j of[P,P2]){j.inv=0;if(j.pw){j.pw.armor=false;j.pw.t.shield=0}kill(j)}}finally{AXCRASH=0}toast('Mid-air collision!')}

/* ---------- sound: jet engine / rotor loop ---------- */
const JEN={};
function jetEngine(){const a=ac;if(!a||!master)return;const on=jetOn()&&sound&&!paused&&(phase==='play'||phase==='won')&&P&&P.alive&&a.state==='running';
  const ek=P&&P.heli?'heli_rotor':'jet_engine',ob=SND_OVB[ek]&&SND_OVB[ek].buf,vol=sndOvVol(ek),want=on&&vol>0&&!(P&&P.gtk)?(ob?'file':ek==='heli_rotor'?'':'synth'):'';
  if(JEN.mode!==want||(want==='file'&&JEN.buf!==ob)){if(JEN.nodes)for(const n of JEN.nodes)try{n.stop()}catch(e){}JEN.nodes=null;JEN.mode=want;JEN.buf=ob;if(!want)return;
    const g=a.createGain();g.gain.value=0;g.connect(master);JEN.g=g;
    if(want==='file'){const s=a.createBufferSource();s.buffer=ob;s.loop=true;s.connect(g);s.start();JEN.nodes=[s];JEN.base=.6}
    else{const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=380;f.connect(g);const o1=a.createOscillator(),o2=a.createOscillator();o1.type='sawtooth';o2.type='sawtooth';o1.frequency.value=58;o2.frequency.value=61.5;o1.connect(f);o2.connect(f);o1.start();o2.start();JEN.nodes=[o1,o2];JEN.base=.05}}
  if(JEN.g)JEN.g.gain.setTargetAtTime(want?JEN.base*vol*(P.stealth>0?.35:1):0,a.currentTime,.15)}

/* ---------- drawing ---------- */
function drawAir(t){const own=t===P,acc=own?'#ff2d95':'#22d3ee',a=t.stealth>0?(own?.28:.18):1;
  if(t.heli)drawHeliAt(ctx,t.x,t.y,t.body,acc,a,1,t);else drawJetAt(ctx,t.x,t.y,t.body,acc,a);
  if(own){const heat=NET.mode==='guest'?(t._heat||0):(t.heat||0);
    if(heat>.02||t.over){const h=t.over?1:heat,w=28;ctx.save();ctx.fillStyle='rgba(4,12,15,.7)';rr(t.x-w/2-1,t.y+21,w+2,5,2.5);ctx.fill();ctx.fillStyle=t.over?(Math.sin(clock*18)>0?'#ff3b3b':'#ff8a3b'):h>.7?'#ff8a3b':'#ffd34d';rr(t.x-w/2,t.y+22,w*h,3,1.5);ctx.fill();
      if(t.over){ctx.fillStyle='#ff6b6b';ctx.font='800 9px Outfit,system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('HOT',t.x,t.y+35)}ctx.restore()}
    if(t.stealth>0){ctx.save();ctx.globalAlpha=.5;ctx.strokeStyle='#c4f7fd';ctx.setLineDash([3,5]);ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(t.x,t.y,20,0,7);ctx.stroke();ctx.restore()}
    if(t.heli){const msg=t.trl?'Reloading Hellfire…':heliSafe(t.x,t.y)&&(t.tow??TOW_MAX)<TOW_MAX?'Hover here to reload':'';
      if(msg){ctx.save();ctx.font='800 9px Outfit,system-ui,sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(4,12,15,.7)';const w=ctx.measureText(msg).width+10;rr(t.x-w/2,t.y-36,w,13,6);ctx.fill();ctx.fillStyle='#c4f7fd';ctx.fillText(msg,t.x,t.y-26.5);ctx.restore()}}}
  if(t.heli&&t.alive&&!paused){if(!heliSafe(t.x,t.y)&&Math.random()<.08)parts.push({x:t.x+(Math.random()-.5)*30,y:t.y+(Math.random()-.5)*30,vx:(Math.random()-.5)*30,vy:(Math.random()-.5)*30,life:.35,max:.35,r:2+Math.random()*2,c:'rgba(185,173,143,.55)',g:0,smoke:1});
    if(t.hurt&&Math.random()<.18){const h=t.body;parts.push({x:t.x-Math.cos(h)*12,y:t.y-Math.sin(h)*12,vx:-Math.cos(h)*20,vy:-Math.sin(h)*20,life:.7,max:.7,r:2.5+Math.random()*2,c:'#5d6266',g:0,smoke:1})}}}
function drawJetBombs(){for(const b of JB){const k=Math.max(0,b.t/b.T);
    ctx.save();ctx.globalAlpha=.55;ctx.strokeStyle='#ff5a5f';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(b.x+b.vx*b.t*.6,b.y+b.vy*b.t*.6,34+30*k,0,7);ctx.stroke();ctx.restore();
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));const sc=.55+.55*k;ctx.scale(sc,sc);
    ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(6,8,7,3,0,0,7);ctx.fill();
    ctx.fillStyle='#4b5458';rr(-7,-2.6,14,5.2,2.6);ctx.fill();ctx.fillStyle='#d8b43a';ctx.fillRect(3,-2.6,1.6,5.2);ctx.fillStyle='#3a4246';ctx.fillRect(-8,-4,2.4,8);ctx.restore()}
  for(const m of VM){const bl=m.arm>0?.35:(Math.sin(clock*8+m.x)>0?1:.25);ctx.save();ctx.translate(m.x,m.y);ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.arc(1,1.5,5.5,0,7);ctx.fill();
    ctx.fillStyle='#55603f';ctx.strokeStyle='#232a1d';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,5,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#3d4630';ctx.beginPath();ctx.arc(0,0,2.6,0,7);ctx.fill();
    ctx.fillStyle=m.own===P?`rgba(255,45,149,${bl})`:`rgba(34,211,238,${bl})`;ctx.beginPath();ctx.arc(0,0,1.3,0,7);ctx.fill();ctx.restore()}}
let jetSmT=0;
function jetSmoke(){const now=performance.now();if(now-jetSmT<35||phase==='intro')return;jetSmT=now;
  for(const t of players()){if(!t||!t.alive||!t.jet||t.gtk)continue;const tx=t.x-Math.cos(t.body)*19,ty=t.y-Math.sin(t.body)*19;
    parts.push({x:tx+(Math.random()-.5)*2,y:ty+(Math.random()-.5)*2,vx:(Math.random()-.5)*8,vy:(Math.random()-.5)*8,life:.9,max:.9,r:2.2+Math.random()*1.6,c:t.stealth>0?'rgba(40,46,50,.25)':'#262b2e',g:0,smoke:1})}}

/* ---------- buttons on screen, keys 1-4, tips ---------- */
const AXEL=['jmi','jst','jfl','jbo','jir','jdt'];
(function(){const G=$('pgrid');if(!G)return;
  for(const id of AXEL){const b=document.createElement('button');b.id=id;b.type='button';b.innerHTML='<small></small><i></i>';G.appendChild(b);
    press(b,()=>{const v=VEH[myCraft()],s=v&&v.slots.find(q=>q.el===id);if(s)axPress(s.act)})}})();
function axPress(act){if(!jetOn())return;if(NET.mode==='guest')return guestPress(act);if(act==='bomb'&&P&&P.gtk)return tryBomb();axDo(P,act)}
let AXUI={kind:null,on:null};const AXTIP0=$('tipT')?$('tipT').textContent:'';const AXPC=matchMedia('(hover:hover) and (pointer:fine)');
function axCdFrac(act){const g=NET.mode==='guest',c=myCraft();
  switch(act){case 'missile':return g?Math.max(0,(GMS.until-performance.now())/1000)/GMS.mx:Math.max(0,P.cd||0)/(P.cdMx||1);
    case 'hellfire':return bullets.some(b=>b.tow&&b.owner===P&&b.wired)||(P.tow??TOW_MAX)<=0?1:0;
    case 'stealth':return (g?gcdLeft('stealth'):(P.stCd||0))/(c==='tank'?TK_ST_CD:JET_ST_CD);
    case 'flares':return (g?gcdLeft('flares'):(P.flCd||0))/JET_FL_CD;
    case 'bomb':return c==='tank'?0:(g?gcdLeft('bomb'):(P.bcd||0))/JET_BOMB_CD;
    case 'rockets':return (g?gcdLeft('rockets'):(P.rkCd||0))/RKT_CD;
    case 'volcano':return (g?gcdLeft('volcano'):(P.vmCd||0))/VM_CD;
    case 'dart':return (g?gcdLeft('dart'):(P.dcd||0))/DART_CD;
    case 'ir':return TIR.on>0?0:TIR.cd/TK_IR_CD}return 0}
function jetUI(){const on=jetOn();
  if(on!==AXUI.on){AXUI.on=on;AXUI.kind=null;document.body.classList.toggle('jetmode',on);if(!on){document.body.classList.remove('gtk','heli');const tp=$('tipT');if(tp)tp.textContent=AXTIP0}}
  if(!on||!P)return;const now=performance.now(),dt=Math.min(.1,(now-(TIR.last||now))/1000);TIR.last=now;TIR.on=Math.max(0,TIR.on-dt);TIR.cd=Math.max(0,TIR.cd-dt);
  const kind=myCraft(),V=VEH[kind];
  if(kind!==AXUI.kind){AXUI.kind=kind;document.body.classList.toggle('gtk',kind==='tank');document.body.classList.toggle('heli',kind==='heli');
    for(const id of AXEL){const el=$(id);if(el){el.removeAttribute('data-k');el.classList.remove('live','wait','empty')}}
    V.slots.forEach((s,i)=>{const el=$(s.el);if(!el)return;el.innerHTML=AXI[s.act]+'<small>'+s.label+'</small><i></i>';el.setAttribute('aria-label',s.label);el.setAttribute('data-k',String(i+1))});
    const tp=$('tipT');if(tp)tp.textContent=AXPC.matches?V.tipPC:V.tip}
  for(const s of V.slots){const el=$(s.el);if(!el)continue;const k=Math.max(0,Math.min(1,axCdFrac(s.act)));el.style.setProperty('--cdk',k.toFixed(3));
    const liveNow=(s.act==='stealth'&&P.stealth>0)||(s.act==='ir'&&TIR.on>0);el.classList.toggle('live',liveNow);el.classList.toggle('wait',k>0&&!liveNow);
    if(s.act==='hellfire'){const n=P.tow??TOW_MAX,sm=el.querySelector('small'),txt='Hellfire ×'+n;if(sm&&sm.textContent!==txt)sm.textContent=txt;el.classList.toggle('empty',n<=0)}}}
addEventListener('keydown',e=>{if(!jetOn()||typingIn(e)||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;if(document.querySelector('.ov.show,.scr.show'))return;
  const mc=/^(?:Digit|Numpad)([1-4])$/.exec(e.code||''),n=mc?+mc[1]-1:'1234'.indexOf(e.key);if(n<0)return;
  e.stopImmediatePropagation();e.preventDefault();const s=VEH[myCraft()].slots[n];if(s)axPress(s.act)},true);

/* ---------- hooks into the battle engine (one each) ---------- */
{const _up=updatePlayer;updatePlayer=function(t,inp,dt){
  if(!jetOn()||!t||!t.isP)return _up(t,inp,dt);
  if(t.gtk){const s0=t.s.speed;t.s.speed=s0*TK_SPD_X;t.jet=0;try{return _up(t,inp,dt)}finally{t.s.speed=s0}}
  if(t.jet)return axFly(t,inp,dt);return _up(t,inp,dt)}}
{const _tf=tryFire;tryFire=function(quiet,t=P){if(jetOn()&&NET.mode!=='guest'&&t&&t.jet&&!t.gtk)return axGun(t,quiet);return _tf(quiet,t)}}
{const _tb=tryBomb;tryBomb=function(t=P){
  if(!jetOn())return _tb(t);
  if(NET.mode==='guest'){if(t===P)return guestPress(craftOf(P)==='heli'?'volcano':'bomb');return}
  if(!t||!t.alive)return;if(t.gtk)return _tb(t);axDo(t,t.heli?'volcano':'bomb')}}
{const _u=usePower;usePower=function(t=P,id){
  if(!jetOn())return _u(t,id);
  if(NET.mode==='guest'){if(t===P&&id)guestPress(id);return}
  if(t&&id)axDo(t,id)}}
{const _dt=drawTank;drawTank=function(t){
  if(!jetOn()||!t||!t.isP||t.decoyDraw)return _dt(t);
  if(t.gtk){const own=t===P,a=t.stealth>0?(own?.35:.2):1;drawAbramsAt(ctx,t.x,t.y,t.body||0,t.tur||0,own?'#ff2d95':'#22d3ee',a,1,t.trd||0);return}
  if(AXTOP)drawAir(t)}}
let AXTOP=0;
{const _lf=layoutFor;layoutFor=function(m){if(JET)return genMap(m*11+JET.seed*97);return _lf(m)}}
{const _cf=compFor;compFor=function(m){if(!JET)return _cf(m);if(m<101){mission=Math.max(mission,100);m=101}
  const L=m-100,R=rng(m*7919+JET.seed*31+7),pool=Object.keys(FIRST).filter(k=>k!=='w'),n=Math.min(12,6+Math.floor(L/2));let s='';for(let i=0;i<n;i++)s+=pool[R()*pool.length|0];return s}}
{const _uc=useCrate;useCrate=function(){if(JET)return false;return _uc()}}
{const _lm=loadMission;loadMission=function(keep){_lm(keep);JB.length=0;JF.length=0;VM.length=0;ECHO.length=0;
  if(!JET)return;TIR.on=0;TIR.cd=0;
  for(const t of[P,P2]){if(!t)continue;const c=t===P?JET.c1:(JET.c2||'jet'),ox=t.x,oy=t.y;setCraft(t,c);resetGear(t);spawnAt(t,c);
    // the partner's vehicle jumped to its start spot: tell its phone so it doesn't glide there
    if(t===P2&&NET.mode==='host'&&(t.x!==ox||t.y!==oy)){NET.wc=(NET.wc||0)+1;NET.ibuf=[];t._sx=t.x;t._sy=t.y;t._al=1}}}}
{const _sv=save;save=function(){if(JET)return;return _sv()}}
{const _ow=onWin;onWin=function(post){if(JET){try{winStars=null}catch(e){}return}return _ow(post)}}
{const _oc=onClear;onClear=function(){if(JET)return;return _oc()}}
{const _go=gameOver;gameOver=function(){if(JET){if(NET.mode==='host')netFlush({e:'jgo',m:mission,c:JET.c2||'jet'});apexOver();return}return _go()}}
{const _k=kill;kill=function(t){
  // the Hawk takes two hits: the first one damages it (a mid-air collision always takes it down)
  if(jetOn()&&t&&t.heli&&t.isP&&t.alive&&!t.hurt&&!AXCRASH&&phase!=='won'&&!(t.inv>0)&&!(t.pw&&pon('shield',t))&&NET.mode!=='guest'){
    t.hurt=1;t.dmgT=0;t.inv=1.1;armorFx(t.x,t.y,t===P);emit({e:'ar',x:r1(t.x),y:r1(t.y),w:t===P?1:2});puff(t.x,t.y,8,'#8a8f8a');
    if(t===P){play('wallhit',.8);buzz([30,40,30]);toast('Hawk damaged! One more hit and it goes down.')}return}
  const r=_k(t);if(t&&!t.alive){t.hurt=0;t.dmgT=null}return r}}
{const _ub=updateBullets;updateBullets=function(dt){if(!JET)return _ub(dt);
  towStep(dt);const tw=bullets.filter(b=>b.tow&&!b.dead),rk=bullets.filter(b=>b.rkt&&!b.dead);
  for(const b of rk)if(b.age>RKT_LIFE){b.dead=1;b._exp=1;heliBlast(b.x,b.y,RKT_BLAST,b.owner)}
  _ub(dt);
  for(const b of tw){b.missile=0;if(b.dead&&!b._exp)towBlast(b)}
  for(const b of rk)if(b.dead&&!b._exp)heliBlast(b.x,b.y,RKT_BLAST,b.owner)}}
{const _st=step;step=function(dt){
  if(JET&&JET.wait)return;
  if(JET&&phase!=='intro'){const B=jetBounds();
    for(const b of bullets)if(b.air&&!b.dead&&((b.gun&&b.age>.6)||(!b.tow&&b.age>3.2)||b.x<B.x0-40||b.x>B.x1+40||b.y<B.y0-40||b.y>B.y1+40)){puff(b.x,b.y,6,'#aab4b9');b.dead=1}
    bombsStep(dt,true);flaresStep(dt)}
  if(JET&&(phase==='play'||phase==='won')){volcanoStep(dt);for(const t of[P,P2])axTick(t,dt)}
  _st(dt);
  if(JET&&phase==='play'&&bothFlying()&&jetTouch())jetCrash();
  if(P){P._jx=P.x;P._jy=P.y}if(P2){P2._jx=P2.x;P2._jy=P2.y}}}
{const _gs=guestStep;guestStep=function(dt){bullets=bullets.filter(b=>!b.lg);_gs(dt);if(!JETG){ECHO.length=0;return}
  bombsStep(dt,false);flaresStep(dt);echoStep(dt);
  // a crash that shows up on this screen counts too
  if(phase==='play'&&bothFlying()){const d=Math.hypot(P.x-P2.x,P.y-P2.y),sw=P._gx!=null&&P2._gx!=null?segDist(P._gx,P._gy,P.x,P.y,P2._gx,P2._gy,P2.x,P2.y):1e9;
    const now=performance.now();if((d<JET_HIT||sw<JET_HIT)&&now-(NET.crT||0)>800){NET.crT=now;netAct({a:'crash'})}}
  if(P){P._gx=P.x;P._gy=P.y}if(P2){P2._gx=P2.x;P2._gy=P2.y}}}
{const _ge=gEvent;gEvent=function(v){
  if(v&&v.e==='jfl'){flareBurst(v.x,v.y,v.a,false);return}
  if(v&&v.e==='gb'){JB.push({x:v.x,y:v.y,vx:v.vx,vy:v.vy,t:.9,T:.9});return}
  if(v&&v.e==='jgo'){try{dirgePlay()}catch(e){}apexCard('over',{lost:v.c||craftOf(P),L:Math.max(1,(v.m||100)-99),guest:true});return}
  if(v&&v.e==='load'){$('jetov').classList.remove('show');$('crov').classList.remove('show');for(const k in GCD)delete GCD[k];GMS.until=0;GMS.n=0;TIR.on=0;TIR.cd=0}
  const r=_ge(v);if(v&&v.e==='nx'&&JETG){$('nxT').textContent=`Operation Apex · Level ${Math.max(1,v.m-100)} cleared!`;$('nxWait').textContent='Waiting for your partner to pick: next level or Mini Games…'}return r}}
{const _dw=draw;draw=function(){jetUI();try{jetEngine()}catch(e){}if(!jetOn())return _dw();
  if(JET&&JET.wait){ctx.fillStyle='#071820';ctx.fillRect(0,0,W,H);return}
  jetSmoke();jetCamStep();const {s,ox,oy}=jetView();
  // Infrared: everything goes red and anything hiding glows (your own screen)
  const irOn=P&&P.gtk&&TIR.on>0;let sv=null;
  if(irOn){sv=tanks.map(t=>[t,t.reveal,t.stealth]);for(const t of tanks){if(!t.isP)t.reveal=Math.max(t.reveal||0,1);else if(t!==P&&t.stealth>0)t.stealth=0}}
  try{ctx.save();const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a2230');g.addColorStop(1,'#071820');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    const k=JET_WS,fx=W*(1-k)/2,fy=H*(1-k)/2,ex=(10-fx)/k,ey=(10-fy)/k,ew=(W-20)/k,eh=(H-20)/k;
    ctx.save();ctx.translate(ox,oy);ctx.scale(s,s);ctx.strokeStyle='rgba(143,233,242,.32)';ctx.setLineDash([10/k,8/k]);ctx.lineWidth=2/k;ctx.strokeRect(ex,ey,ew,eh);ctx.setLineDash([]);
    ctx.fillStyle='rgba(143,233,242,.45)';ctx.font='700 '+(12/k)+'px Outfit,system-ui,sans-serif';ctx.textAlign='left';ctx.fillText('AIRSPACE',ex+6/k,ey+eh-6/k);ctx.restore();
    ctx.translate(ox,oy);ctx.scale(s,s);_dw();drawJetFlares();drawJetBombs();
    AXTOP=1;try{for(const t of[P,P2])if(t&&t.alive&&t.jet&&!t.gtk)drawTank(t)}finally{AXTOP=0}ctx.restore()}
  finally{if(sv)for(const[t,r,st]of sv){t.reveal=r;t.stealth=st}}
  // partner off screen: a little arrow on the edge
  const Q=P2&&P2.alive?P2:null;if(Q){const qx=Q.x*s+ox,qy=Q.y*s+oy,m=22;if(qx<0||qy<0||qx>W||qy>H){const cx=W/2,cy=H/2,a=Math.atan2(qy-cy,qx-cx);
    const d=Math.min((W/2-m)/Math.abs(Math.cos(a)||1e-6),(H/2-m)/Math.abs(Math.sin(a)||1e-6)),px=cx+Math.cos(a)*d,py=cy+Math.sin(a)*d;
    ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.fillStyle=Q.role===2?'#ff8fc8':'#8fe9f2';ctx.strokeStyle='#071820';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-7,-8);ctx.lineTo(-3,0);ctx.lineTo(-7,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}}
  if(irOn){ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle='rgb(255,70,60)';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='screen';
    for(const t of tanks){if(!t.alive)continue;const x=t.x*s+ox,y=t.y*s+oy,r=(t.isP&&t.jet?16:20)*s+6,hid=(t.s&&t.s.invis)||(sv&&sv.find(q=>q[0]===t)[2]>0&&t!==P);
      const gr=ctx.createRadialGradient(x,y,0,x,y,r*1.6);gr.addColorStop(0,hid?'rgba(255,255,220,.95)':'rgba(255,230,180,.7)');gr.addColorStop(.45,'rgba(255,150,60,.45)');gr.addColorStop(1,'rgba(255,60,20,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x,y,r*1.6,0,7);ctx.fill()}
    ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(255,220,210,.85)';ctx.font='800 12px Outfit,system-ui,sans-serif';ctx.textAlign='right';ctx.fillText('INFRARED '+Math.ceil(TIR.on)+'s',W-16,24);
    ctx.globalAlpha=.08;ctx.fillStyle='#000';for(let yy=0;yy<H;yy+=4)ctx.fillRect(0,yy,W,1);ctx.restore()}}}
{const _h=hud;hud=function(f){_h(f);if(jetOn()){const L=$('hmL');if(L&&L.firstChild)L.firstChild.textContent='Apex ';$('hm').textContent=Math.max(1,mission-99)}}}
{const _tw=toWorld;toWorld=function(e){const p=_tw(e);if(!jetOn())return p;const {s,ox,oy}=jetView();return {x:(p.x-ox)/s,y:(p.y-oy)/s}}}
{const _cw=clampW;clampW=function(p){if(!jetOn())return _cw(p);const B=jetBounds();return {x:Math.max(B.x0,Math.min(B.x1,p.x)),y:Math.max(B.y0,Math.min(B.y1,p.y))}}}
// a cloud save arriving mid-run updates your real progress behind the run, not the run itself
{const _a=applySave;applySave=function(d){if(!JET)return _a(d);const keep={mission,lives,lives2,kills:{...kills},best,endBest,runOk};_a(d);
  Object.assign(JET.saved,{mission,lives,lives2,kills:{...kills},best,endBest});({mission,lives,lives2,best,endBest,runOk}=keep);kills=keep.kills}}
{const _nc=nextChoice;nextChoice=function(){_nc();if(!JET){$('nxMap').textContent=mission>100?'Mission map · run saved':AXNXMAP;return}const L=mission-100;apexBestUp(L);
  $('nxT').textContent=`Operation Apex · Level ${L} cleared!`;$('nxGo').textContent=`▶ Next level (${L+1})`;$('nxRe').textContent='↺ Replay this level';$('nxMap').hidden=false;$('nxMap').textContent='✕ Back to Mini Games'}}
const AXNXMAP=$('nxMap').textContent;
$('nxMap').addEventListener('click',e=>{if(!JET)return;e.stopImmediatePropagation();A();$('nextov').classList.remove('show');apexEnd();openMini()},true);
{const _sh=showHome;showHome=function(){if(JET)apexEnd();$('jetov').classList.remove('show');return _sh.apply(this,arguments)}}
{const _sm=showMap;showMap=function(){if(JET)apexEnd();return _sm.apply(this,arguments)}}
{const _so=showOv;showOv=function(mode,...a){const r=_so(mode,...a);if(JET&&mode==='pause'){$('ovRetry').textContent='Retry level';$('ovMap').textContent='Back to Mini Games'}return r}}
$('ovMap').addEventListener('click',e=>{if(!JET)return;e.stopImmediatePropagation();A();try{ovOverFix&&ovOverFix()}catch(_){}$('ov').classList.remove('show');apexEnd();openMini()},true);

/* ---------- the run ---------- */
const jetSaved=()=>{try{const r=JSON.parse(localStorage.getItem('treads.jetRun')||'null');return r&&r.L>=1&&r.l>0?r:null}catch(e){return null}};
const jetDrop=()=>{try{localStorage.removeItem('treads.jetRun')}catch(e){}};
function apexBestUp(L){const c=JET?JET.c1:JCRAFT,k=AXBEST[c]||'jetBest';if(L>axBestOf(c))LS.set(k,String(L));jetBest=Math.max(axBestOf('jet'),axBestOf('heli'),axBestOf('tank'))}
// start a run at level L. In co-op the partner picks a vehicle first, then the level loads.
function apexRun(L,livesLeft){if(NET.mode==='guest'){toast('Only the host can start Operation Apex');return}if(chal)chalQuit();
  const saved=JET?JET.saved:{mission,lives,lives2,kills:{...kills},endBest,best};
  JET={saved,seed:1+(Math.random()*1e6|0),run:1+Math.floor(Math.random()*1e6),c1:JCRAFT,c2:null,L:Math.max(1,L|0),lives:livesLeft||3,wait:0};
  if(NET.mode==='host'&&NET.peer){JET.wait=1;JET.askAt=performance.now();apexCard('wait');apexWaitTick();return}
  apexGo()}
function apexGo(){if(!JET)return;JET.wait=0;mission=99+JET.L;lives=JET.lives;lives2=3;hideScr();['jetov','mgov','ov','nextov','rep','crov'].forEach(id=>$(id)&&$(id).classList.remove('show'));
  paused=false;loadMission();hud(true);last=performance.now()}
// host: wait for the partner's pick (it rides on the partner's input), up to 25 seconds
function apexWaitTick(){if(!JET||!JET.wait)return;if(!NET.mode||!NET.peer){apexEnd();return}
  const i=NET.inp;if(i&&i.ck===JET.run&&i.cr!=null){JET.c2=['jet','heli','tank'][i.cr]||'jet';apexGo();return}
  if(performance.now()-JET.askAt>25000){JET.c2='jet';toast("Your partner didn't pick in time, so they're flying the Lightning II.");apexGo();return}
  setTimeout(apexWaitTick,150)}
function apexEnd(){if(!JET)return;if(!NET.mode&&!JET.wait){if(lives>0&&mission>=100)try{localStorage.setItem('treads.jetRun',JSON.stringify({L:mission-99,l:lives}))}catch(e){}else jetDrop()}
  const s=JET.saved,was=JET.wait;JET=null;JB.length=0;JF.length=0;VM.length=0;
  for(const t of[P,P2])if(t){t.jet=0;t.heli=false;t.gtk=0}
  if(was){paused=true;jetUI();return}
  mission=s.mission;lives=s.lives;lives2=s.lives2;kills=s.kills;endBest=s.endBest;if(s.best!=null)best=s.best;
  bullets=[];loadMission();paused=true;hud(true);try{save()}catch(e){}jetUI()}
function apexOver(){const lost=JET?JET.c1:JCRAFT,L=Math.max(1,mission-99);jetDrop();try{dirgePlay()}catch(e){}apexBestUp(Math.max(0,mission-100));apexCard('over',{lost,L})}

/* ---------- the Operation Apex card and the vehicle picker ---------- */
function craftPickHTML(){return '<div class="crpick" role="radiogroup" aria-label="Pick your vehicle">'+['jet','heli','tank'].map(c=>`<button type="button" class="crb" data-c="${c}" role="radio"><canvas width="150" height="84" aria-hidden="true"></canvas><b>${VEH[c].name}</b><small>${VEH[c].sub}</small></button>`).join('')+'</div>'}
function drawCraftAt(x,c,cx,cy,sc,lost){if(c==='tank')drawAbramsAt(x,cx,cy,-Math.PI/2,lost?-Math.PI/2+.7:-Math.PI/2,'#ff2d95',lost?.85:1,sc,0);
  else if(c==='heli')drawHeliAt(x,cx,cy,-Math.PI/2,'#ff2d95',lost?.85:1,sc,{_rot:lost?.9:.35,tow:lost?1:4});else drawJetAt(x,cx,cy,-Math.PI/2,'#ff2d95',lost?.85:1,sc)}
let AXCARD={mode:'start',lost:null};
function apexPic(){const c=$('jtJet');if(!c)return;const x=c.getContext('2d'),lost=AXCARD.mode==='over',k=lost?(AXCARD.lost||JCRAFT):JCRAFT;x.clearRect(0,0,240,120);
  x.save();if(lost){x.translate(120,60);x.rotate(k==='tank'?.12:.35);x.translate(-120,-60)}
  drawCraftAt(x,k,120,k==='tank'?62:k==='heli'?60:58,k==='tank'?2.1:k==='heli'?2.2:2.6,lost);x.restore();if(!lost)return;
  for(const[px,py,r]of[[132,40,15],[146,26,12],[160,14,9],[118,48,11],[108,34,8]]){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(90,96,100,.85)');g.addColorStop(1,'rgba(60,64,68,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,r,0,7);x.fill()}
  const fg=x.createRadialGradient(124,56,0,124,56,12);fg.addColorStop(0,'rgba(255,240,170,.95)');fg.addColorStop(.45,'rgba(255,140,40,.85)');fg.addColorStop(1,'rgba(255,60,20,0)');x.fillStyle=fg;x.beginPath();x.arc(124,56,12,0,7);x.fill()}
function craftPaint(){document.querySelectorAll('.crpick .crb').forEach(b=>{const on=b.dataset.c===JCRAFT;b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false');
    const c=b.querySelector('canvas'),x=c.getContext('2d');x.clearRect(0,0,150,84);const k=b.dataset.c;drawCraftAt(x,k,75,k==='jet'?42:44,k==='tank'?1.4:k==='heli'?1.45:1.55,false)});
  const h=$('jtHelp');if(h&&AXCARD.mode!=='over'&&AXCARD.mode!=='wait')h.innerHTML=VEH[JCRAFT].help.map(t=>'<li>'+t+'</li>').join('');
  if(AXCARD.mode==='start'&&$('jetov').classList.contains('show'))apexSub();apexPic()}
function craftSet(c){if(!VEH[c]||JCRAFT===c)return;JCRAFT=c;LS.set('apexCraft',c);sfx.tick();craftPaint()}
function apexSub(){const sv=!NET.mode?jetSaved():null,b=axBestOf(JCRAFT),bt=b?` Your best: level ${b}`:'';
  $('jtSub').textContent=sv?`Run saved: level ${sv.L}, ${sv.l} ${sv.l===1?'life':'lives'} left.`+bt:b?`Your best: level ${b}`:'Every level is new and very hard. How far can you go?';
  $('jtNew').hidden=!sv;$('jtGo').textContent=sv?`▶ Continue · level ${sv.L}`:'▶ Move out'}
// one function draws every state of the card: start, waiting for the partner, shot down
function apexCard(mode,o={}){const ov=$('jetov'),over=mode==='over',wait=mode==='wait';AXCARD={mode,lost:o.lost||null};paused=true;
  $('jtH').textContent=over?(o.lost==='tank'?'Knocked out!':'Shot down!'):'Operation Apex';
  document.querySelector('#jetov .jthonor').hidden=over;$('jtHelp').hidden=over||wait;document.querySelector('#jetov .crpick').hidden=over||wait||NET.mode==='guest';
  $('jtGo').hidden=wait||!!o.guest;$('jtNew').hidden=true;$('jtShare').hidden=!over||!!NET.mode;AXCARD.L=o.L||0;
  $('jtDone').hidden=false;$('jtDone').textContent=NET.mode==='guest'?'Leave co-op':wait?'Cancel':'Back to Mini Games';$('jtX').hidden=!!o.guest;
  if(over){const b=axBestOf(o.lost||JCRAFT);$('jtSub').textContent=o.guest?`${o.lost==='tank'?'Knocked out':'Shot down'} on level ${o.L}. Waiting for your partner to pick…`:`You made it to level ${o.L}.`+(b?` Your best: level ${b} cleared.`:'');$('jtGo').textContent='↺ Try again from level 1'}
  else if(wait){$('jtSub').textContent='Waiting for your partner to pick a vehicle…'}
  else apexSub();
  craftPaint();ov.classList.add('show');jtNetUI()}
function jetCard(mode){apexCard(mode==='over'?'over':'start',mode==='over'?{lost:JCRAFT,L:Math.max(1,mission-99)}:{})}
function openJet(){hideScr();$('mgov').classList.remove('show');subFrom='home';apexCard('start')}
let jtNetT=0;
function jtNetUI(){const el=$('jtNet'),o=$('jetov');if(!el)return;if(!o.classList.contains('show')||!NET.mode){el.hidden=true;clearInterval(jtNetT);jtNetT=0;return}
  el.hidden=false;const ok=NET.peer&&performance.now()-(NET.last||0)<4000;el.className='nxnet '+(ok?'on':'off');
  el.innerHTML=`<i></i>${ok?(NET.mode==='host'?'Your partner is connected':'Connected to your partner'):'Your partner looks disconnected…'}`;if(!jtNetT)jtNetT=setInterval(jtNetUI,500)}
(function(){const o=document.createElement('div');o.className='ov';o.id='jetov';
  o.innerHTML=`<div class="card jetcard"><button class="xbtn" type="button" aria-label="Close" id="jtX"><svg viewBox="0 0 24 24" fill="none" stroke="#eaf6f8" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <canvas id="jtJet" width="240" height="120" aria-hidden="true"></canvas><h2 id="jtH">Operation Apex</h2><p class="jthonor">In honor of Alexander</p><p class="note" id="jtSub"></p>
    ${craftPickHTML()}<ul class="jthelp" id="jtHelp"></ul>
    <div class="nxnet" id="jtNet" hidden></div><button class="cta" id="jtGo" type="button">▶ Move out</button><button class="cta alt" id="jtNew" type="button" hidden>Start over from level 1</button><button class="cta alt shbtn" id="jtShare" type="button" hidden><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg> Share my level</button><button class="cta alt" id="jtDone" type="button">Back to Mini Games</button></div>`;
  document.body.appendChild(o);
  o.querySelectorAll('.crb').forEach(b=>b.addEventListener('click',()=>{A();craftSet(b.dataset.c)}));
  const stopTune=()=>{try{dirgeStop(.4)}catch(e){}};
  $('jtGo').addEventListener('click',()=>{A();stopTune();const sv=AXCARD.mode==='start'&&!NET.mode?jetSaved():null;jetDrop();if(sv)apexRun(sv.L,sv.l);else apexRun(1)});
  $('jtNew').addEventListener('click',()=>{A();stopTune();jetDrop();apexRun(1)});
  $('jtShare').addEventListener('click',()=>{A();if(AXCARD.L&&typeof lvShareL==='function')lvShareL('apex',AXCARD.L)});
  const back=()=>{A();stopTune();o.classList.remove('show');if(NET.mode==='guest'){leaveNet();return}if(JET)apexEnd();openMini()};
  $('jtDone').addEventListener('click',back);$('jtX').addEventListener('click',back);
  // Mini Games tile
  const t=document.createElement('button');t.className='hchal hapex';t.id='hApex';
  t.innerHTML='<svg viewBox="-22 -16 44 32" width="26" height="22"><g transform="rotate(-90)"><path d="M15 0L9 -2L5 -3.3L-1 -3.9L-5.4 -11.4L-10.5 -11.7L-12.9 -5.2L-16.5 -8.6L-19 -8.6L-17.6 -3L-18 0L-17.6 3L-19 8.6L-16.5 8.6L-12.9 5.2L-10.5 11.7L-5.4 11.4L-1 3.9L5 3.3L9 2Z" fill="#9aa6ad" stroke="#ffd34d" stroke-width="1.4" stroke-linejoin="round"/></g></svg><span><b>Operation Apex</b><small>In honor of Alexander</small></span>';
  t.addEventListener('click',()=>{A();openJet()});const L=$('mgList');if(L)L.insertBefore(t,L.firstChild)})();
// co-op partner: pick a vehicle when the host starts a run (before the level loads)
(function(){const o=document.createElement('div');o.className='ov';o.id='crov';
  o.innerHTML='<div class="card"><h2>Operation Apex</h2><p>Your partner started Operation Apex. Pick your vehicle.</p>'+craftPickHTML()+'<button class="cta" id="crGo" type="button">Ready</button></div>';document.body.appendChild(o);
  o.querySelectorAll('.crb').forEach(b=>b.addEventListener('click',()=>{A();craftSet(b.dataset.c)}));
  $('crGo').addEventListener('click',()=>{A();NET.crk=NET.crSeen||0;o.classList.remove('show');toast('Ready! Waiting for the mission to start…')})})();
{const _as=applySnap;applySnap=function(s){const r=_as(s);try{if(NET.mode==='guest'&&s){
    // the host's vehicle on this screen: the snapshot says heli/tank; anything else in Apex is the jet
    if(P2)P2.jet=JETG&&!P2.gtk?1:0;
    if(s.jt&&s.jr&&s.jr!==NET.crSeen){NET.crSeen=s.jr;NET.crk=0;craftPaint();$('jetov').classList.remove('show');$('crov').classList.add('show')}
    if(!s.jt&&$('crov').classList.contains('show'))$('crov').classList.remove('show')}}catch(e){}return r}}
