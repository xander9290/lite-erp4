# Facturación

Módulo `invoicing`. Registra lo que se debe por lo comprado y lo que deben los clientes.
Depende de Compras, Ventas, Productos, Directorio y Sucursales; **Compras y Ventas no dependen
de Facturación**. Sólo MXN. Sólo las facturas de cliente se timbran; no genera asientos.

## Facturas de proveedor, fase 1 (2026-12-20)

**Estado:** migración `20261220215110_sync_invoicing` aplicada por el usuario en
desarrollo Mac; prueba de integración y navegador confirmados por el usuario
(«listo, funciona», en general). No asumir otras bases.

Flujo: Borrador → Confirmada, o Cancelada.

- **Desde la orden.** En una orden Parcial o Recibida aparece la pestaña
  **Facturas**, con sus facturas y el botón **Registrar factura**. La pestaña la
  agrega Facturación mediante una extensión de presentación de `purchase.order`
  (sin tabla ni campos nuevos).
- **Copia de la orden.** Sucursal, proveedor, impuestos aplicables, términos y
  días de crédito vienen de la orden. El servidor los vuelve a copiar en cada
  guardado de Borrador, aunque el navegador envíe otros.
- **Datos capturados:** folio del proveedor, fecha de la factura, folio fiscal
  (UUID, opcional, formato 8-4-4-4-12) y total según la factura. Los folios se
  guardan sin espacios exteriores y en mayúsculas.
- **Traer lo recibido** agrega cada línea con algo recibido y no facturado, en la
  UdM del producto, al precio de la orden por unidad (precio del empaque ÷ su
  contenido, 6 decimales) y con su descuento. Los servicios cuentan lo recibido
  en su línea.
- **Límite.** La suma de facturas no canceladas de una línea nunca supera lo
  recibido. Se revisa al guardar y al confirmar, bajo un bloqueo de la orden, así
  que dos facturas simultáneas no pueden tomar la misma cantidad.
- **Cada línea de la orden va una vez por factura.** Cantidad y precio se pueden
  corregir; producto, UdM e impuestos son los de la orden.
- **Importes.** El servidor calcula subtotal, impuestos, retenciones y total con el
  mismo cálculo de Compras. La diferencia es «total según factura − total calculado».
- **Confirmar** (sólo Administrador): exige productos y fecha; con diferencia
  distinta de cero exige corregir o escribir el motivo. Calcula el vencimiento:
  fecha de la factura + días de crédito de la orden. Desde ahí sólo se editan las
  notas.
- **Un precio facturado distinto no cambia el costo del inventario ya recibido.**
  La diferencia queda registrada en la factura.
- **Únicos:** proveedor + folio, y folio fiscal, entre facturas no canceladas.
  Cancelar libera el folio y las cantidades.
- **Cancelar:** Auxiliar o Administrador en Borrador; sólo Administrador una
  confirmada, siempre con motivo. Sin pagos todavía (fase 2).
- **Permisos:** Auxiliar captura; Administrador confirma y cancela confirmadas;
  Consulta ve las facturas sin importes ni precios. Sólo la sucursal activa,
  también para superusuarios. No se eliminan: se cancelan.

Fuera de la fase 1: lectura opcional del XML (fase 3), notas de crédito, otras
monedas y asientos contables. Pagos y saldos: fase 2, abajo.

## Pagos y cuentas por pagar, fase 2 (2026-12-20)

**Estado:** migración `20261220230000_invoicing_supplier_payments` aplicada por el
usuario en desarrollo Mac; prueba y navegador confirmados por el usuario («listo,
funciona», en general). No asumir otras bases. La sucursal del pago se llena con la
activa al elegir el proveedor.

Menú **Proveedores**: Cuentas por pagar (inicio del módulo), Facturas y Pagos.

- **Saldo de la factura.** Al confirmar, la factura debe su **total según
  factura** (no el calculado). Guarda Pagado, Saldo y Pago (Por pagar, Pago
  parcial, Pagada). Sólo cambian al confirmar la factura o al confirmar/cancelar
  un pago; nadie los captura. La migración llena el saldo de las facturas
  confirmadas antes de esta fase.
- **Cuentas por pagar:** facturas confirmadas que no están pagadas, con vencimiento,
  pagado y saldo. Se ordena por «Vence» con un clic.
- **Pago (PP-):** proveedor, fecha, forma de pago (transferencia, efectivo, cheque,
  tarjeta u otro), referencia e importe. Sus líneas son las facturas que paga y el
  importe aplicado a cada una.
- **Traer facturas pendientes:** las facturas confirmadas por pagar del proveedor
  en la sucursal activa, de la que vence antes a la que vence después. Con importe
  capturado lo reparte hasta agotarlo; sin importe paga todo y lo pone como importe.
- **Reglas:** sólo facturas confirmadas del mismo proveedor y sucursal; cada factura
  una vez por pago; nunca más que su saldo. Para confirmar, lo aplicado debe ser
  igual al importe (sin anticipos ni saldos a favor en esta fase).
- **Confirmar** (sólo Administrador): bloquea las facturas, revisa otra vez los
  saldos y actualiza cada factura por su servicio, con historial «Pago PP-…».
  Dos pagos simultáneos no pueden pagar el mismo saldo.
- **Cancelar:** Borrador, Auxiliar o Administrador; confirmado, sólo
  Administrador con motivo, y devuelve el saldo a las facturas.
- Una factura con pagos confirmados no se cancela: primero se cancelan sus pagos.
- **Permisos:** como las facturas. Consulta ve los pagos sin importes. Sólo la
  sucursal activa, también para superusuarios. No se eliminan.

Fuera de esta fase: anticipos y saldos a favor, descuento por pronto pago (las
opciones de la orden no se aplican todavía), conciliación bancaria, cheques
impresos, otras monedas y asientos.

## XML del proveedor, fase 3 (2026-12-20)

**Estado:** sin SQL. Confirmado por el usuario en desarrollo Mac («listo, funciona», en
general).

Opcional, en una factura en Borrador: **Leer XML del proveedor** toma del CFDI la
serie y folio, el folio fiscal (UUID), la fecha y el total, y los pone en el
formulario. No guarda nada: el usuario revisa y guarda como siempre, con todas las
reglas de la fase 1. El archivo no se conserva.

- Lee CFDI 3.3 y 4.0, hasta 900 KB (por debajo del límite de 1 MB de las acciones
  de servidor). Sólo lee atributos de Comprobante, Emisor, Receptor y
  TimbreFiscalDigital; rechaza DOCTYPE y entidades, y no resuelve nada externo.
- **Rechaza:** tipos distintos de Ingreso (I): notas de crédito (E), pagos (P),
  traslados (T) y nómina (N); monedas distintas de MXN; y un emisor cuyo RFC no es el
  del proveedor de la orden.
- **Avisa sin bloquear:** proveedor sin RFC en Directorio (no se pudo comparar), XML
  sin timbre o sin serie y folio.
- El total del XML se redondea a centavos (mitades hacia arriba).
- Requiere permiso de crear facturas; Consulta no puede usarlo.
- **No valida la firma ni consulta el estado en el SAT.** El RFC de la sucursal
  (receptor) no se compara: Sucursales aún no guarda RFC.

## Facturas de cliente (2026-12-21)

**Estado:** confirmado por el usuario en desarrollo Mac («listo, funciona», en general); migración
`20261222041914_invoicing_customer_invoices`. No asumir otras bases.
Es el bloque 1 de la fase 3 de Ventas. El bloque 2 son los [cobros](#cobros-de-clientes-2026-12-21).

- **Desde el pedido.** Entregado parcial o Entregado muestra la pestaña **Facturas** con **Crear factura**.
  **Traer lo entregado** agrega lo entregado y no facturado, en UdM. La suma de facturas no canceladas
  nunca supera lo entregado; se revisa bajo bloqueo del pedido.
- **Del pedido y sin cambios:** cliente, forma de venta, términos, días, impuestos, precio (por unidad) y
  descuento. Sólo se capturan la fecha, la cantidad y las notas.
- **Confirmar:** Auxiliar o Administrador. Vence en fecha + días del pedido (contado: el mismo día) y el saldo
  es el total. Después sólo se editan las notas y el folio fiscal (UUID), único entre vigentes.
- **Cancelar confirmada:** sólo Administrador, con motivo y sin cobros. Libera las cantidades y deja saldo cero.
- **Cuentas por cobrar:** confirmadas no cobradas. Consulta no ve importes. Sólo la sucursal activa.
- **Límite:** una devolución registrada en Inventario no reduce lo facturable; hacen falta notas de crédito.

## Cobros de clientes (2026-12-21)

**Estado:** confirmado por el usuario en desarrollo Mac («listo, funciona», en general); migración
`20261222044639_invoicing_customer_payments`. No asumir otras bases.

- **Cobro (CB-):** cliente, fecha, forma de pago, referencia e importe, aplicado a una o varias facturas
  confirmadas del cliente en la sucursal activa. «Registrar cobro» en la factura abre uno con el cliente elegido.
- **Mismas reglas que los pagos a proveedores,** en un solo código (`lib/payments.ts`, `views/PaymentForm.tsx`):
  «Traer facturas pendientes» reparte el importe de la que vence antes a la que vence después; nunca más que el
  saldo; lo aplicado debe ser igual al importe. Sin anticipos ni saldos a favor.
- **Confirmar:** Auxiliar o Administrador. **Cancelar confirmado:** sólo Administrador, con motivo; devuelve el saldo.
- **Saldo del pedido.** Al confirmar o cancelar una factura, y con cada cobro, Facturación recalcula en el pedido lo
  cobrado, lo facturado por cobrar, el primer vencimiento y si ya se cobró todo. Ventas ofrece
  `sales/lib/collections.ts` para recibirlo y no conoce las facturas. Con eso mide el
  [crédito](../sales/README.md).
- Consulta ve los cobros sin importes. No se eliminan: se cancelan.

## Timbrado con SW sapien (2026-12-21)

**Estado:** configuración y conexión comprobadas por el usuario con su cuenta de pruebas.

- **Configuración → Timbrado (SW sapien):** una por matriz, compartida por sus sucursales. Guarda ambiente,
  razón social, RFC, régimen (clave SAT) y C.P. fiscal. Sólo Administrador. Los datos fiscales son opcionales
  hasta que el timbrado los use; se revisa su formato, no su registro en el SAT.
- **El token no se guarda en la base ni se muestra.** Va en la configuración del servidor:
  `SW_SAPIEN_TEST_TOKEN` (Pruebas) o `SW_SAPIEN_TOKEN` (Producción). Producción se rechaza fuera de un servidor de
  producción, así que las carpetas de trabajo no necesitan ese token.
- **Probar conexión** consulta los timbres de la cuenta (`GET /management/v2/api/users/balance`), fuera de la
  transacción y con límite de 10 segundos. No timbra ni consume timbres.
  Fuente: [API Balance V2](https://developers.sw.com.mx/knowledge-base/api-balance-gestion-de-timbres/).
- **Falta:** factura global.

### Timbrar una factura (2026-12-21)

**Estado:** en código; migración `20261222045856_invoicing_stamping` aplicada en desarrollo Mac.
El usuario timbró en el ambiente de pruebas de SW y confirmó el funcionamiento el 2026-12-24.

- **«Timbrar»** aparece en facturas confirmadas sin folio fiscal; Auxiliar y Administrador. Confirmar no timbra.
- **Datos:** emisor en Timbrado (incluida su hora local); cliente en Directorio (nombre fiscal o nombre, RFC, C.P.,
  régimen y uso de CFDI); claves SAT en producto y unidad. Se informa de una vez todo lo que falta, sin enviar nada,
  y si un régimen no corresponde al tipo de persona del RFC (12 caracteres moral, 13 física).
- **Pago:** contado es PUE con la forma de pago de la factura; crédito es PPD con forma 99.
- **Fecha del CFDI:** la hora local al timbrar, no la fecha capturada en la factura.
- **Lugar de expedición:** C.P. de la sucursal; si no tiene, el del emisor.
- **Impuestos:** IVA, IEPS por tasa, exento y retenciones. Se rechazan locales, cuotas, tasas con más de 4 decimales,
  RFC genérico y facturas que no aplican los impuestos de sus productos. Los importes deben sumar lo ya cobrado.
- **Sin duplicados:** `InvoicingCustomerstamp` guarda el comprobante y su `customid` antes de enviarlos, fuera de la
  transacción. Sin respuesta queda «Timbrado sin confirmar» y «Timbrar» repite el mismo envío: SW devuelve el
  primer timbre. Pasadas 70 horas ya no se repite; un Administrador revisa el portal de SW y descarta el intento.
- **Timbrada:** folio fiscal fijo, XML descargable y versión impresa con QR, tomada de lo enviado y no de los datos
  actuales. En Pruebas se imprime «SIN VALIDEZ FISCAL». Consulta no recibe XML ni impresión.
- **No se cancela en el ERP** una factura timbrada sin pasar por el SAT, ni una con timbrado sin confirmar.
- Fuente: [Timbrado V4 con customid](https://developers.sw.com.mx/knowledge-base/timbradov4-customid/).

### Cancelar ante el SAT (2026-12-24)

**Estado:** migración `20261224143953_invoicing_sat_cancellation` aplicada en desarrollo Mac y funcionamiento confirmado
por el usuario de forma general; no detalló qué casos probó. No asumir otras bases.

- **«Cancelar ante el SAT»** (Administrador) pide motivo 01, 02 o 03 y qué pasó; la factura no debe tener cobros
  confirmados. Guarda la solicitud y el formulario la envía enseguida con el certificado cargado en la cuenta de SW.
- **Sólo cuenta la respuesta del SAT.** Que SW reciba la solicitud no cancela: la factura queda «Cancelación en
  proceso», sigue debiéndose y no admite cobros. «Consultar SAT» (Auxiliar o Administrador) la cancela en el ERP cuando el
  SAT dice Cancelado, o la regresa a «Timbrada» si el SAT o el cliente la rechazan. No hay consulta automática.
- **Cliente:** puede tener 3 días hábiles para aceptarla. Un rechazo se toma en cuenta 10 minutos después de enviar, para
  no confundirlo con el de una solicitud anterior; el silencio ante una solicitud repetida cuenta como rechazo; sin solicitud en el SAT tras 24 horas, vuelve a «Timbrada».
- **«Sustituir»** crea otra factura del mismo pedido que usa las cantidades de la original. Al timbrarla se relaciona con
  ella (tipo 04) y entonces la original se cancela con motivo 01. Mientras tanto ambas son vigentes y las dos se deben.
- **Cancelada:** saldo cero, cantidades libres para facturar, XML y acuse descargables e impresión con «CANCELADA».
- El motivo 04 llegará con la factura global. Una factura con folio fiscal capturado a mano se cancela en el portal del SAT.
- Fuentes: [Cancelación](https://developers.sw.com.mx/knowledge-base/cancelacion-cfdi/) y
  [consulta de estatus](https://developers.sw.com.mx/knowledge-base/servicio-publico-de-consulta-estatus-cfdi-sat/).

### Complemento de pago (2026-12-24)

**Estado:** migración `20261224182153_invoicing_payment_complement` aplicada en desarrollo Mac y funcionamiento confirmado
por el usuario de forma general; se vio timbrado en Pruebas el pago total de una factura con IVA. No asumir otras bases.

- **«Timbrar complemento»** en un cobro confirmado con facturas a crédito (PPD); Auxiliar y Administrador. Un cobro sólo
  de contado queda «No requiere». Si mezcla ambas, el complemento lleva sólo las de crédito y su importe.
- **Antes:** cada factura a crédito debe estar timbrada desde el ERP, en el mismo ambiente y con los mismos RFC, y los
  cobros anteriores de esa factura deben tener ya su complemento: así el saldo anterior y la parcialidad van en orden.
- **Forma de pago:** la clave del SAT se elige en el cobro (sustituye en pantalla a la forma genérica, que el servidor
  deduce). Se puede corregir en un cobro confirmado sin timbrar. La referencia viaja como número de operación.
- **Fecha del pago:** la del cobro, a las 12:00:00, como pide el SAT cuando no se conoce la hora.
- **Impuestos:** los de la factura timbrada, en proporción a lo pagado y con seis decimales; `lib/payment-cfdi.ts`.
- **Mismo código que las facturas:** `lib/stamping.ts` timbra, repite sin duplicar, cancela y consulta;
  `lib/stamping-kinds.ts` declara lo que cambia entre factura y cobro. Los intentos van en `InvoicingCustomerpaymentstamp`.
- **Cancelar ante el SAT** (Administrador), motivo 02 o 03. El cobro sigue vigente hasta que el SAT lo confirma; entonces
  se cancela y sus facturas recuperan el saldo. Después se registra el cobro correcto. Sin motivo 01: obligaría a tener
  ambos cobros aplicados a la vez. En 2026 el SAT pide la aceptación del cliente para todo complemento, sin importar el monto.
- Si se cancela un complemento intermedio, los posteriores no se corrigen solos; el número de parcialidad no se repite.
- **Sin comprobar:** el ejemplo de SW no incluye retenciones; su forma en el JSON se dedujo de los traslados. Tampoco se ha
  visto timbrar antes de las 12:00 un cobro del mismo día (la hora enviada sería posterior a la emisión).
- Fuentes: [Pagos 2.0 del SAT](http://omawww.sat.gob.mx/tramitesyservicios/Paginas/documentos/Pagos20.pdf),
  [esquema de cancelación 2026](https://www.sat.gob.mx/minisitio/Factura/documentos/Esquema_de_cancelacion_de_CFDI_2026.pdf) y
  [ejemplo JSON de SW](https://github.com/swsapiendev/sw-sdk-java/blob/master/src/test/resources/CFDI40/Pagos20/CFDI40_Pago.json).

### Pruebas

`npm run test:invoicing:integration` usa un esquema temporal propio y lo borra al
terminar. Cubre facturas de proveedor y de cliente, lectura del XML, pagos, cobros, crédito y la configuración de
timbrado. `npm run test:invoicing` prueba el lector y el armado del CFDI y las respuestas de SW sapien, sin base de datos ni red.
