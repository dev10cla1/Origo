"""Prueba de integración exclusiva del emulador local de Firestore en 8799."""
import base64, json, time, urllib.request, urllib.error, secrets
root='projects/demo-origo/databases/(default)/documents'
familia=root+'/familias/'+''.join(secrets.choice('ABCDEFGH') for _ in range(8))
def encode(x):
    return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
def prueba(uid,campos,esperado=200,sello=None,ruta=familia,extras=None,leer=False):
    ahora=int(time.time())
    token=encode({'alg':'none'})+'.'+encode(dict(sub=uid,user_id=uid,iat=ahora,exp=ahora+3600,aud='demo-origo',iss='https://securetoken.google.com/demo-origo',firebase={'sign_in_provider':'password'}))+'.'
    write={'update':{'name':ruta,'fields':campos},'updateMask':{'fieldPaths':list(campos)}}
    if sello:write['updateTransforms']=[{'fieldPath':sello,'setToServerValue':'REQUEST_TIME'}]
    req=urllib.request.Request('http://127.0.0.1:8799/v1/'+(ruta if leer else root+':commit'),None if leer else json.dumps({'writes':[write]+(extras or [])}).encode(),{'Authorization':'Bearer '+token,'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req) as r:status,body=r.status,r.read()
    except urllib.error.HTTPError as e:status,body=e.code,e.read()
    assert status==esperado,(uid,status,body)
    print('OK',uid,list(campos),sello,status)
def cadena(v):return {'stringValue':v}
def miembros(*ids):
    return dict(miembros={'arrayValue':{'values':list(map(cadena,ids))}},nombres={'mapValue':{'fields':{k:cadena(k) for k in ids}}})
prueba('ana',dict(**miembros('ana'),cfg={'mapValue':{'fields':{}}}),sello='creado')
prueba('bea',miembros('ana','bea'),403)
inv=familia+'/privado/invitacion'
def abrir(rol,key):
    prueba('ana',dict(rol=cadena(rol),clave=cadena(key)),200,'fecha',inv)
def entrar(uid,ids,rol,key,status):
    perfil={'update':{'name':familia+'/perfiles/'+uid,'fields':{'rol':cadena(rol)}}}
    usuario={'update':{'name':root+'/usuarios/'+uid,'fields':{'fid':cadena(familia.split('/')[-1])}}}
    prueba(uid,dict(**miembros(*ids,uid),canje=cadena(key)),status,extras=[perfil,usuario])
abrir('familia','A'*16)
entrar('bea',['ana'],'familia','Z'*16,403)
entrar('bea',['ana'],'familia','A'*16,200)
entrar('cora',['ana','bea'],'familia','A'*16,403)
prueba('bea',miembros('bea'),403)
evento=dict(tipo=cadena('toma'),inicio={'integerValue':'123'},borrado={'booleanValue':False},j=cadena('{}'),por=cadena('bea'))
ruta=familia+'/eventos/e1'
prueba('bea',evento,200,'act',ruta)
prueba('bea',dict(evento,inicio=cadena('error')),403,'act',ruta)
prueba('cora',evento,403,'act',ruta)
prueba('ana',{'invitacion':{'timestampValue':'2026-01-01T00:00:00Z'}},403)
prueba('bea',{'d':cadena('data:image/jpeg;base64,YQ==')},200,'act',familia+'/fotos/f1')
prueba('bea',{'d':cadena('texto')},403,'act',familia+'/fotos/f2')
prueba('bea',{'cfg':{'mapValue':{'fields':{'nombre':cadena('Prueba')}}}})

abrir('turno','B'*16)
entrar('cora',['ana','bea'],'familia','B'*16,403)
entrar('cora',['ana','bea'],'turno','B'*16,200)
perfil=familia+'/perfiles/cora'
prueba('cora',{},403,ruta=familia,leer=True)
prueba('cora',{},403,ruta=familia+'/fotos/f1',leer=True)
prueba('cora',{},403,ruta=inv,leer=True)
prueba('cora',{},200,ruta=perfil,leer=True)
prueba('cora',dict(rol=cadena('familia')),403,ruta=perfil)
prueba('cora',{},200,ruta=ruta,leer=True)
prueba('bea',dict(evento,tipo=cadena('med')),200,'act',ruta+'med')
prueba('cora',{},403,ruta=ruta+'med',leer=True)
pan=dict(tipo=cadena('panal'),inicio={'integerValue':'123'},borrado={'booleanValue':False},por=cadena('cora'),datos={'mapValue':{'fields':{'k':cadena('pis')}}})
prueba('cora',pan,200,'act',ruta+'pan')
prueba('cora',pan,403,'act',ruta+'pan')
prueba('cora',dict(pan,por=cadena('ana')),403,'act',ruta+'spoof')
prueba('ana',dict(rol=cadena('consulta')),200,ruta=perfil)
prueba('cora',pan,403,'act',ruta+'otro')
prueba('ana',miembros('ana','bea'),extras=[{'delete':perfil}])
prueba('cora',{},403,ruta=perfil,leer=True)
prueba('cora',{},403,ruta=ruta,leer=True)
entrar('cora',['ana','bea'],'turno','B'*16,403)

prueba('bea',dict(rol=cadena('turno'),clave=cadena('D'*16)),403,'fecha',inv)
prueba('bea',dict(rol=cadena('consulta')),403,ruta=familia+'/perfiles/ana')
prueba('bea',{},403,ruta=familia+'/historial/id',leer=True)
prueba('ana',dict(rol=cadena('turno')),403,ruta=familia+'/perfiles/ana')
abrir('panal','C'*16)
entrar('cora',['ana','bea'],'panal','C'*16,200)
prueba('cora',pan,200,'act',ruta+'pan2')
toma=dict(pan,tipo=cadena('toma'),datos={'mapValue':{'fields':{'ml':{'integerValue':'30'},'leche':cadena('materna')}}})
prueba('cora',toma,403,'act',ruta+'toma')
prueba('ana',dict(rol=cadena('toma')),200,ruta=perfil)
prueba('cora',toma,200,'act',ruta+'toma')
prueba('cora',pan,403,'act',ruta+'pan3')
prueba('cora',dict(toma,j=cadena('{}')),403,'act',ruta+'mal')
