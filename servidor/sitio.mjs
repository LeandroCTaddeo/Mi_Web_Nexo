import {readFileSync} from 'node:fs'
import {createServer} from 'node:https'
import {crearEntrada} from './entrada.mjs'

export function sitio(config, enviar, tiempo) {
  const origen = new URL(config.VENTAS_ORIGEN)
  const leer = archivo => readFileSync(new URL('../'+archivo,import.meta.url))
  const html = leer('index.html').toString()
    .replace(/action="https:\/\/script\.google\.com\/macros\/s\/[^"]+"/g,'action="/solicitudes"')
    .replaceAll(' https://script.google.com https://script.googleusercontent.com','')
  if (!html.includes('action="/solicitudes"') || html.includes('https://script.google.com'))
    throw Error('No se pudo aislar el destino del formulario')
  const rutas = new Map([
    ['/', ['text/html; charset=utf-8',html]],
    ['/index.html',['text/html; charset=utf-8',html]],
    ['/script.js',['text/javascript; charset=utf-8',leer('script.js')]],
    ['/styles.css',['text/css; charset=utf-8',leer('styles.css')]],
    ...['nexo-bandeja.png','nexo-reportes.png'].map(f=>['/assets/'+f,['image/png',leer('assets/'+f)]])
  ])
  const entrada = crearEntrada(config,enviar,tiempo)
  return {
    cerrar:entrada.cerrar,
    atender(req,res){
      res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'; connect-src 'self'; form-action 'self'")
      res.setHeader('Referrer-Policy','no-referrer')
      res.setHeader('X-Content-Type-Options','nosniff')
      if(req.headers.host !== origen.host) return res.writeHead(403).end()
      if(req.url === '/solicitudes') return entrada.atender(req,res)
      const recurso=rutas.get(req.url.split('?')[0])
      if(!recurso || req.method!=='GET') return res.writeHead(404).end()
      res.writeHead(200,{'Content-Type':recurso[0]}).end(recurso[1])
    }
  }
}

// Preproducción local. El reenvío requiere activación explícita y un receptor de prueba separado.
if(import.meta.main){
  const config=process.env
  const origin=new URL(config.VENTAS_ORIGEN)
  if(origin.hostname!=='127.0.0.1' || Number(origin.port)<1024 || config.VENTAS_PRUEBAS!=='si')
    throw Error('Usar origen de pruebas https://127.0.0.1 con puerto alto y VENTAS_PRUEBAS=si')
  const app=sitio(config)
  const server=createServer({cert:readFileSync(config.VENTAS_CERT),key:readFileSync(config.VENTAS_TLS_KEY),
    minVersion:'TLSv1.2',requestTimeout:20000,headersTimeout:10000},app.atender)
  server.on('close',app.cerrar)
  server.listen(Number(origin.port),'127.0.0.1')
}
