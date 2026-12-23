import asyncio,json
from playwright.async_api import async_playwright
exec(open('acct.py').read().split('async def phone')[0])
R=[]
def ck(name,ok,info=''):R.append((name,bool(ok),info));print(('PASS ' if ok else 'FAIL ')+name+('  ['+str(info)+']' if info!='' else ''))
SETUP="localStorage.clear();localStorage.setItem('treads.tut','1');localStorage.setItem('treads.age','ok')"
async def fresh(b,w=844,h=390,mock=None,url='http://localhost:8769/t.html'):
    c=await b.new_context(viewport={'width':w,'height':h},has_touch=True)
    if mock:await c.expose_function('__db',db);await c.add_init_script(mock)
    g=await c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)[:160]));await g.goto(url);await g.evaluate(SETUP);await g.reload();await g.wait_for_timeout(2300);return c,g,errs
async def apex(g):
    await g.click('#hMini');await g.wait_for_timeout(300);await g.click('#hApex');await g.wait_for_timeout(400)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    # ---------- Apex Lightning ----------
    c,g,errs=await fresh(b)
    await g.evaluate("localStorage.setItem('treads.mission','12');localStorage.setItem('treads.best','12')");await g.reload();await g.wait_for_timeout(2300)
    m0=await g.evaluate('__t.mission')
    await apex(g)
    help_=await g.text_content('#jtHelp')
    ck('Apex card: tribute + AGM-65D text','In honor of Alexander' in await g.text_content('#jetov') and 'AGM-65D' in help_ and 'AIM-120' not in help_)
    ck('Apex card: gun is 3 hits + overheats in help','3 hits' in help_ and 'overheats' in help_)
    await g.click('#jtGo');await g.wait_for_timeout(3000)
    boxes={}
    for i in['jmi','jst','jbo','jfl']:boxes[i]=await g.locator('#'+i).bounding_box()
    vis=all(boxes[i] for i in boxes);ov=False
    if vis:
        ks=list(boxes)
        for a in range(4):
            for z in range(a+1,4):
                A_,B_=boxes[ks[a]],boxes[ks[z]]
                ax,ay=A_['x']+A_['width']/2,A_['y']+A_['height']/2;bx,by=B_['x']+B_['width']/2,B_['y']+B_['height']/2
                if ((ax-bx)**2+(ay-by)**2)**.5 < (A_['width']+B_['width'])/2-1:ov=True
    diamond=vis and boxes['jmi']['y']<boxes['jst']['y']<boxes['jbo']['y'] and boxes['jfl']['x']<boxes['jmi']['x']<boxes['jst']['x']
    ck('4 buttons in a diamond, no overlap (Missiles top, Stealth right, Bomb bottom, Flares left)',diamond and not ov,{k:(int(v['x']),int(v['y']),int(v['width'])) for k,v in boxes.items()})
    ck('Big Bomb + power-up ring hidden in Apex',not await g.is_visible('#bomb'))
    ck('Missile button label says AGM-65D',(await g.text_content('#jmi')).strip()=='AGM-65D')
    ck('Player is a jet',await g.evaluate('__t.P.jet')==1)
    await g.evaluate("setInterval(()=>{for(const e of __t.enemies())e.frozen=5;for(const b of __t.bullets)if(!b.owner.isP)b.dead=1},50)")
    # gun: 3 hits to kill a tank
    r=await g.evaluate("""(()=>{const P=__t.P,e=__t.enemies()[0];const H=e.hp;let shots=0;for(let i=0;i<3;i++){if(!e.alive)break;__t.bullets.push({x:e.x-30,y:e.y,vx:560,vy:0,b:0,owner:P,age:0,trail:0,air:1,gun:1});shots++;for(let k=0;k<8;k++)__t.step?__t.step(.01):0}return {alive:e.alive,hits:e.gunHits||0}})()""")
    await g.wait_for_timeout(50)
    # do it with real frames instead
    r1=await g.evaluate("""(async()=>{const P=__t.P,e=__t.enemies().find(x=>x.alive);const seq=[];for(let i=0;i<3;i++){__t.bullets.push({x:e.x-25,y:e.y,vx:560,vy:0,b:0,owner:P,age:0,trail:0,air:1,gun:1});await new Promise(r=>setTimeout(r,120));seq.push(e.alive?1:0)}return seq})()""")
    ck('Gun: tank survives hits 1-2, dies on hit 3',r1[:2]==[1,1] and r1[2]==0,r1)
    # overheat
    ov1=await g.evaluate("""(async()=>{const P=__t.P;P.heat=0;P.over=0;const t0=performance.now();let at=null;while(performance.now()-t0<4500){P.hold=true;__t.tryFire(true,P);if(P.over&&at===null)at=(performance.now()-t0)/1000;await new Promise(r=>setTimeout(r,30))}return at})()""")
    ck('Gun overheats after holding ~2-4s',ov1 is not None and 1.5<ov1<4.5,ov1)
    cool=await g.evaluate("""(async()=>{const P=__t.P;const t0=performance.now();while(P.over&&performance.now()-t0<6000)await new Promise(r=>setTimeout(r,50));return P.over?null:(performance.now()-t0)/1000})()""")
    ck('Gun cools down and works again',cool is not None,cool)
    # missile
    await g.wait_for_timeout(1300)
    n0=await g.evaluate("__t.bullets.filter(b=>b.air&&!b.gun).length")
    await g.click('#jmi');await g.wait_for_timeout(80)
    n1=await g.evaluate("__t.bullets.filter(b=>b.air&&!b.gun).length")
    ck('AGM-65D fires from the button',n1==n0+1)
    await g.evaluate("window.__ms=new Set(__t.bullets.filter(b=>b.air&&!b.gun));window.__msi=setInterval(()=>{for(const b of __t.bullets)if(b.air&&!b.gun)__ms.add(b)},10)")
    await g.wait_for_timeout(450);await g.click('#jmi');await g.wait_for_timeout(80)
    n2=await g.evaluate("__ms.size")
    await g.click('#jmi');await g.wait_for_timeout(120)
    n3=await g.evaluate("clearInterval(__msi),__ms.size")
    ck('AGM-65D fires in pairs, then reloads',n2==2 and n3==2,[n1,n2,n3])
    # bomb
    await g.click('#jbo');await g.wait_for_timeout(1200)
    ck('Bomb drops and explodes (cooldown set)',await g.evaluate('__t.P.bcd')>0)
    # stealth
    await g.click('#jst');await g.wait_for_timeout(100);ck('Stealth turns on',await g.evaluate('__t.P.stealth')>0)
    # flares burn enemy shots
    fr=await g.evaluate("""(async()=>{const P=__t.P;P.flCd=0;__t.usePower(P,'flares');await new Promise(r=>setTimeout(r,60));const e=__t.enemies().find(x=>x.alive);const fx=P.x-Math.cos(P.body)*30,fy=P.y-Math.sin(P.body)*30;const b={x:fx+30,y:fy,vx:-200,vy:0,b:0,owner:e,age:0,trail:0};__t.bullets.push(b);await new Promise(r=>setTimeout(r,250));return {cd:P.flCd>0,dead:!!b.dead||!__t.bullets.includes(b)}})()""")
    ck('Flares fire and burn up enemy shots',fr['cd'] and fr['dead'],fr)
    # airspace bounce
    bo=await g.evaluate("""(async()=>{const P=__t.P;P.x=-200;P.body=Math.PI;await new Promise(r=>setTimeout(r,120));return {x:P.x,dir:Math.cos(P.body)}})()""")
    ck('Jet bounces off the airspace edge',bo['dir']>0,bo)
    await g.screenshot(path='v_apex.png')
    # win -> menu
    await g.evaluate('__t.killAll()');await g.wait_for_timeout(4200)
    ck('Level cleared menu: Apex text + Back to Mini Games',(await g.text_content('#nxT')).startswith('Operation Apex · Level 1') and 'Mini Games' in await g.text_content('#nxMap') and await g.is_visible('#nxMap'))
    await g.click('#nxGo');await g.wait_for_timeout(400);ck('Next level goes to Apex level 2',await g.evaluate('__t.mission')==101)
    await g.wait_for_timeout(2600);await g.evaluate("__t.setLives(1);__t.P.inv=0;__t.P.ncol=0;__t.kill(__t.P)");await g.wait_for_timeout(4200)
    ck('Shot down card appears',await g.is_visible('#jetov') and 'Shot down' in await g.text_content('#jtH'))
    await g.click('#jtDone');await g.wait_for_timeout(500)
    ck('Leaving Apex restores your real mission',await g.evaluate('__t.mission')==m0 and await g.evaluate("localStorage.getItem('treads.mission')")==str(m0),(m0,await g.evaluate('__t.mission')))
    ck('No page errors (Apex)',not errs,errs[:2]);await c.close()
    # ---------- gear puzzle ----------
    c,g,errs=await fresh(b,390,844)
    r=await g.evaluate("""(()=>{let n=0,L=0;for(let i=0;i<300;i++){const z=gxGen();if(!z)continue;n++;if(z.parts.L>0||z.st==='L'||z.et==='L'||z.sol.gears.some(([k,t])=>t==='L'))L++}return [n,L]})()""")
    ck('Gear puzzle: 300 generated, no large gears',r==[300,0],r);await c.close()
    # ---------- bots target closest ----------
    c,g,errs=await fresh(b)
    await g.evaluate("__nt.setHost();setInterval(()=>{__nt.NET.last=performance.now()},100)");await g.wait_for_timeout(3000)
    await g.evaluate("(()=>{const e=__t.enemies()[0];__t.P.x=40;__t.P.y=40;__t.P2.x=e.x+70;__t.P2.y=e.y})()")
    d=None
    for i in range(12):
        await g.wait_for_timeout(250)
        d=await g.evaluate("""(()=>{const e=__t.enemies()[0],P=__t.P,P2=__t.P2;P.x=40;P.y=40;P2.x=e.x+70;P2.y=e.y;const f=(q)=>{const a=Math.atan2(q.y-e.y,q.x-e.x);return +Math.abs(Math.atan2(Math.sin(e.tur-a),Math.cos(e.tur-a))).toFixed(2)};return [f(P2),f(P)]})()""")
    ck('Bots aim at the closest player',d[0]<d[1],d);await c.close()
    # ---------- music on power-ups from map ----------
    c,g,errs=await fresh(b)
    await g.mouse.click(5,5);await g.wait_for_timeout(500)
    await g.evaluate("__t.showMap&&__t.showMap()");await g.wait_for_timeout(1200)
    await g.click('#mapPow');await g.wait_for_timeout(1800)
    cur=await g.evaluate('__nt.MUS.cur')
    ck('Power-ups menu (from map) keeps menu music',cur=='menu',cur);await c.close()
    # ---------- mini games dot ----------
    c,g,errs=await fresh(b,390,844)
    await g.evaluate("localStorage.setItem('treads.slot',JSON.stringify({d:(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})(),free:true,ads:0}))");await g.reload();await g.wait_for_timeout(2300)
    a1=await g.is_visible('#hMiniDot')
    await g.click('#hMini');await g.wait_for_timeout(300);await g.evaluate("document.getElementById('mgov').classList.remove('show');__t.showHome()");await g.wait_for_timeout(300)
    a2=await g.is_visible('#hMiniDot')
    await g.reload();await g.wait_for_timeout(2300);a3=await g.is_visible('#hMiniDot')
    ck('Mini Games dot: shows for new challenge, gone after looking (spin used)',a1 and not a2 and not a3,(a1,a2,a3));await c.close()
    # ---------- gift popup ----------
    MOCKG=MOCK.replace("rpc:async()=>({data:null,error:null})","rpc:async(fn,a)=>{if(fn==='tk_me')return {data:{name:'Ocean',friend_code:'TNK-OCN1',icon:'tankie|teal|star'},error:null};if(fn==='tk_inbox')return {data:window.__opened?[]:[{id:7,from_name:'Alex',from_icon:'tankie|pink|star'}],error:null};if(fn==='tk_open_gift'){window.__opened=1;return {data:true,error:null}}return {data:[],error:null}}")
    c,g,errs=await fresh(b,390,844,MOCKG)
    await g.click('#hProf');await g.fill('#acEmail','o@x.com');await g.fill('#acPw','tank123');await g.click('#acUp');await g.wait_for_timeout(1500)
    await g.click('#acDone');await g.wait_for_timeout(500);tb0=int((await g.text_content('#hTBn')).replace(',','') or 0)
    await g.click('#hFriends');await g.wait_for_timeout(1500)
    txt=await g.text_content('#frov')
    await g.wait_for_selector('.frrow.gift .mini.go',timeout=15000);await g.locator('.frrow.gift .mini.go').click();await g.wait_for_timeout(800)
    ck('Gift: says 5 T Bucks, popup shows, balance +5','5 T Bucks' in txt and await g.is_visible('#giftov') and 'Alex sent you 5 T Bucks' in await g.text_content('#gfFrom') and int((await g.text_content('#hTBn')).replace(',',''))==tb0+5,(await g.text_content('#gfFrom')))
    await g.screenshot(path='v_gift.png');await c.close()
    # ---------- co-op (two players) ----------
    c=await b.new_context(viewport={'width':844,'height':390},has_touch=True);H=await c.new_page();G=await c.new_page();cerr=[]
    for pg,n in[(H,'H'),(G,'G')]:pg.on('pageerror',lambda e,n=n:cerr.append(n+':'+str(e)[:160]))
    for pg in[H,G]:
        await pg.goto('http://localhost:8769/t.html?local');await pg.evaluate(SETUP);await pg.reload();await pg.wait_for_timeout(1500)
    await H.evaluate("__nt.startNet('host','VV1')");await H.wait_for_timeout(300);await G.evaluate("__nt.startNet('guest','VV1')");await G.wait_for_timeout(3000)
    for _ in range(40):
        if not await H.is_visible('#linkov') and not await G.is_visible('#linkov'):break
        await H.wait_for_timeout(200)
    await H.wait_for_timeout(600)
    ck('Co-op connects',await H.evaluate('__nt.NET.peer') and await G.evaluate('__nt.NET.peer'))
    await G.evaluate("__nt.togglePause()");await G.wait_for_timeout(700)
    ck('Partner can pause for both',await H.evaluate('__t.paused') and 'partner paused' in (await H.text_content('#lockNote')).lower())
    await G.click('#ovA');await G.wait_for_timeout(700);ck('Partner resume unpauses host',not await H.evaluate('__t.paused'))
    await H.evaluate("__nt.togglePause()");await G.wait_for_timeout(700);gp=await G.is_visible('#ov')
    await H.click('#ovA');await G.wait_for_timeout(700);ck('Host pause shows on partner, resume closes it',gp and not await G.is_visible('#ov'))
    await H.evaluate("__t.killAll()");await H.wait_for_timeout(4500)
    ck('Ready screen on both with 30s timer','30s' in await H.text_content('#nxReady') and await G.is_visible('#nxRdy') and await G.is_visible('#nxLeave'))
    m1=await H.evaluate('__t.mission');await H.click('#nxGo');await H.wait_for_timeout(500);still=await H.is_visible('#nextov')
    await G.click('#nxRdy');await H.wait_for_timeout(1200)
    ck('Host pick waits for partner, then both ready starts it',still and not await H.is_visible('#nextov') and not await G.is_visible('#nextov'))
    await H.wait_for_timeout(2500);await H.evaluate("__t.killAll()");await H.wait_for_timeout(4200);mm=await H.evaluate('__t.mission')
    await H.wait_for_timeout(30500)
    for _ in range(20):
        if not await H.is_visible('#nextov') and not await G.is_visible('#nextov'):break
        await H.wait_for_timeout(250)
    ck('30s timer starts the next mission on its own',not await H.is_visible('#nextov') and not await G.is_visible('#nextov'))
    await H.evaluate("__nt.jetRun(1)")
    for _ in range(30):
        if await G.is_visible('#crov'):break
        await G.wait_for_timeout(200)
    ck('Apex co-op: partner picks a vehicle after the host starts',await G.is_visible('#crov'))
    await G.click('#crov .crb[data-c=jet]');await G.click('#crGo');await H.wait_for_timeout(3800)
    ck('Apex co-op: both are jets, both alive after spawn',await H.evaluate('__t.P2.jet')==1 and await G.evaluate('__nt.JETG') and await H.evaluate('[__t.P.alive,__t.P2.alive]')==[1,1])
    for _ in range(8):
        await H.evaluate("if(__t.P.alive&&__t.P2.alive){__t.P.ncol=0;__t.P2.ncol=0;__t.P2.x=__t.P.x+5;__t.P2.y=__t.P.y}");await H.wait_for_timeout(200)
        if await H.evaluate('[__t.P.alive,__t.P2.alive]')==[0,0]:break
    ck('Apex co-op: jets collide and both explode',await H.evaluate('[__t.P.alive,__t.P2.alive]')==[0,0])
    await G.screenshot(path='v_coop_guest.png')
    await H.close();await G.wait_for_timeout(4200)
    ck('Partner gets Lost connection screen with Leave',await G.is_visible('#lostov') and await G.is_visible('#lostLeave'))
    await G.click('#lostLeave');await G.wait_for_timeout(600);ck('Leave works',not await G.evaluate('__nt.NET.mode'))
    ck('No page errors (co-op)',not cerr,cerr[:2])
    # ---------- admin sounds list ----------
    d=json.load(open('/home/claude/tankie/sfx/sounds.json'));keys=[s['key'] for gp_ in d['groups'] for s in gp_['sounds']]
    need=['jet_engine','jet_gun','jet_missile','jet_bomb','jet_stealth','jet_flares']
    ck('Admin lists all 6 jet sounds',all(k in keys for k in need))
    nm=[s['name'] for gp_ in d['groups'] for s in gp_['sounds'] if s['key']=='jet_missile'][0];ck('Admin missile sound named AGM-65D','AGM-65D' in nm,nm)
    print('\nSUMMARY',sum(1 for r in R if r[1]),'passed,',sum(1 for r in R if not r[1]),'failed')
asyncio.run(main())
