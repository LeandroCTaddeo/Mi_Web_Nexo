# Seguridad de Nexo - Sitio de ventas

Publicá solamente index.html, script.js, styles.css y assets. La URL del formulario es pública. El servicio debe aceptar altas y mantener las respuestas privadas. servidor/Solicitudes.gs es una referencia para probar en un entorno aislado. Ejecutá node --test servidor/solicitudes.test.cjs. No hagas envíos de prueba a la URL publicada.

## Mantenimiento

- Separá cuentas, datos y secretos por entorno. No incluyas credenciales, expedientes ni reportes privados en el repositorio o en artefactos. Los ejemplos de variables son inventarios, no cargadores automáticos.
- Antes de cada versión revisá cambios de permisos, restauración y pruebas de regresión. En Java ejecutá Maven test en cada módulo. Revisá mensualmente dependencias, versiones de ejecución, alertas y revisiones fijadas de Actions. Atendé de inmediato alertas críticas.
- Limitá el acceso y la retención de bitácoras, exportaciones y copias. Ante una exposición, restringí acceso, preservá evidencia privada, reemplazá el secreto en su proveedor e invalidá sesiones afectadas. Verificá que el anterior ya no funcione.

## Reporte confidencial

Usá el canal privado del responsable de la instalación o la opción privada de seguridad del repositorio si está habilitada. Indicá versión, componente, impacto y pasos con datos ficticios. Omití tokens, documentos de identidad, imágenes de personas y registros completos. No abras incidencias públicas con información sensible.

## Entrada de contacto para pruebas

Para verificar el flujo con un receptor simulado, ejecutá node --test servidor/solicitudes.test.cjs servidor/entrada.test.mjs.

El receptor actualizado exige VENTAS_CLAVE en las propiedades de Apps Script y la misma clave en el servidor de entrada. Nunca la pongas en HTML, en el navegador, en la URL o en el repositorio. No actualices el script publicado por separado. Un formulario estático directo no tiene la credencial. sitio.mjs atiende /solicitudes y sirve solo los recursos permitidos.

Para un entorno aislado con un servicio de prueba de Google propio, usá Node 24.15, VENTAS_PRUEBAS=si, VENTAS_ORIGEN como https://127.0.0.1 con puerto alto, VENTAS_CERT y VENTAS_TLS_KEY en archivos protegidos, VENTAS_SCRIPT para el /exec de pruebas, VENTAS_CLAVE aleatoria de 32 bytes en hexadecimal minúsculo y VENTAS_CUOTAS como ruta absoluta a SQLite fuera del sitio. Luego ejecutá node servidor/sitio.mjs. Este modo sí transmite a la hoja configurada. Desactivá el proceso al terminar.

Los límites VENTAS_IP_RPM, VENTAS_CORREO_RPM y VENTAS_GLOBAL_RPM son 10, 3 y 60 por minuto por defecto. Se usan contadores atómicos compartidos por los procesos del mismo equipo que usan la misma base y clave. Se usa la IP del socket. No usar un proxy que agrupe direcciones sin limitar en el borde. No compartir SQLite por una unidad de red. Los contadores se depuran al recibir tráfico. No se almacena el cuerpo de las solicitudes en SQLite.
