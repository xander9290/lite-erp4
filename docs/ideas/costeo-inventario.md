# Costeo y valoración de inventario

Estado al 2026-12-07: implementado el primer flujo ordinario de compra, entrega y
traslado interno de la misma sucursal, con existencias, movimientos y AVCO por
producto/matriz en MXN. [Contrato implementado](operaciones-inventario.md) y
[verificaciones/activación](../estado-proyecto.md). Este documento conserva también
el diseño de casos posteriores: no asumir que cada regla descrita está implementada.
Aperturas implementadas en código y comprobadas en PostgreSQL aislado; sus dos
migraciones aplicadas con aprobación el 2026-12-07 en desarrollo Mac. No asumir
activación en otras máquinas/producción. Ver
[contrato de aperturas](operaciones-inventario.md#aperturas-iniciales-2026-12-07).
Conteos físicos y ajustes por diferencias implementados en código y verificados
en PostgreSQL aislado; migraciones de conteos aplicadas con aprobación el 2026-12-07 en desarrollo Mac
en desarrollo. [Contrato actual](operaciones-inventario.md#conteos-físicos-y-sus-ajustes-2026-12-07).

## Prioridad y fases acordadas (2026-12-04)

Priorizar entradas, salidas, traslados, existencias y AVCO por producto/matriz
en MXN, sin asientos contables. El usuario acepta conservar deterioro/VNR,
reversiones, recálculos y grupos de evaluación para fase posterior. No cancelar
esas decisiones ni exigir su modelado para avanzar el primer flujo operativo.

Tránsito, cuarentena y devoluciones conservan sus reglas operativas y se incorporan
gradualmente al tocar sus casos. Las menciones a VNR/deterioro dentro de esos
flujos pertenecen a la fase avanzada; en la primera versión de costo operativo
se trabaja con cantidad y valor al costo/AVCO, sin incorporar deterioro separado.
No presentar esa valoración operativa como un estado contable/fiscal completo.

El usuario delegó el desarrollo el 2026-12-06. Operation/Operationline y los
registros Stock/Valuation/Movement ya implementan el primer flujo, sin asientos.
Captura a seis decimales, cálculo exacto interno a doce, mitades alejándose de
cero y consumo de residuo al agotar matriz comprobados en PostgreSQL aislado.
Programación, parciales/backorders, permisos de costo y bloqueos históricos
incluidos. Envío/recepción entre sucursales implementados el 2026-12-09;
pérdidas/recuperaciones y rechazo/retorno implementados el 2026-12-10, con sus dos
migraciones nuevas registradas en desarrollo Mac según continuidad. Contrato y límites en
[operaciones](operaciones-inventario.md#resoluciones-de-tránsito-implementadas-2026-12-10).
Cuarentena de ingreso/liberación implementada el 2026-12-11, con sus dos
migraciones aplicadas con autorización en desarrollo Mac; recorrido manual
confirmado por el usuario el 2026-12-12, sin asumir otras bases.
[Contrato vigente](operaciones-inventario.md#cuarentena-implementada-2026-12-11).
Devoluciones vinculadas implementadas en código el 2026-12-12 con migraciones
pendientes de autorización; [contrato vigente](operaciones-inventario.md#devoluciones-vinculadas-implementadas-2026-12-12)
prevalece sobre las frases históricas de diseño «sin implementación».
Bajas definitivas/recuperaciones de cuarentena y correcciones de valor
implementadas y activadas con aprobación en desarrollo Mac en el cierre básico
del 2026-12-12: 134 migraciones al día y diff vacío; [contrato vigente](operaciones-inventario.md#cierre-básico-bajas-recuperaciones-y-valor-2026-12-12).
Con stock agotado, decisión explícita de documentar la corrección fuera del
inventario manteniendo valor/AVCO cero, sin recálculo retroactivo ni asientos.
El pronóstico actual agrega
todos los Programados mediante caché transaccional; horizonte temporal pendiente.
Conteos activados en desarrollo Mac según continuidad.
Las frases «acordado/sin implementar» siguientes conservan el estado histórico
original; el alcance vigente lo determinan este resumen y el contrato operativo.

## Ámbito acordado

Cada matriz comparte el costo de un producto entre todas sus sucursales. Dos
matrices mantienen valoraciones independientes del mismo producto. El catálogo
Product permanece compartido; el costo futuro pertenece al ámbito producto +
matriz, no a un campo global del producto ni a cada ubicación.

Las cantidades se distinguen por sucursal y ubicación. Company tiene dos niveles
(matriz → sucursal); la matriz se resolverá en servidor desde la sucursal de la
operación. El companyId operativo de Warehouse/Location sigue representando la
sucursal, con su contexto y permisos. Compartir costo no concede acceso a otras
sucursales ni elimina sus filtros.

No se almacena por anticipación una nueva relación, saldo o costo. Aceptado por
el usuario el 2026-12-03: impedir cambiar o quitar la matriz de una sucursal con
movimientos de inventario confirmados, incluso si su saldo actual es cero.
Permitir el cambio antes de operar según permisos y jerarquía. Evitar cambiar el
ámbito de saldo/costo o reinterpretar historial por Company.parentId. No define
un procedimiento de transferencia entre matrices ni modifica Company todavía.
La futura integración debe pertenecer a Inventario y respetar dependencias;
Company continúa independiente de ese módulo.

### Ubicaciones con historial acordadas

Aceptado por el usuario el 2026-12-03: bloquear cambios de Location.type y
companyId cuando la ubicación tenga
movimientos confirmados. Preservar clasificación/empresa de los movimientos sin
reinterpretar stock propio/externo ni cambiar el ámbito histórico. Antes de uso,
permitir cambios que cumplan las reglas de empresa/almacén vigentes. Nombre y
activo conservan su administración actual. Acordado, sin código.
También aceptado el 2026-12-03: bloquear cambios de warehouseId tras movimientos
confirmados, incluso con saldo cero, para conservar el almacén histórico.
Cambiar mercancía de almacén requiere un traslado entre ubicaciones. Antes de
uso, cambios sujetos a las reglas vigentes. Acordado, sin implementar.

### Empresa del almacén acordada

Aceptado por el usuario el 2026-12-03: impedir cambios de Warehouse.companyId si
cualquiera de sus ubicaciones tiene movimientos confirmados, incluso con saldo
cero. Acordado, sin
implementar. No habilita reasignaciones previas ni sincronizaciones automáticas;
conservar contexto de sucursal y coherencia de ubicaciones/tipos de operación.

### Traslados dentro de la sucursal acordados

Aceptado por el usuario el 2026-12-03: entre ubicaciones internas de la misma
sucursal, descontar origen y sumar destino
en una transacción, con disponibilidad y permisos revalidados. Incluye almacenes
distintos de esa sucursal. Conservar cantidad/valor total del producto en la matriz
y su AVCO: el traslado no es compra/venta ni recalcula el promedio.
Acordado, sin implementar. El flujo entre sucursales se acordó por separado
debajo; conservar el alcance actual de OperationType.

### Traslados entre sucursales de la misma matriz acordados

Aceptado por el usuario el 2026-12-03: dos pasos, envío y recepción, con mercancía
en tránsito entre ambos. Al enviar,
restar disponibilidad de origen; sumar disponibilidad de destino sólo al recibir.
El tránsito sigue siendo inventario de la misma matriz y no está disponible para
entregas. El traslado no cambia cantidad/valor total del producto en la matriz ni
su AVCO. Cada sucursal confirma su propia etapa bajo sus permisos, sin ampliar
accesos a otras sucursales.

Acordado, sin implementar. La representación del tránsito,
pérdidas, devoluciones y autorización de referencias entre sucursales
requieren diseño propio. No crear otro tipo de Location ni ampliar OperationType
por esta decisión; no abarca operaciones entre matrices.

### Recepciones parciales de traslados acordadas

Aceptado por el usuario el 2026-12-03: permitir recibir parcialmente lo enviado
entre sucursales, sin superar el remanente
pendiente de recibir. Lo no recibido permanece en tránsito: enviar 10 y recibir 8
deja 2 en tránsito. No cancelar ni registrar automáticamente como pérdida esa
mercancía por la política de backorder. Una cantidad ya enviada existe físicamente
en el flujo y requiere recepción o una operación trazable que resuelva su destino.
Revalidar remanente y registrar recepción en una transacción para impedir dobles
recepciones concurrentes. Acordado, sin implementar. Pérdidas acordadas debajo;
rechazos y devoluciones siguen por definir.

### Pérdidas en tránsito acordadas

Aceptado por el usuario el 2026-12-03: si se comprueba una pérdida real,
Auxiliar reporta y Administrador de Inventario
confirma una baja vinculada al traslado, con cantidad y motivo, sin editar el
envío ni las recepciones originales. No superar el remanente en tránsito;
revalidarlo y registrar la baja en una transacción para evitar consumir dos veces
la misma cantidad entre recepción y pérdida. Conservar historial y permisos del
ámbito autorizado, sin acceso implícito a otras sucursales.

Acordado, sin implementar. Valoración de la pérdida acordada debajo;
recuperaciones y rechazos/devoluciones siguen por definir. No asumir
que una demora o recepción parcial acredita una pérdida, ni crear modelos todavía.

### Responsabilidad operativa del tránsito acordada

Aceptado por el usuario el 2026-12-03: la sucursal emisora administra el remanente
en tránsito hasta que se reciba.
Su Auxiliar reporta pérdidas y su Administrador de Inventario confirma las bajas.
Destino confirma lo que recibe. Cada etapa conserva sucursal activa y permisos;
la coordinación sólo autorizará los datos/referencias necesarios del traslado,
sin conceder lectura general de movimientos o existencias de la otra sucursal.

Acordado, sin implementar. No decide responsabilidad legal,
seguros ni registro contable. Representación del tránsito y autorización concreta
de documentos vinculados requieren diseño antes de implementar.

### Valoración de pérdidas en tránsito acordada

Aceptado por el usuario el 2026-12-03: usar AVCO vigente del producto/matriz al
confirmar la baja, obtenido en servidor,
sin costo manual ni fijarlo al costo del día del envío. Descontar cantidad en
tránsito y valor de inventario en una transacción, aplicando precisión/redondeo
acordados y consumo de valor restante si se agota toda la existencia de matriz.
El tránsito ya forma parte de esa existencia; la pérdida sí retira inventario.
Acordado, sin implementar.

Aplicación de la regla ya acordada para faltantes físicos.
Referencia funcional contrastada el 2026-12-03: [Odoo 19, Scrap e Inventory adjustments](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/operations_valuation.html#scrap),
en su [fuente oficial](https://github.com/odoo/documentation/blob/19.0/content/applications/inventory_and_mrp/inventory/inventory_valuation/operations_valuation.rst):
bajas siguen reglas de costeo de salidas y ajustes usan costo promedio vigente.
Aplicarlo a nuestro flujo de pérdida en tránsito es una decisión propia, sin
copiar arquitectura ni definir asientos, seguros o indemnizaciones.

### Recuperación de mercancía dada de baja en tránsito acordada

Aceptado por el usuario el 2026-12-03: si aparece mercancía previamente dada de
baja, registrar una nueva recuperación
vinculada a esa baja, conservando originales. Auxiliar de la sucursal emisora
prepara y su Administrador confirma. La cantidad acumulada recuperada no supera
lo dado de baja; revalidar remanente y registrar en una transacción.
Reincorporar al tránsito y después recibir por el flujo habitual, sin disponibilidad
para entregas antes de recepción. No se recupera automáticamente por editar una
cantidad recibida ni se borra la pérdida original.

Acordado, sin implementar. Valoración de la recuperación acordada debajo.
Rechazos/devoluciones y otros destinos físicos requieren diseño aparte.

Distinción operativa: si la mercancía sólo estaba pendiente en tránsito y no se
dio de baja, corresponde recibirla, sin recuperación ni nueva entrada de valor a
la matriz. Si ya se dio de baja, recuperación y recepción conservan ambos hechos;
el catálogo Product sigue siendo el mismo y no se borran movimientos originales.

### Valoración de recuperación acordada

Aceptado por el usuario el 2026-12-03: reingresar al costo registrado en la baja
original, obtenido en servidor sin
captura manual. Al confirmar la recuperación, sumar cantidad y valor al inventario
del producto/matriz y calcular el nuevo AVCO sobre su existencia vigente. Conservar
los movimientos anteriores; no volver a valorarlos. El reingreso a tránsito ya
incorpora inventario/valor a la matriz: la recepción posterior sólo lo ubica en
destino, sin duplicar cantidad ni valor totales.

Ejemplo propio: 8 piezas con valor 800 más 2 recuperadas a costo 80 da 10 piezas,
valor 960 y promedio 96. Aplicar precisión acordada; en recuperaciones parciales,
no superar cantidad/valor pendientes de la baja y consumir su valor restante en
la última recuperación para evitar residuos. Aritmética exacta y distribución de
parciales requieren diseño antes de implementar. Si la baja tuvo costo cero, su
recuperación conserva ese costo sin inventar uno nuevo.

Acordado, sin implementar. Referencia funcional contrastada el
2026-12-03: [Odoo 19, devoluciones de cliente vinculadas](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/operations_valuation.html#customer-returns)
reingresan al costo de la salida original. Usar ese criterio para una recuperación
vinculada a una baja es una analogía adoptada para este ERP, no una afirmación
de que la fuente define ese flujo ni una regla de contabilidad fiscal.

### Alcance entre matrices acordado

Aceptado por el usuario el 2026-12-03: limitar los traslados de la primera versión
a ubicaciones/sucursales de la misma
matriz; bloquear traslados entre matrices distintas, por mantener valoración
independiente. Para ese caso, diseñar después un flujo específico de valoración,
permisos y documentos vinculados ante una necesidad real. No asumir automáticamente
una compraventa ni usar ajustes manuales para eludir el bloqueo de traslados.
Acordado, sin implementar; no elimina capacidades existentes.

### Representación de tránsito acordada

Aceptado por el usuario el 2026-12-03: agregar tipo transit a Location y
representar el tránsito en una ubicación por
sucursal emisora, con companyId de esa sucursal y sin warehouseId. Incluir sus
cantidades y valor en el inventario de matriz, sin disponibilidad para entregas.
Conservar remanentes por traslado: el saldo agregado de un producto en tránsito
no autoriza recibir cantidades enviadas en otro traslado.

Reutilizar Location evita un segundo saldo físico paralelo. Criterio de aceptación:
trazabilidad por traslado, totales sin duplicación y autorización por etapa sin
ampliar lectura general entre sucursales. Acordado, sin implementar;
no modificar modelo, enum, dominios ni alta automática de Warehouse todavía.
Aprovisionamiento/identidad única de ubicación y autorización concreta de documentos
vinculados requieren diseño propio. El origen administra el tránsito; destino
sólo accede al traslado/datos necesarios para recibir bajo autorización específica.

### Cantidades pronosticadas acordadas

Aceptado por el usuario el 2026-12-03: mostrar existencia actual, por llegar, por
salir y pronosticada = actual + por llegar − por salir, por ubicación/sucursal
autorizada. Sólo remanentes de operaciones autorizadas, sin borradores ni
cotizaciones. Identificar tránsito dentro de por llegar sin contarlo dos veces.
Ejemplo propio: 10 actuales + 5 pendientes de entrada − 3 pendientes de salida = 12.
Informativo: no reserva ni permite entregar cantidades que aún no llegan.

Acordado, sin implementar. Distinguir stock disponible en ubicaciones internas
del total propio de matriz que incluye tránsito. No sumar el mismo producto en
tránsito y como recepción futura en un total físico ni ampliar lectura de otras
sucursales. Horizonte/fechas previstas y estados acordados debajo.
Reutilizar movimientos pendientes como fuente de cálculo evita mantener
un saldo pronosticado independiente que pueda desincronizarse.

### Planificación frente a ejecución acordada

Aceptado por el usuario el 2026-12-03: para recepciones, entregas y traslados,
distinguir Borrador, Programado,
Confirmado (ejecutado) y Cancelado. Programar autoriza la operación prevista;
sus remanentes alimentan por llegar/por salir, sin reservar ni mover stock/valor.
Confirmar ejecuta cantidades reales, conservando la inmutabilidad acordada.
Lo ejecutado sale del pendiente y los remanentes se resuelven según backorder,
sin duplicar demanda entre documento original y pendiente nuevo. Cancelado no
alimenta pronóstico. Tránsito sólo cuenta una vez como pendiente de recepción.

Acordado, sin implementar. No introducir estados de planificación
en ajustes/aperturas/pérdidas/recuperaciones por anticipación. Transiciones,
autorización concreta y coordinación de envío/recepción entre sucursales
requieren diseño antes de implementar. Confirmado conserva su significado de
ejecución; no sustituirlo silenciosamente por autorización de una intención.

### Fecha prevista y horizonte acordados

Aceptado por el usuario el 2026-12-03: exigir fecha prevista de ejecución al
programar cada recepción/salida, separada
de fecha documental y fecha/hora real de confirmación. Permitir reprogramar
pendientes según permisos e historial, sin modificar movimientos ejecutados.
Para un pronóstico desde el stock actual hasta una fecha elegida, incluir
remanentes con fecha prevista hasta el corte, incluidos atrasados; identificarlos
como atrasados sin cancelación automática. No es un reporte histórico de existencias.

En traslados entre sucursales, prever envío y recepción por etapa: llegada
prevista no significa recepción real ni reserva. Acordado, sin
implementar. Tipo de fecha, zona horaria, coherencia
entre fechas de envío/recepción requieren diseño; fecha del backorder acordada debajo.

### Faltantes pronosticados acordados

Aceptado por el usuario el 2026-12-03: permitir programar una operación sin
stock actual suficiente, porque programar
no ejecuta ni reserva. Si el pronóstico es negativo, mostrar el faltante previsto
sin bloquear la planificación ni generar abastecimiento automáticamente.
Ejemplo propio: 5 actuales − 8 programadas = −3; faltante previsto de 3, con 5
físicas hasta ejecutar. Mantener autorización por sucursal y no presentar esa
advertencia como disponibilidad real.

Al confirmar cantidades ejecutadas, revalidar stock físico vigente en origen y
rechazar si se excede, según bloqueo ya acordado. Un pronóstico negativo no
autoriza stock físico negativo. Acordado, sin implementar.

### Permisos de planificación acordados

Aceptado por el usuario el 2026-12-03: Auxiliar y Administrador de Inventario
pueden programar/reprogramar operaciones
habituales pendientes de su sucursal activa; Consulta sólo lee. Pueden cancelar
programación antes de ejecución y sin mercancía ya enviada vinculada, conservando
historial. No autoriza cancelar tránsito existente ni modificar movimientos
confirmados. Rechazos/devoluciones del traslado requieren flujo trazable por definir.

Revalidar permisos, revisión y estado en servidor. Acordado, sin
implementar; no asigna usuarios ni amplía lectura/escritura entre sucursales.
Las aperturas, ajustes físicos/de valoración, pérdidas y recuperaciones mantienen
sus restricciones de confirmación por Administrador ya acordadas.

### Creación de ubicación de tránsito acordada

Aceptado por el usuario el 2026-12-03: crear la ubicación al confirmar el primer
envío entre sucursales de la emisora,
mediante servicios autorizados en la misma transacción; reutilizarla después.
No crear una por almacén ni modificar altas de Company o Warehouse. Identificar
por companyId de la emisora y type transit, sin depender de nombre editable.
Garantizar sólo una por sucursal, incluidas inactivas y solicitudes concurrentes;
el mecanismo de unicidad requiere diseño antes de implementar.

Si existe inactiva, bloquear envío y pedir reactivación autorizada, sin duplicar
ni reactivar automáticamente. Permisos de creación de Location siguen vigentes;
no concederlos implícitamente por ejecutar el envío. Fallar creación o envío
revierte ambos. Acordado, sin implementar.

### Visibilidad y recepción en destino acordadas

Aceptado por el usuario el 2026-12-03: destino puede consultar únicamente
traslados dirigidos a su sucursal activa,
desde su programación: origen, productos, cantidades previstas/enviadas/recibidas/
pendientes, fechas y estado necesarios para planificar/recibir. No publicar
borradores de origen. Auxiliar/Administrador de destino confirman recepción sólo
del remanente efectivamente enviado; Consulta sólo lee cantidades. Los costos
conservan la política de lectura por grupos ya acordada.

No concede lectura general de saldos, movimientos ni catálogo de ubicaciones de
origen. Diseñar una autorización explícita de operación/documento en servidor,
con sucursal activa y misma matriz, sin relajar la regla global de catálogos ni
otorgar acceso general a otra sucursal. Acordado, sin implementar;
el contrato técnico de proyección y escritura vinculada requiere diseño antes
de usarlo. Una previsión de llegada no autoriza recepción previa al envío.

### Corrección de programados acordada

Aceptado por el usuario el 2026-12-03: para cambiar producto, cantidad o ubicaciones
de una operación Programada, volver a Borrador y programar nuevamente, sólo si
esa operación no tiene ejecuciones ni mercancía enviada vinculada.
Al volver a Borrador, retirar sus pendientes del
pronóstico y no publicar el borrador en destino; conservar historial. Auxiliar/
Administrador de la sucursal propietaria, con permisos y revisión revalidados.
Reprogramar sólo fecha prevista sigue permitido sin volver a Borrador.

Con ejecución, conservar documentos/movimientos confirmados y corregir con nuevas
operaciones vinculadas. No autoriza modificar el tránsito ya enviado, ni hace
editable en destino el documento propiedad de origen. Acordado,
sin implementar; diseño de transiciones/registro de remanentes aún requerido.

### Estado y fecha del backorder acordados

Aceptado por el usuario el 2026-12-03: cuando corresponda crear un backorder
de cantidades todavía no ejecutadas,
crearlo Programado y con fecha prevista heredada del original, además de su
política ya acordada. Si la fecha está vencida, identificarlo como atrasado sin
moverla automáticamente; Auxiliar/Administrador puede reprogramarla bajo las
reglas vigentes. Sólo el nuevo pendiente alimenta el pronóstico, sin repetir
el remanente en el documento original. Cancelar el resto retira esa demanda
prevista sin modificar lo efectivamente ejecutado.

La creación del backorder y la ejecución original conservan la transacción
acordada. Acordado, sin implementar. No aplicar cancelación de
demanda a mercancía ya enviada: una recepción parcial deja su remanente en
tránsito hasta recepción o resolución trazable. Coordinación de fechas por
etapa en traslados entre sucursales requiere detalle técnico propio.

### Cantidades previstas y ejecutadas acordadas

Aceptado por el usuario el 2026-12-03: por línea de recepción/entrega/traslado,
cantidad prevista positiva al programar
y cantidad a ejecutar entre cero y la prevista, en la unidad base del producto.
El remanente de esa confirmación es prevista menos ejecutada y se resuelve según
política, sin duplicarlo entre original y backorder. Confirmar requiere al menos
una línea con ejecución positiva; rechazar el documento totalmente en cero sin
crear cadenas de backorders vacíos.

Aplicar fracción mínima de UdM y disponibilidad vigente ya acordadas. No admitir
tolerancias automáticas para ejecutar más de lo programado; si se necesita,
corregir planificación antes de ejecutar según las reglas vigentes. Acordado,
sin implementar. En recepciones desde tránsito se mantiene además
el límite de cantidad efectivamente enviada y aún no recibida/resuelta.

### Rechazo antes de recibir un traslado acordado

Aceptado por el usuario el 2026-12-04: destino puede rechazar total o
parcialmente mercancía enviada que todavía no haya recibido, con motivo.
Lo rechazado sigue en tránsito, identificado para retorno, sin sumarse a las
existencias disponibles de destino. Registrar retorno vinculado al envío original;
sólo al confirmar recepción física en origen vuelve a una ubicación interna propia.

No dar de baja como pérdida ni cancelar el envío original por el rechazo.
Conservar cantidad/valor total de matriz y AVCO, por tratarse de traslado interno.
Conservar historial y cantidades retornables para evitar recibir/rechazar/retornar
dos veces las mismas unidades. Roles acordados debajo; contrato técnico de
autorización, concurrencia de remanentes y pronóstico requieren detalle posterior.
Mercancía dañada y devoluciones después de recibir se definirán por separado.
Sin implementar modelos, estados nuevos, acciones ni DDL por esta decisión.

### Permisos de rechazo y recepción de retorno acordados

Aceptado por el usuario el 2026-12-04: Auxiliar/Administrador de destino confirman
el rechazo con motivo, y Auxiliar/
Administrador de origen confirman recepción física del retorno. Cada etapa con
sucursal activa, permisos y revisión vigentes; Consulta sólo lee datos operativos
según política de costos existente. Rechazo limitado al enviado aún no recibido
ni resuelto; retorno limitado al rechazado pendiente de regresar. Revalidar
remanentes y escribir en una transacción para impedir dobles resoluciones.

Acordado, sin implementar. No concede acceso general a otra
sucursal ni permite baja por pérdida al Auxiliar: esa confirmación sigue siendo
exclusiva de Administrador. Autorización concreta de documentos vinculados y
aplicación técnica del pronóstico requieren diseño antes de implementar.

### Pronóstico tras rechazo antes de recibir acordado

Aceptado por el usuario el 2026-12-04: al confirmar rechazo, retirar lo rechazado
de por llegar a destino e incorporarlo
a por llegar a origen mediante retorno vinculado. No sumar stock disponible
hasta recepción física en origen ni crear una salida futura desde destino de
mercancía que nunca recibió. El tránsito se cuenta una sola vez, conservando
stock/valor total de matriz y AVCO. Actualizar remanentes y su fuente de pronóstico
coherentemente en la transacción, con historial.

Ejemplo propio: 10 enviadas, 8 recibidas y 2 rechazadas deja 8 disponibles en
destino sin esas 2 por llegar; origen espera 2 que aún no están disponibles.
Acordado, sin implementar. Fecha/estado del retorno acordados debajo y contrato
técnico por definir; no presumir que rechazar equivale a recibir.

### Fecha y estado del retorno por rechazo acordados

Aceptado por el usuario el 2026-12-04: al confirmar rechazo, crear retorno
Programado con fecha prevista propia de
regreso, capturada como estimación en ese momento. Separar esa previsión de
fecha documental y confirmación real; no heredar automáticamente la fecha
original de llegada a destino. Auxiliar/Administrador de origen puede reprogramar
el retorno con historial, permisos y revisión vigentes.

Vencido se marca atrasado sin cancelar ni mover fecha automáticamente. El por
llegar de origen entra en el horizonte de esa fecha prevista; sólo la recepción
física habilita disponibilidad. Acordado, sin implementar.
Coordinar creación vinculada, rechazo y cambio de remanentes/pronóstico en la
transacción, sin permisos generales sobre otra sucursal.

### Mercancía propia dañada acordada

Aceptado por el usuario el 2026-12-04: mercancía propia dañada que se acepta en
recepción o se detecta dentro del almacén
se separa en una ubicación de cuarentena. Conserva cantidad física, pero no está
disponible para entregas normales. Auxiliar puede reportar/recibir en cuarentena;
Administrador autoriza liberar, devolver o dar de baja tras revisión, con motivo,
historial y permisos de su sucursal. No registrar pérdida ni valor cero de forma
automática por el daño; valoración/deterioro requiere decisión aparte.

Acordado, sin implementar. Refina disponibilidad a ubicaciones
aptas para entregas, sin reservas ni duplicar existencias. No incluye mercancía
ajena que se rechaza sin aceptar ni decide cuándo se adquiere su propiedad.
Representación de cuarentena acordada debajo; creación, movimientos permitidos,
permisos concretos y valoración requieren diseño posterior. No habilitar una salida
normal desde cuarentena.

### Representación de cuarentena acordada

Aceptado por el usuario el 2026-12-04: agregar quarantine como tipo de Location
con warehouseId requerido y companyId
coherente con almacén/sucursal. Es inventario propio sin disponibilidad para
entregas normales. Sus movimientos se validan en servidor según liberación,
devolución o baja autorizadas por Administrador, sin permitir eludirlas mediante
un traslado normal. Liberar implica mover mercancía a ubicación interna apta,
no convertir el tipo de una ubicación con historial.

Acordado, sin implementar. Mecanismo de unicidad de ubicación,
compatibilidad de OperationType, movimientos/acciones concretos y valoración
requieren diseño; no añadir todavía enum/campos ni migraciones.

### Creación de ubicación de cuarentena acordada

Aceptado por el usuario el 2026-12-04: una ubicación por almacén, creada al
primer ingreso autorizado de mercancía
dañada, mediante servicios/permisos vigentes y en la transacción del ingreso.
Reutilizar por warehouseId/type, sin depender del nombre. Garantizar unicidad,
incluidas inactivas y concurrencia, sin limitar ubicaciones internas normales.
No crear por producto/incidente ni modificar alta automática de Warehouse.

Si existe inactiva, bloquear ingreso y pedir reactivación autorizada, sin duplicar
ni reactivar automáticamente. Fallar creación o ingreso revierte ambos; no
conceder permisos de Location implícitamente. Acordado, sin
implementar. Mecanismo de unicidad, movimientos concretos y valoración por definir.

### Cantidades y pronóstico de cuarentena acordados

Aceptado por el usuario el 2026-12-04: mostrar físico total, disponible para
entregas y cuarentena por separado.
Cuarentena no alimenta automáticamente stock entregable actual/pronosticado
ni por llegar utilizable por simple ingreso. Si un traslado entrega 10 piezas
aceptadas, 8 a interna apta y 2 a cuarentena, hay 10 recibidas, 8 disponibles y
2 en cuarentena: no crear backorder automáticamente por esas 2, pues ya llegaron.

Sólo liberar físicamente a ubicación apta cambia disponibilidad, sin duplicar
cantidad total de matriz. Una llegada planificada a cuarentena no promete
existencia utilizable para entregar. Acordado, sin implementar.
Reposición comercial/reclamaciones y efecto de una eventual liberación programada
en pronóstico requieren diseño aparte; no asumir demanda nueva ni liberación
automática al vencer una fecha.

### Daño detectado en stock del almacén acordado

Aceptado por el usuario el 2026-12-04: Auxiliar/Administrador puede confirmar
ingreso a cuarentena desde una ubicación
interna del mismo almacén cuando se detecta daño en stock existente, con cantidad,
motivo e historial. Revalidar stock, UdM, permisos y revisión en la transacción;
crear/reutilizar cuarentena según las reglas acordadas. Reduce disponible y aumenta
cuarentena sin crear otra entrada total ni registrar pérdida. El traslado conserva
cantidad/valor de matriz y AVCO; no es un ajuste directo de saldos.

Acordado, sin implementar. No autoriza liberar, devolver ni dar
de baja desde cuarentena como Auxiliar: esas decisiones siguen controladas por
Administrador. Valoración por deterioro requiere regla independiente; detectar
daño no equivale automáticamente a perder todas esas unidades.

### Liberación parcial de cuarentena acordada

Aceptado por el usuario el 2026-12-04: Administrador puede confirmar liberación
parcial tras revisión, con cantidad,
motivo e historial. Mover sólo lo apto a interna del mismo almacén; revalidar
stock físico en cuarentena, UdM, permisos y revisión en la transacción.
No superar ese stock; aumenta disponible, reduce cuarentena y mantiene cantidad
total, dejando el resto bloqueado. Ejemplo propio: de 5 en cuarentena, liberar
3 deja 3 aptas y 2 en cuarentena.

Acordado, sin implementar. No liberar automáticamente por fecha
ni cambiar tipo de Location; no revertir ajustes de valoración por el mero
movimiento de ubicación. Deterioro y su eventual reversión se definen aparte;
no permite al Auxiliar ejecutar salidas de cuarentena mediante traslado normal.

### Devolución de dañados ya recibidos entre sucursales acordada

Aceptado por el usuario el 2026-12-04: para mercancía ya recibida de un traslado
y en cuarentena, devolver a la sucursal
emisora original de la misma matriz mediante nueva operación vinculada a recepción/
envío originales. Administrador de quien devuelve confirma salida de cuarentena
a tránsito; Auxiliar/Administrador receptor confirma llegada a su cuarentena,
sin convertirla en disponible automáticamente. Tránsito administrado por la
sucursal que ahora devuelve, según regla de responsabilidad ya acordada.

Limitar cantidad a stock real en cuarentena y recibido original aún retornable;
motivo, historial, permisos y remanentes revalidados en transacción. Conservar
cantidad/valor total de matriz y AVCO por el traslado. Llegada prevista a
cuarentena no promete stock entregable. Acordado, sin implementar.
No usar rechazo previo a recepción para editar una recepción ya confirmada.
Devolución a proveedor acordada debajo; casos sin original, deterioro y contrato
técnico requieren diseño propio, sin ampliar permisos generales entre sucursales.

### Devolución a proveedor desde cuarentena acordada

Aceptado por el usuario el 2026-12-04: Auxiliar prepara y Administrador confirma
devolución directa de cuarentena a
proveedor, vinculada a recepción original de proveedor autorizada, con cantidad,
motivo e historial. Limitar a stock real en cuarentena y recibido aún retornable;
revalidar permisos, revisión y remanentes en transacción. No liberar antes ni
habilitar entrega normal desde cuarentena para eludir el control.

La valoración conserva AVCO vigente al confirmar, ya acordado para devoluciones
a proveedor. Importe comercial/reembolso separado para futuro Compras/contabilidad,
sin inventar asientos ni incorporar ese importe al AVCO restante. Acordado,
sin implementar. Casos sin original y deterioro requieren reglas propias;
no concede acceso a recepciones de otra sucursal por esta decisión.

### Baja definitiva desde cuarentena acordada

Aceptado por el usuario el 2026-12-04: cuando se decide retirar definitivamente
mercancía del inventario, Auxiliar
prepara y Administrador confirma baja parcial/total desde cuarentena, con
cantidad, motivo e historial. No superar stock físico; revalidar permisos,
revisión, UdM y stock al ejecutar cantidad/valor en la transacción.
Valorar al AVCO vigente del producto/matriz al confirmar, sin costo manual,
con precisión y consumo de valor restante si agota existencia de matriz.

Conservar movimiento de baja y originales. Acordado, sin
implementar; integración con deterioro y reversión/corrección de bajas
requieren diseño aparte. Referencia funcional contrastada el 2026-12-04:
[Odoo 19, Scrap](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/operations_valuation.html#scrap)
aplica las reglas de costeo de salida. Usar AVCO aquí es la aplicación adoptada
de nuestro método elegido, sin definir asientos ni tratamiento fiscal.

## Valoración avanzada: diseño diferido a fase posterior

Decisiones funcionales conservadas, todavía sin implementar. El alcance del
2026-12-04 pospone este bloque completo, incluidos grupos/asignaciones de evaluación;
no exigirlo para operar cantidades y costo AVCO básico.

### Deterioro separado del costo AVCO acordado

Aceptado por el usuario el 2026-12-04: para mercancía que permanece en inventario
pero tiene menor valor neto realizable,
Administrador confirma reducción de valor con motivo y revisión documentada,
sin cambiar cantidades ni habilitar entregas. Conservar valor al costo/AVCO y
ajuste por deterioro por separado, vinculado a la mercancía evaluada, sin repartir
el daño sobre mercancía sana mediante recálculo de su costo. Valor neto = valor
al costo − deterioro. Ejemplo propio: 2 piezas a costo 80, costo 160; valor neto
realizable 100, deterioro 60. Siguen 2 en cuarentena con valor neto 100.

Referencia funcional contrastada el 2026-12-04: [IFRS Foundation, IAS 2](https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/)
compara costo con valor neto realizable (venta estimada menos costos de terminación
y venta). No afirma régimen fiscal ni norma obligatoria aplicable a una empresa.
La separación técnica de AVCO y deterioro es una decisión propia aceptada, sin
implementar. No autoriza editar el AVCO manualmente por daño.

Antes de modelar, concretar costo bruto frente a valor neto en salidas/devoluciones/
bajas/traslados según principios acordados debajo, y resolver recuperación;
aplicación del consumo de valor restante al
agotar stock y reversión limitada del deterioro, con asignación y parciales sin
doble pérdida. Precisar entradas estimadas, límites, permisos de preparación,
concurrencia e historial. AVCO operativo se conserva como costo; valor neto
incluye deterioro separado. La integración pendiente no debe reinterpretarse
como algoritmo ya aprobado ni modelo implementado.

### Salida de unidades deterioradas acordada

Aceptado por el usuario el 2026-12-04: al retirar unidades del inventario de
matriz, registrar valor bruto de salida
según AVCO y retirar del saldo de deterioro sólo la parte asociada a esas unidades
en la misma transacción, con historial sin reescribir originales. Efecto neto =
costo retirado − deterioro asociado retirado. Ejemplo propio: 2 unidades a 80,
bruto 160 y deterioro 60; dar de baja ambas reduce el valor neto en 100, sin
reconocer dos veces el deterioro anterior. Una de las dos retira bruto 80 y
deterioro 30, neto 50, si pertenecen a la misma evaluación homogénea.

Asignar parciales proporcionalmente a la evaluación afectada y consumir su saldo
restante en la última salida, sin residuos ni distribuir deterioro sobre otras
unidades sanas. No aplicar esta retirada a traslados internos: las unidades siguen
en inventario de matriz. Acordado, sin implementar ni generar
asientos. Asignación exacta, cambios posteriores de AVCO y límites de valor,
tratamiento de reingresos/devoluciones y reversión por recuperación de valor
requieren reglas antes de modelar.

### Deterioro en traslados internos de matriz acordado

Aceptado por el usuario el 2026-12-04: el deterioro acompaña a las unidades al
moverlas entre ubicaciones/sucursales
de la misma matriz, incluido tránsito y liberación física de cuarentena.
Conservar costo bruto/AVCO y deterioro total de matriz; trasladar su asignación
proporcional junto con las cantidades, sin registrar otro deterioro ni una
reversión por cambiar de ubicación. Ejemplo propio: costo 160, deterioro 60 y
neto 100 mantienen esos totales al trasladar ambas unidades.

Conservar trazabilidad a evaluación original y permisos por etapa, sin lectura
general de otra sucursal. Recuperación de valor exige revisión separada.
Acordado, sin implementar. La asignación técnica y proyección
autorizada de importes/referencias requieren diseño, sin generar asientos.

### Reversión por recuperación de valor acordada

Aceptado por el usuario el 2026-12-04: Administrador del ámbito autorizado
confirma reversión parcial/total por nueva
evaluación documentada, con motivo y vínculo al deterioro original, sólo para
unidades aún en inventario. No superar deterioro pendiente asociado ni elevar
valor neto por encima del menor entre costo vigente y valor neto realizable
revisado. Mantener cantidades, costo AVCO y disponibilidad; no revertir por
fecha, traslado o liberación física.

Ejemplo propio: costo 160, deterioro 60, neto 100; nuevo neto realizable estimado
140 permite reversión 40, deterioro restante 20, con mismas unidades. Si neto
realizable sube sobre 160, la reversión máxima en ese ejemplo es 60 y neto 160.
Acordado, sin implementar; asignación a unidades actuales, límites y concurrencia
requieren detalle antes de modelar. Recálculo por cambios de AVCO acordado debajo.

Referencia funcional contrastada el 2026-12-04: [IFRS Foundation, material oficial
que reproduce IAS 2.33, página 22](https://www.ifrs.org/content/dam/ifrs/meetings/2018/november/ifric/ap7-presentation-of-contractual-interest.pdf#page=22).
El extracto limita reversión al deterioro original y el valor posterior al menor
de costo/neto realizable revisado. Es un extracto de norma dentro de un documento
de discusión de 2018, no una nueva norma ni prueba de régimen aplicable a una
empresa. El acceso directo al PDF de IAS 2 emitido 2024 no estuvo disponible
en la consulta; no afirmar revisión íntegra de esa edición.

### Recálculo ante cambios de AVCO acordado

Aceptado por el usuario el 2026-12-04: conservar VNR estimado por unidad
autorizado por Administrador como base de la
evaluación. Cuando cambie AVCO, recalcular importe del deterioro para las unidades
evaluadas aún en stock según costo vigente y esa estimación, en la transacción
que cambió el costo. No sobrescribir originales: registrar nuevos ajustes
vinculados, su causa y actor. El importe puede aumentar o disminuir; cambiar
VNR estimado requiere nueva evaluación aprobada por Administrador.

Ejemplo propio, 2 piezas con VNR unitario aprobado 50: AVCO 80 da costo 160,
deterioro 60 y neto 100; AVCO 60 da costo 120, deterioro 20 y neto 100; AVCO
100 da costo 200, deterioro 100 y neto 100. Con entradas válidas, deterioro =
cantidad evaluada vigente × máximo(0, AVCO − VNR unitario aprobado).

Acordado, sin implementar. Amplía la regla anterior de autorización:
un cambio de estimación/revisión de recuperación exige Administrador; los importes
derivados de cambios de costo se recalcularían automáticamente por esta política,
sin nueva aprobación individual. No concede al actor de una recepción lectura/edición
manual de evaluaciones de otras sucursales por compartir costo; definir rutina
interna, autorización y auditoría antes de implementar.

La comparación costo/VNR tiene [referencia funcional en IAS 2](https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/),
contrastada el 2026-12-04. El mecanismo transaccional automático es decisión
propia, no una exigencia atribuida a esa norma. Límites básicos acordados debajo;
estimaciones negativas, precisión de VNR/prorrateos, cambios de cantidad y reingresos requieren
definición; no tratar esta fórmula como implementación terminada ni cumplimiento fiscal.

### Límites del deterioro y valor cero acordados

Aceptado por el usuario el 2026-12-04: deterioro entre cero y costo bruto vigente
de las unidades afectadas; valor neto
entre cero y ese costo. Si VNR es cero o negativo, valor del stock limitado a
cero sin borrar la estimación fuente. Gastos adicionales esperados se evalúan
aparte, sin crear obligaciones ni asientos automáticos por esta regla.
Valor cero conserva cantidades y cuarentena hasta movimiento autorizado.
Ejemplo propio: 2 piezas a 80, costo 160; deterioro máximo 160 y neto cero,
siguen 2 unidades en cuarentena.

Con entradas válidas, acotar importe objetivo al costo bruto de las unidades:
mínimo(costo bruto, máximo(0, cantidad vigente × (AVCO − VNR unitario))).
Acordado, sin implementar. Este límite es una decisión funcional
para el ERP, no una afirmación sobre régimen contable aplicable. Precisión,
representación de estimaciones negativas y tratamiento concreto de gastos
adicionales requieren diseño antes de modelar.

### Revisión sin duplicar evaluaciones acordada

Aceptado por el usuario el 2026-12-04: una estimación vigente por conjunto de
unidades evaluadas. Nueva revisión aprobada
por Administrador sustituye la estimación activa de esas unidades, conservando
historial y motivo. Registrar sólo diferencia contra deterioro vigente recalculado
en servidor, sin acumular evaluaciones sobre las mismas unidades.
Ejemplo propio con AVCO 80 y 2 unidades: VNR 50 da deterioro 60; revisión a VNR
40 fija deterioro 80 y registra incremento 20, sin sumar otro deterioro 80 al anterior.

Asignaciones no se superponen ni superan stock/porción evaluable; revalidar
permisos, revisión y cantidades en transacción. Acordado, sin
implementar. Grupos e identidad técnica de asignaciones y movimientos requieren
diseño antes de modelar. Revisión parcial acordada debajo. No es permiso para editar ni
borrar una evaluación ya confirmada ni para evaluar dos veces la misma cantidad.

### Revisión parcial de unidades evaluadas acordada

Aceptado por el usuario el 2026-12-04: Administrador puede revisar sólo parte
de las unidades aún asignadas a una
evaluación vigente. Esa parte adopta nueva estimación y el resto conserva la
anterior; conservar vínculo/historial y registrar diferencia únicamente de la
porción revisada. Ejemplo propio: 10 piezas con VNR unitario 40; revisar 3 a 60
deja 3 con estimación 60 y 7 con estimación 40, cantidad total 10.

Revalidar cantidades, permisos y revisión en transacción; ninguna porción recibe
dos estimaciones vigentes ni se libera automáticamente por una nueva valoración.
Acordado, sin implementar. Identidad técnica de grupos/asignación requiere
diseño antes de modelar; identificación en movimientos acordada debajo.

### Identificación de grupos en movimientos acordada

Aceptado por el usuario el 2026-12-04: cada movimiento de mercancía evaluada
identifica grupo de ingreso/evaluación
y cantidad correspondiente. Con una única asignación compatible, resolver
automáticamente; con varias, seleccionar grupo/cantidad, incluidas porciones
sin evaluación cuando corresponda. Suma de asignaciones igual a cantidad ejecutada,
sin exceder remanentes de cada grupo. Revalidar permisos, stock y revisión en
transacción; en recepción vinculada, sólo grupos enviados y remanentes de ese traslado.

El traslado arrastra la asignación; salida retira deterioro de grupos elegidos,
conservando el saldo del resto. No cambia método AVCO. Acordado,
sin implementar. Identidad técnica, selector y proyección de referencias requieren
diseño; no publicar importes sensibles mediante etiquetas a Consulta ni ampliar
lectura de otros grupos/sucursales. No tratar una cantidad total de producto
como prueba de disponibilidad de un grupo específico.

## Recuperaciones y soportes operativos acordados

Incorporar por etapas al tocar cada caso. Sus referencias a VNR/evaluaciones
no convierten la valoración avanzada en requisito de la primera versión.

### Corrección de baja errónea desde cuarentena acordada

Aceptado por el usuario el 2026-12-04: si la baja definitiva se registró por
error y la mercancía todavía existe
físicamente, Auxiliar prepara y Administrador confirma recuperación vinculada a
esa baja, con motivo y presencia comprobada. No editar/borrar baja original.
Limitar a dado de baja aún no recuperado; revalidar permisos, revisión y remanentes
en transacción. Reingresar a cuarentena del almacén de la baja al costo registrado
en ella, actualizar AVCO y revisar VNR actual por Administrador para calcular
deterioro con AVCO resultante, sin restaurar automáticamente su importe antiguo.

Liberación de mercancía exige operación posterior autorizada. Acordado,
sin implementar. Esta corrección no sustituye el flujo ya acordado
de recuperación de pérdidas en tránsito ni permite reponer mercancía realmente
destruida. Identidad de recuperación/asignaciones y cálculo de parciales/reingresos
requieren diseño antes de modelar, sin asientos ni tratamiento fiscal implícitos.

### Cliente sin entrega original en el sistema acordado

Aceptado por el usuario el 2026-12-04: permitir entrada excepcional a cuarentena,
preparada por Auxiliar y confirmada
por Administrador, con motivo, identificación de cliente/comprobante externo y
costo unitario de inventario MXN con soporte. Sin default cero ni negativos;
cero con motivo según controles de costo acordados. Registrar recepción física,
cantidad/UdM/costo y actualizar AVCO al confirmar, conservando historial sin
inventar vínculo a una entrega interna inexistente. Liberación posterior separada.

Acordado, sin implementar. El límite retornable no se deriva automáticamente de
un original inexistente: saldo inicial validado manualmente acordado debajo.
Revisión de soporte y prevención de duplicados requieren diseño específico;
identidad funcional acordada debajo, con clave técnica aún por definir.
Estados, permisos concretos y relación con Directorio futuros; no añadir
dependencias/modelos ni conceder acceso implícito a otras sucursales. No genera
abonos/reembolsos automáticos ni sustituye revisión del costo documentado por
precio de venta. La excepción es una decisión funcional, no una regla fiscal.

### Límites acumulados del comprobante externo acordados

Aceptado por el usuario el 2026-12-04: por comprobante externo/producto,
Administrador valida con soporte el
saldo máximo retornable inicial, considerando devoluciones previas fuera del
ERP. Devoluciones parciales posteriores consumen ese saldo; sólo confirmadas,
sin reservar por borradores. Ejemplo propio: máximo validado 10, devolución
confirmada 3, saldo 7. Revalidar acumulado/remanente en la transacción para impedir
exceso por confirmaciones concurrentes.

Control de integridad por identidad del comprobante en la misma matriz, sin
duplicarlo por sucursal ni publicar registros ajenos. Acordado,
sin implementar. Identidad funcional acordada debajo; clave técnica, cliente/emisor,
permisos y corrección de límites tras uso requieren diseño antes de modelar. El saldo
validado no se obtiene automáticamente de una entrega interna inexistente.

### Identidad del comprobante externo acordada

Aceptado por el usuario el 2026-12-04: un registro por comprobante dentro de la
matriz, identificado por emisor de la
numeración, tipo/serie/folio y período cuando la numeración reinicie. Cliente y
fecha son datos de control validados; cliente no crea otra identidad del mismo
comprobante. Saldo único por producto dentro del comprobante, agrupando líneas
repetidas del mismo producto. Parciales seleccionan el registro existente.

Fijar identidad tras primera confirmación; corrección específica por diseñar,
sin editar vínculos de devoluciones confirmadas. Acordado, sin implementar.
Serie sin aplicar se omite; período sólo cuando la numeración lo requiera y
corresponde al documento original, no al momento de devolver. El folio se
transcribe del comprobante como texto, conservando ceros iniciales. No generar
ese folio mediante la secuencia interna del ERP.

Ejemplo ficticio para numeración anual:

| Componente | Valor |
| --- | --- |
| Matriz | Matriz Demo |
| Emisor de numeración | Sucursal Centro |
| Tipo | Factura |
| Serie | A |
| Folio | 001234 |
| Período | 2026 |

El comprobante se presenta como Factura A-001234; devoluciones parciales
seleccionan ese mismo registro y consumen su saldo por producto. Si un producto
se repite en sus líneas, se mantiene un solo control acumulado para ese producto.
Cliente y fecha se validan como datos de control, sin habilitar otro registro
del mismo comprobante por cambiar esos datos.

Clave exacta/normalización, representación de componentes opcionales, identidad
del emisor y autorización de referencias requieren diseño antes de modelar.
Corrección de identidad o saldo tras uso todavía pendiente de regla específica.
No atribuir unicidad global al folio ni añadir dependencias/campos/índices todavía.


## Método acordado

El primer método de costeo será promedio ponderado móvil (AVCO), aplicado al
ámbito producto + matriz compartido entre sus sucursales. La confirmación del
método no implementa cálculos, saldos, movimientos ni contabilidad. No se habilitan
otros métodos por anticipación.

## Moneda acordada

La moneda de valoración será MXN para todas las matrices. Compartir moneda no
mezcla los costos ni saldos de matrices distintas.

## Cantidades y precisión

Se acepta manejar cantidades fraccionarias además de piezas enteras. Esto no
significa que todas las unidades deban admitir cualquier fracción.

Base aceptada el 2026-12-02: hasta seis decimales para cantidades y costo
unitario; importes MXN mostrados con dos decimales, conservando precisión interna
para calcular AVCO. La fracción mínima permitida será configurable por UdM
(por ejemplo, 1 para piezas y 0.001 para kilogramos). La precisión interna y la
regla de redondeo se acordaron después, como se detalla debajo; faltan momentos
exactos y cotas de cálculo. Sin cambios de código por esta definición.

Avance del 2026-12-03: Uom.quantityStep Decimal(24,6), requerido, mínimo
0.000001, default 1 y tracking, incorporado por el usuario y sincronizado en
desarrollo Mac (20261204020424_sync_product). Modelo/validación/plan y TypeScript
comprobados; guardado/reapertura con 0.001000, rechazo de cero y reversión
confirmados por el usuario. Validación de múltiplos en documentos implementada el 2026-12-06.

### Precisión interna y redondeo acordados

Aceptado por el usuario el 2026-12-03: conservar seis decimales para
cantidades/costo unitario capturados; utilizar doce
para AVCO y valoración internos y dos para presentación de importes monetarios.
Resultados de división/valoración a doce y presentación a dos con mitades
alejándose de cero (por ejemplo, 0.005 → 0.01 y -0.005 → -0.01 al mostrar importes).
El redondeo de presentación no cambia el valor interno.

En la salida que agote toda la existencia del producto en la matriz, consumir
todo el valor restante para dejar cantidad y valor en cero, evitando residuos.
Acordado, sin implementar aritmética ni cambiar la
validación de Fields.Decimal, que sigue rechazando exceso de escala en entradas.
Faltan cotas/rango de almacenamiento y momentos exactos de cálculo. El destino
de ajustes posteriores cuando ya no quede existencia sigue por definir.

### Fechas y orden de valoración acordados

Aceptado por el usuario el 2026-12-03: valorar los movimientos según el orden
efectivo de confirmación, con fecha/hora real
asignada por el servidor e inmutable después. Conservar una fecha de documento
separada como referencia, sin reordenar valoraciones ni recalcular operaciones
confirmadas al capturar documentos antiguos. Confirmaciones del mismo producto
y matriz deberán ordenarse de manera consistente dentro de la transacción.
Orden/fechas implementados en el primer flujo y las aperturas; no se define aquí
un cierre contable ni recálculo histórico. La fecha de corte de apertura es un
día documental de referencia, sin carga retroactiva sobre movimientos existentes.

## Costo de recepción: captura manual acordada

Aceptado por el usuario el 2026-12-03: comenzar con captura manual del costo
unitario en cada entrada por compra, en MXN por unidad del producto, hasta
disponer de Compras. Confirmar esa entrada actualizará AVCO de su matriz.
Sin implementación. No fija el costo de devoluciones ni de traslados internos.

Validación aceptada por el usuario el 2026-12-03: capturar el costo explícitamente,
obligatorio y sin default cero; rechazar negativos y permitir cero para mercancía
sin cargo con motivo requerido. El cero explícito se distingue del costo aún
no capturado. Acordado, sin implementación.

Estados/correcciones aceptados por el usuario el 2026-12-03: costo pendiente y
editable en borrador, obligatorio al confirmar e inmutable después. Correcciones
posteriores mediante ajuste de valoración con motivo e historial, conservando la
recepción original. Mecánica y controles concretos del ajuste aún por diseñar;
esta decisión no define reversión física, devoluciones ni recálculo retroactivo.

### Base del costo acordada

Aceptado por el usuario el 2026-12-03: capturar por línea un costo unitario final
de adquisición, con precio neto de
descuentos, más gastos directamente atribuibles de adquisición e impuestos no
recuperables, excluyendo impuestos recuperables. En esta fase se introducirá
manualmente ese resultado; sin cálculo fiscal ni prorrateo automático de cargos.
Referencia funcional: [IFRS Foundation, módulo 13, párrafo 13.6](https://www.ifrs.org/content/dam/ifrs/supporting-implementation/smes/module-13.pdf),
material de apoyo 2018 consultado el 2026-12-03. No fija régimen fiscal ni afirma
cumplimiento normativo de una empresa. Definición funcional acordada, sin implementación.
Antes de implementar faltan además fechas, límites y momentos de cálculo,
controles de apertura, devoluciones y mecánica de ajustes.

## Existencias iniciales acordadas e implementadas (2026-12-07)

Aceptado por el usuario el 2026-12-03: registrar cantidad y costo unitario inicial
explícitos mediante operaciones de
apertura por ubicación interna y sucursal. Alimentar existencia y valoración
inicial del producto en su matriz, manteniendo historial y sin editar saldos
directamente. Cada apertura respetará sucursal activa y permisos; el costo
compartido no concede acceso a otras sucursales. Implementado mediante opening
en Operation/OperationType/Movement; activadas con aprobación en desarrollo Mac.

Controles aceptados por el usuario el 2026-12-03: una sola apertura confirmada
por producto/ubicación; completar las aperturas del producto antes de su primer
movimiento normal en la matriz; correcciones posteriores mediante ajustes
trazables. Se podrán cargar varias ubicaciones/sucursales antes de empezar a
operar ese producto. La frontera por matriz se adopta por compartir AVCO, sin
conceder acceso a otra sucursal ni recalcular movimientos anteriores.
Se reutiliza el documento Operation con la clase Apertura: origen vacío, destino
interno del almacén, cantidad inicial y costo por línea. Auxiliar prepara y
Administrador confirma completo desde Borrador, sin programación/backorders ni
ejecución manual. Producto único por documento y cantidades positivas según UdM.
Costo cero requiere motivo; documentDate (Fecha de corte) y openingReason son
obligatorios al confirmar. La fecha de corte es referencia, sin retroactividad ni
recálculo; fecha real del servidor. Confirmadas inmutables: correcciones físicas
por conteos implementadas y activadas en desarrollo Mac; la corrección sólo de valor
sigue pendiente. Ninguna reabre ni elimina la apertura.

La elegibilidad se comprueba bajo el bloqueo producto/matriz compartido con
movimientos ordinarios en Serializable. Historial normal bloquea incluso con
existencia agotada; planes normales Programados no cierran por sí solos la carga
inicial. Índice SQL parcial por producto/destino refuerza la unicidad de aperturas.
Controles y permisos también en endpoints; sin publicar cantidades de otra
sucursal. Ensayo de migración, integración real aislada y límites en continuidad.

## Permisos de operaciones acordados

Aceptado por el usuario el 2026-12-03: reutilizar los grupos existentes de
Inventario. Auxiliar prepara borradores de
aperturas y ajustes de valoración; Administrador confirma esas operaciones.
Implementado para aperturas el 2026-12-07 mediante grupo admin en la acción;
no se asignan grupos ni sucursales. Ajustes de valoración siguen pendientes.
Se conserva la sucursal activa y no se amplían accesos por compartir AVCO.
El usuario acepta también que Auxiliar y Administrador puedan
confirmar recepciones, entregas y traslados habituales de la sucursal activa.
Operaciones ordinarias implementadas; para ajustes físicos rige la política de
conteos aceptada abajo. No concede acceso a otras sucursales.

Aceptado por el usuario el 2026-12-03: Auxiliar y Administrador leen los
costos unitarios de sus operaciones y el AVCO del producto en la matriz de su
sucursal activa; Consulta accede a cantidades/operaciones sin costos ni valoración.
Consultar AVCO compartido no concede acceso a movimientos ni saldos de otras
sucursales, ni a la valoración total de la matriz. Requiere autorización de
lectura en servidor; no basta ocultar columnas. Decisión acordada, sin implementar
permisos ni publicar información nueva.

## Devoluciones: trazabilidad acordada

Aceptado por el usuario el 2026-12-03: vincular cada devolución a un movimiento
original confirmado, permitir cantidades
parciales y limitar el acumulado devuelto a la cantidad original. Crear una nueva
operación, conservando el documento/movimiento original y su historial. Acordado,
sin implementación. Los casos sin movimiento original, mercancía dañada y
permisos de devolución quedan por definir. La
regla deberá revalidar acceso y cantidades en la transacción para evitar dos
confirmaciones simultáneas que excedan el límite.

### Devoluciones de cliente: costo acordado

Aceptado por el usuario el 2026-12-03: reingresar al costo registrado en la salida original,
obtenido en servidor, sin captura manual ni usar el AVCO actual. Al confirmar,
incorporar cantidad/valor devueltos y actualizar AVCO del producto en su matriz,
sin reescribir movimientos anteriores. Ejemplo propio: una pieza salió a costo
80 y vuelve a 80 aunque hoy el promedio sea 95.

Referencia funcional consultada el 2026-12-03: [Odoo 19, Customer returns](https://www.odoo.com/documentation/19.0/applications/inventory_and_mrp/inventory/inventory_valuation/operations_valuation.html#customer-returns),
contrastada con su [fuente oficial](https://github.com/odoo/documentation/blob/19.0/content/applications/inventory_and_mrp/inventory/inventory_valuation/operations_valuation.rst).
Sólo referencia de comportamiento; no implica copiar arquitectura ni generar
asientos contables. Mercancía dañada, casos sin origen,
permisos y detalle del redondeo de parciales siguen por definir.

### Devoluciones a proveedor: costo acordado

Aceptado por el usuario el 2026-12-03: valorar la salida al AVCO vigente al confirmar, con
disponibilidad en la ubicación propia de origen y cantidad aún retornable de la
recepción original. El importe comercial que reintegre el proveedor es distinto
del valor de salida del inventario; su registro se definirá con Compras/contabilidad.
Mantener la regla de consumir el valor restante si se agota todo el stock del
producto en la matriz. No usar la compra original para recostear el stock restante.

Referencia funcional consultada el 2026-12-03: [Odoo 19, Average price on returned goods](https://www.odoo.com/documentation/19.0/applications/finance/accounting/get_started/avg_price_valuation.html#return-items-to-supplier-use-case),
contrastada con su [fuente oficial](https://github.com/odoo/documentation/blob/19.0/content/applications/finance/accounting/get_started/avg_price_valuation.rst).
Sólo referencia funcional; sin implementación de valoración ni asientos contables.

## Ajustes físicos por conteo activados en desarrollo Mac (2026-12-07)

Aceptado por el usuario el 2026-12-03: capturar cantidad real contada por
producto/ubicación y calcular la diferencia
frente al stock registrado. Confirmar una operación de ajuste con motivo e
historial, conservando los movimientos anteriores y sin editar saldos directamente.
Auxiliar prepara el conteo/borrador y Administrador confirma. Implementado con
clase count de Operation/OperationType/Movement; mantiene sucursal activa y
políticas de campos existentes. Migraciones aplicadas con aprobación el
2026-12-07 en desarrollo Mac; no asumir otras máquinas/producción.

Una ubicación interna y contraparte de tipo Ajuste por documento, hasta 50
productos únicos. Iniciar conteo captura físico/versión; En conteo permite cantidad
contada explícita, incluido cero. Volver a Borrador borra captura con confirmación;
no reanudación silenciosa. Diferencia cero confirma evidencia sin movimiento.
Fecha documental/motivo requeridos al confirmar; sin reservas ni backorders.

### Valoración de diferencias acordada

Aceptado por el usuario el 2026-12-03. Faltantes: salida al AVCO vigente de la
matriz al confirmar. Sobrantes: entrada
al mismo promedio vigente; si no hay existencias en la matriz para determinarlo,
exigir costo explícito al Administrador sin default cero, con los controles de
costo no negativo y cero con motivo. Promedio vigente cero es válido y distinto
de ausencia de promedio. Mantener motivo/historial y la regla del valor restante
cuando un faltante agote toda la existencia de la matriz. Implementado: sobrante
al promedio interno completo (doce decimales), valor redondeado a doce con mitades
alejándose de cero y promedio conservado; sin existencia, costo explícito a seis.
El costo opcional de la línea no sustituye un promedio disponible. Reversión/
correcciones sólo de valoración siguen fuera de este flujo.

### Vigencia del conteo acordada

Aceptado por el usuario el 2026-12-03: al iniciar el conteo, capturar una
base/revisión de existencias por producto y
ubicación. Si hay entradas, salidas o traslados de esa combinación antes de
confirmar, bloquear el ajuste y exigir un conteo actualizado. No aplicar el valor
contado antiguo contra nuevas existencias ni actualizar silenciosamente su diferencia.
Revalidación de revisión, permisos, diferencia y escritura en una transacción.
Cambios sólo de costo o movimientos de otras ubicaciones no invalidan el conteo
físico de esa combinación; valoración al AVCO vigente al confirmar ya acordada.
Implementado con physicalVersion mantenida por el motor de stock sólo al cambiar
el físico. Captura bajo lock y comparación de cantidad/versión en Serializable;
salidas/entradas que dejan el mismo saldo también invalidan. Pronóstico no cambia
esa versión. Confirmación atómica con stock/AVCO e historial; recuento explícito
tras rechazo, sin reservas ni actualización automática de diferencias. Guardas
de identidad conservan también el historial de un conteo confirmado sin movimientos.
Ver pruebas y activación pendiente en [continuidad](../estado-proyecto.md).

## Estados de documentos operativos acordados

Aceptado por el usuario el 2026-12-03: documentos en borrador editables y
cancelables según permisos. Tras confirmar,
bloquear producto, cantidades, ubicaciones y costos y prohibir eliminar el
documento. Corregir mediante nuevas operaciones vinculadas al original
(devoluciones, traslados o ajustes según corresponda), con motivo e historial.
Acordado, sin implementación. Se refiere a documentos operativos,
no a catálogos de configuración; no define permisos de notas/actividad ni una
reversión automática de stock.

## Backorders y tipo de operación

Decisión del 2026-12-02: la política de backorder se configurará en el tipo de
operación del almacén, para distinguir recepción, entrega y traslado. No añadir
la misma política en Warehouse ni un booleano global del almacén. OperationType
ya tiene sincronización y recorrido básico confirmados por el usuario;
documentos/movimientos/backorders aún sin implementar.

El usuario añade la selección Preguntar/Siempre/Nunca, inicial Preguntar, al
modelo OperationType el 2026-12-02. Semántica aceptada por el usuario el 2026-12-03: en una
operación parcial, Preguntar ofrece crear el pendiente o
cancelar el restante; Siempre genera el pendiente; Nunca no lo genera y exige
confirmación explícita para cancelar el restante. Cómo conservar la política ante
cambios posteriores de configuración quedó acordado debajo; aún sin implementación.

El flujo acordado resolverá la decisión antes de escribir; cancelar el diálogo
conserva el documento sin ejecutar cantidades. Confirmar ejecutado y crear el
backorder o cancelar remanente se harán en la misma transacción. Cancelar el
remanente se limita al documento de inventario, sin cancelar pedidos ni cotizaciones
comerciales. Acordado, sin implementación.

Un backorder conserva lo pendiente de ejecutar, sin descontar por ello cantidades
físicas ni valorar una salida no realizada. La política de backorder no autoriza
existencias negativas.

### Conservación de política acordada

Aceptado por el usuario el 2026-12-03: copiar la política del tipo de operación
al crear el documento y conservarla
aunque cambie la configuración. Si el usuario cambia el tipo de operación en
borrador, tomar la política del nuevo tipo. Los backorders heredarán la copia
del documento original, sin adoptar cambios posteriores del catálogo. La copia
no se editará manualmente y se resolverá/validará en servidor. Acordado, sin
agregar campos ni modelos por esta decisión.

## Unidad del producto con historial acordada

Aceptado por el usuario el 2026-12-03: bloquear cambios de Product.uomId después
de que el producto tenga cualquier
movimiento confirmado, incluso si ocurrió en otra matriz, por ser catálogo
compartido. Permitir el cambio antes del primer movimiento; sin reinterpretación
histórica ni conversiones implícitas. Acordado, sin implementar
constraints ni consultar movimientos inexistentes actualmente.

Los cambios de Uom.quantityStep se acordaron por separado como se detalla debajo.
Conversiones de unidad siguen fuera del alcance inicial.

### Tipo de producto acordado

Aceptado por el usuario el 2026-12-03: permitir movimientos/existencias sólo
para goods; los servicios no generarán movimientos de inventario.
Bloquear cambios de Product.type tras el primer
movimiento confirmado del producto en cualquier matriz; antes permitirlos según
permisos. Acordado, sin implementar constraints ni filtros.
La integración corresponde a Inventario, sin introducir una dependencia inversa
de Product a las tablas de un módulo opcional. No decide reglas comerciales de
Ventas ni tratamiento sectorial de servicios/costos de producción.

### Cambios de quantityStep acordados

Aceptado por el usuario el 2026-12-03: antes de que la UdM se utilice en
movimientos confirmados, permitir cualquier
paso válido. Con historial de cualquier producto/matriz, permitir únicamente
refinamientos: el paso anterior debe ser múltiplo exacto del nuevo. Esto conserva
la compatibilidad de cantidades válidas con el paso previo sin reinterpretar ni
reescribir movimientos. Ejemplos propios: 1→0.1 y 0.25→0.05 permitidos;
0.001→0.01 y 0.25→0.1 bloqueados después de uso. Mantener escala seis y mínimo
0.000001; comparar/dividir exactamente, sin convertir a Number.

Acordado, sin implementación. Validar historial global del catálogo y cambio
dentro de la transacción sin revelar movimientos ajenos. No se añaden constraints
todavía ni se modifican los modelos actuales.

## Disponibilidad y bloqueo de salidas

El usuario confirma el 2026-12-02 bloquear la ejecución de salidas que excedan
el stock disponible en la ubicación de inventario propio de origen. El stock de
otras ubicaciones/sucursales no sustituye esa disponibilidad, aunque compartan
costo por matriz. Las solicitudes pueden conservar cantidades pendientes; sólo
lo efectivamente ejecutado descuenta existencia y se valora. El faltante sigue
la política de backorder del tipo de operación.

Al diseñar las reservas, definir su alcance y cálculo de disponibilidad para
evitar consumir cantidades comprometidas por otras operaciones. El bloqueo se
revalidará en servidor dentro de la misma transacción que ejecuta el movimiento,
considerando concurrencia. Aún no hay reservas, saldos, movimientos ni bloqueo
implementados; esta sección fija la regla de negocio.

### Primera versión sin reservas acordada

Aceptado por el usuario el 2026-12-03: disponible igual al stock físico del
producto en la ubicación propia de origen. Los borradores no reservan cantidades.
Al confirmar, revalidar disponibilidad
y ejecutar el movimiento en una transacción; si la cantidad a ejecutar excede
stock vigente, rechazarla según el bloqueo ya acordado. No reducir cantidades
ejecutadas silenciosamente ni permitir negativos; faltantes previstos siguen
la política de backorder, cuya ejecución aún por diseñar.

Refinamiento aceptado el 2026-12-04: disponibilidad para entregas normales sólo
incluye stock físico en ubicaciones aptas; no tránsito ni cuarentena. Seguir sin
reservas. Los movimientos controlados de cuarentena requieren permisos y stock
real propios, no una excepción al bloqueo de existencias negativas.

Acordado, sin implementación. El usuario reafirma el efecto para cotizaciones:
cuando exista Ventas, cotizar no reservará ni descontará stock; el movimiento de
entrega confirmado afectará las existencias. No se implementó Ventas por esta
decisión. Reservas posteriores requerirán un caso real de demanda/pedidos y su
diseño; no se eliminan capacidades existentes ni se cambia código.

## OperationType: recorrido de tutoría (2026-12-02)

La tutoría definió OperationType dentro de inventory como catálogo de
configuración, con la infraestructura declarativa propia del proyecto.
Odoo se mantiene como referencia funcional para contrastar casos, sin trasladar
su arquitectura ni añadir funciones por similitud.

Definición mínima propuesta para desarrollar paso a paso:

- name, code normalizado y único por almacén, warehouseId y companyId coherente
  con el almacén y la sucursal activa.
- type: recepción, entrega o traslado; active independiente.
- backorderPolicy, con la selección y semántica pendientes indicadas arriba.
- sourceLocationId/destinationLocationId opcionales como valores predeterminados;
  validar empresa, compatibilidad del tipo y origen/destino distintos al definir
  sus reglas. No son existencias ni movimientos.

Primer paso de la tutoría:

```sh
npm run create:model -- inventory OperationType
```

El usuario ejecutó el scaffold el 2026-12-02. Contrastado en fuentes:
src/modules/inventory/models/operationtype.ts conserva name, active y displayName.
El usuario añadió code, warehouseId, companyId (errata anterior corregida),
uniqueTogether por almacén y normalize; también type con receipt/delivery/transfer
y backorderPolicy con ask/always/never, default ask. Campos requeridos y tracking.
También sourceLocationId/destinationLocationId opcionales con Restrict, tracking
y dominio por empresa activa, revisados en fuentes el 2026-12-02. Está declarada
validateWarehouseCompany: lectura autorizada del almacén y misma companyId.
También validateLocations: rechaza origen/destino iguales y valida lectura/
empresa de las ubicaciones opcionales mediante env, revisada el 2026-12-02.
Registro como operationtype en manifest. El usuario lo incorpora a access de
admin/auxiliar/read, a warehouse-company con bypassAdmin:false y al menú Tipos
de operación. Sin sincronización/SQL acreditados. El usuario amplía
validateLocations con compatibilidad por clase/almacén, reutilizando una lectura
por ubicación. Manifest/modelo revisados; TypeScript y ESLint aprobados.
Plan aditivo aprobado y sincronización confirmada después por el usuario en
desarrollo Mac: presentes 20261203030721_sync_inventory, esquema/ledger,
referencias y Prisma Client. TypeScript y plan de fuentes posterior vacío
aprobados; no se consultó el historial real de BD por el agente. Siguiente paso
guiado: alta funcional de una recepción, después unicidad/ubicaciones/permisos
por sucursal. [Contrato de Inventario](../../src/modules/inventory/README.md).

Compatibilidad ya declarada en validateLocations: receipt desde proveedor/cliente hacia una
ubicación interna del almacén; delivery desde una interna del almacén hacia
cliente/proveedor; transfer desde una interna del almacén hacia otra interna
de la misma empresa, que puede pertenecer a otro almacén. Permitir proveedor/
cliente en ambos sentidos deja cabida a devoluciones, cuya ejecución y valoración
siguen pendientes. Son valores predeterminados opcionales; las ubicaciones de
cada movimiento deberán validarse también al ejecutar.

Revisión del 2026-12-02: TypeScript completo, ESLint de OperationType y 19
comprobaciones focalizadas de constraints con env simulado aprobados. Cubren
combinaciones válidas/inválidas, empresa, almacén, ubicaciones opcionales,
origen/destino iguales, referencias no disponibles y dos lecturas para dos
ubicaciones. No acredita permisos/guardado real ni SQL aplicado: sin consultas
de BD, generación o pruebas de interfaz. Detalle de continuidad en estado-proyecto.

## Estado de incorporación (2026-12-07)

El usuario delegó completar el inventario básico, sustituyendo la tutoría de
Inventory. No volver a pedir aprobación de reglas ya aceptadas. Mantener las
fases acordadas: deterioro y controles derivados no bloquean el flujo ordinario.

### Flujo ordinario implementado

Documento/líneas, movimientos/saldos/AVCO, transiciones, confirmación atómica,
revisión/concurrencia, folios, historial, precisión, disponibilidad física,
permisos por sucursal/matriz, backorders y forecast total sin reservas. Guardas
de catálogos con historial o planes, fracción mínima UdM y fechas previstas/reales
incluidas. Evidencia y activación en continuidad; horizonte de pronóstico y aviso
de atrasos aún pendientes.

### Siguientes casos operativos

Revisión visual de aperturas completada sin escrituras de prueba, según
continuidad. Conteos físicos implementados: aprobar/aplicar sus dos migraciones
y revisar la interfaz activa. Implementar correcciones sólo de valoración,
incluido stock agotado;
tránsito/cuarentena/devoluciones con unicidad, permisos y
documentos vinculados entre sucursales. Conservan las reglas descritas arriba;
no están implementados por el primer flujo ni se habilitan cambiando ubicaciones.
Traslados entre matrices permanecen bloqueados.

### Para fase posterior o al tocar la excepción correspondiente

- Deterioro/VNR, reversión, recálculo por costo, grupos/asignaciones de evaluación,
  precisión de estimaciones negativas, gastos adicionales y reingresos con deterioro.
  Conservar el diseño completo arriba; no implementar ni exigirlo en el primer flujo.
- Corrección de identidad/saldo de comprobante externo tras uso, soporte y
  normalización; todavía sin regla aprobada. Identidad y límite funcional ya aceptados.
- Otros casos sin original, permisos específicos y correcciones de bajas/retornos
  que no queden cubiertos al implementar su flujo operativo.

Oportunidad: añadir una consulta de pronóstico hasta fecha desde planes
Programados; los totales actuales usan caché transaccional mantenida al cambiar
estado/plan. Reutilizar Location para tránsito al incorporar ese caso. Aceptar la implementación sólo si mantiene totales sin duplicación,
trazabilidad por traslado, permisos por etapa y consistencia transaccional.

No confundir las decisiones de ámbito/método con implementar contabilidad.
Las vistas de Productos quedan después de resolver esta definición por la
prioridad expresada por el usuario. Continuidad y verificaciones en
[estado del proyecto](../estado-proyecto.md).
