# Documento de operación y líneas de inventario

Mínimos/máximos y sugerencias activados en desarrollo Mac el 2026-12-14:
[política de reabastecimiento](reabastecimiento-inventario.md). Las menciones previas
como pendiente se conservan como historia; no incluyen generación de documentos.


Estado al 2026-12-07: primer flujo ordinario implementado y probado en PostgreSQL
con un esquema desechable. Operation/Operationline, Stock, Valuation y Movement
registrados, con UI, permisos, acciones, saldos y AVCO. Migración/activación local
y alcance exacto de pruebas en [continuidad](../estado-proyecto.md).
Alcance: compra, entrega a cliente y traslado interno de la misma sucursal;
sin deterioro ni asientos. Otros casos conservan el
[diseño por fases](costeo-inventario.md#prioridad-y-fases-acordadas-2026-12-04).
La clase Apertura está implementada y verificada en esquema aislado; sus dos
migraciones se aplicaron con aprobación en desarrollo Mac el 2026-12-07.
No asumir otras máquinas/producción; alcance propio descrito abajo.
Conteos físicos implementados en código y comprobados en esquema aislado el
2026-12-07; sus dos migraciones se aplicaron con aprobación en desarrollo Mac.

## Folios vigentes (2026-12-13)

Las altas nuevas de INV/TRF/DEV/RES/VAL usan código de sucursal/código de almacén/
tipo-consecutivo, seis dígitos mínimos y serie por prefijo, sin reinicio. Folios
anteriores permanecen intactos. Almacén por documento, permisos, conservación ante
cambios de código y pruebas en [uso de Inventario](../../src/modules/inventory/README.md#folios-por-sucursal-y-almacén)
y [contrato](../folios-secuencias.md#ámbito-de-servidor-por-sucursal-y-almacén-2026-12-13).
Esta convención sustituye menciones históricas a folios globales sin prefijo.

## Reglas de almacenamiento y Enviar a ubicación (2026-12-13)

Implementado y activado con aprobación separada en desarrollo Mac el 2026-12-13:
140 migraciones al día, diff Prisma vacío y guardas SQL comprobadas por sólo lectura.
No asumir otras máquinas; alcance en [continuidad](../estado-proyecto.md).
Esta decisión sustituye la propuesta del
2026-12-12 de recibir directamente al destino: **todo ingreso ordinario conserva
Recepción obligatoria**, físico y valorado, sin disponibilidad. Después de capturar
lo realmente recibido y confirmar la llegada, el usuario ejecuta **Enviar a
ubicación** en el documento INV de recepción. La confirmación de esta acción
representa revisión y acomodo físico, sin volver a capturar el traslado rutinario.
No se agrega Compras: su futura O.C. confirmada será previsión y la entrada física
seguirá confirmándose en Inventario.

Configuración en Inventario → Configuración → Reglas de almacenamiento:

- Cada regla pertenece a sucursal/almacén y selecciona producto o categoría,
  exclusivamente uno. Unicidad por almacén/producto o almacén/categoría incluso
  inactiva. Administrador configura; Auxiliar y Consulta leen según sus permisos.
  Nombre automático «Almacén · Producto o categoría → Ubicación», sin entrada
  manual: reacción de servidor y recálculo al guardar. Se abrevia sólo la etiqueta
  cuando excedería los 120 caracteres existentes, manteniendo las referencias.
  Las reglas previas se renombran al guardar; snapshots históricos no cambian.
- Prioridad: producto específico → categoría más cercana, recorriendo ancestros.
  Reglas inactivas se ignoran. Una regla más específica oculta por permisos bloquea
  la operación; no se salta silenciosamente a otra regla visible.
- Destino final inicialmente sólo Interno activo del mismo almacén/sucursal. Nunca
  Agrupación, otro almacén, Tránsito o Cuarentena. Recepción es el punto de espera,
  no un destino de acomodo que generaría un movimiento sin efecto.
- Sin regla activa, el producto permanece en Recepción con aviso en el detalle de
  pendientes. No se crean ubicaciones automáticamente. Una regla activa cuyo
  destino ya no sea válido bloquea la confirmación completa, indicando corregirla.

Auxiliar/Administrador ejecutan según permisos; Consulta no ejecuta. La acción
resuelve/revalida las reglas en servidor bajo Serializable y locks de valoración
por matriz/producto y saldos. Procesa todas las cantidades pendientes con regla,
hasta 50 líneas, y genera un único INV confirmado de traslado interno, vinculado
al INV de recepción, con destino por línea y movimiento. No tiene pronóstico ni
backorder. Un clic posterior sólo procesa el remanente, por ejemplo después de
crear una regla para lo que antes no la tenía; sin cantidades aplicables no crea
documentos vacíos. Parciales de llegada conservan sus propios INV de recepción.
El tipo técnico local ERP-PUT se aprovisiona bajo servicio/permisos, protegido y
sin asignar sucursales ni grupos al usuario.

Trazabilidad: vínculo al documento original, regla por línea, copia legible de
nombre/clase de coincidencia/ruta al confirmar, y aplicaciones de cantidades entre
entrada y salida de Recepción. Reglas posteriores no reescriben acomodos ni historia.
La consulta de pendientes es sólo lectura; los documentos de acomodo y aplicaciones
no se editan/eliminan mediante CRUD. Repetición/concurrencia no duplican movimientos.
El movimiento interno cambia disponibilidad y versión física de ambas ubicaciones,
pero conserva cantidad/valor/AVCO de matriz; invalida conteos físicos de esas
combinaciones como cualquier movimiento ordinario.

Salidas manuales desde Recepción (revisión a interna/Cuarentena, devolución a
proveedor o faltante por conteo) también consumen el pendiente. La atribución
física es por orden de entrada; devolución vinculada prefiere su entrada original,
y Enviar a ubicación prefiere la recepción elegida. No es un cambio de método de
costeo: AVCO permanece vigente. Historia anterior sin aplicaciones se reconstruye
al próximo movimiento/acomodo autorizado, sin modificar movimientos históricos ni
saldos. Las aplicaciones nunca exceden entrada ni salida; SQL valida identidad,
orden, ubicación, producto, unidad, sucursal y acumulados. Los saldos físicos siguen
siendo la fuente operativa; no existe un segundo saldo valorado por recepción.

Alcance: compras y traslados que ingresaron a Recepción (incluye entre almacenes de
la sucursal, entre sucursales y retornos recibidos allí). Devoluciones de cliente y
recuperaciones de bajas conservan Cuarentena y sus acciones; no se liberan mediante
reglas. Las revisiones manuales y reglas de disponibilidad por tipo se conservan.
Un producto puede tener varios saldos; cada regla tiene un destino predeterminado.
Reparto manual excepcional, capacidad/desbordamiento y destinos alternativos quedan
por concretar. Mínimos/máximos y reabastecimiento son pendientes separados, sin
implementarlos ni agregar Redis por anticipación.

Aceptación: compras y recepción entre sucursales de 50 productos a dos destinos en
un INV vinculado; prioridad y categorías ascendentes, inactivas, sin regla,
destino inválido, parciales por configuración, repetición/concurrencia, salidas
manuales e historia previa; permisos/NoRead, rollback y AVCO intacto. Ensayo de
migración poblada y alcance exacto en continuidad. Simplificación: segundo paso
explícito desde el documento, sin crear manualmente un traslado por destino.

## Jerarquía de ubicaciones y consulta por rama (2026-12-12)

Implementado y activado con aprobación separada en desarrollo Mac el 2026-12-12;
139 migraciones al día, diff Prisma vacío y guardas SQL comprobadas por sólo lectura.
No asumir otras máquinas; la aceptación visual sigue a cargo del usuario.
Ubicación principal opcional, padre Agrupación del mismo almacén/sucursal y
cuatro niveles máximos incluida raíz. Se validan ciclos, profundidad de ramas,
identidad y eliminación con hijos; guardas SQL complementan servicios Serializable.
Agrupación no tiene stock ni referencias de operaciones/tipos/movimientos;
Interno, Recepción y Cuarentena son hojas que conservan su disponibilidad por tipo.
No se agregan banderas configurables de disponibilidad ni reglas de acomodo por
producto. Padre activo para nuevas asignaciones; estados independientes sin cascada.

Reparentar dentro del almacén cambia organización/ruta actual, sin movimiento
físico, recálculo AVCO, alteración de physicalVersion o reescritura histórica.
Ubicaciones existentes permanecen raíces. Resumen paginado por producto del
almacén o rama (incluye descendientes), con físico/disponible/revisión/cuarentena
y detalle por hoja. Sumas decimales exactas sin stock duplicado en padres, sin
total entre unidades, costos o previsiones. Reautoriza modelos, campos y registros
antes de contar/sumar; límites de sucursal/matriz y NoRead vigentes.

Migraciones 20261212170000 y 20261212170100, ensayos y activación por máquina en
[continuidad](../estado-proyecto.md); [uso](../../src/modules/inventory/README.md#ubicaciones-principales-y-existencias-por-agrupación).
Simplificación: jerarquía acotada y agregación SQL, sin saldos materializados ni
caché externo. Considerar Redis sólo con evidencia de una necesidad concreta.

## Política vigente: Recepción obligatoria y revisión (2026-12-12)

Aprobada por el usuario y sustituyendo los diseños de entrada directa a disponible
que se conservan abajo como evolución histórica. Tipo de ubicación receiving,
Recepción, siempre físico/valorado pero no disponible, sin check configurable. Una
por almacén incluyendo inactivas, almacén obligatorio y creación manual. Compras y
traslados de otros almacenes/sucursales exigen recepción activa en destino; aviso
«El almacén destino debe tener una ubicación de recepción activa.» al faltar.

Dentro del mismo almacén, traslados de Recepción a interna representan revisión
apta y habilitan disponibilidad; hacia Cuarentena mantienen bloqueo y exigen motivo.
No se permite entrega comercial ni envío a otro almacén desde Recepción. Conteos
admiten esta ubicación y conservan control de versión física. Proveedor permite
devolver desde Recepción; devoluciones de cliente y recuperaciones de bajas
conservan Cuarentena. Aperturas/conteos son ajustes, no entradas ordinarias.

Recibir confirma explícitamente todo el pendiente recibible de un traslado en un
INV, hasta 50 productos. Registrar diferencias pide sólo cantidades vacías para
parciales; cero/omitido conserva tránsito. Sin tipo/ubicación/estado de calidad al
recibir. ERP-RCV es un tipo técnico local aprovisionado bajo locks y servicios,
conservando permisos e historial. No crea la ubicación de Recepción, que se exige.
Retornos rechazados ingresan a Recepción del origen. Los movimientos de revisión
conservan cantidad/valor/AVCO; la compra incorpora valor una sola vez al confirmar.

Preferencia transferReceiptTypeId retirada del flujo y oculta: la columna y su
migración aplicada se conservan por compatibilidad, rechazando nuevas asignaciones.
Los confirmados históricos no se reescriben; Programados antiguos a interna deben
volver a Borrador y programarse de nuevo. Las migraciones 20261212160000 y
20261212160100 sólo agregan enum/guardas; constan aplicadas en desarrollo Mac según
consulta de sólo lectura al retomar la jerarquía (137 migraciones aplicadas);
ver [continuidad](../estado-proyecto.md) y [uso](../../src/modules/inventory/README.md).
Compras futura confirmará previsión, sin crear físico hasta recepción de Inventario;
no se añade el módulo de Compras en este cambio.

Verificación del contrato actual: test:inventory:receiving:integration sobre esquemas
temporales y unitarias de Inventario. Los escenarios históricos directos a interna/
compra mixta no son aceptación de la política nueva; el runner actual los conserva
sólo opt-in como material histórico. Revisión visual a cargo del usuario.

## Cierre básico: bajas, recuperaciones y valor (2026-12-12)

Implementados y activados con aprobación en desarrollo Mac. Migraciones
`20261212130000_inventory_completion_types` y `20261212130100_inventory_completion`
aplicadas tras revisión/aprobación separada: 134 al día, diff Prisma vacío y
servidor reiniciado. Formularios comprobados sin guardar hechos de prueba reales.
Las dos migraciones anteriores de devoluciones se
aplicaron con autorización en desarrollo Mac: 132 al día y diff vacío antes de
este incremento. Evidencia y activación en [continuidad](../estado-proyecto.md).

**Baja y recuperación:** Operation/OperationType/Movement incorporan scrap y
scrap_recovery. Conservan folio INV, líneas, permisos, auditoría y los mismos
locks de matriz/producto y Stock en Serializable. Borrador→Confirmado completo,
motivo obligatorio, máximo 50 productos únicos, sin programación, pronóstico,
reservas ni backorders. Auxiliar prepara/cancela, Administrador confirma.
Tipos locales definen cuarentena→Ajuste para baja y la ruta inversa para recuperar.
La cuarentena debe ser del almacén del documento y ambas ubicaciones de la
sucursal activa; no se usan ubicaciones internas para sustituir liberación.

Baja consume físico de cuarentena y AVCO vigente, incluido el residuo total si
agota matriz. Recuperación exige physicalPresenceConfirmed y un
OperationLine.recoveryOfMovementId del mismo producto/UdM/almacén y ruta inversa
exacta. Revalida el original autorizado y su estado confirmado antes de leer
internamente su costo. La suma de recuperaciones se consulta bajo el lock común,
sin editar el movimiento original ni añadirle un contador mutable. Parciales al
costo de baja, con residuo exacto de su valor en la última, recalculan AVCO. No se
reponen unidades realmente destruidas ni se restaura deterioro histórico.
Mercancía recuperada queda en la misma cuarentena y requiere liberación aparte.
Cualquier fallo tardío revierte saldos, valor, movimientos, revisiones e historial.

**Corrección monetaria:** ValueAdjustment (VAL-) vincula una compra o apertura
confirmada de la sucursal activa. Captura una diferencia total explícita en MXN
con seis decimales y motivo/soporte. No interpreta el importe como nuevo costo
unitario ni calcula una factura corregida, distribución por existencias restantes
o recálculo de salidas pasadas. Auxiliar prepara/cancela, Administrador confirma;
Consulta no accede al documento monetario. Con stock, delta se aplica al valor
vigente del producto/matriz y recalcula AVCO a doce decimales; se rechaza valor
resultante negativo. Cantidad, Stock, physicalVersion, pronóstico y movimientos
originales permanecen intactos. Confirmaciones comparten lock/Serializable con
todos los movimientos y no se reintentan automáticamente.

Decisión explícita del usuario: con stock agotado, registrar el importe firmado
fuera del inventario y conservar valor/AVCO cero; sin asientos ni recálculo
retroactivo. La clasificación se determina al confirmar bajo el lock vigente,
no promete el estado físico del momento de captura del borrador. El documento
guarda delta de inventario/fuera de inventario y AVCO anterior/resultante, sin
publicar cantidad o valor total de matriz. Es un evento monetario propio; no
fabrica un Movement con cantidad cero. Avanza el contador interno de valoración
para que posteriores movimientos conserven su orden; no publica ese contador.
Confirmado inmutable, una corrección adicional exige nuevo VAL y motivo. Accesos
relacionados del movimiento original enlaza correcciones y recuperaciones.

El SQL añade campos nullable/default false y la tabla VAL con CHECKs de estado,
importe, resultados y preservación de cero fuera de inventario. No elimina ni
reescribe documentos/saldos históricos y no confirma operaciones automáticamente.
Simplificación aplicada: ledger/documentos existentes para lo físico, documento
VAL propio para diferencias monetarias, sin saldo paralelo ni movimiento ficticio.
Uso en [Inventory](../../src/modules/inventory/README.md#bajas-definitivas-y-recuperación-de-cuarentena).

Este cierre no implementa las mejoras diferidas de recepción multilínea,
solicitudes desde receptor, cargas/importaciones, devoluciones de dañados entre
sucursales ya recibidos ni casos sin original/comprobante externo. Tampoco VNR,
deterioro, recálculo retroactivo, prorrateos de gastos o contabilidad. Esos casos
conservan sus acuerdos y requieren un incremento propio; no son cobertura implícita
por el cierre de los tres bloques básicos presentados al usuario.

## Devoluciones vinculadas implementadas (2026-12-12)

Código activado con aprobación en desarrollo Mac mediante las migraciones
`20261212120000_inventory_return_types` y `20261212120100_inventory_stock_returns`
el 2026-12-12: 132 al día y diff vacío antes del cierre posterior, sin asumir
otras bases. [Uso](../../src/modules/inventory/README.md#devoluciones-vinculadas)
y [evidencia/activación](../estado-proyecto.md).

StockReturn (folio DEV-) referencia un Movement ordinario confirmado de compra
o entrega de la sucursal activa. Un original por documento y cantidad parcial
explícita; varias DEV pueden agotar su cantidad sin superarla. Borrador→Confirmado
o Cancelado, sin Programado, reservas, pronóstico ni backorder. Auxiliar prepara,
Administrador confirma ambas clases. Decisión explícita del usuario del
2026-12-12: cliente entra siempre a cuarentena y sólo Administrador confirma;
liberación posterior independiente. No amplía permisos de catálogos ni sucursales.

Sucursal, almacén, producto, UdM y clase se derivan del original autorizado.
Cliente vuelve a la cuarentena única del almacén original, al costo unitario de
su salida; parciales redondeados a doce decimales, limitados al valor pendiente,
con consumo del residuo exacto en la última. Reincorpora cantidad/valor y recalcula
AVCO; no usa costo manual ni el promedio actual. No aplica deterioro automático.
Proveedor requiere físico interno/cuarentena del almacén original y sale al AVCO
vigente; agotar matriz consume su valor restante. Original de compra limita sólo
cantidad; no modifica su costo ni representa el importe comercial a reembolsar.

La contraparte cliente/proveedor es la ubicación original revalidada; no se
inventa una identidad comercial que el flujo actual no captura. Almacén y
ubicaciones deben estar activos; UdM respeta su paso vigente. Los movimientos
originales se conservan sin editar ni añadirles contadores mutables.

Confirmar toma el lock de matriz/producto antes de consultar cantidades/valor
ya devueltos y antes del lock de cuarentena/Stock. Serializable impide que dos
confirmaciones consuman el mismo remanente; sin reintento automático. Usa ledger
existente para Stock/Valuation/Movement y genera un INV inmutable con vínculo
stockReturnId, clases customer_return/supplier_return y tipo del documento
original como referencia histórica. Create/write y field policies de INV/líneas
se reautorizan; cualquier fallo revierte también el aprovisionamiento de ubicación,
saldo, valor, secuencia e historial. No se escribe desde CRUD a esos hechos.

Índice SQL parcial garantiza un INV por devolución; CHECKs validan estado,
cantidad/motivo/fecha, ubicación de cliente y correspondencia clase/vínculo.
Reglas de sucursal alcanzan DEV, INV, movimientos, enlaces y búsquedas incluso
para superusuario. Consulta ve la operación sin costos; dinero sólo en
movimientos locales según política. Accesos relacionados enlaza DEV→INV y
Movement→devoluciones; lookup del movimiento usa folio/cantidad/ruta, sin costos.

Sin originales de traslado, apertura, conteo, devolución ni cuarentena, sin
cruce de sucursales aunque compartan matriz, sin devolución de devolución.
Casos sin original/comprobante externo, bajas definitivas de cuarentena y
correcciones de valor permanecen pendientes; sin abonos, reembolsos, reposiciones
ni asientos. Simplificación aplicada: una referencia al original y acumulados
consultados bajo el lock común, sin otro saldo materializado de retornable.

## Cuarentena implementada (2026-12-11)

Código de ingreso desde stock/recepción, separación de disponible y liberación
parcial por Administrador incorporado. Sus dos migraciones ensayadas se aplicaron
con autorización en desarrollo Mac el 2026-12-11: 130 al día y diff Prisma vacío.
Recorrido manual confirmado por el usuario el 2026-12-12, sin observación nueva
del agente ni evidencia de otras bases. [Uso](../../src/modules/inventory/README.md#cuarentena) y
[verificaciones/activación](../estado-proyecto.md) son el estado vigente frente a
las frases históricas de diseño «sin implementar».

Location.quarantine requiere almacén/sucursal coherentes, con índice SQL parcial
único por almacén que incluye inactivas. Creación mediante servicio en la misma
transacción del primer ingreso; usa create/field policies, hooks, reglas y auditoría
vigentes. Sólo una marca interna de servidor autoriza ese aprovisionamiento; no
se acepta desde JSON ni amplía permisos. No hay alta automática con Warehouse,
duplicación/reactivación silenciosa ni conversión de identidad para eludir revisión.

Operation/OperationType/Movement agregan quarantine y release. Borrador→Confirmado
completo, motivo obligatorio, cantidades explícitas y ninguna programación/reserva/
backorder. Auxiliar/Administrador ingresa desde interna; sólo Administrador libera
desde cuarentena. Ambas ubicaciones del mismo almacén y sucursal. La ejecución se
asigna al confirmar la cantidad prevista, como en aperturas; no es captura manual
ni ajuste directo de Stock. Parcial de liberación significa nuevo documento por
la cantidad aprobada, conservando el resto bloqueado.

OperationLine.destinationKind clasifica recepción apta/cuarentena sin agregar otro
saldo. Puede cambiarse en Programado como clasificación de la llegada y actualiza
pronóstico en la misma transacción; no permite alterar producto/UdM/prevista ni
ubicaciones de cabecera sin volver a Borrador. Dos líneas 8+2 de un producto
registran las 10 recibidas y dos movimientos con destinos reales, manteniendo
la unicidad de Movement.lineId. Sin pendiente por las 2 ya recibidas. Si hay
cantidad aún no recibida, backorder conserva clasificación y motivo. Planes de
cuarentena no crean ubicación ni aportan Stock.incoming a una interna apta o una
ubicación no confirmada; se consultan por líneas/fecha de la operación.

BranchTransfer agrega Recibir en cuarentena, con producto/cantidad/tipo local/motivo,
reutilizando remanentes y documento receptor local inmutable. Sólo destino actúa;
puede completar 8 aptas + 2 bloqueadas y conserva total de matriz/AVCO. No amplía
recepción individual a lote ni modifica rechazo previo a recibir o retorno a origen.

Stock conserva físico e índices existentes; disponible, cuarentena y pronóstico
entregable son proyecciones de lectura del servidor por tipo de ubicación. Son
Text compute formateados exactamente con BigInt, sin Number ni nuevos caches de
cantidades. Sólo internas aportan disponible; cuarentena/tránsito aportan cero.
No se añaden capacidades SQL numéricas a esas proyecciones. Compra valora toda
la mercancía aceptada una vez; ingreso/liberación y recepción entre sucursales
no alteran cantidad/valor/AVCO de matriz. Deterioro no se presume por daño.

Locks producto/matriz → coordinador si corresponde → almacén → Stock, con
Serializable, revisiones/physicalVersion, permisos y rollback. La creación
concurrente para distintos productos deja una sola ubicación; fallos revierten
aprovisionamiento, movimientos, saldos, valor e historial. La liberación no puede
consumir dos veces el mismo físico; cambios físicos invalidan conteos. Ninguna
entrega/traslado ordinario, apertura o conteo usa cuarentena como alternativa a
liberar; permisos de grupo y sucursal activa se revalidan también con superusuario.
Devoluciones vinculadas, baja definitiva de cuarentena y correcciones de valoración
siguen pendientes. Simplificación aplicada: clases del documento/ledger existente,
sin tabla paralela de cuarentena; evaluar un stock summary agregado sólo ante un
caso real y conservando el alcance por sucursal/almacén sin sumar proyecciones dos veces.

## Resoluciones de tránsito implementadas (2026-12-10)

`TransitResolution` y menú Resoluciones de tránsito implementan pérdida,
recuperación y rechazo con retorno. Contrato de uso en
[Inventory](../../src/modules/inventory/README.md#resoluciones-de-tránsito),
verificaciones y activación por máquina en [continuidad](../estado-proyecto.md).
Dos migraciones nuevas preparadas y ensayadas; posteriormente constan aplicadas
en desarrollo Mac según continuidad. La autorización para implementar no aprueba
SQL en otras bases. Los apartados anteriores conservan su fecha y no equivalen
a activación en otras máquinas. Cuarentena tiene implementación propia desde el
2026-12-11 según el apartado anterior; devoluciones y correcciones siguen pendientes.

Documento con folio RES-, clase/estado, traslado/producto/UdM, cantidad/motivo,
baja original o rechazo afectado, fecha propia de retorno y proyecciones. No
almacena costos compartidos: su evidencia económica está en Movement y Operation
de origen. Las dos sucursales ven hechos publicados; borradores/cancelados sólo
su preparadora, bajo regla global con bypassAdmin:false. Contadores, búsquedas,
historial y enlaces conservan esa autorización. INV, movimientos y saldos siguen
siendo locales. Una tercera no obtiene datos por compartir matriz; sin asignar
sucursales ni suplantar actor/empresa.

Origen prepara pérdida/recuperación, su Administrador confirma. Destino confirma
rechazo con motivo y fecha prevista propia; el mismo documento queda Retorno
programado. Origen reprograma o confirma cada llegada física parcial. No se
cancela un retorno publicado para eliminar tránsito; se resuelve por retorno
físico o baja trazable. Rechazar no toca Stock/valoración; recibir retorno sólo
traslada físico. Las bajas/recuperaciones no tienen programación propia. Los INV
automáticos reutilizan el tipo de traslado del almacén original, con clase
pérdida/recuperación y etapa retorno según corresponda; sin clases nuevas de
OperationType. Ajuste es contraparte local de la baja y se conserva al recuperar.

Por producto en la línea, todas las cantidades son no negativas:

```
recibible = enviado − recibido − rechazado − pérdida recibible + recuperación recibible
por regresar = rechazado − regresado − pérdida de retorno + recuperación de retorno
físico en tránsito = recibible + por regresar
```

Cada rechazo conserva además su propio pendiente; no basta el total por producto
ni el saldo agregado de tránsito. Por llegar a destino usa recibible después del
envío. Por regresar a origen se proyecta por almacén original y fecha del documento,
filtrable por regreso previsto. Sin Stock.incoming en una ubicación no confirmada,
reservas ni horizonte global nuevo. Se mantienen separadas las pérdidas y
recuperaciones de mercancía recibible y de cada retorno.

Baja con `deliver` al AVCO vigente y valor restante al agotar matriz. Recuperación
consulta movimiento original y suma de recuperaciones vinculadas, sólo internamente
en origen. Limita cantidad/valor remanentes; parciales al costo original de doce
decimales, con valor restante completo en la última. Recalcula AVCO sobre cantidad/
valor vigentes; cero original válido. Recibir después no duplica valor. Recuperar
una baja que completó físicamente el traslado vuelve a En tránsito; un retorno
resuelto vuelve a Retorno programado conservando fecha. Los originales permanecen;
nuevas ejecuciones sólo actualizan proyecciones/revisiones y añaden historial.

Locks matriz/producto → coordinador → remanentes vinculados → saldos, con
autorización de coordinador/línea/documentos y políticas de campo. Todo en la misma
transacción Serializable, sin reintento de acciones. Versiones físicas sólo con
cambio físico; rechazo no invalida conteos. Confirmados inmutables por CRUD.
`transferOperation` se reutiliza para envío, recepción, pérdida, recuperación y
retorno, sin ledger paralelo. CHECKs SQL separan remanentes y validan estados/
vínculos; FKs conservan documentos. Simplificación futura por evaluar: una API
común para publicar hechos del coordinador, sólo si conserva permisos, revisiones,
historial y rollback; no ampliar el framework por anticipación.

## Recepción de varias líneas por documento (2026-12-12)

Implementada. La presentación final y los destinos siguen la política vigente de
Recepción obligatoria descrita al inicio: Recibir todo o Registrar diferencias,
sin elegir tipo/ubicación ni entrar directamente a Cuarentena. Un INV por llegada,
cero/omitido conserva tránsito, hasta 50 productos, validación de UdM/remanente y
transacción Serializable única. Mantiene bloqueos, permisos y rollback del motor
común de recepción. No incluye importación de archivos ni solicitudes del receptor.

## Solicitudes de traspaso iniciadas por el receptor (2026-12-16)

Implementación activada en desarrollo Mac con autorización SQL separada del usuario
el 2026-12-16 tras concretar la política.
Sustituye el registro de pendiente del 2026-12-09. Solicitar desde destino, autorizar
por Administrador abastecedor, atender mediante TRF vinculados y completar por
recepción/resolución. Auxiliar prepara y atiende; cierre de autorizado sin asignar
requiere Administrador participante y motivo. Solicitado/autorizado confirmados
inmutables; backorders y cancelaciones conservan la asignación exacta.

Participantes de la misma matriz; borrador privado y publicación sólo al solicitar.
Aislamiento de documentos, líneas, contadores, lookup, historial y enlaces incluso
para superusuarios. Catálogos y saldos no se abren a otras sucursales. No hay reservas
ni movimientos físicos por pedir/autorizar/generar un borrador de traslado.

Contrato, estados, cantidades, límites y aceptación en
[solicitudes de traspaso](solicitudes-traspaso.md). Migración aplicada en desarrollo
Mac; no asumir otras bases. Activación por máquina en continuidad.

## Diseño de traslados entre sucursales (2026-12-08)

Diseño técnico preparado a petición del usuario para el siguiente caso operativo.
El primer incremento de envío/recepción se implementó el 2026-12-09; sus dos
migraciones figuran aplicadas en el historial de desarrollo Windows consultado
posteriormente; el usuario completó el ejercicio de envío de 10 y recepción de
8 + 2. No asumir activación en otras bases ni ampliar esa evidencia manual.
Estado y pruebas vigentes en [continuidad](../estado-proyecto.md), uso y límites
en [Inventory](../../src/modules/inventory/README.md#traslados-entre-sucursales).
La recepción individual se conserva junto a Recibir llegada (2026-12-12),
que admite varias líneas por documento. Por llegar se conserva
por almacén en el coordinador, sin asignar Stock.incoming a una ubicación antes
de que destino la confirme al recibir. Pérdidas/recuperaciones y rechazo/retorno
implementados el 2026-12-10 según el apartado anterior, con migraciones registradas
en desarrollo Mac según continuidad.
Las reglas
de negocio siguen siendo las acordadas en
[costeo y tránsito](costeo-inventario.md#traslados-entre-sucursales-de-la-misma-matriz-acordados).
Se implementará gradualmente; no habilitar una etapa sin sus controles de saldo,
autorización y trazabilidad. No incluye operaciones entre matrices, cuarentena,
devoluciones posteriores a recepción ni valoración avanzada.

### Documentos y etapas

Usar un coordinador de traslado con líneas por producto, propietario en origen,
y documentos locales de ejecución vinculados para envío y recepciones. Reutilizar
Operation/OperationLine y el ledger para los hechos físicos; el coordinador
identifica participantes, planificación y remanentes, sin un segundo saldo físico.
Nombres técnicos definitivos se resolverán al declarar los modelos. Máximo 50
líneas, producto único por traslado, UdM del catálogo y aritmética exacta vigente.

El coordinador contiene sucursales/almacenes, ubicación interna de origen,
identidad de destino, fechas previstas de envío/llegada, referencia y líneas.
Origen elige la sucursal y almacén receptor mediante un selector específico;
destino confirma su ubicación interna autorizada antes de recibir. El selector
sólo publica identificación de destinos activos de la misma matriz con permiso
para este flujo; no publica sus existencias ni habilita su catálogo general.

| Etapa | Quién actúa | Efecto físico y estado |
| --- | --- | --- |
| Borrador | Auxiliar/Administrador de origen | Sin saldo ni pronóstico; oculto en destino. |
| Programar | Auxiliar/Administrador de origen | Publica previsión a destino y salida prevista de origen; no reserva ni mueve stock. |
| Enviar | Auxiliar/Administrador de origen | Interna origen → tránsito de origen, según cantidad efectivamente enviada. Documento local Confirmado. |
| Recibir | Auxiliar/Administrador de destino | Tránsito → interna destino, sólo contra remanente enviado de ese traslado. Una o varias recepciones locales Confirmadas. |
| Completar | Derivado por servidor | Sin tránsito pendiente ni demanda de envío pendiente; no botón para ocultar diferencias. |

No confundir estado del coordinador con Confirmado de cada operación ejecutada.
Mostrar previsto, enviado, recibido y pendiente por producto. Una etapa confirmada
es inmutable; no cambiar destino/productos después del primer envío. Antes de
ejecutar se puede volver a Borrador y reprogramar como en las operaciones actuales;
retirar pronóstico y visibilidad en destino en la misma transacción. Fechas en UTC
con presentación local, llegada prevista no anterior al envío previsto; reprogramar
estimaciones conserva historial y nunca modifica las fechas reales del servidor.

### Tránsito y cantidades pendientes

Location incorpora transit, companyId de origen y warehouseId vacío. Sólo una
por emisora, incluidas inactivas, mediante índice SQL parcial único sobre companyId
donde type=transit y validación del modelo. No limitar los otros tipos de Location.
Crear mediante servicio autorizado al primer envío y dentro de la transacción;
si ya existe inactiva, rechazar y pedir reactivación, sin crear otra. No cambiar
altas de Company/Warehouse ni conceder permisos de crear ubicaciones implícitos.

Stock sigue siendo la única fuente física por producto/ubicación. El tránsito
pertenece a origen y a la valoración de matriz; no sirve como origen de entregas
ordinarias, conteos internos ni traslados ordinarios. Cada recepción consume además
el remanente de su traslado: nunca basta con que exista saldo agregado en tránsito.
Mantener un registro de aplicaciones vinculado a línea/envío para cada resolución,
con revisión bloqueable del remanente y CHECKs de cantidades no negativas.

Para el flujo de envío/recepción, pendiente = enviado − recibido. Al incorporar
las resoluciones ya acordadas, calcular con aplicaciones excluyentes: pendiente
recibible = enviado − recibido − rechazado − pérdida asignada a mercancía recibible
+ recuperación asignada a mercancía recibible. Rechazado pendiente de retornar
tiene su propio remanente; pérdidas/recuperaciones de esa parte se asignan a esa
ruta, sin consumir dos veces la misma mercancía ni volverla recibible en destino.
Tránsito físico total es la suma de ambos remanentes, no otra cantidad editable.

Recepción parcial deja el resto en tránsito. Política Preguntar/Siempre/Nunca
sólo resuelve demanda de envío todavía no ejecutada mediante backorder atómico;
nunca cancela mercancía enviada. Recepciones parciales generan hechos nuevos,
sin cadenas de backorders que dupliquen la llegada pendiente. Cancelar sólo puede
retirar demanda aún no enviada; no borra envío ni cierra remanentes físicos.

### Costos y pronóstico

Enviar y recibir cambian ubicación, conservando cantidad/valor total y AVCO de
matriz. Registrar costo vigente de cada movimiento como trazabilidad; no consumir
ni volver a agregar valor a Valuation en esos traslados. Si hubo compras entre
envío y recepción, no congelar el AVCO al valor del envío ni revalorizar el envío.

Origen aporta por salir únicamente lo programado aún no enviado. Destino aporta
por llegar la demanda publicada aún no recibida/resuelta, reemplazando su parte
prevista por lo efectivamente enviado sin sumar ambas. Al enviar no crear otra
entrada prevista por las mismas unidades. Al recibir, reducir pendiente y sumar
físico en una transacción. Tránsito es físico de matriz; por llegar es previsión,
y nunca se suman como dos existencias. Conservar fecha/horizonte propio por etapa.

### Autorización entre sucursales

Mantener las reglas actuales de Location/Warehouse/Stock/Movement por sucursal,
incluido superusuario. Una proyección específica permite a destino leer sólo
traslados Programados o ejecutados dirigidos a su sucursal activa y misma matriz.
Publicar folio, origen, productos/UdM, cantidades, fechas, estado y los costos
permitidos por su grupo; ocultar borradores y datos de movimientos/saldos ajenos.

Destino no edita la operación de origen. Recibir usa una acción específica con
ID/revisión de traslado y cantidades; el servidor resuelve las referencias
cruzadas, verifica participación, grupo y remanente y crea la operación local.
No aceptar companyId, ubicaciones externas, costos ni movimientos desde JSON.
La escritura del saldo de tránsito ajeno es un efecto interno acotado de esa
acción, no un permiso CRUD general ni sudo. Revalidar también al abrir enlaces,
buscar referencias, paginar, contar y leer auditoría. No usar un OR global sobre
los catálogos para lograr que funcionen relaciones de formulario.

Referencias de origen no legibles por reglas generales se presentan mediante
la proyección autorizada de traslado, sin enlaces abiertos al catálogo ajeno.
Integrar esto antes de publicar formularios, relaciones y Movimientos en destino;
el código actual de Operation y sus domains no resuelve esa autorización.

### Atomicidad y resoluciones posteriores

Serializable en cada confirmación. Orden común de locks: valoraciones por
producto/matriz, coordinador/remanentes, saldos por producto/ubicación; todas las
etapas y resoluciones usan ese mismo orden. Incrementar physicalVersion al cambiar
físico, preservando invalidación de conteos. Actualizar movimiento, operación,
remanente, pronóstico, revisión e historial juntos. Sin reintento automático de
acciones ni stock negativo; doble envío/recepción o resultado concurrente obsoleto
rechazan sin aplicar parcialmente. Un fallo de permisos tardío revierte todo.

Pérdidas/recuperaciones y rechazo/retorno conservan los acuerdos existentes: origen
administra tránsito y su Administrador confirma bajas/recuperaciones; destino
rechaza con motivo y origen confirma el retorno. Pérdida usa AVCO vigente;
recuperación usa costo/valor remanente de su baja y recalcula AVCO al reincorporar,
sin doble valoración al recibir. Rechazo no es baja: retira llegada de destino y
programa regreso a origen con fecha propia, sin hacer disponible antes de volver.
Las aplicaciones anteriores deben soportar esas rutas sin editar hechos históricos;
su UI/acciones se incorporan después del envío/recepción, con las mismas pruebas.

### Criterios de aceptación antes de activar

- Enviar 10 y recibir 8 deja 2 en tránsito y 8 disponibles en destino; recibir
  esos 2 cierra el remanente sin alterar cantidad/valor total ni AVCO de matriz.
- Dos traslados con el mismo producto comparten saldo físico de tránsito, pero
  no pueden consumir sus remanentes entre sí; tampoco recibir antes de enviar.
- Dos recepciones concurrentes del mismo remanente sólo consumen lo permitido;
  fallos tardíos revierten stock, revisión, movimiento y previsiones completos.
- Compra entre envío/recepción, fracciones UdM, costo cero, matriz distinta,
  ubicaciones inactivas y lote de 50 productos conservan sus invariantes.
- Destino ve programación, pierde acceso al volver a Borrador y nunca obtiene
  acceso general a existencias, ubicaciones, movimientos o auditoría de origen.
- Usuarios con sólo una sucursal asignada pueden ejecutar su etapa sin asignarles
  la contraria. Consulta no escribe ni ve costos; superusuario respeta sucursal.
- Creación concurrente de tránsito deja una sola ubicación; si falla envío,
  revierte también el alta. Ubicación inactiva no se duplica ni reactiva sola.
- Pronóstico, cancelación de demanda y parciales no duplican ni borran mercancía
  enviada; conteos actuales siguen invalidándose ante cambios físicos.

Pruebas propuestas, todavía no ejecutadas para este caso: integración PostgreSQL
en esquema desechable, ensayo aditivo de migraciones con historial existente,
regresión de operaciones/aperturas/conteos y revisión de UI tras activar con
aprobación. No habilitar carga masiva ni desplegar producción por este diseño.

## Estructura aceptada

Operation es la cabecera común para recepción, entrega y traslado.
OperationLine contiene los productos/cantidades de esa operación, editados
inline por One2many. Claves previstas del manifest: operation y operationline;
ambos modelos están registrados. Los primeros casos son recepción de compra
proveedor → interna, entrega interna → cliente y traslado entre internas de
la misma sucursal. Incorporar otros casos gradualmente según las reglas guardadas.

### Operation

| Dato | Función propuesta |
| --- | --- |
| name | Folio interno automático, p. ej. INV-000001; serie global del modelo sin reinicio. |
| operationTypeId | Tipo de operación existente, obligatorio y autorizado. |
| companyId | Sucursal activa, resuelta y validada en servidor; ámbito de acceso propio. |
| warehouseId | Almacén obtenido del tipo y coherente con la sucursal. |
| type | Copia de receipt/delivery/transfer/opening/count del tipo, para conservar la clase del documento. |
| sourceLocationId | Origen de la operación; valor inicial del tipo, requerido al programar. |
| destinationLocationId | Destino; valor inicial del tipo, requerido al programar y distinto de origen. |
| state | Borrador, Programado, Confirmado o Cancelado; cambios mediante acciones autorizadas. |
| scheduledDate | Fecha/hora prevista DateTime, requerida al programar; contrato UTC y control en hora local del navegador. |
| documentDate | Día documental sin hora (Fields.Date), opcional y separado de la ejecución. |
| confirmedAt | Fecha/hora real del servidor, sólo al ejecutar e inmutable. |
| reference | Referencia externa opcional, sin implementar Compras/Ventas ni registro de comprobantes excepcionales. |
| openingReason | Motivo de apertura, obligatorio al confirmar opening; tracking e inmutabilidad del documento. |
| countReason / countStartedAt | Motivo del conteo/ajuste y fecha/hora real de captura de la base; inicio sólo por acción autorizada. |
| backorderPolicy | Copia de la política al crear; no editable manualmente. |
| backorderOfId | Vínculo opcional al documento del que procede el pendiente. |
| lineIds | One2many de OperationLine, inversa operationId; máximo inicial 50, el default vigente. |

El folio es del documento interno; se asigna por la infraestructura sequence
del proyecto al crear. No es el folio transcrito de un comprobante externo.
Verificar instalación del contador/core antes de sincronizar, sin asumir la BD
de otra máquina. [Contrato](../folios-secuencias.md).

Company/warehouse/type/política se obtienen y validan en servidor, no se confían
a datos enviados por el navegador. La copia preserva la clasificación aunque
cambie el catálogo. Cambiar operationTypeId en Borrador actualiza las copias y
revalida ubicaciones. Las ubicaciones son valores del documento, no related al
catálogo. Las ubicaciones de cabecera son comunes; desde el 2026-12-11 la recepción
puede clasificar cada línea a interna/cuarentena, con movimientos reales y sin
duplicar cantidades recibidas, según el contrato de cuarentena anterior.

No añadir currencyId: la moneda operativa acordada es MXN. La matriz se resuelve
desde la sucursal en servidor para costear; no ofrecer selección manual de matriz.
No usar active como sustituto de los estados de un documento.

### OperationLine

| Dato | Función propuesta |
| --- | --- |
| operationId | Many2one obligatorio al padre, Restrict; inversa de lineIds. |
| productId | Producto físico autorizado; servicios fuera de movimientos. |
| uomId | UdM del producto, copiada/validada en servidor y de lectura; sin conversiones. |
| plannedQuantity | Cantidad prevista, hasta seis decimales; positiva al programar. |
| doneQuantity | Cantidad a ejecutar antes de confirmar y ejecutada después; entre cero y la prevista. |
| inputUnitCost | Costo MXN por unidad para recepción de compra; hasta seis decimales, puede quedar pendiente en Borrador. |
| costReason | Motivo requerido si el costo de entrada es cero. |
| baseQuantity / baseStockVersion | Snapshot de físico y versión de ese producto/ubicación, sólo desde Iniciar conteo. |
| countedQuantity | Cantidad física contada; nullable pendiente, cero explícito; capturable En conteo. |

La UdM no se elige libremente por línea: debe coincidir con la del producto.
Si cambia Product.uomId antes de tener historial/planes, el borrador debe volver
a seleccionar producto para actualizar la UdM; guardar una copia anterior se rechaza. No duplicar companyId
en cada línea por anticipación: hereda alcance y validación del documento dueño.

El remanente de una confirmación es prevista menos ejecutada; no hace falta un
tercer input editable para capturarlo. Los importes/costos aplicados al confirmar
son datos del registro de movimientos/valoración posterior, calculados en servidor;
no permitir captura manual del AVCO de salida en inputUnitCost.

## Comportamiento del primer flujo

- Guardar Borrador guarda cabecera/líneas sin mover ni reservar existencias.
  Puede no tener líneas; debe satisfacer los campos estructurales requeridos.
- Programar exige tipo/empresa/almacén/ubicaciones válidos, fecha prevista y al
  menos una línea de producto físico con cantidad prevista positiva. Alimenta
  pronóstico, sin exigir stock suficiente ni ejecutar/reservar.
- En Programado se prepara doneQuantity. Cambiar plannedQuantity, producto o
  ubicaciones sigue requiriendo volver a Borrador antes de ejecución; no confundir
  captura de cantidad a ejecutar con modificación de la planificación.
- Confirmar exige alguna cantidad positiva, ninguna mayor a prevista, múltiplos
  exactos de quantityStep y referencias/permisos/revisión válidos. Sólo líneas
  ejecutadas positivas generan movimientos; se resuelven remanentes según política.
- Sumar ejecución por producto/origen antes de comprobar disponibilidad: dos
  líneas del mismo producto no pueden consumir dos veces el mismo stock. No
  imponer unicidad de producto por documento: puede haber líneas con costos distintos.
- Entradas de compra requieren costo explícito no negativo; cero con motivo.
  Entregas usan AVCO vigente; traslado interno conserva cantidad/valor total de
  matriz. Valores/AVCO internos con precisión/redondeo acordados en la guía de costeo.
- Ejecución, saldos, valoración y eventual backorder deben confirmarse en una
  transacción; lo confirmado queda inmutable. La acción Confirmar está integrada con los tres; ningún cambio manual de estado
  sustituye la ejecución.

Los primeros casos ordinarios no habilitan devoluciones especiales por elegir
una orientación del catálogo: entrada desde cliente/salida a proveedor deben
aplicar sus referencias/costo/permisos al incorporar esos flujos.

## Aperturas iniciales (2026-12-07)

Operation/OperationType/Movement admiten opening. El documento conserva folio,
líneas, auditoría, alcance y revisión, sin crear otro pipeline de documentos.
Destino interno del almacén/sucursal y origen vacío; un producto por documento,
cantidad inicial positiva y costo explícito no negativo, con motivo si es cero.
documentDate se presenta como Fecha de corte y openingReason explica la carga;
ambos obligatorios al confirmar. El día es documental: no altera la fecha real
del servidor ni permite cargar retroactivamente antes de operaciones existentes.

Auxiliar prepara/cancela el Borrador; Administrador confirma mediante la acción
tipada confirmarApertura. Se revalida grupo en servidor, incluidos endpoints
directos. La apertura pasa Borrador→Confirmado completa, copiando cantidad inicial
a ejecución desde el servidor. No admite ejecución manual, programación, forecast
previo, parciales ni backorders. La política copiada del tipo no participa en
este flujo. Sin costo/motivo/fecha/cantidad válidos, no se ejecuta ninguna línea.

Una apertura confirmada por producto/ubicación, reforzada con índice SQL parcial.
Se permiten varias ubicaciones/sucursales de la matriz hasta el primer movimiento
ordinario confirmado del producto. Ese historial bloquea nuevas aperturas en toda
la matriz incluso con stock cero; no bloquea otras matrices ni productos. La
validación global de integridad no concede lectura de operaciones/saldos ajenos.
Usa el mismo bloqueo producto/matriz que las ejecuciones ordinarias dentro de
Serializable: una carrera debe producir un orden válido o rechazar con rollback,
sin aceptar una apertura posterior al movimiento normal. No hay reintento ciego.

Movimiento opening sin origen, entrada al físico y al valor/cantidad AVCO mediante
la aritmética existente. Combinación de cantidad/costo de todas las aperturas en
la matriz produce el promedio ponderado inicial. Costo cero y redacción de
costos conservan las políticas del primer flujo. Confirmados y cancelados siguen
inmutables, con navegación a movimientos por Accesos relacionados. Correcciones
posteriores mediante nuevos ajustes trazables siguen pendientes.

Migraciones `20261207120000_inventory_opening_types` y
`20261207120100_inventory_openings` **aplicadas con aprobación en desarrollo Mac**.
Separadas para confirmar enums antes del CHECK/índice que usa opening. Contratos,
esquema/ledger y Prisma Client actualizados por sus generadores; no activar esta
versión en otra base sin las dos migraciones. Pruebas y activación vigentes
en [continuidad](../estado-proyecto.md).

## Conteos físicos y sus ajustes (2026-12-07)

Se reutilizan Operation/OperationLine y la clase count de OperationType/Movement;
no hay un modelo adicional de documentos. Una ubicación interna por documento
(sourceLocationId, del almacén/sucursal), con counterpart de tipo adjustment
(destinationLocationId) de la misma sucursal. Hasta 50 productos únicos, goods
con UdM vigente. Sólo se cuentan los incluidos, sin inferir cero para omitidos.

Flujo Borrador→En conteo→Confirmado o Cancelado. iniciarConteo para Auxiliar/
Administrador captura cantidades base/physicalVersion de Stock bajo lock, con
countStartedAt del servidor. No mueve ni reserva cantidades; puede materializar
saldo cero si no hay fila. En conteo congela identidad/líneas/ubicaciones y la
base; countedQuantity nullable permite distinguir pendiente de cero explícito.
Fecha documental y countReason son obligatorios al confirmar, sin retroactividad.
La vista muestra diferencia exacta y sólo los estados aplicables a la clase.

confirmarConteo sólo para Administrador, revalidado por el ejecutor de acciones.
Calcula diferencia contado−base en servidor. plannedQuantity/doneQuantity se
mantienen en cero durante captura y se asignan al valor absoluto de la diferencia
al confirmar; no se capturan ni se reinterpretan como planificación del conteo.
Una diferencia cero deja documento confirmado e historial sin Movement/Valuation
nuevos, y sin avanzar physicalVersion. Con cambios, cada línea genera un movimiento
positivo tipo count: faltante Interna→Ajuste; sobrante Ajuste→Interna. Se preservan
los planes existentes y se ajusta forecast sólo por la variación del físico.

physicalVersion se incrementa por el motor sólo si cambia el físico de esa
combinación. Antes de escribir se compara versión y cantidad base, bajo los
mismos locks de valoración/saldo de las operaciones ordinarias y Serializable.
Un cambio físico intermedio invalida el conteo aun si el saldo regresa al mismo
número. Cambios sólo de costo/forecast u otras ubicaciones no lo invalidan.
No se recaptura ni modifica silenciosamente la diferencia. Volver a Borrador,
con confirmación de pérdida de captura, limpia inicio/base/versión/contados;
Iniciar conteo genera otra base y exige recuento físico. No hay reservas, estado
Programado, parciales ni backorders. Conservar datos ya guardados ante rechazo.

Faltante al AVCO vigente y consumo del residuo al agotar matriz; sobrante al mismo
promedio interno de doce decimales, conservándolo. Valor = cantidad×promedio,
redondeado a doce con mitades alejándose de cero; si no hay existencia en matriz,
costo explícito a seis, cero con motivo, igual a las entradas iniciales. Promedio
existente cero es válido. El costo de reemplazo de la línea sólo se aplica en
ausencia de existencia, sin publicar cantidades/valor de otras sucursales.

Conteo, movimientos, saldos, revisión física y AVCO se confirman o revierten juntos.
Cambios tardíos de permiso y carreras no dejan ajustes parciales; sin reintentos
ciegos. Confirmados/cancelados inmutables. Guardas de catálogos cubren conteos
activos/confirmados aun sin Movement, evitando reinterpretar unidad o identidad.
physicalVersion se mantiene en el motor, sin un trigger global para escrituras
SQL externas; las cargas futuras deben reutilizar servicios y acciones.

Cambios sólo de costo, correcciones de valoración y vínculo explícito de reversión
son pendientes separados. Esta clase ajusta físico por conteo; no implementa esas
reglas ni habilita tránsito/devoluciones/valoración avanzada.

Migraciones `20261207130000_inventory_count_types` y
`20261207130100_inventory_counts` aplicadas con aprobación en desarrollo Mac
el 2026-12-07; no asumir otras máquinas/producción. Sólo enums,
columnas opcionales/default y CHECKs; el historial real, pruebas/ensayo y aprobación
se documentan en [continuidad](../estado-proyecto.md). Ejemplo de uso en
[Inventory](../../src/modules/inventory/README.md#conteos-y-ajustes-físicos).

## Integración con el framework

- Padre e hijo registrados; Inventory depende directamente de Product y Company. Dependencia no concede permisos ni asigna usuarios.
- Reutilizar [One2many](../lineas-one2many.md): edición inline y guardado del
  documento en Serializable. MinRows de colección permite Borrador vacío; mínimo
  de una línea válida se exige al programar, no por un minRows global.
- Líneas heredan acceso del padre, manteniendo CRUD propio; escrituras directas
  del hijo deben revalidar estado/revisión/reglas del padre. Distinguir quitar
  línea en Borrador de eliminar documento; no habilitar borrados por anticipación.
- Consulta lee cantidades sin costos; Auxiliar/Administrador según política
  operativa acordada. Aplicar permisos de campo en servidor también en líneas,
  historial y colecciones. No usar sensitive:true en hijos One2many ni limitarse
  a ocultar columnas. [Contrato](permisos-campos.md).
- Reutilizar acciones tipadas para programar/confirmar/cancelar/reprogramar/volver
  a Borrador. Revalidar en backend; un Field readonly o statebar no autoriza una transición.

## Navegación relacionada

Operation declara en TSX un dropdown ModelRelatedLinks con Pendientes
(backorderIds) y Movimientos (movementIds), sustituyendo esas colecciones visibles.
Contadores/destinos autorizados en servidor, cero deshabilitado, uno formulario y
varios lista filtrada; disponible tras guardar y respetando el guard de borrador.
No cambia las líneas editables ni añade campos SQL. [Contrato](../lineas-one2many.md#accesos-relacionados-2026-12-06).

## Saldos, acceso y ejecución implementados

Stock mantiene cantidades exactas por producto/ubicación: físico, por llegar,
por salir y pronóstico físico+entradas−salidas. Sólo planes Programados afectan
pendientes; confirmar/cancelar/volver a Borrador los retira. No hay reservas ni
consulta por horizonte temporal aún. Una fecha vencida se conserva hasta reprogramar.

Valuation mantiene cantidad/valor/AVCO por producto/matriz; Movement registra
cada línea positiva confirmada con costo aplicado, orden y fecha real. Ambos y
Stock rechazan escrituras/borrados directos incluso de superusuario. Lectura de
AVCO para Auxiliar/Administrador no publica cantidad, valor total ni secuencia
compartida entre sucursales. Consulta no lee costos ni motivos de costo gratuito.
Restricciones mínimas en access.fieldPolicies se aplican también a relaciones e
historial; restricciones adicionales del gestor se combinan con OR.

Confirmar bloquea filas de saldo y costo en orden estable y revalida en
Serializable. Agrega consumos por producto/origen para evitar sobreconsumo con
líneas repetidas. Se guarda cantidad real, costo aplicado, movimientos, estado y
nuevo pendiente dentro de la misma transacción; error tardío revierte todo.
No se reintentan automáticamente acciones ante conflicto de concurrencia.

Compra exige proveedor→interna y entrega interna→cliente; se bloquean las
orientaciones de devolución hasta integrar referencias/costos propios.
Traslado exige internas de la misma sucursal, sin alterar cantidad/valor total
ni AVCO de matriz. El catálogo de tipos puede conservar configuraciones futuras;
no convierte esos flujos en operaciones habilitadas.

## Verificación y pendientes

`test:inventory` comprueba aritmética exacta y guardas de documentos.
`test:inventory:integration` crea un esquema PostgreSQL aislado, carga estructura
actual y CHECKs preparados, verifica flujo, permisos, rollback y concurrencia y
lo elimina al terminar. No carga datos en el ERP. Desde el 2026-12-18 ejecuta
dos esquemas: políticas vigentes (Recepción, jerarquía, almacenamiento, folios,
reabastecimiento y solicitudes) y escenarios operativos (AVCO, aperturas, conteos,
traslados/incidencias, cuarentena, devoluciones y bajas), éstos también solos con
`test:inventory:core:integration`. Aplicación real de migración y
revisión del navegador se registran por separado en continuidad.
Envío/recepción de tránsito implementados y activados en desarrollo Windows según
continuidad; no asumir activación en otras bases.
Pérdidas/recuperaciones y rechazo/retorno implementados el 2026-12-10 con migraciones
registradas en desarrollo Mac. Cuarentena implementada y activada con aprobación
en desarrollo Mac el 2026-12-11; recorrido manual confirmado por el usuario el
2026-12-12. Devoluciones y correcciones sólo de valoración siguen
pendientes, al igual que valoración avanzada y contabilidad.
Conteos/ajustes físicos y aperturas están activados en desarrollo Mac según continuidad.

## Pendiente: cargas masivas tras madurar Productos e Inventario (2026-12-07)

Acuerdo con el usuario: desarrollar las cargas masivas después de madurar los
módulos de Productos e Inventario, sobre sus flujos básicos y contratos ya
probados. Por ahora sólo se registra la necesidad; no activa transferencias,
permisos ni desarrollo. Valoración avanzada sigue en su fase diferida; no se
convierte en requisito nuevo para comenzar las cargas.

La necesidad de migración inicial comprende dos cargas coordinadas:

- Catálogo de productos: SKU, nombre, tipo, UdM y categoría opcional; resolver o
  cargar primero los catálogos necesarios y definir sus claves de referencia.
- Existencias iniciales mediante aperturas: producto, sucursal, ubicación,
  cantidad, costo/valor de origen, fecha de corte y motivo. Conservar cantidad por
  ubicación y valoración/AVCO por producto/matriz según el contrato vigente.
  Migrar saldos al corte no requiere reconstruir el historial completo anterior.

Si el origen tiene costos distintos por almacén/sucursal, definir cómo conservar
sus cantidades y valores para obtener el promedio ponderado de la matriz.
Recibir también valor total de origen cuando esté disponible: un promedio
mostrado redondeado puede perder precisión. La apertura actual captura costo a
seis decimales e internamente calcula a doce; resolver diferencias de precisión
antes de afirmar una migración fiel, sin cambiar ese contrato por esta nota.

Al diseñar, acordar plantillas y formatos, claves inequívocas (en especial de
ubicaciones), conciliación, límites, lotes, reanudación y duplicados. Preparar y
revisar antes de la confirmación autorizada, completando las aperturas del producto
en su matriz antes de iniciar operaciones ordinarias. Evaluar reutilizar los
servicios de transferencias; hoy Productos y Aperturas no lo tienen habilitado.
Ninguna carga debe escribir directamente Movement/Stock/Valuation ni conceder
lectura de costos/cantidades fuera de las políticas vigentes.

La importación/exportación de operaciones para el trabajo cotidiano se conserva
como necesidad separada en la sección siguiente, también diferida hasta madurar
ambos módulos. Al retomarlas se concretará su alcance con el usuario; no hay
layout definitivo ni decisión de confirmación masiva por este registro.

## Pendiente: layout de importación/exportación de movimientos (2026-12-07)

Solicitado por el usuario: ayudar a implementar exportación e importación de
movimientos de Inventario mediante un layout. Registrar este pendiente no inicia
su desarrollo ni habilita transfer en los modelos actuales.
El usuario acordó posponer también este trabajo hasta madurar Productos e
Inventario; distinguirlo de la carga inicial de catálogo/saldos descrita arriba.

Al retomarlo, precisar qué representa «movimientos» en el archivo: documentos
Operation con sus líneas, consulta de Movement confirmado o ambos con layouts
distintos. Definir formato (p. ej. Excel/CSV), columnas, claves de productos/
ubicaciones/tipos, cabecera y líneas, campos obligatorios y tratamiento de costos
según permisos. Acordar si la importación sólo prepara borradores o incluye una
confirmación explícita por el flujo autorizado; no hay decisión de esa mecánica
por esta nota. Evaluar reutilizar el [contrato de transferencias](../importar-exportar-listas.md)
y sus servicios, sin asumir que basta activar transfer sobre Movement.

Criterios al implementar:

- Layout documentado con plantilla y ejemplos; definir claves y política de
  duplicados/reimportación para evitar duplicar ejecuciones.
- Revisión previa a las escrituras y errores identificables por fila/documento;
  acordar límites y atomicidad del lote sin omitir validaciones del modelo.
- Exportar sólo datos legibles del alcance autorizado; respetar sucursal/matriz,
  campos sin lectura y permisos explícitos de importar/exportar.
- Importar a través de operaciones y acciones autorizadas, conservando UdM,
  disponibilidad, costo explícito, AVCO, revisión, concurrencia y trazabilidad.
  No editar/cargar directamente Movement, Stock o Valuation ni reutilizar el
  archivo para reescribir documentos confirmados.

Sin layout definitivo, código, nuevos permisos, cambios de esquema ni migraciones
por esta anotación. Este trabajo se retomará expresamente con el usuario.
