# Ventas

Fase 1 en código desde el 2026-12-21; activación y pruebas por máquina en
[continuidad](../../../docs/estado-proyecto.md). Lo básico pero esencial: Odoo es referencia, no modelo.
Depende de Company, Directorio, Productos e Inventario; no de Compras.

## Pedido de venta

- Un solo documento: Cotización → (Por autorizar) → Confirmado, o Cancelado. Auxiliar prepara, confirma y
  cancela sin confirmar; sólo Administrador autoriza crédito y cancela confirmados. Siempre con motivo.
- Pertenece a la sucursal activa, incluidos superusuarios. Folio sucursal/almacén/PV-.
- Línea: producto activo con «Se puede vender», empaque opcional, cantidad, precio sin impuestos y
  descuento. El vendedor puede cambiar precio y descuento; queda en el historial.
- El servidor calcula y guarda importes y copia empaque e impuestos de venta. El navegador previsualiza
  con la misma función (`product/lib/amounts.ts`, compartida con Compras).
- Agente de ventas: se copia del «Vendedor» del cliente al elegirlo. Atendido por: quien creó la cotización.
  Ambos los escribe el servidor; son de sólo lectura.
- Almacén de salida: activo, de la sucursal y con un tipo de operación activo de clase Entrega. Si hay uno se
  propone; si hay varios queda vacío y se pide al capturar el producto. Es uno por pedido.
- El botón de información del renglón muestra existencia interna sin descontar pedidos, lo pedido en
  confirmados del almacén, precios y existencia en otros almacenes de la matriz. Esto último es una excepción
  aprobada al aislamiento por sucursal: sólo sucursal, almacén y cantidad, para quien ya consulta existencias.
- Vigencia: se propone hoy más los días de los términos del cliente, u hoy si no tiene; puede cambiarse. Una cotización vencida no se confirma hasta actualizarla.
- Confirmado sólo admite cambiar entrega prevista, referencia y notas. Sólo MXN.
- No reserva, mueve ni pronostica existencias. «Disponible» es el stock interno del almacén, informativo;
  muestra un guion para servicios o si la persona no puede consultar Inventario completo.
- Un producto o cliente en pedidos por autorizar o confirmados conserva sus datos esenciales.

## Crédito

- Contado o Crédito. Se propone Crédito si el cliente tiene términos de más de 0 días y no está suspendido.
  El pedido copia nombre y días; el descuento habitual se propone en cada línea.
- Al confirmar se compara el total con el límite menos los pedidos a crédito confirmados del cliente **en
  todas las sucursales**; sólo se publica la suma. Usar exactamente lo disponible está permitido.
- Si lo supera: se vende de contado o se solicita autorización; Administrador la concede con motivo.
- Suspendido, sin términos o sin días: sólo contado. No se autoriza desde el pedido; se cambia el contacto.
- **Límite de esta fase:** sin entregas ni cobros, un pedido a crédito confirmado ocupa el límite hasta
  cancelarse. Con las facturas de cliente se usará el saldo real y se detendrá también por facturas vencidas.

## Precios de venta

- **Precios de venta** (Público, Mayoreo…; `pricelist`): catálogo de nombres compartido como los contactos, con uno solo
  predeterminado, siempre activo. En pantalla no se usa «lista de precios» (decisión del usuario, 2026-12-21); aquí «lista»
  es ese nombre. Los importes (`saleprice`) no tienen menú: se capturan en el producto. Los importes sí son de cada matriz. Sólo Administrador cambia listas y precios.
- **Precio fijo** por unidad, en MXN sin impuestos, por lista y desde una cantidad mínima. Se capturan juntos en
  el producto (pestaña Venta), en una tabla que se guarda completa; si otra persona los cambió, se rechaza. El
  de un empaque es el de la unidad por su contenido, y su cantidad cuenta en unidades.
- **Lista del cliente:** Ventas la agrega al contacto (`salePriceListId`), con los permisos de su descuento.
  El pedido la muestra en Condiciones, de sólo lectura; es la vigente del contacto, no una copia guardada.
- La línea propone la lista del cliente según la cantidad; sin precio ahí, la predeterminada; si tampoco, queda
  vacío. El desplegable ofrece las demás. Mientras sea el propuesto, el precio sigue a la cantidad; el elegido o
  escrito se conserva, y cambiar de cliente no modifica renglones ya capturados.
- Los precios anteriores de un empaque se conservan inactivos. `packagingId`, `name` e `isDefault` de
  `SalePrice` ya no se usan; retirar sus columnas requiere aprobación SQL aparte.

Consulta ve pedidos sin precios ni crédito y no accede a la lista de precios. Además del grupo de Ventas se
necesita al menos Consulta en Company, Directorio, Productos e Inventario.

## Pendiente

Fase 2, entregas mediante Inventario; fase 3, facturas de cliente y cobros en Facturación. Después: impresión,
escaneo, dirección de entrega, opciones de pago del cliente y devoluciones desde el pedido.
