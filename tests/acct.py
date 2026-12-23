import asyncio,json
from playwright.async_api import async_playwright
DB={'users':{},'saves':{}}
def db(op,a=None,b=None):
    if op=='signup':
        if a in DB['users']:return {'data':{'user':None,'session':None},'error':{'message':'User already registered'}}
        uid='u'+str(len(DB['users'])+1);DB['users'][a]={'pw':b,'id':uid};u={'id':uid,'email':a};return {'data':{'user':u,'session':{'user':u}},'error':None}
    if op=='signin':
        r=DB['users'].get(a)
        if not r or r['pw']!=b:return {'data':{'user':None,'session':None},'error':{'message':'Invalid login credentials'}}
        u={'id':r['id'],'email':a};return {'data':{'user':u,'session':{'user':u}},'error':None}
    if op=='get':
        r=DB['saves'].get(a);return {'data':r,'error':None}
    if op=='put':
        DB['saves'][a['user_id']]={'data':a['data'],'updated_at':a['updated_at']};return {'error':None}
MOCK="""(()=>{window.supabase={createClient:()=>({
 auth:{signUp:async({email,password})=>{const r=await window.__db('signup',email,password);if(r.data.session)localStorage.setItem('tankie.auth',JSON.stringify(r.data.session));return r},
  signInWithPassword:async({email,password})=>{const r=await window.__db('signin',email,password);if(r.data.session)localStorage.setItem('tankie.auth',JSON.stringify(r.data.session));return r},
  getSession:async()=>({data:{session:JSON.parse(localStorage.getItem('tankie.auth')||'null')}}),signOut:async()=>{localStorage.removeItem('tankie.auth');return {}}},
 from:()=>({select:()=>({eq:(c,v)=>({maybeSingle:async()=>window.__db('get',v)})}),upsert:async(row)=>window.__db('put',row)}),
 rpc:async()=>({data:null,error:null})})}})();"""
async def phone(b,setup):
    ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=1)
    await ctx.expose_function('__db',db);await ctx.add_init_script(MOCK)
    g=await ctx.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
    await g.goto('http://localhost:8770/index.html');await g.evaluate(setup);await g.reload();await g.wait_for_timeout(2700)
    return g,errs
async def open_acct(g):
    await g.click('#pause');await g.wait_for_timeout(200);t=await g.text_content('#ovAcct');await g.click('#ovAcct');await g.wait_for_timeout(200);return t
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        A,ea=await phone(b,"localStorage.clear();localStorage.setItem('treads.tut','1');localStorage.setItem('treads.mission','11');localStorage.setItem('treads.best','11');localStorage.setItem('treads.skins','[\"tankie\",\"roscoe\"]');localStorage.setItem('treads.skin','roscoe')")
        print('A button:',await open_acct(A))
        await A.screenshot(path='acct_signin.png')
        await A.fill('#acEmail','kid@example.com');await A.fill('#acPw','tank123');await A.click('#acUp');await A.wait_for_timeout(600)
        print('A create:',await A.text_content('#acMsg'));print('cloud after A:',{k:DB['saves']['u1']['data'].get(k) for k in ['mission','best','skins']})
        await A.screenshot(path='acct_signed.png')
        B,eb=await phone(b,"localStorage.clear();localStorage.setItem('treads.tut','1');localStorage.setItem('treads.mission','2');localStorage.setItem('treads.best','2');localStorage.setItem('treads.bullets','[\"std\",\"laser\"]')")
        await open_acct(B)
        await B.fill('#acEmail','kid@example.com');await B.fill('#acPw','wrongpw');await B.click('#acIn');await B.wait_for_timeout(400);print('B wrong pw:',await B.text_content('#acMsg'))
        await B.fill('#acEmail','kid@example.com');await B.fill('#acUp' and '#acPw','tank123');await B.click('#acIn');await B.wait_for_timeout(800)
        print('B sign in:',await B.text_content('#acMsg'))
        print('B now: mission',await B.evaluate("localStorage.getItem('treads.mission')"),'skins',await B.evaluate("localStorage.getItem('treads.skins')"),'bullets',await B.evaluate("localStorage.getItem('treads.bullets')"))
        await B.click('#acDone');await B.wait_for_timeout(200);await B.click('#ovA');await B.wait_for_timeout(2700)
        print('B HUD:',await B.evaluate("document.body.innerText.match(/Mission \\\\d+/)?.[0]"))
        print('cloud bullets after merge:',DB['saves']['u1']['data'].get('bullets'))
        await B.reload();await B.wait_for_timeout(2500);print('B after reload button:',await open_acct(B))
        await B.click('#acOut');await B.wait_for_timeout(300);print('B sign out:',await B.text_content('#acMsg'),'| button',await B.text_content('#ovAcct'))
        await A.click('#acDone');await A.click('#ovA');await A.wait_for_timeout(300)
        await A.evaluate("localStorage.setItem('treads.skins',JSON.stringify(['tankie','roscoe','gold']))");print('(simulating a code unlock on A)')
        await A.evaluate("save()") if False else None
        print('errors',ea,eb);await b.close()
asyncio.run(main())
