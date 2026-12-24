const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const { randomUUID } = require('node:crypto')
const clave = require('node:crypto').randomBytes(32).toString('hex')
const cache = new Map(), rows = []
const sheet = {
  getLastRow:()=>rows.length+1, appendRow:row=>rows.push(row),
  getRange:()=>({createTextFinder:id=>({matchEntireCell:()=>({findNext:()=>rows.some(row=>row[0]===id)})})})
}
const ctx = {
  console, ContentService:{ MimeType:{JSON:1},createTextOutput:x=>({setMimeType:()=>JSON.parse(x)}) },
  Utilities:{DigestAlgorithm:{SHA_256:1},computeDigest:(_,s)=>s,base64EncodeWebSafe:x=>x},
  CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},
  LockService:{getScriptLock:()=>({tryLock:()=>true,hasLock:()=>true,releaseLock:()=>{}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='VENTAS_CLAVE'?clave:null})},
  SpreadsheetApp:{openById:()=>({getSheetByName:()=>sheet}),flush:()=>{}}
}
vm.runInNewContext(fs.readFileSync(__dirname+'/Solicitudes.gs','utf8'),ctx)
test('solo alta, reintento idempotente, sin datos de terceros ni fórmulas activas',()=>{
  const data={requestId:[randomUUID()],email:['test@example.invalid'],name:["María O'Neil"],company:['Ejemplo'],message:['=1+1']}
  assert.equal(ctx.doPost({parameters:data}).success,false)
  assert.equal(rows.length,0)
  const submit = extra=>ctx.doPost({parameters:{...data,gatewayKey:[clave],...extra}})
  assert.equal(submit().success,true)
  assert.equal(submit({name:['Cambio']}).success,true)
  assert.equal(rows.length,1)
  assert.equal(rows[0][2],"María O'Neil")
  assert.equal(rows[0][5],"'=1+1")
  assert.equal(submit({action:['listar']}).success,false)
  assert.equal(ctx.doGet().success,false)
  assert.deepEqual(Object.keys(ctx.doGet()),['success','requestId'])
  assert.equal(submit({requestId:[randomUUID()]}).success,true)
  assert.equal(submit({requestId:[randomUUID()]}).success,false)
})
