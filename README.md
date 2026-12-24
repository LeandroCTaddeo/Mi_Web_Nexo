# LeNexo

Landing page responsive para presentar las versiones de escritorio y web de gestión de incidentes, pensada para industrias y fábricas.

**Nexo** está construido con HTML, CSS y JavaScript.

![Portada de LeNexo en escritorio](assets/portada.jpg)

## Cómo explorar la página

Abrí `index.html` para revisar la interfaz sin instalar dependencias. En **Producto** podés ampliar la [bandeja de ejemplos](assets/nexo-bandeja.png) y consultar los [reportes](assets/nexo-reportes.png). En **Versiones**, elegí escritorio o web y revisá el mensaje propuesto en **Contacto**. El visitante puede editarlo antes del envío.

## Archivos

- `index.html`: contenido y estructura de la página.
- `styles.css`: estilos, componentes.
- `script.js`: menú móvil, ampliación de capturas y formulario de demo.
- `assets/`: capturas de la aplicación.

## Solicitudes de demo

Esta versión espera un servicio HTTPS en `/solicitudes` del mismo origen. Servir únicamente los archivos estáticos permite navegar, pero no procesar solicitudes. Antes de habilitar el formulario, configurá el servicio de entrada y el receptor juntos. El navegador espera una respuesta JSON con `success` en verdadero y el mismo `requestId`.

### Pruebas locales

Con Node.js 24.15, desde la raíz, ejecutá

```sh
node --test servidor/entrada.test.mjs servidor/solicitudes.test.cjs
```

Las pruebas simulan el destino externo. Cubren validación, límites de solicitudes y reintentos sin duplicar registros. Consultá [SECURITY.md](SECURITY.md) para preparar un entorno de prueba separado. El servidor local de ejemplo no está preparado para publicar en Internet.

Para ofrecer un correo alternativo si falla el envío, configurá el atributo opcional data-contacto del formulario con una dirección comercial pública. Dejalo sin definir si no querés publicar una dirección.
