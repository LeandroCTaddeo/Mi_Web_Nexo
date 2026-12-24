// Montar únicamente en /solicitudes del origen HTTPS indicado, antes del sitio estático.
import { DatabaseSync } from 'node:sqlite'
import { createHmac } from 'node:crypto'
import { isAbsolute } from 'node:path'

function limite(n, defecto) {
  const valor = Number(n ?? defecto)
  if (!Number.isSafeInteger(valor) || valor < 1 || valor > 10000) throw Error('Cuota inválida')
  return valor
}

export function crearEntrada(config, enviar = fetch, tiempo = Date.now) {
  const {VENTAS_ORIGEN: origen, VENTAS_SCRIPT: script, VENTAS_CLAVE: clave, VENTAS_CUOTAS: archivo} = config
  if (!origen?.startsWith('https://') || new URL(origen).origin !== origen ||
      !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(script) ||
      !/^[a-f0-9]{64}$/.test(clave) || !isAbsolute(archivo))
    throw Error('Configuración de ventas incompleta')
  const maxima = limite(config.VENTAS_GLOBAL_RPM,60)
  const porIp = limite(config.VENTAS_IP_RPM,10)
  const porCorreo = limite(config.VENTAS_CORREO_RPM,3)
  const db = new DatabaseSync(archivo)
  db.exec('PRAGMA busy_timeout=1200; CREATE TABLE IF NOT EXISTS cuota (minuto INTEGER, sujeto TEXT, total INTEGER, PRIMARY KEY(minuto,sujeto))')
  const sumar = db.prepare('INSERT INTO cuota VALUES(?,?,1) ON CONFLICT(minuto,sujeto) DO UPDATE SET total=total+1 RETURNING total')
  const limpiar = db.prepare('DELETE FROM cuota WHERE minuto < ?')
  const hash = valor => createHmac('sha256',clave).update(valor).digest('hex')
  function cuota(grupo, umbral) {
    const ahora = tiempo()
    const minuto = Math.floor(ahora / 60000)
    limpiar.run(minuto - 1)
    return sumar.get(minuto,hash(grupo)).total > umbral ? 60 - Math.floor(ahora/1000)%60 : 0
  }
  async function atender(req,res) {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json')
    res.setHeader('X-Content-Type-Options','nosniff')
    const fin = (codigo,id='') => {
      res.statusCode = codigo
      res.end(JSON.stringify({success:codigo===200,requestId:id}))
    }
    const esperar = segundos => {
      res.setHeader('Retry-After',String(segundos))
      fin(429)
    }
    try {
      if (req.url !== '/solicitudes') return fin(404)
      if (req.method !== 'POST') return fin(405)
      if (req.headers.origin !== origen || req.headers.host !== new URL(origen).host ||
          !req.socket.remoteAddress) return fin(403)
      const ip = cuota('ip:'+req.socket.remoteAddress,porIp)
      if (ip) return esperar(ip)
      if (req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') return fin(415)
      const partes = []
      let bytes = 0
      for await (const parte of req) {
        bytes += parte.length
        if (bytes > 32000) return fin(413)
        partes.push(parte)
      }
      const datos = new URLSearchParams(Buffer.concat(partes).toString('utf8'))
      const campos = {requestId:36,name:120,company:160,email:254,message:3000}
      for (const [k,v] of datos) {
        if (!Object.hasOwn(campos,k) || datos.getAll(k).length !== 1 || v.length > campos[k]) return fin(400)
      }
      const correo = datos.get('email')?.toLowerCase().trim()
      const id = datos.get('requestId')
      if (!datos.get('name')?.trim() || !datos.get('company')?.trim() ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id)) return fin(400)
      const segundos = cuota('global',maxima) || cuota('correo:'+correo,porCorreo)
      if (segundos) return esperar(segundos)
      datos.set('gatewayKey',clave)
      const signal = AbortSignal.timeout(12000)
      let respuesta = await enviar(script,{method:'POST',body:datos,signal,redirect:'manual'})
      // ContentService redirige al contenido. Nunca reenviar clave o cuerpo a otra URL.
      if ([302,303].includes(respuesta.status)) {
        const destino = new URL(respuesta.headers.get('location'))
        if (destino.origin !== 'https://script.googleusercontent.com' || destino.username || destino.password)
          return fin(502)
        respuesta = await enviar(destino,{method:'GET',redirect:'error',signal})
      }
      if (!respuesta.ok) return fin(502)
      const recibo = await respuesta.json()
      if (recibo.success !== true || recibo.requestId !== id) return fin(502)
      fin(200,id)
    } catch {
      res.setHeader('Retry-After','30')
      fin(503)
    }
  }
  return {atender,cerrar:()=>db.close()}
}
