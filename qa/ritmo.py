"""Verifica el informe en un móvil estrecho con datos ficticios y sin Firebase."""
from comun import copia_local, navegador
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = navegador(pw)
    page = browser.new_page(viewport={'width': 320, 'height': 720}, is_mobile=True)
    errores = []
    page.on('pageerror', lambda e: errores.append(str(e)))
    page.goto(copia_local())
    page.wait_for_selector('#on')
    page.evaluate("""() => {
      closeSheet();
      cfg.nombre='Prueba';
      cfg.nac='2025-01-01';
      const n=Date.now(), h=3600000;
      Store.ev=Array.from({length:56},(_,i)=>({
        tipo:'toma', id:String(i), inicio:n-h-i*3*h, datos:{ml:100}
      }));
      render();
    }""")
    texto = page.inner_text('#ritmo')
    for dato in ['800 ml', 'Próxima toma', 'Confianza alta']:
        assert dato in texto, texto
    page.click('#ritmo summary')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.click('[data-a=resumen]')
    assert '800 ml' in page.inner_text('#sh')
    assert page.evaluate("()=>{Sync.limitado=true;return informeLocal()}") == ''
    assert not errores, errores
    print('Informe en móvil OK')
    browser.close()
