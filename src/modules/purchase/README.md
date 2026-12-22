# Compras

Fase 1 implementada el 2026-12-18 y confirmada por el usuario en Mac el 2026-12-19, de forma
general; pruebas y activación por máquina en
[continuidad](../../../docs/estado-proyecto.md). Alcance acordado: lo básico pero esencial. Odoo es sólo una
referencia funcional; no se imita su flujo ni su configuración.

## Orden de compra

- Borrador → Por autorizar → Confirmada → Recibida parcial → Recibida, o Cancelada. Auxiliar prepara; sólo
  Administrador confirma, también directamente desde Borrador, y cancela confirmadas sin recepciones.
- Pertenece a la sucursal activa, incluidos superusuarios. Folio sucursal/almacén/OC-.
- Línea: producto activo con «Se puede comprar», empaque opcional, cantidad, precio sin
  impuestos y descuento. Empaques completos; el total respeta la fracción de la UdM.
- El servidor calcula y guarda importes, copia de empaque e impuestos y costo por UdM.
  El navegador sólo los previsualiza con la misma función (`product/lib/amounts.ts`, compartida con Ventas).
- Las acciones conservan exactamente lo último guardado: un cambio de catálogo posterior
  no altera la orden. Desde Confirmada sólo admite cambiar fecha esperada, referencia y notas.
- Confirmarla no mueve existencias, valoración ni pronóstico. MXN únicamente.
- Un producto en órdenes por autorizar, confirmadas o recibidas en parte conserva UdM y tipo, y no se inactiva.

## Recepción (fase 2, 2026-12-19)

Confirmada por el usuario en desarrollo Mac; migración `20261219210000_purchase_receiving` aplicada ahí.

- «Recibir» propone todo lo pendiente, en UdM; se corrigen sólo las diferencias y la remisión o
  factura es opcional. Auxiliar y Administrador, en las llegadas que hagan falta.
- Cada llegada crea un INV confirmado e inmutable hacia Recepción, con el costo por UdM de la
  orden. Después se usa «Enviar a ubicación» como en cualquier entrada. Costo cero queda con motivo.
- El pendiente vive sólo en la orden (pedido − recibido − cerrado). No se recibe de más.
- Los servicios se reciben en la misma acción y no crean INV.
- «Cerrar faltantes»: sólo Administrador, con motivo, si ya llegó algo. No mueve existencias.
- `Receipt` guarda qué llegó de cada línea y en qué INV, para la futura factura. Nadie lo edita.
- El almacén necesita una ubicación de Recepción activa y un tipo de operación de clase Recepción
  con origen proveedor; si hay varios, se usa el primero por código. No se crean solos.
- Quien recibe mercancía necesita también Auxiliar o Administrador en Inventario.
- Devolver a proveedor sigue en Inventario sobre el movimiento original; no reabre la orden.
- `inventory/lib/purchase-receipts.ts` registra la entrada: Inventario no depende de Compras.

## Desde Reabastecimiento (fase 3, 2026-12-20)

Confirmada por el usuario en desarrollo Mac el 2026-12-20. No necesita SQL.

- En Inventario → Consultas → Sugerencias de reabastecimiento, «Revisar / Reponer» muestra
  **Cubierto por compras**: lo pendiente de recibir (pedido − recibido − cerrado, en UdM) de
  órdenes por autorizar, confirmadas o recibidas en parte de la sucursal activa, para ese
  almacén y producto. Los borradores no cubren; recibidas y canceladas, tampoco.
- **Falta cubrir** = sugerido − solicitudes de traspaso − compras. La sugerencia física no
  cambia: lo pedido no es mercancía en camino hasta que se recibe.
- En reglas de abastecimiento Compra, «Crear orden de compra» ofrece los proveedores activos
  con precio activo del producto en la matriz, prefiriendo el precio por unidad. Prepara un
  borrador por el faltante, en empaques completos si sólo hay precio por empaque. Copia
  condiciones y fecha esperada como cualquier orden; nadie captura la cantidad.
- Si ya hay un borrador con ese producto para el almacén, se continúa en lugar de crear otro.
  El servidor recalcula todo con el mismo bloqueo de la regla y reintentos que las solicitudes.
- Quien no puede leer todas esas órdenes ve el faltante sin descontar compras, con aviso, y no
  puede crear la orden. Crearla exige poder crear órdenes y líneas de Compras.
- Inventario no depende de Compras: `models/replenishment.ts` extiende la regla con métodos
  (`replenishmentSources`, `replenishmentCreate`) y `lib/replenishment.ts` hace el trabajo.

## Impresión y escaneo (fase 4, 2026-12-20)

Confirmada por el usuario en desarrollo Mac el 2026-12-20. No necesita SQL.

- **Imprimir** (cabecera de la orden guardada) prepara la orden como la recibe el proveedor:
  sucursal, folio, estado, proveedor (RFC, teléfono, correo), almacén de entrega, fechas,
  referencia, términos de pago, productos con clave, empaque y total en UdM, importes,
  condiciones de pago, notas y firmas. Imprime lo guardado: con cambios sin guardar se deshabilita.
- Borrador, Por autorizar y Cancelada llevan la leyenda de documento sin validez como pedido.
- El servidor lee la orden con el servicio (permisos y reglas) y los nombres con los permisos del
  usuario. Quien no lee precios (Consulta) imprime sin precios, importes ni condiciones de pago.
- `components/ui/print/PrintDocument` es reutilizable: pinta el documento bajo `<body>` y
  `app/print.css` oculta el resto sólo al imprimir, en blanco y negro con cualquier apariencia.
- **Escanear código o SKU** (Borrador, encima de los productos): Enter busca primero el código de
  barras de un empaque activo, luego el código de barras o SKU del producto. Agrega una unidad de
  ese empaque (o del producto) con la misma propuesta de precio que al elegirlo; si la línea ya
  existe, suma uno. Los espacios impresos del código se ignoran. Guardar recalcula todo.

## Condiciones del proveedor

Salen de sus [condiciones comerciales](../../../docs/ideas/condiciones-comerciales.md),
capturadas en el propio contacto. Al elegir proveedor, la orden copia sus términos
de pago (nombre y días) y el pedido mínimo; propone la fecha esperada, si está vacía y hay días de entrega, y el descuento habitual en cada línea
nueva. Sin condiciones es de contado. Por debajo del mínimo avisa, sin bloquear.

**Pestaña «Condiciones de pago»** (`OrderTerm`): al guardar copia las líneas capturadas en el
proveedor. Son opciones, no parcialidades: cada una cubre el total con impuestos. Importe =
total menos su descuento. Al confirmar, cada fecha = día de confirmación más sus días, como
presupuesto estimado. `lib/payments.ts` recibe la fecha base para que la futura factura
recalcule con la suya.

Nada de esto se captura en la orden. Un borrador conserva su copia y sólo la cambia otro
proveedor o «Actualizar condiciones»; esa acción no altera productos. El comprador la usa
aunque en Directorio no pueda verlas; Consulta de Compras no la ve. Un
proveedor con órdenes por autorizar, confirmadas o recibidas en parte no se desactiva ni pierde su perfil.

`paymentTermId`, `earlyDiscount` y `earlyDays` quedan sin uso hasta retirar sus columnas.

## Importes

Centavos redondeados por línea, mitades hacia arriba; la orden suma líneas. IVA trasladado
sobre importe más IEPS trasladado; los demás, sobre el importe. Cuotas por cantidad en UdM.
Costo por UdM = (importe + traslados no acreditables) / cantidad en UdM, seis decimales;
las retenciones no lo cambian. Los impuestos vienen del producto; «Aplicar impuestos del
producto» los omite en toda la orden. Es cálculo operativo, sin validez fiscal.

## Precios por proveedor

Uno por matriz, proveedor, producto y empaque, incluidos inactivos. Sólo proponen el precio
al elegir producto o empaque. Sin precio del empaque se usa el unitario por su contenido.
Cambiar el proveedor no reescribe precios ya capturados. Confirmar no actualiza la lista.

## Permisos

Consulta ve órdenes sin precios y no accede a la lista de precios. Además del grupo de
Compras, cada usuario necesita al menos Consulta en Productos, Directorio, Inventario y
Empresa, porque el servidor lee esos catálogos con sus propios permisos.

## Fases siguientes, sin implementar

Las cuatro fases acordadas están en código. Lo siguiente se decide con el usuario.

Diferido: facturas de proveedor, cuentas por pagar, gastos de importación, otras monedas y
comparación de cotizaciones.
