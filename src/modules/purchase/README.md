# Compras

Fase 1 implementada el 2026-12-18 y confirmada por el usuario en Mac el 2026-12-19, de forma
general; pruebas y activación por máquina en
[continuidad](../../../docs/estado-proyecto.md). Alcance acordado: lo básico pero esencial. Odoo es sólo una
referencia funcional; no se imita su flujo ni su configuración.

## Orden de compra

- Borrador → Por autorizar → Confirmada, o Cancelada. Auxiliar prepara; sólo
  Administrador confirma, también directamente desde Borrador, y cancela confirmadas.
- Pertenece a la sucursal activa, incluidos superusuarios. Folio sucursal/almacén/OC-.
- Línea: producto activo con «Se puede comprar», empaque opcional, cantidad, precio sin
  impuestos y descuento. Empaques completos; el total respeta la fracción de la UdM.
- El servidor calcula y guarda importes, copia de empaque e impuestos y costo por UdM.
  El navegador sólo los previsualiza con la misma función (`lib/amounts.ts`).
- Las acciones conservan exactamente lo último guardado: un cambio de catálogo posterior
  no altera la orden. Confirmada sólo admite cambiar fecha esperada, referencia y notas.
- No mueve existencias, valoración ni pronóstico. MXN únicamente.
- Un producto en órdenes por autorizar o confirmadas conserva UdM y tipo, y no se inactiva.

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
proveedor con órdenes por autorizar o confirmadas no se desactiva ni pierde su perfil.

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

1. Recepción: INV vinculado por lo pendiente, parciales, costo bloqueado desde la orden y
   cierre de faltantes. Un solo pendiente: el de la orden, sin backorder de Inventario.
   Las extensiones no agregan campos a líneas One2many: el vínculo por línea será un modelo
   propio de Compras. Servicios se marcan como atendidos, sin Inventario.
2. Crear la orden desde las sugerencias de Reabastecimiento, sin duplicar lo pedido.
3. Orden imprimible y búsqueda por código de empaque.

Diferido: facturas de proveedor, cuentas por pagar, gastos de importación, otras monedas y
comparación de cotizaciones.
