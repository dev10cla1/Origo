"""Flujo completo con el SDK web real y Firestore de pruebas, sin credenciales."""
from pathlib import Path
import os, secrets, time
from playwright.sync_api import Error
from playwright.sync_api import sync_playwright
from comun import copia_local, navegador, SALIDA

sdk = Path(os.environ['ORIGO_SDK'])
url = copia_local()
# La prueba entrega únicamente módulos locales y usa identidades de prueba.
js = Path(SALIDA)/'sitio'/'js'
p = js/'01-config.js'
p.write_text(p.read_text().replace('const FIREBASE_CONFIG = null;', """const FIREBASE_CONFIG = {
  apiKey:'demo',projectId:'demo-origo',appId:'demo'
};"""))
p = js/'03-sync.js'
p.write_text(p.read_text().replace('    F.onAuthStateChanged',"""    F.connectFirestoreEmulator(Sync.db,'127.0.0.1',8799,{mockUserToken:{sub:localStorage.testUid}});
    F.onAuthStateChanged"""))
auth = """export const getAuth=()=>({}),onAuthStateChanged=(a,cb)=>cb({uid:localStorage.testUid});"""
def esperar(pg,expr):
    fin=time.monotonic()+15
    while time.monotonic()<fin:
        try:
            if pg.evaluate(expr):return
        except Error as e:
            if 'context' not in str(e) and 'Sync is not defined' not in str(e):raise
        pg.wait_for_timeout(150)
    raise AssertionError((expr,pg.inner_text('body')[:300]))

errors=[]
with sync_playwright() as pw:
    browser=navegador(pw)
    def dispositivo():
        ctx=browser.new_context(viewport={'width':360,'height':810},locale='es-ES')
        ctx.add_init_script("localStorage.testUid='"+secrets.token_hex(10)+"'")
        def interceptar(route):
            link=route.request.url
            if link.startswith('http://127.0.0.1:'):
                return route.continue_()
            if link.startswith('https://www.gstatic.com/firebasejs/12.0.0/'):
                name=link.split('/')[-1]
                data=auth if name=='firebase-auth.js' else (sdk/name).read_text()
                return route.fulfill(body=data,content_type='application/javascript',headers={'Access-Control-Allow-Origin':'*'})
            route.abort()
        ctx.route('**/*',interceptar)
        pg=ctx.new_page()
        pg.set_default_timeout(12000)
        pg.on('pageerror',lambda e: errors.append(str(e)))
        pg.on('console',lambda m: print(m.text[:220],flush=True) if m.type in ('error','warning') else None)
        pg.on('dialog',lambda dialog:dialog.accept())
        pg.goto(url)
        pg.wait_for_selector('#gn')
        return pg
    a=dispositivo()
    a.fill('#gn','Familia')
    a.click('#gc')
    a.fill('#on','Prueba')
    a.fill('#of','2025-01-01')
    a.click('#shs')
    a.click('#bT')
    a.click('#shs')
    a.evaluate("cfg.gastos=[{n:'Privado',p:55}];saveCfg();ACT.ir('aju')")
    a.click('#invitar')
    a.wait_for_selector('#invitacion')
    code=a.locator('#invitacion details b').text_content()
    b=dispositivo()
    b.fill('#gn','Cuidador')
    b.fill('#gj',code)
    b.click('#gu')
    b.wait_for_selector('[data-a=ftoma]')
    esperar(b,"Store.live().some(e=>e.tipo==='toma')")
    assert b.evaluate("!cfg.gastos && !localStorage.getItem('bebe.cfg')")
    print('OK acceso restringido y consulta de tomas',flush=True)
    b.click('[data-a=fpanal]')
    b.click('#sh [data-v=pis]')
    esperar(a,"Store.live().some(e=>e.tipo==='panal')")
    a.wait_for_selector('#invitacion',state='hidden')
    a.click('[data-a=fhist]')
    a.wait_for_selector('#sh :text("Registro de turno")')
    a.click('#shx')
    print('OK registro compartido e historial',flush=True)
    def cambiar(rol):
        a.click('[data-a=fperfil]')
        a.select_option('#fperfil',rol)
        a.click('#shs')
        esperar(b,"Sync.rol==='"+rol+"' && !Sync.cambiando")
    cambiar('consulta')
    assert not b.locator('[data-a=ftoma]').count()
    cambiar('madre')
    esperar(b,"cfg.gastos?.[0]?.p===55")
    cambiar('panal')
    b.wait_for_selector('[data-a=fpanal]')
    assert b.evaluate("!cfg.gastos && !localStorage.getItem('bebe.cfg')")
    assert not b.locator('[data-a=ftoma]').count()
    print('OK cambios de perfil y limpieza de datos locales',flush=True)
    a.click('[data-a=fperfil]')
    a.click('#fquitar')
    esperar(a,"Sync.miembros.length===1")
    esperar(b,"!!document.getElementById('gn')")
    assert b.evaluate("!localStorage.getItem('bebe.ev') && !localStorage.getItem('origo.fid')")
    b.fill('#gn','Cuidador')
    b.fill('#gj',code)
    b.click('#gu')
    esperar(b,"document.getElementById('gm').textContent.includes('Invitación cerrada')")
    assert not errors,errors
    print('OK revocación en sesión abierta')
    browser.close()
