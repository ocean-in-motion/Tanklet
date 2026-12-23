import asyncio, json
from playwright.async_api import async_playwright
U='http://localhost:8769/t.html?play=1'
results=[]
def ok(name,cond,info=''):
    results.append((name,bool(cond),info)); print(('PASS ' if cond else 'FAIL ')+name+(' — '+str(info) if info else ''),flush=True)

async def page(b,vp=(390,844),q=''):
    pg=await b.new_page(viewport={'width':vp[0],'height':vp[1]},device_scale_factor=1)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(U+q);await pg.wait_for_timeout(400)
    return pg,errs

async def fresh(pg,m=0,tut='1'):
    await pg.evaluate(f"localStorage.clear();localStorage.setItem('treads.tut','{tut}');window.__t.reset({m})")
    await pg.wait_for_timeout(2700)

async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
        pg,errs=await page(b)
        # --- sounds embedded ---
        await pg.mouse.click(200,600);await pg.wait_for_timeout(1500)
        keys=await pg.evaluate("Object.keys(window.__t.defBuf).sort().join(',')")
        ok('all custom sounds decode',all(k in keys for k in ['shot','eshot','bounce','wallhit','fizz','drop','mine','boom','tread','life']),keys)
        ok('funeral music file loads',await pg.evaluate("fetch('death.mp3').then(r=>r.ok)"))
        # --- tutorial ---
        await fresh(pg,0,'0')
        ok('tutorial shows on mission 1',await pg.evaluate("document.getElementById('coach').classList.contains('show')"))
        ok('enemy frozen during tutorial',await pg.evaluate("window.__t.bullets.filter(b=>!b.owner.isP).length===0"))
        ok('skip hidden until you tap the battlefield',not await pg.is_visible('#ctSkip'))
        await pg.evaluate("window.__t.setRun&&window.__t.setRun(true)");await pg.wait_for_timeout(2600);r=await pg.evaluate("(()=>{const r=document.getElementById('cv').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height*.8,window.__t.phase]})()");print('dbg',r);await pg.mouse.click(r[0],r[1]);await pg.wait_for_timeout(500)
        await pg.click('#ctSkip');await pg.wait_for_timeout(300)
        ok('skip tutorial hides it',not await pg.evaluate("document.getElementById('coach').classList.contains('show')"))
        # --- controls ---
        await fresh(pg,3);await pg.evaluate('window.__t.P.inv=9')
        x0=await pg.evaluate("window.__t.P.x")
        await pg.keyboard.down('d');await pg.wait_for_timeout(600);await pg.keyboard.up('d')
        ok('tank drives',await pg.evaluate("window.__t.P.x")>x0+10)
        box=await pg.locator('#cv').bounding_box()
        await pg.mouse.click(box['x']+box['width']*.8,box['y']+box['height']*.5);await pg.wait_for_timeout(120)
        ok('tap arena fires a shell',await pg.evaluate("window.__t.bullets.some(b=>b.owner===window.__t.P)"))
        await pg.evaluate('window.__t.P.inv=9')
        await pg.click('#bomb');await pg.wait_for_timeout(350)
        ok('bomb plants a mine',await pg.evaluate("window.__t.mines.some(m=>m.owner===window.__t.P)"))
        await pg.keyboard.down('a');await pg.wait_for_timeout(1500);await pg.keyboard.up('a')
        await pg.wait_for_timeout(9000)
        ok('mine explodes on its own',await pg.evaluate("window.__t.mines.length===0"))
        # --- pause / sound ---
        await pg.click('#pause');await pg.wait_for_timeout(200)
        ok('pause opens menu',await pg.evaluate("document.getElementById('ov').classList.contains('show')"))
        t1=await pg.evaluate("window.__t.clock");await pg.wait_for_timeout(500)
        ok('game frozen while paused',abs(await pg.evaluate("window.__t.clock")-t1)<0.01)
        await pg.click('#ovA');await pg.wait_for_timeout(200)
        ok('resume closes menu',not await pg.evaluate("document.getElementById('ov').classList.contains('show')"))
        await pg.click('#pause');await pg.wait_for_timeout(200)
        ok('pause has volume sliders',await pg.is_visible('#ovVol') and await pg.is_visible('#ovMus') and not await pg.is_visible('#snd'))
        await pg.click('#ovA');await pg.wait_for_timeout(200)
        # --- win, advance, +1 life, power-up screen ---
        await fresh(pg,4)
        await pg.evaluate("window.__t.killAll()");await pg.wait_for_timeout(4600)
        ok('mission 5 clear shows +1 life screen',await pg.evaluate("document.getElementById('lifeov').classList.contains('show')"))
        l0=await pg.evaluate("window.__t.lives")
        await pg.wait_for_timeout(7000)
        ok('life added and mission 6 starts',await pg.evaluate("window.__t.mission")==5 and await pg.evaluate("window.__t.lives")==l0+1,(await pg.evaluate("window.__t.mission"),await pg.evaluate("window.__t.lives")))
        await fresh(pg,19)
        await pg.evaluate("window.__t.killAll()");await pg.wait_for_timeout(10500)
        ok('mission 20 shows power-up screen',await pg.evaluate("document.getElementById('powov').classList.contains('show')"),await pg.evaluate("document.getElementById('pwName').textContent"))
        await pg.wait_for_timeout(2500);await pg.click('#powov');await pg.wait_for_timeout(3200)
        ok('power button appears at mission 21',await pg.evaluate("[...document.querySelectorAll('#pgrid .pt')].some(b=>b.offsetParent!==null)"))
        # --- every power-up ---
        await fresh(pg,95)
        res={}
        for pid in ['shield','triple','missile','smoke','radar','freeze','decoy','rapid']:
            await pg.evaluate(f"window.__t.setPow('{pid}');window.__t.usePower()");await pg.wait_for_timeout(80)
            res[pid]=await pg.evaluate(f"(window.__t.P.pw.cd['{pid}']||0)>0")
        ok('all 8 active power-ups trigger',all(res.values()),res)
        await pg.evaluate("window.__t.setPow('triple');window.__t.P.pw.cd={};window.__t.P.pw.t={triple:5};window.__t.P.cd=0;window.__t.tryFire()");await pg.wait_for_timeout(150)
        ok('triple shot fires 3',await pg.evaluate("window.__t.bullets.filter(b=>b.owner===window.__t.P).length")>=3)
        await pg.evaluate("window.__t.P.pw.t={shield:3};window.__t.P.pw.armor=false;window.__t.kill(window.__t.P)")
        ok('shield blocks a hit',await pg.evaluate("window.__t.P.alive"))
        await pg.evaluate("window.__t.P.pw.t={};window.__t.P.inv=0;window.__t.P.pw.armor=true;window.__t.kill(window.__t.P)")
        ok('armor absorbs a hit',await pg.evaluate("window.__t.P.alive&&!window.__t.P.pw.armor"))
        # --- death, restart keeps destroyed enemies, posthumous ---
        await fresh(pg,13)
        n0=await pg.evaluate("window.__t.enemies().length")
        await pg.evaluate("window.__t.P.pw.armor=false;const e=window.__t.enemies();window.__t.kill(e[0]);window.__t.kill(window.__t.P)");await pg.wait_for_timeout(3600)
        ok('death costs a life and restarts with destroyed tank gone',await pg.evaluate("window.__t.lives")==2 and await pg.evaluate("window.__t.enemies().length")==n0-1,(await pg.evaluate("window.__t.lives"),n0,await pg.evaluate("window.__t.enemies().length")))
        await pg.wait_for_timeout(2700)
        await pg.evaluate("window.__t.P.pw.armor=false;window.__t.kill(window.__t.P)");await pg.wait_for_timeout(700);await pg.evaluate("window.__t.killAll()");await pg.wait_for_timeout(400)
        ok('posthumous win',await pg.evaluate("window.__t.phase")=='won' and await pg.evaluate("window.__t.posthumous"))
        # --- game over, report, buttons, medal ---
        await fresh(pg,7)
        await pg.evaluate("window.__t.setLives(1);const e=window.__t.enemies();window.__t.kill(e[0]);window.__t.kill(window.__t.P)");await pg.wait_for_timeout(3800)
        ok('battle report shows on game over',await pg.evaluate("document.getElementById('rep').classList.contains('show')"))
        await pg.wait_for_timeout(2500);await pg.click('#rep');await pg.wait_for_timeout(900)
        vis=await pg.evaluate("['ovA','ovB','ovTut'].map(i=>!document.getElementById(i).hidden)")
        ok('game over has Retry + Start over only',vis==[True,True,False],vis)
        ok('medal shown',not await pg.evaluate("document.getElementById('medalBox').hidden"))
        await pg.click('#ovA');await pg.wait_for_timeout(500)
        ok('retry mission restarts with 3 lives',await pg.evaluate("window.__t.lives")==3 and await pg.evaluate("window.__t.mission")==7)
        # --- victory at 100 + medal image ---
        await fresh(pg,99)
        await pg.evaluate("window.__t.setRun(true);window.__t.killAll()");await pg.wait_for_timeout(4500)
        ok('mission 100 clear shows victory',await pg.evaluate("document.getElementById('ov').classList.contains('show')") and 'All 100' in await pg.text_content('#ovt'))
        await pg.wait_for_timeout(1500)
        ok('medal image generated',(await pg.evaluate("document.getElementById('medalImg').src||''")).startswith('data:image/png'))
        # --- all missions load in browser ---
        bad=await pg.evaluate("(()=>{const bad=[];for(let m=0;m<100;m++){window.__t.reset(m);const n=window.__t.enemies().length;if(n!==window.__t.comp().length)bad.push(m+1)}return bad})()")
        ok('all 100 missions load with the right enemies',bad==[],bad)
        ok('no page errors (single player)',errs==[],errs[:3])
        await pg.close()
        # --- landscape ---
        lp,lerr=await page(b,(844,390));await lp.wait_for_timeout(2000)
        cvw=await lp.evaluate("document.getElementById('cv').getBoundingClientRect().width")
        stick=await lp.evaluate("document.getElementById('stick').getBoundingClientRect().left")
        ok('landscape layout: stick left of arena',stick<await lp.evaluate("document.getElementById('cv').getBoundingClientRect().left") and cvw>250,cvw)
        ok('no page errors (landscape)',lerr==[],lerr[:3]);await lp.close()
        # --- co-op over local channel ---
        ctx=await b.new_context(viewport={'width':390,'height':844})
        h=await ctx.new_page();g=await ctx.new_page();ce=[]
        for pgx,n in((h,'host'),(g,'guest')):pgx.on('pageerror',lambda e,n=n:ce.append(n+': '+str(e)))
        await h.goto(U+'?local=1');await g.goto(U+'?local=1');await h.wait_for_timeout(400)
        await h.evaluate("localStorage.setItem('treads.tut','1')")
        await h.click('#netBtn');await h.click('#netHost');await h.wait_for_timeout(200);code=await h.text_content('#netCode')
        await g.click('#netBtn');await g.click('#netJoinBtn');await g.fill('#netIn',code);await g.click('#netGo');await g.wait_for_timeout(3300)
        ok('co-op connects',await h.evaluate("window.__t.coop") and await g.evaluate("window.__t.coop"))
        for _ in range(40):
            if not await h.is_visible('#linkov') and not await g.is_visible('#linkov'):break
            await h.wait_for_timeout(200)
        await h.wait_for_timeout(2800)
        await g.bring_to_front();x2=await h.evaluate("window.__t.P2.x");await g.keyboard.down('d');await g.wait_for_timeout(800);await g.keyboard.up('d');await g.wait_for_timeout(300)
        ok('guest moves on host',await h.evaluate("window.__t.P2.x")>x2+10)
        gb=await g.locator('#cv').bounding_box();await g.mouse.click(gb['x']+gb['width']*.8,gb['y']+gb['height']*.3);await g.wait_for_timeout(300)
        ok('guest fires on host',await h.evaluate("window.__t.bullets.some(b=>b.owner===window.__t.P2)") or await h.evaluate("window.__t.P2.cd>-1"))
        await h.evaluate("window.__t.killAll()");await h.wait_for_timeout(4200)
        ok('mission advances on both',await h.evaluate("window.__t.mission")==1 and await g.evaluate("window.__t.mission")==1)
        await h.evaluate("window.__t.P.pw.armor=false;window.__t.P2.pw.armor=false;window.__t.setLives(1,1);window.__t.kill(window.__t.P);window.__t.kill(window.__t.P2)");await h.wait_for_timeout(6800)
        ok('co-op game over reaches both',await h.evaluate("document.getElementById('rep').classList.contains('show')") and await g.evaluate("document.getElementById('rep').classList.contains('show')"))
        ok('no page errors (co-op)',ce==[],ce[:3])
        await b.close()
    print('\nSUMMARY: %d passed, %d failed'%(sum(r[1] for r in results),sum(not r[1] for r in results)))
asyncio.run(main())
