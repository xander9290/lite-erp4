# Compras

Fase 1 implementada en código el 2026-12-18; pruebas pendientes de
ejecutar por el usuario; activación por máquina en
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

## Condiciones de pago

Catálogo `DirectoryPaymentterm` (Directorio → Configuración): nombre único y días de
crédito, 0 para contado. El contacto proveedor tiene una condición predeterminada. Al
elegir proveedor, la orden la propone si está activa; puede cambiarse o quedar vacía en
Borrador. Elegir otro proveedor la sustituye.

La orden copia nombre y días (`paymentTerms`, `paymentDays`) al guardar el borrador; editar
el catálogo o el contacto después no cambia lo acordado. El texto libre anterior se
conserva mientras no se elija una condición.

Pendiente para Facturación: la factura de proveedor tomará estas copias de su orden, o la
condición del proveedor si no tiene orden, y calculará el vencimiento sumando los días a
su fecha. Sin anticipos ni parcialidades por ahora.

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
