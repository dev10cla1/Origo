"""Prueba de integración exclusiva del emulador local de Firestore en 8799."""
import base64, json, time, urllib.request, urllib.error, secrets
root='projects/demo-origo/databases/(default)/documents'
familia=root+'/familias/'+''.join(secrets.choice('ABCDEFGH') for _ in range(8))
def encode(x):
    return base64.urlsafe_b64encode(json.dumps(x).encode()).decode().rstrip('=')
def prueba(uid,campos,esperado=200,sello=None,ruta=familia):
    ahora=int(time.time())
    token=encode({'alg':'none'})+'.'+encode(dict(sub=uid,user_id=uid,iat=ahora,exp=ahora+3600,aud='demo-origo',iss='https://securetoken.google.com/demo-origo',firebase={'sign_in_provider':'password'}))+'.'
    write={'update':{'name':ruta,'fields':campos},'updateMask':{'fieldPaths':list(campos)}}
    if sello:write['updateTransforms']=[{'fieldPath':sello,'setToServerValue':'REQUEST_TIME'}]
    req=urllib.request.Request('http://127.0.0.1:8799/v1/'+root+':commit',json.dumps({'writes':[write]}).encode(),{'Authorization':'Bearer '+token,'Content-Type':'application/json'})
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
prueba('ana',{},sello='invitacion')
prueba('bea',miembros('ana','bea'))
prueba('bea',{},403,'invitacion')
prueba('bea',miembros('bea'),403)
prueba('ana',{'invitacion':{'nullValue':None}})
prueba('cora',miembros('ana','bea','cora'),403)
evento=dict(tipo=cadena('toma'),inicio={'integerValue':'123'},borrado={'booleanValue':False},j=cadena('{}'),por=cadena('bea'))
ruta=familia+'/eventos/e1'
prueba('bea',evento,200,'act',ruta)
prueba('bea',dict(evento,inicio=cadena('error')),403,'act',ruta)
prueba('cora',evento,403,'act',ruta)
prueba('ana',{'invitacion':{'timestampValue':'2026-01-01T00:00:00Z'}},403)
prueba('bea',{'d':cadena('data:image/jpeg;base64,YQ==')},200,'act',familia+'/fotos/f1')
prueba('bea',{'d':cadena('texto')},403,'act',familia+'/fotos/f2')
prueba('bea',{'cfg':{'mapValue':{'fields':{'nombre':cadena('Prueba')}}}})
