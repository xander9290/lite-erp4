# Ventas

Fases 1 (pedido) y 2 (entregas) confirmadas por el usuario en desarrollo Mac el 2026-12-21; activación y pruebas por máquina en
[continuidad](../../../docs/estado-proyecto.md). Lo básico pero esencial: Odoo es referencia, no modelo.
Depende de Company, Directorio, Productos e Inventario; no de Compras.

## Pedido de venta

- Un solo documento: Cotización → (Por autorizar) → Confirmado → (Entregado parcial) → Entregado, o Cancelado. Auxiliar prepara, confirma y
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
- El botón de información del renglón muestra existencia interna sin descontar pedidos, lo pendiente de entregar en
  confirmados del almacén, precios y existencia en otros almacenes de la matriz. Esto último es una excepción
  aprobada al aislamiento por sucursal: sólo sucursal, almacén y cantidad, para quien ya consulta existencias.
- Vigencia: se propone hoy más los días de los términos del cliente, u hoy si no tiene; puede cambiarse. Una cotización vencida no se confirma hasta actualizarla.
- Desde Confirmado sólo admite cambiar entrega prevista, referencia y notas. Sólo MXN.
- No reserva ni pronostica existencias; sólo las entregas las mueven. «Disponible» es el stock interno del almacén, informativo;
  muestra un guion para servicios o si la persona no puede consultar Inventario completo.
- Un producto o cliente en pedidos por autorizar, confirmados o entregados en parte conserva sus datos esenciales.

## Crédito

- Contado o Crédito. Se propone Crédito si el cliente tiene términos de más de 0 días y no está suspendido.
  El pedido copia nombre y días; el descuento habitual se propone en cada línea.
- Al confirmar se compara el total con el límite menos el crédito usado del cliente **en
  todas las sucursales**; sólo se publica la suma. Usar exactamente lo disponible está permitido.
- Si lo supera: se vende de contado o se solicita autorización; Administrador la concede con motivo.
- Suspendido, sin términos o sin días: sólo contado. No se autoriza desde el pedido; se cambia el contacto.
- **Crédito usado (2026-12-21):** lo que deben sus pedidos a crédito desde que se confirman, facturado o no, más las
  facturas sin cobrar de sus ventas de contado. Lo liberan los cobros, cancelar el pedido y, en proporción, cerrar
  pendientes. Los centavos de redondeo desaparecen al cobrar todas las facturas del pedido entregado.
- **Facturas vencidas:** si el cliente tiene alguna, en cualquier sucursal, sus ventas a crédito necesitan
  autorización de un Administrador con motivo. De contado se le sigue vendiendo.
- «Cobro», «Cobrado», «Facturado por cobrar» y «Vence primero» los escribe Facturación; nadie los captura.

## Entregas

- «Entregar» propone lo pendiente que alcanza en el almacén, en UdM; se corrigen las diferencias. Guía o quién
  recibió es opcional. Auxiliar y Administrador, en las entregas que hagan falta; también en ventas de contado.
- Cada entrega crea un INV confirmado e inmutable, al costo promedio. Sale primero del origen predeterminado del
  tipo de operación y luego de las demás ubicaciones internas del almacén, por nombre; nunca de Recepción ni
  Cuarentena. Con varios orígenes, cada movimiento guarda el suyo y el documento queda sin origen único.
- El pendiente vive sólo en el pedido (pedido − entregado − cerrado). No se entrega de más ni sin existencias.
- Los servicios se entregan en la misma acción y no crean INV.
- «Cerrar pendientes»: sólo Administrador, con motivo, si ya se entregó algo. Con entregas no se cancela.
- `Delivery` guarda qué salió de cada línea y en qué INV, para la futura factura. Nadie lo edita.
- El almacén necesita un tipo de operación de clase Entrega con destino de tipo Cliente; si hay varios, se usa el
  primero por código. Quien entrega mercancía necesita también Auxiliar o Administrador en Inventario.
- La devolución del cliente se registra en Inventario sobre el movimiento original; no reabre el pedido.
- `inventory/lib/sale-deliveries.ts` registra la salida: Inventario no depende de Ventas.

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

Timbrado con SW sapien, en Facturación. Después: impresión,
escaneo, dirección de entrega, opciones de pago del cliente y devoluciones desde el pedido.
