# MILA, Bags & Accessories

Tienda online y panel de administración para una marca ficticia de carteras. Son dos sistemas conectados: lo que se cambia en `/admin` se ve en la tienda.

## Ponerla en marcha

Necesitás [Node.js](https://nodejs.org) 22.13 o más nuevo.

```bash
cd mila
npm install
npm run build
npm start
```

- Tienda: http://localhost:4000
- Panel: http://localhost:4000/admin, usuario `admin`

La primera vez, la terminal muestra la contraseña del panel. **Aparece una sola vez: guardala.** Si la perdés, ejecutá `npm run admin:clave` y se crea otra. Para elegirla vos, copiá `.env.example` como `.env`, completá `ADMIN_PASSWORD` y ejecutá ese mismo comando.

Node puede avisar que SQLite es "experimental". Es un aviso, no un error.

| Comando | Para qué |
|---|---|
| `npm run dev` | Programar con recarga automática (abrí la dirección que muestra Vite) |
| `npm run build` y `npm start` | Usar la versión final |
| `npm test` | Pruebas de precios, stock, seguridad, pagos y copias |
| `npm run backup` | Hacer una copia de seguridad ahora |
| `npm run admin:clave` | Cambiar la contraseña del panel |
| `npm run build:demo` | Versión de muestra sin servidor, en `dist-demo/` |

## Qué funciona y qué es demostración

| Parte | Estado |
|---|---|
| Catálogo, filtros, búsqueda, colores, stock | Funciona, guardado en la base de datos |
| Carrito | Funciona, queda guardado en el navegador |
| 10% de primera compra y promociones | Funciona. El servidor recalcula cada precio y revisa por correo si ya hubo una compra |
| Panel completo: productos, pedidos, promociones, clientes, mensajes, configuración | Funciona, con ingreso protegido |
| Cuentas de clientes y seguimiento de pedidos | Funciona |
| Copias de seguridad | Funciona: a pedido, y una por día con el servidor encendido |
| Contacto | El mensaje se guarda y se lee en el panel. **No se envían correos** |
| WhatsApp | Abre el chat con el texto armado. **El número es ficticio**: cambialo en Configuración |
| **Pagos** | **Simulados. No se cobra nada** y el panel los muestra como "Simulado (sin cobro)" |
| Mercado Pago Checkout Pro | Programado y probado contra un servidor de imitación. **Falta probarlo con credenciales reales** |
| Envíos | Costos por zona de ejemplo. No hay conexión con un correo; el estado se cambia a mano |
| Correos automáticos (confirmación, recuperar contraseña) | No están |
| Facturación | No está |
| Mayorista | Informativo, deriva a WhatsApp |
| Reseñas, pedidos de ejemplo, datos de contacto, textos legales | Inventados e identificados como demostración |
| Fotos | Generadas con inteligencia artificial. No son productos reales |

El panel puede borrar los pedidos de ejemplo con un botón del Dashboard.

## Reglas de descuento

- El 10% de primera compra se aplica solo, sin cupón. El porcentaje se cambia en Promociones.
- Los descuentos no se suman. En cada cartera se usa el mayor entre su promoción y el de primera compra.
- "Primera compra" significa que ese correo no tiene pedidos sin cancelar.

## Activar Mercado Pago

1. Publicá la tienda con `https` y completá `PUBLIC_URL`.
2. En el panel de desarrolladores de Mercado Pago creá una aplicación de Checkout Pro.
3. Configurá un webhook de pagos hacia `https://tu-sitio/api/webhooks/mercadopago` y copiá su clave secreta.
4. Completá `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` en `.env` y reiniciá.
5. Empezá con credenciales de prueba y hacé compras aprobadas, rechazadas y pendientes antes de pasar a las reales.

Un pedido pasa a "Pagado" solo si llega un aviso con firma válida **y** la API de Mercado Pago confirma el pago y el importe. Nadie puede marcarlo a mano, tampoco desde el panel.

## Copias de seguridad

Se guardan en `data/backups/` (base completa y fotos subidas) y se conservan las últimas 14. Están en la misma máquina: copialas también a otro lugar.

Para restaurar: frená el servidor, mové `data/mila.db`, `data/mila.db-wal` y `data/mila.db-shm` a otra carpeta, copiá el `mila.db` y la carpeta `uploads` de la copia elegida dentro de `data/` y volvé a iniciar.

## Publicarla

Necesitás un hosting que ejecute Node y tenga **disco persistente** (un VPS, por ejemplo). Un hosting solo de archivos estáticos no alcanza. Definí `NODE_ENV=production`, `PUBLIC_URL`, `TRUST_PROXY` y `DATA_DIR` apuntando al disco persistente.

Antes de vender: reemplazá fotos, textos, precios y contacto; hacé revisar las políticas de cambios, arrepentimiento y privacidad; resolvé facturación y correos.

## Cómo está organizada

```
shared/   reglas de negocio: precios, validaciones, pedidos (las usan servidor y tienda)
server/   API, sesiones, seguridad, base SQLite, Mercado Pago, copias
src/      interfaz en React: pages/ (tienda), admin/ (panel), components/, state/, styles/
public/   fotos optimizadas en WebP
tests/    pruebas automáticas
data/     base, fotos subidas y copias (se crea sola, no se sube a GitHub)
```

Seguridad: contraseñas con scrypt, sesiones guardadas como hash con cookie HttpOnly, límite de intentos de ingreso, control de origen en cada escritura, política de contenido estricta, validación en el servidor y control del tipo real de las fotos subidas.

## Imágenes

Se generaron con FLUX.2 klein 4B (licencia Apache 2.0). La mujer de las fotos no existe. Las tipografías son Italiana y Jost, ambas con licencia OFL.
