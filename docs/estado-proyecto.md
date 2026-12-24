# Estado del proyecto

Última actualización: 2026-12-21.

## Punto de retoma y pendientes (2026-12-20)

Este archivo contiene sólo el estado vigente y el punto de retoma. El
[historial separado](estado-proyecto-historial/README.md) conserva los detalles
y las verificaciones anteriores; consultarlo sólo cuando la tarea lo requiera.

**Punto de retoma (2026-12-21):** Compras (cuatro fases), Facturación de proveedor (tres
fases) y Ventas fases 1 (con sus dos ajustes), 2 y 3, confirmadas por el usuario en desarrollo
Mac. Timbrado bloque 1 terminado y confirmado; bloque 2, cancelar ante el SAT, confirmado; bloque 3, complemento de pago, confirmado; sigue la factura global (bloque 4); el push queda a cargo del usuario. Pendientes, en orden:

1. **Ventas, en curso.** El usuario aprobó el plan el 2026-12-21. **Fase 1 en código:**
   cotización/pedido, precios de venta y control de crédito, en el módulo nuevo `sales`; el
   cálculo de importes pasó de Compras a Productos, compartido. Incluye los ajustes del mismo
   día: precios con nombre capturados en el producto y elegidos en la línea, vigencia por
   términos del cliente, agente, atendido por, almacén de salida según tipos de clase Entrega
   y modal de existencias/precios. El usuario confirmó de forma general en desarrollo Mac que
   funciona («funciona bien») y `test:sales` pasó antes de los ajustes. Migraciones:
   `20261222015125_sync_sales` y `20261222020955_sales_named_prices`.
   [Contrato](../src/modules/sales/README.md).
   **Segundo ajuste (2026-12-21):** precios de venta con nombre (`pricelist`), precio fijo por
   cantidad mínima en una tabla del producto, precio de venta asignado al cliente y visible en el
   pedido. Migración `20261222023857_sales_price_lists`. El usuario confirmó en el navegador que
   funciona; el agente comprobó TypeScript y lint. **Sin resultado informado:** `test:sales` tras
   los ajustes, `test:sales:integration` y `test:purchase`; el agente no los ejecutó.
   **Fase 2, entregas (2026-12-21), confirmada por el usuario de forma general («funciona»):** Entregar, Cerrar pendientes, pantalla
   Por entregar e historial. Migración `20261222032227_sales_deliveries`.
   La ventana de cantidades y su validación se comparten ahora con Recibir de Compras
   (`product/components/LineQuantitiesButton`, `product/lib/line-quantities`). El agente comprobó tipos y lint. **Sin resultado
   informado:** pruebas unitarias y de integración de Ventas, Compras e Inventario.
   **Fase 3, bloque 1 (2026-12-21), confirmado por el usuario de forma general («funciona»):** facturas de cliente, Cuentas por cobrar y
   configuración de SW sapien con prueba de conexión (no timbra). Migración
   `20261222041914_invoicing_customer_invoices`. El agente comprobó tipos y lint. **Sin resultado informado:**
   `test:invoicing`, `test:invoicing:integration` y la prueba de conexión con un token real de SW. [Contrato](../src/modules/invoicing/README.md#facturas-de-cliente-2026-12-21).
   **Bloque 2, cobros (2026-12-21), confirmado por el usuario de forma general («funciona»):** cobros CB-, crédito por lo que se debe y autorización
   por facturas vencidas. Pagos a proveedores comparte ahora su código. Migración
   `20261222044639_invoicing_customer_payments` (llena el saldo de pedidos ya facturados). El agente comprobó tipos y
   lint. **Sin resultado informado:** pruebas unitarias y de integración de Ventas y Facturación.
   **Timbrado, bloque 1 (2026-12-24), terminado:** datos fiscales del cliente, «Timbrar», XML e impresión. Migración
   `20261222045856_invoicing_stamping` aplicada en Mac. El usuario timbró en el ambiente de pruebas de SW y confirmó
   que funciona; no informó aparte el resultado de `test:invoicing` ni `test:invoicing:integration`.
   **Bloque 2, cancelar ante el SAT (2026-12-24), confirmado por el usuario de forma general («funciona»):** solicitud, consulta, «Sustituir» y acuse.
   Migración `20261224143953_invoicing_sat_cancellation` aplicada en Mac (consultado el 2026-12-24). El usuario no detalló
   qué casos probó (motivo 01, rechazo o plazo del cliente). Corregido además «Traer facturas pendientes», que fallaba
   con dos o más facturas, en cobros y pagos: ordenaba en sitio la lista congelada de `context.env`; copiar antes de ordenar.
   **Bloque 3, complemento de pago (2026-12-24), confirmado por el usuario de forma general («funciona»):** «Timbrar complemento» en el cobro, impresión y
   cancelación ante el SAT; factura y cobro comparten el código de timbrado. Migración
   `20261224182153_invoicing_payment_complement` aplicada en Mac (consultado el 2026-12-24). Visto en su impresión: pago total
   de una factura con IVA 16 % timbrado en Pruebas. No detalló parcialidades, cancelación ni resultado de las pruebas automáticas;
   sin evidencia de retenciones ni de timbrar antes de las 12:00 un cobro del mismo día.
   Sigue: 4 factura global.
   Descuentos por precio de venta, después y opcionales.
2. **Datos fiscales:** los del emisor se capturan por matriz en Timbrado; los del cliente (régimen, uso de
   CFDI), en su contacto. Con el `vat` existente ya podría comprobarse el
   receptor del XML de proveedor (hoy no se comprueba).
3. **Retirar tablas y columnas sin uso** de Compras/condiciones y de precios de venta, con aprobación SQL aparte
   ([detalle](ideas/condiciones-comerciales.md#pendiente-retirar-datos-sin-uso)).
4. **Windows:** aplicar allá `20261219210000_purchase_receiving`,
   `20261220215110_sync_invoicing`, `20261220230000_invoicing_supplier_payments` y las cuatro de
   Ventas y `20261222041914_invoicing_customer_invoices`, `20261222044639_invoicing_customer_payments` con `orm:sync` (a cargo del usuario; no asumir su estado).

Diferido en Facturación: notas de crédito, anticipos y saldos a favor, descuento por pronto
pago de las opciones de la orden, conciliación bancaria, conservar el XML, validar firma/SAT,
otras monedas y asientos.

**Completado y validado por el usuario:** inventario básico operativo/AVCO,
recepción obligatoria → revisión → Enviar a ubicación con reglas de almacenamiento,
jerarquía de ubicaciones, folios por sucursal/almacén/documento, mínimos/máximos con
sugerencias y solicitudes de traspaso desde destino con sus TRF vinculados. El
usuario cerró las pruebas de recepción, reabastecimiento y solicitudes; esa
aceptación no sustituye la matriz automatizada de permisos/concurrencia/incidencias.

**Activación comprobada anteriormente en desarrollo Mac:** migraciones de
reabastecimiento y solicitudes aplicadas con autorizaciones separadas. Última
comprobación del 2026-12-16: 142 migraciones aplicadas, diff Prisma vacío y dev
reiniciado/listo. No se consultó de nuevo el registro de migraciones ni el proceso
dev al guardar esta nota el 2026-12-18; verificarlos al retomar si hace falta. No asumir activación en
Windows, otra base o producción. Ver [solicitudes](ideas/solicitudes-traspaso.md)
y [reabastecimiento](ideas/reabastecimiento-inventario.md).

**Apariencia existente:** Litera, Spacelab, Versa, Darkly, Superhero, Flatly, Cyborg
y Zephyr en Ajustes → Apariencia. Darkly/Superhero exclusivamente oscuras; las otras con
ambos modos. Selección personal en navegador, modo de cuenta conservado y stepper
horizontal compartido. Las verificaciones estáticas y aceptaciones visuales tienen
su alcance individual documentado; no declarar una revisión visual exhaustiva de
todas las plantillas. [Guía](apariencia-litera.md).

**Implementado y confirmado por el usuario en navegador el 2026-12-18:**
conexión de sugerencias con **Crear solicitud**. Desde la lista, Revisar / Crear
solicitud abre sugerido, cubierto y faltante; el formulario ofrece lo mismo. Se
elige abastecedora y se prepara un Borrador precargado por el faltante para revisar
y solicitar explícitamente. La cobertura suma solicitudes de todas las
abastecedoras por sucursal receptora/almacén/producto: Solicitada cuenta solicitado;
Autorizada/En atención cuentan autorizado − cerrado − enviado. Lo enviado ya cuenta
en tránsito. Borradores no cubren y se ofrecen para continuar sin sobrescribirlos;
manuales adicionales siguen permitidas. Revalidación Serializable, lock de regla
y hasta tres intentos completos evitan duplicar borradores concurrentes. NoRead,
NoWrite y reglas de registro siguen vigentes. Sin migración nueva ni movimientos
por crear. [Política y uso](ideas/reabastecimiento-inventario.md#crear-solicitud-y-cobertura-de-pendientes-2026-12-18).

**Verificación del 2026-12-18 en Mac:** TypeScript, lint focalizado sin advertencias
y 26 pruebas unitarias aprobados;
integración nueva aislada aprobada (cobertura entre abastecedoras, estados,
tránsito sin doble descuento, borradores, dos creadores concurrentes, revalidación,
manual adicional, permisos y existencias intactas). También pasaron las
integraciones existentes de solicitudes y reabastecimiento, con ensayos de sus
migraciones en esquemas temporales. Advertencia conocida de pg por consultas
concurrentes en el arnés; sin fallo. PostgreSQL dev estaba detenido: se inició
sólo `liteerp4_dev` con autorización explícita para estas pruebas. No se aplicó SQL
nuevo a tablas del ERP ni se verificó de nuevo su registro real de migraciones.
No hubo navegador, build, reinicio de dev, commit ni push.

**Punto de retoma:** el usuario confirmó el 2026-12-18 en desarrollo Mac que la
conexión Sugerencias → Crear solicitud funciona («listo, funciona»). Fue una
confirmación general, sin detalle de cada caso; permisos y concurrencia conservan
su evidencia automatizada. El siguiente paso vigente está en Compras, más abajo.

Comprobado al retomar ese día: 142 migraciones al día en `liteerp4_dev`, TypeScript
y 26 pruebas unitarias de Inventario aprobados, y servidor dev iniciado. Sin repetir
integraciones.

**Estilo de campos (2026-12-19), sin comprobar:** preferencia por usuario/navegador en
Ajustes → Apariencia (Clásico predeterminado, Subrayado, Rejilla tipo ficha de propiedades)
con vista previa; `field-style.ts`, `UserTheme` (`data-field-style` en html),
`AppearanceSettings` y `src/app/form-fields.css`. Sin SQL ni pruebas del agente.
[Contrato](apariencia-litera.md#estilo-de-campos-2026-12-19).

**Spacelab, Darkly, Superhero, Flatly y Cyborg con tratamiento propio (2026-12-19), sin
comprobar:** una hoja aislada por plantilla (`src/app/*-theme.css`) y descripciones del
catálogo; las ocho plantillas tienen ya tratamiento estructural. Sin SQL, TypeScript,
lint, build, navegador, commit ni push; CSS no compilado desde el agente. Pendiente:
revisión del usuario en cada plantilla y modo. [Guía](apariencia-litera.md).

**One2many como hoja de cálculo (2026-12-19), sin comprobar:** `src/app/o2m-grid.css` y
atributos `data-o2m-*` en FieldOne2many: rejilla tipo Excel independiente de la
plantilla, controles invisibles, marco en la celda con foco, error en rojo, iconos sólo
en la fila activa; apilado móvil sin cambios. Afecta a todas las líneas del ERP
(inventario, compras, etc.). Sin SQL ni pruebas del agente.
[Contrato](apariencia-litera.md#contratos-conservados).

**Corrección visual en la orden de compra (2026-12-19), sin comprobar:** la tabla de
líneas no declaraba anchos y, con `table-fixed`, Producto quedaba angosto y su lista de
sugerencias partía el texto por letra (reportado por el usuario con Versa; no lo causa la
plantilla). OrderForm declara anchos porcentuales en las columnas y Producto toma el
espacio restante. `RelationDropdown` (compartido) tiene ancho mínimo de 18rem, limitado
al viewport, para cualquier Many2one en celdas angostas. Sin SQL ni pruebas del agente.

**Versa con tratamiento propio (2026-12-19), implementado sin comprobar:** hoja aislada
`src/app/versa-theme.css` (monocromo de alto contraste: filete de tinta, marcos finos,
pestañas segmentadas, sombras duras, botones/iconos/menús que se invierten) y descripción
del catálogo. Sin SQL, TypeScript, lint, build, navegador, commit ni push; CSS no
compilado desde el agente. Pendiente: revisión del usuario en claro/oscuro.
[Guía](apariencia-litera.md).

**Litera con tratamiento propio (2026-12-19), aspecto aprobado por el usuario
(«te quedó espectacular»; aprobación general, sin detalle por pantalla o modo):** hoja
aislada `src/app/litera-theme.css` (barra blanca con filete azul, serif de sistema en
títulos, hojas con sombra, pestañas píldora, iconos circulares, tablas en versalitas)
y descripción del catálogo. Litera es predeterminada: afecta a todos los usuarios sin
selección. Sin SQL, TypeScript, lint, build, navegador, commit ni push; en Windows no
se compiló el CSS desde el agente.
[Guía](apariencia-litera.md).

**Zephyr, implementada y con aspecto aprobado por el usuario el 2026-12-18
(aprobación general, sin detalle por pantalla o modo):** plantilla clara/oscura con cabecera azul, hojas elevadas, cajón de iconos
de color y tratamiento propio de tablas, pestañas, formularios y diálogos, aislada en
`src/app/zephyr.css`. TypeScript y lint focalizado aprobados, contraste de paleta
calculado y CSS revisado en dev y minificado; sin build, SQL, commit ni push. [Guía](apariencia-litera.md).

**Ajustes visuales del 2026-12-18:** cajón de Zephyr con iconos sólidos sobre el
fondo, sin tarjeta blanca, aprobado por el usuario. Texto de filas de ListView con
color pleno y peso uniforme, sin confirmación visual expresa. El rediseño de tarjetas/cuadrícula probado ese
día se retiró a petición del usuario. TypeScript y lint focalizado aprobados.

**Cierre del alcance básico de Inventario (2026-12-18):** el usuario acepta darlo por
terminado y autoriza commit/push a `dev/inventory`. Regresión vigente
`npm run test:inventory:integration` y 26 unitarias aprobadas: Recepción, jerarquía,
almacenamiento, folios, reabastecimiento, solicitudes y concurrencia de esos flujos.
Los esquemas temporales se eliminaron.

**Regresión ampliada (2026-12-18, Mac):** los escenarios amplios de
ventas/AVCO, aperturas, conteos, traslados/incidencias, cuarentena, devoluciones y
bajas/correcciones se adaptaron a la Recepción obligatoria y ya forman parte de
`npm run test:inventory:integration`; solos, con `test:inventory:core:integration`.
Se retiró `--historical-contract`. Conservan sus aserciones de negocio: la mercancía
se revisa desde Recepción con documentos reales (`scripts/inventory-review.ts`).
Los casos de clasificar apta/cuarentena al recibir, política sustituida, ahora
comprueban la revisión posterior. Los ensayos de migraciones reproducen también
las posteriores. Comando completo, 26 unitarias, TypeScript y lint focalizado
aprobados; sin esquemas temporales restantes.

**Defecto encontrado y corregido:** desde las reglas de almacenamiento del
2026-12-13, confirmar parcialmente una compra, entrega o traslado interno creando
pendiente era rechazado siempre; la transacción revertía, sin documentos ni saldos
parciales. `pendingDocument` (`lib/ledger.ts`) armaba las líneas sin los campos de
acomodo; ahora parte de los valores del modelo. Sin SQL. Los pendientes de traslados
entre sucursales no estaban afectados. Cubierto por la regresión y
confirmado por el usuario en navegador el 2026-12-18 («listo, funciona»). El commit `44ecd8c` contiene el defecto: no llevarlo a otra máquina o
producción sin esta corrección.

**Productos antes de Compras (2026-12-18):** el usuario pide completar Productos antes
de O.C. Bloque 1 (ficha, políticas, bloqueo de inactivación y formularios) confirmado
por el usuario en Mac: «listo, funciona», general, sin detalle de cada prueba.
Bloques 2 (empaques) y 3 (catálogo de impuestos, etiquetas de compra/venta, claves SAT
y candidateDomain en Many2many) confirmados por el usuario en Mac el 2026-12-18:
«listo, funciona», general, sin detalle de cada prueba. Migraciones
`20261218190000_product_packaging` y `20261218200000_product_taxes` aplicadas en Mac
según el usuario; no asumir otras máquinas. Sigue Compras/O.C.; listas de precios se
recomendaron para Ventas y recetas/fabricación para un módulo posterior, sin decisión
registrada. [Contrato](../src/modules/product/README.md#impuestos-y-claves-sat-2026-12-18).

**Compras, fase 1, y condiciones comerciales (2026-12-19):** órdenes de compra, precios por
proveedor y condiciones de clientes y proveedores capturadas en el propio contacto. La orden
copia las del proveedor, muestra las de pago en su pestaña y calcula importes y fechas al
confirmar. El usuario confirmó en Mac: «listo, funciona», general, sin detalle de cada
prueba ni resultado informado de `test:purchase`, `test:purchase:integration`,
`test:modules`, TypeScript o lint sobre la versión final. El agente no los ejecutó.

- Migraciones aplicadas en Mac: `20261218210000_purchase_orders`,
  `20261218220000_payment_terms`, `20261218230000_commercial_terms`,
  `20261219100000_payment_conditions` y `20261219120000_partner_conditions`. La última copió
  al proveedor lo ya capturado, comprobado por consulta de sólo lectura. No asumir otras
  máquinas.
- La fase 1 está en el commit `3872c66` y las condiciones comerciales, en `cf1ae17`.
- Supuestos explicados al usuario, sin confirmación expresa: cada condición de pago es una
  opción para el total, no una parcialidad, y su descuento va sobre el total con impuestos.
- Pendiente con aprobación aparte: [retirar tablas y columnas sin uso](ideas/condiciones-comerciales.md#pendiente-retirar-datos-sin-uso).
- **Fase 2, recepción (2026-12-19):** implementada; el usuario aplicó la migración
  `20261219210000_purchase_receiving` en desarrollo Mac y confirmó que funciona (confirmación
  general, sin detalle de qué pruebas ejecutó). No asumir otras bases.
  [Contrato](../src/modules/purchase/README.md#recepción-fase-2-2026-12-19).
- **Fase 3, desde Reabastecimiento (2026-12-20):** sin SQL. Lo pedido por autorizar o por
  recibir cubre la sugerencia y una regla de Compra prepara el borrador de la orden. El
  usuario ejecutó `test:purchase:integration` (aprobada tras corregir un nombre repetido en la
  prueba) y confirmó «listo, funciona», en general; no informó el resto de pruebas sugeridas.
  Fases 2 y 3 en el commit `37263f5`, con push.
  [Contrato](../src/modules/purchase/README.md#desde-reabastecimiento-fase-3-2026-12-20).
- **Fase 4, impresión y escaneo (2026-12-20):** sin SQL. Orden imprimible desde la cabecera
  (Consulta sin precios) y campo para escanear código de empaque/producto o SKU en Borrador.
  El usuario confirmó «listo, funciona», en general, sin detallar qué pruebas ejecutó; el
  agente no las ejecutó. Commit `7e20b2b`, con push.
  [Contrato](../src/modules/purchase/README.md#impresión-y-escaneo-fase-4-2026-12-20).
- Las cuatro fases de Compras están confirmadas.

**Facturación, fase 1: facturas de proveedor (2026-12-20):** módulo nuevo `invoicing`, que
depende de Compras (Compras no conoce Facturación). Factura desde la orden con lo recibido
sin facturar, al precio de la orden; diferencia con el total del proveedor; Administrador
confirma y calcula el vencimiento. Migración `20261220215110_sync_invoicing` (dos tablas y un
enum, más inversas en otros esquemas) preparada y aplicada por el usuario en Mac con
`orm:sync -- invoicing`. El usuario ejecutó la prueba de integración (falló al confirmar
porque la acción no excluía su propia factura; corregido) y revisó en navegador (el resumen
fallaba al escribir «.» en el total; corregido). Confirmó «listo, funciona», en general, sin
detallar cada prueba. El agente no ejecutó pruebas. Commit `8eccade`, con push. No
asumir la migración en Windows u otras bases. Cambio de framework: una extensión puede ser sólo
de presentación (vista o inserciones, sin tabla). [Contrato](../src/modules/invoicing/README.md).
- **Fase 2, pagos y cuentas por pagar (2026-12-20):** pagos a proveedor (PP-) aplicados a facturas
  confirmadas; saldo, pagado y estado de pago en la factura; menú Proveedores con Cuentas por pagar
  como inicio. Migración `20261220230000_invoicing_supplier_payments` preparada por el agente
  (tablas, columnas y llenado del saldo de las facturas ya confirmadas) y aplicada por el usuario en
  Mac con `orm:sync -- invoicing`. Correcciones tras sus pruebas: tipos que detuvieron la
  comprobación de TypeScript (incluido uno previo en la recepción de Compras) y la sucursal del pago,
  que ahora toma la activa al elegir el proveedor. El usuario confirmó «listo, funciona», en general,
  sin detallar cada prueba; el agente no ejecutó pruebas. Commit `522868e`, con push. No
  asumir las migraciones de Facturación en Windows u otras bases.
  [Contrato](../src/modules/invoicing/README.md#pagos-y-cuentas-por-pagar-fase-2-2026-12-20).
- **Fase 3, XML del proveedor (2026-12-20):** botón «Leer XML del proveedor» en la factura en Borrador;
  llena serie y folio, UUID, fecha y total sin guardar ni conservar el archivo. Rechaza tipos ≠ I,
  monedas ≠ MXN y emisor distinto del proveedor; no valida firma ni estado en el SAT. Sin SQL ni
  dependencias nuevas (lector propio de atributos). El usuario confirmó «listo, funciona», en
  general, sin detallar cada prueba; el agente no ejecutó pruebas. Commit `9a27563`, con push. [Contrato](../src/modules/invoicing/README.md#xml-del-proveedor-fase-3-2026-12-20).
- Siguiente paso y pendientes nuevos: ver el punto de retoma al inicio de este archivo.

**Ajustes pedidos por el usuario (2026-12-19):** términos de pago (nombre y días después de la
factura) en Directorio → Configuración, relacionados con proveedor y cliente en lugar de los
días de crédito. Migración `20261219150000_customer_payment_term` aplicada en Mac según el
usuario, que confirmó: «listo, funciona», general, sin detalle de cada prueba. Commit `656bad5`. El
usuario anunció más detalles por corregir antes de la recepción.

**Decimales y UdM en formularios y listas (2026-12-19):** precios y costos con 2 decimales,
cantidades según la fracción mínima de su UdM y unidad visible en columnas angostas. Sin SQL ni
cambios en valores guardados. El usuario confirmó: «listo, funciona», general, sin detalle de
cada prueba. Commit `656bad5`. [Contrato](campos-decimales.md#presentación-en-formularios-2026-12-19).

**Clientes y Proveedores en Directorio (2026-12-19), confirmado por el usuario (general):** pantallas `customers` y
`suppliers` del mismo contacto, en Catálogos; «Nuevo» propone su perfil. Contactos conserva la
lista completa, la importación/exportación y los contactos sin perfil. Sin SQL.

**Tarjetas de Productos (2026-12-19), confirmado por el usuario (general):** vista inicial del catálogo, con la lista
disponible. Sin SQL. [Detalle](../src/modules/product/README.md).

[Contrato de Compras](../src/modules/purchase/README.md) ·
[Políticas comerciales](ideas/condiciones-comerciales.md).

**Calendario del ERP (2026-12-18):** sustituye el del navegador en FieldDate y filtros;
implementado **sin comprobar**, sin SQL. [Contrato](campos-fecha.md#calendario-del-erp-2026-12-18).

**Otros pendientes diferidos, sin prioridad nueva por este guardado:**

- Capacidad/desbordamiento y reparto de almacenamiento entre varias ubicaciones.
- Cargas masivas y layouts de importación/exportación de Inventario, al madurar
  Productos/Inventario; [alcance](ideas/operaciones-inventario.md#pendiente-cargas-masivas-tras-madurar-productos-e-inventario-2026-12-07).
- Valoración avanzada, deterioro/VNR, recálculos/reversiones y contabilidad según
  [diseño de costeo](ideas/costeo-inventario.md).
- Retomar los ejercicios guiados del framework después de finalizar Inventario y
  Productos, conforme a AGENTS.md.
- Estrategia por entornos pendiente de acuerdo/implementación, con Mac desarrollo
  y producción Windows separada; [diseño](ideas/entornos-bases.md).
- Recomendar Redis sólo ante una necesidad concreta medida; sin instalación o
  automatización pendiente. Para volumen de documentos, medir primero consultas y
  autorización por línea antes de añadir caché.

**Forma de trabajo al retomar:** el agente implementa; el usuario ejecuta todas las
pruebas, automáticas y en navegador (2026-12-18). SQL, commit/push y producción conservan
su autorización separada. Desde el 2026-12-19 el usuario también inicia y reinicia dev.
El trabajo acumulado se comparte mediante `dev/inventory`; en otra máquina revisar y
aplicar sus migraciones con autorización separada.

**Guardado de continuidad (2026-12-18):** documentación contrastada con las acciones,
vistas, comando de integración y estado de Git. Sólo se actualizó este resumen;
sin nuevas pruebas funcionales, SQL, contenedores, navegador ni reinicios en este
guardado. Las verificaciones anteriores mantienen el alcance indicado arriba.
Resumen conservado por debajo de 32 KiB; historial separado sin cambios. Sin
commit ni push.

## Organización de la continuidad

El 2026-12-17 se dividió el documento de 641.024 bytes porque superaba el límite
de lectura completa de 512.000 bytes de otra herramienta del agente. Este resumen
permanece por debajo de 32 KiB. El historial completo queda dividido en partes de
menos de 100.000 bytes, con índice y enlaces relativos actualizados.

Mantener aquí sólo estado actual, pendientes y siguiente paso. Registrar detalles
técnicos en sus guías y trasladar evidencia histórica al archivo correspondiente;
no volver a acumular el registro cronológico en este punto de entrada.

Detalle de los últimos cambios comprobados:

- [Solicitudes: activación, pruebas e integridad](estado-proyecto-historial/parte-01.md#solicitudes-de-traspaso-desde-destino-2026-12-16-mac-activadas).
- [Reabastecimiento: activación y pruebas](estado-proyecto-historial/parte-01.md#reabastecimiento-por-mínimosmáximos-2026-12-14-mac-activado).

Verificación de la reorganización: contenido histórico completo conservado fuera
de los destinos de enlaces; 217 enlaces históricos revisados y 204 destinos/anclas
de navegación válidos. Se corrigieron tres enlaces entrantes y git diff --check
pasó. Sólo documentación: sin SQL, pruebas de negocio, commit ni push.
