import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID} from 'node:crypto'
import {mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {sitio} from './sitio.mjs'

test('entrada comercial aislada, cuotas compartidas y confirmaciones mínimas',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'ventas-'))
  const config={VENTAS_ORIGEN:'https://ventas.invalid',VENTAS_SCRIPT:'https://script.google.com/macros/s/simulado/exec',
    VENTAS_CLAVE:randomBytes(32).toString('hex'),VENTAS_CUOTAS:join(dir,'ventas.sqlite'),
    VENTAS_IP_RPM:3,VENTAS_CORREO_RPM:1}
  let now=0, count=0, modo='normal', id
  const enviar=async (url,opts)=>{
    if(opts.method==='GET'){
      assert.equal(opts.body,undefined)
      return Response.json({success:true,requestId:id,otro:'privado'})
    }
    count++
    assert.equal(opts.body.get('gatewayKey'),config.VENTAS_CLAVE)
    id=opts.body.get('requestId')
    if(modo==='caida')throw Error()
    if(modo==='ajeno')return Response.redirect('https://otro.invalid')
    return Response.redirect('https://script.googleusercontent.com/respuesta')
  }
  const apps=[sitio(config,enviar,()=>now),sitio(config,enviar,()=>now)]
  let turno=0
  const server=createServer((req,res)=>apps[turno++%2].atender(req,res))
  t.after(()=>{server.close();for(const app of apps)app.cerrar();unlinkSync(config.VENTAS_CUOTAS);rmdirSync(dir)})
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url='http://127.0.0.1:'+server.address().port
  const leer=async ruta=>peticion(ruta,null)
  async function peticion(ruta,body,origin=config.VENTAS_ORIGEN){
    const {request}=await import('node:http')
    return new Promise((ok,fail)=>{
      const r=request(url+ruta,{method:body?'POST':'GET',headers:{Host:'ventas.invalid',Origin:origin,
        'Content-Type':'application/x-www-form-urlencoded','X-Forwarded-For':'192.0.2.'+turno}},res=>{
        let text=''
        res.on('data',d=>text+=d).on('end',()=>ok({status:res.statusCode,text,headers:res.headers}))
      })
      r.on('error',fail).end(body?.toString())
    })
  }
  const portada=await leer('/')
  assert(portada.text.includes('action="/solicitudes"')&&!portada.text.includes('https://script.google.com'))
  assert.equal((await leer('/servidor/Solicitudes.gs')).status,404)
  assert.equal((await leer('/solicitudes')).status,405)
  const datos={name:'Ana',email:'ana@example.invalid',company:'Demo',requestId:randomUUID()}
  const post=(extra={},origin)=>peticion('/solicitudes',new URLSearchParams({...datos,...extra}),origin)
  assert.equal((await post({},'https://otro.invalid')).status,403)
  assert.equal((await post({gatewayKey:'falso'})).status,400)
  const res=await post()
  assert.deepEqual(JSON.parse(res.text),{success:true,requestId:datos.requestId})
  assert.equal((await post()).status,429)
  const bloqueado=await post({email:'sol@example.invalid'})
  assert.equal(bloqueado.status,429)
  assert.equal(bloqueado.headers['retry-after'],'60')
  assert.equal(count,1)
  now=60000
  assert.equal((await post()).status,200)
  now=120000
  modo='ajeno'
  assert.equal((await post()).status,502)
  modo='caida'
  assert.equal((await post({email:'sol@example.invalid'})).status,503)
})
