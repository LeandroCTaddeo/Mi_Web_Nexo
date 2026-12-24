// Instalar únicamente en un despliegue de pruebas. No publicar esta carpeta como archivos estáticos.
// Hoja privada con encabezados: requestId, fecha, nombre, empresa, correo, mensaje.
function respuesta(success, requestId) {
  return ContentService.createTextOutput(JSON.stringify({success, requestId}))
    .setMimeType(ContentService.MimeType.JSON)
}

function doGet() { return respuesta(false, '') }

function literal(texto) {
  return /^[=+\-@]/.test(texto) ? "'" + texto : texto
}

function admitir(config, correo, ahora) {
  const cache = CacheService.getScriptCache()
  const key = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, correo.toLowerCase()))
  const window = Math.floor(ahora / 60000)
  const limits = [['global', Number(config.getProperty('GLOBAL_RPM') || 60)],
    [key, Number(config.getProperty('EMAIL_RPM') || 3)]]
  for (const [bucket, max] of limits) {
    if (!Number.isSafeInteger(max) || max < 1) return false
    const id = window + ':' + bucket
    const count = Number(cache.get(id) || 0)
    if (count >= max) return false
    cache.put(id, String(count + 1), 120)
  }
  return true
}

function doPost(e) {
  let lock
  try {
    if (!e || !e.parameters || e.contentLength > 32768) return respuesta(false, '')
    const config = PropertiesService.getScriptProperties()
    const key = config.getProperty('VENTAS_CLAVE')
    const cred = e.parameters.gatewayKey
    if (!/^[a-f0-9]{64}$/.test(key) || !Array.isArray(cred) || cred.length !== 1 || cred[0] !== key)
      return respuesta(false, '')
    const data = {}
    const fields = {requestId:36, name:120, company:160, email:254, message:3000}
    for (const name of Object.keys(e.parameters)) {
      if (name === 'gatewayKey') continue
      const value = e.parameters[name]
      if (!Object.prototype.hasOwnProperty.call(fields,name) || !Array.isArray(value) ||
          value.length !== 1 || typeof value[0] !== 'string' || value[0].length > fields[name])
        return respuesta(false, '')
      data[name] = value[0].trim()
    }
    if (!data.name || !data.company || !data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data.requestId))
      return respuesta(false, '')
    lock = LockService.getScriptLock()
    if (!lock.tryLock(3000)) return respuesta(false, '')
    if (!admitir(config,data.email,Date.now())) return respuesta(false, '')
    const sheet = SpreadsheetApp.openById(config.getProperty('SHEET_ID')).getSheetByName('Solicitudes')
    const last = sheet.getLastRow()
    if (last < 1) return respuesta(false, '')
    const used = last > 1 && sheet.getRange(2,1,last-1,1).createTextFinder(data.requestId).matchEntireCell(true).findNext()
    if (!used) {
      sheet.appendRow([data.requestId,new Date(),literal(data.name),literal(data.company),literal(data.email),literal(data.message || '')])
      SpreadsheetApp.flush()
    }
    return respuesta(true, data.requestId)
  } catch {
    console.warn('solicitud_no_confirmada')
    return respuesta(false, '')
  } finally {
    if (lock && lock.hasLock()) lock.releaseLock()
  }
}
