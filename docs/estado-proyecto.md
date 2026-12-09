# Estado del proyecto

Última actualización: 2026-12-09.

Documento de continuidad entre agentes y máquinas. Leer primero [AGENTS.md](../AGENTS.md)
y [README](../README.md); contrastar este resumen con Git y el código relevante.
Actualizar el estado vigente, evitando acumular una transcripción de sesiones.

## Punto de retoma guardado (2026-12-09, tras el ejercicio de traslado)

- Flujo actual de envío/recepción activado en desarrollo Windows según la consulta
  previa del historial. Ejercicio de apertura de 10 piezas a MXN 25, envío de 10 y
  recepciones de 8 + 2 completado y confirmado por el usuario; evidencia manual,
  sin inspección independiente ni consulta nueva de saldos por este guardado.
- Corrección de columnas de Operaciones implementada: publicación explícita y
  columnas compartidas con la vista. Verificaciones previas: test:inventory 13/13,
  TypeScript y ESLint del alcance; el usuario pudo continuar el ejercicio.
- Nuevo pendiente de pulido: **recibir varias líneas en una sola confirmación y
  generar un documento por llegada**, conservando parciales y remanentes. Hoy la
  recepción es por producto y cada ejecución genera su documento; con muchas
  líneas resulta repetitivo. Propuesta y aceptación en
  [recepción por documento](ideas/operaciones-inventario.md#pendiente-recepción-de-varias-líneas-por-documento-2026-12-09).
  Registrar solamente, sin implementar ni cambiar la prioridad por este guardado.
- Pendiente también la solicitud de abastecimiento iniciada por receptor hacia
  emisor/matriz/CEDIS, con documentos visibles sólo entre las dos sucursales
  participantes. Ninguna tercera debe descubrirlos por compartir matriz.
- Se conservan pérdidas/recuperaciones, rechazo/retorno, cuarentena, devoluciones
  vinculadas y correcciones sólo de valoración. Cargas masivas, valoración avanzada,
  contabilidad y tutoría del framework continúan diferidas.
- Rama `dev/inventory`: corrección de columnas y documentación con cambios locales
  sin confirmar, incluidos los dos archivos nuevos de columnas/prueba. No se
  realizó commit/push/producción. Compartir entre máquinas requiere autorización
  de Git. Al retomar, contrastar este punto con Git y acordar el alcance del pulido.

Verificación de este guardado: lectura de continuidad, contrato y Git;
`git diff --check`. Sólo documentación, sin nuevos cambios de implementación,
migraciones, consultas/escrituras a la BD ni repetición de pruebas funcionales.

## Pendiente registrado: solicitud de traspaso desde receptor (2026-12-09)

El usuario pide dejar pendiente la solicitud de abastecimiento iniciada por la
sucursal receptora hacia otra sucursal emisora/matriz/CEDIS. Ambas participantes
verán el avance y ejecutarán su etapa; las demás sucursales no deben descubrir
solicitudes, traslados ni documentos vinculados, aunque compartan matriz.
Hoy sólo origen inicia el traslado. Flujo y criterios propuestos en
[solicitudes de traspaso](ideas/operaciones-inventario.md#pendiente-solicitudes-de-traspaso-iniciadas-por-el-receptor-2026-12-09).
**Sólo documentado, sin implementación ni cambio de prioridad.** Al retomarlo,
concretar estados, respuesta del emisor y permisos antes de implementar.
Esta actualización sólo modifica documentación; `git diff --check`, sin pruebas
funcionales nuevas, migraciones ni consultas/escrituras a datos del ERP.

## Ejercicio de traslado entre sucursales completado (2026-12-09, Windows)

El usuario solicita un ejercicio operativo guiado. Consulta nueva de sólo lectura
a `_prisma_migrations`: las dos migraciones de tránsito figuran terminadas y sin
rollback en la base local. El agente no las aplicó en esta comprobación; no se
atribuye su ejecución ni se deduce una auditoría completa del esquema. Git estaba
limpio al iniciar este ejercicio, a diferencia del guardado histórico siguiente.

Ejercicio operativo realizado por el usuario y confirmado paso a paso mediante
el chat, sin inspección independiente del agente: preparó tipos locales de clase
Traslado, creó un producto físico y confirmó una apertura de 10 piezas a MXN 25
en origen. Creó y programó el traslado entre sucursales de la misma matriz,
envió las 10 piezas y, desde destino, recibió primero 8 y después las 2 restantes.
Confirmó las comprobaciones indicadas: estado Completado, enviado/recibido 10,
por llegar y pendiente en tránsito cero, 10 piezas en la ubicación de destino y
promedio MXN 25 conservado. El recorrido incluyó los documentos locales de las
recepciones de 8 y 2. Es evidencia manual reportada por el usuario, no consulta
nueva a la BD ni garantía del saldo vigente en otra sesión/máquina.

Este ejercicio cubre el envío completo y la recepción parcial sucesiva con el
usuario que lo realizó; no amplía la evidencia manual a otros perfiles, envío
parcial/backorder, concurrencia o resoluciones excepcionales. Las pruebas aisladas
de implementación conservan su alcance propio más abajo. No se borraron ni
revirtieron los documentos del ejercicio. Siguiente pendiente operativo:
pérdidas/recuperaciones y rechazo/retorno; cuarentena, devoluciones vinculadas y
correcciones sólo de valoración siguen después. Tutoría del framework aún diferida.

Durante la preparación, el usuario mostró un error al abrir Operaciones:
backorderOfId no publicado en la política de lista. Al añadir campos de tránsito,
la derivación automática de los primeros 12 desplazó columnas que la vista seguía
solicitando; TypeScript/build no detectan esa diferencia de metadatos en ejecución.
Corregido con declaración explícita de columnas en el manifest, compartiendo las
columnas visibles con OperationList en operation-columns.ts. Conserva origen/destino
como columnas de consulta, dentro del límite de 12, y el rechazo de campos no
publicados. Sin cambios de esquema ni permisos. Prueba de regresión con el manifest
real y modelCollection; test:inventory 13/13, TypeScript y ESLint del alcance aprobados.
`git diff --check` aprobado. Sin nueva integración de BD ni build para este ajuste
de metadatos. El usuario continuó y confirmó el recorrido de apertura/traslado/
recepciones después de esta corrección; sin nueva inspección visual del agente.

Verificación de cierre de este ejercicio: confirmaciones del usuario, lectura de
continuidad/Git y `git diff --check`. No se repitieron pruebas automatizadas ni
consultas/escrituras a la BD por registrar los resultados. La consulta del
historial de migraciones indicada arriba corresponde al inicio del ejercicio.

## Punto de retoma anterior (2026-12-09, previo a comprobar la activación)

- Envío/recepción entre sucursales implementados y verificados según el apartado
  siguiente; no están activados en la base del ERP.
- Las dos migraciones de tránsito están preparadas, ensayadas y **pendientes de
  aprobación del usuario**. La solicitud de guardar progreso no autoriza aplicarlas.
- Al retomar: obtener aprobación del SQL concreto, aplicar únicamente esas dos
  migraciones en desarrollo Windows y verificar esquema, contratos e interfaz.
  Después continuar pérdidas/recuperaciones y rechazo/retorno; cuarentena,
  devoluciones vinculadas y correcciones de valoración siguen pendientes.
- Conservar los límites actuales: recepción por producto, previsiones receptoras
  por almacén en el coordinador, 50 productos y selectores de hasta 200 opciones.
  Cargas masivas, valoración avanzada, contabilidad y tutoría siguen diferidas.
- Rama local `dev/inventory`, con código, migraciones, artefactos y documentación
  modificados/nuevos sin confirmar. No se realizó commit/push ni producción;
  compartir este avance entre máquinas requiere autorización de Git.

Este guardado sólo actualiza continuidad: lectura de documentación/Git y
`git diff --check`, sin nuevas pruebas funcionales ni consultas/escrituras a la BD.
Las verificaciones de implementación que se detallan abajo corresponden al trabajo
previo del mismo día y no se repitieron por esta solicitud de guardado.

## Traslados entre sucursales: implementados, pendientes de activar (2026-12-09, Windows)

Solicitud vigente: implementar los pendientes operativos. Primer incremento de
tránsito implementado: BranchTransfer/BranchTransferLine, menú Entre sucursales,
programación, envío con parciales/pendientes y recepción parcial por producto.
Documentos locales inmutables enlazados con FK y accesos relacionados que muestran
sólo los documentos de la sucursal activa. El coordinador publica la proyección
de los participantes; no amplía las reglas generales de almacenes, ubicaciones,
operaciones, movimientos ni existencias. Destino no edita planificación de origen.
Cada operador sólo necesita su sucursal asignada. Consulta no escribe ni recibe
costos desde esta proyección.

Tránsito único por emisora, incluidas inactivas, mediante índice SQL parcial.
Creación mediante env al primer envío, con permisos y rollback. Inactivo exige
reactivación explícita. Recibir consume físico y remanente del traslado, conserva
cantidad/valor/AVCO de matriz y registra ambas ubicaciones en el movimiento.
Por salir se incorpora a Stock de origen mientras está Programado. Por llegar
se calcula en servidor **por almacén receptor en las líneas del coordinador**,
sin duplicar demanda/mercancía enviada ni asignar una ubicación arbitraria.
Stock.incoming por ubicación no incluye esas previsiones de almacén; la ubicación
se confirma al recibir. Máximo 50 productos por traslado; recepción actual de
un producto por acción, con parciales sucesivos. Selectores hasta 200 opciones,
rechazo explícito si se supera. Sin recepción masiva ni carga de archivos.
[Uso y límites](../src/modules/inventory/README.md#traslados-entre-sucursales).

Preparadas **sin aplicar al ERP**: `20261209120000_inventory_transit_type` y
`20261209120100_inventory_branch_transfers`. Añaden enums, tablas, columnas,
índices/FK/CHECKs y rellenan nombres de ubicaciones en movimientos existentes.
Sin eliminar tablas, columnas, documentos ni saldos. Prisma y contratos regenerados
mediante herramientas, sin editar hashes. Pendientes aprobación separada del SQL,
activación y revisión de interfaz. No commit/push/producción.

Consulta de sólo lectura a `_prisma_migrations` en Windows: figuran terminadas
operaciones, aperturas y conteos hasta `20261207130100_inventory_counts`. Confirma
su registro local; no equivale a auditar todo el esquema ni a repetir los ejercicios
manuales de Mac.

Verificaciones del 2026-12-09 en Windows:

- TypeScript, ESLint del alcance y `git diff --check` aprobados; `test:inventory`
  12/12 y `test:modules` 98/98. Compilación Next con webpack aprobada fuera del
  sandbox; la primera ejecución se detuvo por EPERM al crear segmentos de Next.
- Integración PostgreSQL completa en esquema aleatorio desechable aprobada:
  regresión de operaciones/aperturas/conteos, permisos, AVCO, pronóstico, historial,
  concurrencia, rollback y lotes de 50. Traslado 10→8+2, compra entre envío y
  recepción, operadores con una sola sucursal, rechazo de sucursal/matriz ajena,
  remanentes independientes compartiendo tránsito, carrera de recepciones, fallo
  tardío de permiso y documentos locales inmutables. Previsión de almacén se
  actualiza también al programar líneas sin otros cambios.
- Comprobación focalizada adicional aprobada: acceso relacionado sólo a documentos
  locales, borradores cancelados invisibles en destino, tránsito inactivo y
  unicidad SQL, costo cero, fracciones exactas y políticas Preguntar/Siempre/Nunca,
  conservando la copia de política en documento y pendiente tras editar el tipo.
  Envío de 50 productos: 4.026 ms en la integral y 6.877 ms en la focalizada con
  compilación concurrente, dentro de 15 s; métricas locales, no garantía general.
- Ensayo de ambas migraciones sobre la estructura predecesora de las tablas
  afectadas y datos ficticios con historial: conserva saldos/pronósticos, valoración,
  operaciones, capturas de conteo y movimientos. Rellena nombres de ubicaciones y
  deja diff Prisma vacío. Esquemas temporales eliminados; no equivale a aplicar
  las migraciones al ERP. Checksums del historial local revisados en sólo lectura:
  únicamente están pendientes las dos migraciones nuevas indicadas arriba.
- `test:orm` y `test:orm:install` **no aprobados**: aun fuera del sandbox fallan
  fixtures por permisos de symlink de Windows; el instalador también tiene un
  fixture que genera imports absolutos `C:` sin URL de archivo y falla con
  ERR_UNSUPPORTED_ESM_URL_SCHEME. No se omitieron pruebas ni se modificó el
  framework para ocultarlo. La generación/instalación aditiva de las fuentes de
  Inventory y el ensayo real de SQL sí terminaron correctamente.

Sin revisión visual nueva de las pantallas de tránsito: falta activar la base con
aprobación. Siguiente paso: obtener aprobación del SQL y después aplicar
exclusivamente las dos migraciones, verificar esquema/contratos y revisar interfaz;
después continuar resoluciones de
tránsito. No confundir la autorización para implementar con la aprobación del SQL.

Posteriores: pérdidas/recuperaciones, rechazo/retorno, cuarentena, devoluciones
vinculadas y correcciones sólo de valoración. Cargas masivas, valoración avanzada,
contabilidad y tutoría siguen diferidas. No considerar completado todo Inventario
por este primer incremento. Simplificación aplicada: coordinador separado del
saldo físico y reutilización de ledger/folios/auditoría. Compartir aplicaciones
de remanentes con resoluciones futuras sigue pendiente; aceptación: permisos
propios por acción, sin doble consumo y carreras verificadas.

## Punto de retoma anterior (2026-12-09, previo a implementar tránsito)

Solicitud del usuario: conservar avance y pendientes para continuar después.

- Completado en desarrollo Mac: Productos básico, operaciones ordinarias/AVCO,
  traslados dentro de la misma sucursal, aperturas y conteos/ajustes físicos.
  Migraciones de aperturas/conteos aplicadas con aprobación. No asumir otra máquina.
- Ejercicios de conteos confirmados por el usuario: faltante, sobrante, diferencia
  cero y rechazo/reinicio de captura desactualizada. Último saldo reportado del
  producto de prueba: 12 unidades, promedio MXN 25; evidencia manual histórica,
  no consulta nueva a la BD ni garantía de saldo vigente al retomar.
- Último avance: diseño técnico de traslados entre sucursales de la misma matriz,
  documentado abajo. **Todavía sin implementación, migraciones ni activación.**
- Próximo trabajo: implementar envío/recepción, tránsito único por emisora,
  parciales, remanentes por traslado y autorización limitada a destino. Probar
  conservación de cantidad/valor/AVCO, pronóstico sin duplicación, permisos,
  concurrencia y rollback en esquema desechable. Presentar SQL concreto antes
  de solicitar aprobación para aplicarlo; no hay SQL de tránsito aprobado.
- Pendientes posteriores del flujo: pérdidas/recuperaciones de tránsito y
  rechazo/retorno según acuerdos; cuarentena, devoluciones vinculadas y
  correcciones sólo de valoración. Valoración avanzada/VNR y contabilidad diferidas.
- Cargas masivas diferidas hasta madurar Productos e Inventario: carga inicial
  de catálogo/existencias/costos y layouts de importación/exportación operativa.
  No habilitar aún transferencias de esos modelos por anticipación.
- Tutoría del framework: retomar después con un módulo personalizado, según
  acuerdo duradero; los ejercicios operativos no sustituyen esa tutoría.

Guardado documental local, sin commit/push, cambios de código ni escrituras a la
BD por esta actualización. Git conserva cambios previos sin confirmar; compartir
entre máquinas requiere autorización de commit/push. Verificación de este guardado:
lectura de continuidad y `git diff --check`; no se repitieron pruebas funcionales.

Revisión de pendientes del 2026-12-06: catálogo básico de Productos cubierto;
el trabajo funcional restante se concentra en los casos operativos de Inventory
enumerados abajo. Corregidas menciones obsoletas de la guía de Product que aún
presentaban las guardas de historial/UdM como futuras, contrastando extensiones
y código de Inventory. Revisión de fuentes y `git diff --check`; sin nuevas
pruebas funcionales ni cambios de código/BD por esta revisión.

## Diseño de envío y recepción entre sucursales (2026-12-08)

Antecedente documental previo a la implementación del 2026-12-09 descrita arriba.

El usuario autorizó cerrar el diseño del siguiente caso tras completar los
ejercicios de conteos. Contrastados manifest, Operation/OperationType, documentos,
Movement y ejecución del ledger con los acuerdos de costeo del 2026-12-03/04.
Existe traslado entre internas de una misma sucursal; no hay todavía tipo transit,
coordinador, recepción vinculada entre sucursales ni proyección autorizada a destino.
Las reglas globales actuales siguen limitando catálogos y saldos a sucursal activa.

Preparado [diseño técnico](ideas/operaciones-inventario.md#diseño-de-traslados-entre-sucursales-2026-12-08):
coordinador y documentos locales vinculados, tránsito único por emisora, envíos y
recepciones parciales, remanentes por traslado, conservación del AVCO, previsiones
sin duplicación, autorización específica a destino, locks y criterios de aceptación.
Conserva pérdida/recuperación y rechazo/retorno acordados, sin asumir que son código.
Arquitectura propuesta para implementar; nombres técnicos finales al declarar modelos.

Este avance es sólo documental: sin cambios de modelos/código, DDL, escrituras al
ERP ni pruebas funcionales nuevas. Verificación: contraste con fuentes y
`git diff --check`. No habilitar el flujo por existir el diseño. No commit/push.
Siguiente paso: implementar envío/recepción y su autorización como primer incremento,
con regresión de operaciones/conteos y pruebas aisladas antes de presentar SQL
concreto para aprobación. Pérdidas/recuperaciones y rechazo/retorno se incorporan
gradualmente; cuarentena y devoluciones posteriores siguen siendo casos separados.

Oportunidad de simplificación: mantener una sola aplicación transaccional de
remanentes compartida por recibir, rechazar, retornar, perder y recuperar, con
ruta explícita y permisos propios por acción. Criterio: no duplicar stock ni
autorizaciones, conservar trazabilidad y probar carreras entre resoluciones.
No se añadió una API genérica de acceso entre sucursales por anticipación.

## Conteos y ajustes físicos: activados en desarrollo (2026-12-07, Mac)

El usuario autorizó continuar con conteos y ajustes. Implementada clase count en
Operation/OperationType/Movement, reutilizando documento/líneas, folio, permisos,
historial y ejecución. Una ubicación interna del almacén por documento, con
contraparte de tipo Ajuste de la sucursal y hasta 50 productos únicos. No se crean
catálogos, grupos ni asignaciones automáticamente. Uso y contrato en
[Inventory](../src/modules/inventory/README.md#conteos-y-ajustes-físicos) y
[operaciones](ideas/operaciones-inventario.md#conteos-físicos-y-sus-ajustes-2026-12-07).

Iniciar conteo (Auxiliar/Administrador) captura físico, revisión y fecha real bajo
lock; pasa Borrador→En conteo. Guardar Borrador no cuenta ni mueve stock. La base
se captura incluso si debe materializar saldo cero, sin movimiento/valoración.
Cantidad contada nullable, cero explícito, fracción UdM y diferencia exacta.
Confirmar conteo sólo para Administrador, con fecha documental/motivo requeridos;
faltantes Interna→Ajuste, sobrantes Ajuste→Interna. Cantidades de ejecución se
derivan en servidor; no hay Programado, reservas, parciales ni backorders.
Sin diferencias confirma evidencia e historial sin movimientos ni cambio de AVCO.

Stock.physicalVersion cambia sólo con el físico. Confirmar compara cantidad y
versión base: entradas/salidas/traslados/ajustes intermedios invalidan el conteo,
incluido volver al mismo saldo. Cambios de pronóstico/costo y otras ubicaciones
no lo invalidan. Se exige Volver a Borrador (con confirmación de pérdida de base/
contados), iniciar de nuevo y repetir el conteo; no recálculo silencioso. Identidad
de productos, UdM, ubicaciones, almacén y matriz también protegida por conteos
activos/confirmados sin movimientos. Confirmados/cancelados inmutables.

Faltantes al AVCO actual, consumiendo el residuo si agotan la matriz. Sobrantes al
promedio actual completo de doce decimales, valor redondeado a doce y promedio
conservado; sólo si la matriz no tiene existencia se exige costo explícito de seis,
cero con motivo. Promedio cero con existencia es válido. No publica cantidades/
valor de otras sucursales. Confirmación de saldos/revisión/movimientos/AVCO atómica
en Serializable, bajo los mismos locks de las operaciones ordinarias. Correcciones
sólo de valor siguen pendientes, sin adelantar deterioro/VNR ni contabilidad.

La vista adapta columnas/acciones/labels según clase, muestra la diferencia
exacta y conserva guard de cambios/locks. La barra de estado ahora sólo muestra
etapas aplicables a la clase (resuelve también Programado visible en Apertura).
Cambiar un borrador ordinario a Conteo, guardado o antes de su primera alta,
conserva productos y limpia sus cantidades
de planificación/ejecución, que se obtendrán del conteo; no deja campos ocultos
inválidos. No se modificaron contratos globales de Fields ni se inició carga masiva.

**Activación aprobada y aplicada en desarrollo Mac (2026-12-07):**

- `20261207130000_inventory_count_types`: añade count a tres enums y counting al estado.
- `20261207130100_inventory_counts`: motivo/inicio en Operation; base/revisión/
  contado en OperationLine; physical_version con default cero en Stock y CHECKs.
  Sin eliminar tablas, columnas, filas ni saldos. Separadas para confirmar enums
  antes de usarlos en CHECKs. Esquema/ledger instalados por el instalador aditivo,
  Prisma Client y artefactos/acciones/formularios regenerados, sin editar hashes.

El usuario autorizó las dos migraciones. `orm:sync -- inventory` mostró y aplicó
únicamente esas dos, sobre desarrollo Mac; 124 migraciones, aplicación satisfactoria.
La comparación posterior y verificación del esquema no detectaron diferencias.
Prisma Client/contratos regenerados y TypeScript aprobado. Servidor dev reiniciado.
Durante la activación el agente no creó/confirmó documentos ni catálogos de ensayo;
el ejercicio manual posterior del usuario se registra abajo.
Sin commit/push ni producción; no asumir aplicación en otras máquinas.

Revisión de interfaz tras activar: Operaciones y Tipos de operación cargan; el
formulario nuevo de tipo ofrece Conteo físico. Se salió sin guardar. La sucursal
revisada aún no tenía tipo de conteo; no se crearon catálogos automáticamente.

Ejercicio manual posterior (2026-12-07, desarrollo Mac), ejecutado y confirmado
por el usuario paso a paso, sin inspección independiente del agente: creó la
ubicación Ajustes de inventario y el tipo Conteos físicos. Para el producto de
prueba de la apertura, inició con base 10, capturó 9 y comprobó diferencia −1.
Confirmó el documento y verificó existencia 9, movimiento de 1 unidad de
Existencias a Ajustes de inventario, costo unitario MXN 25 y valor MXN 25;
el costo promedio permaneció en MXN 25. En el segundo ejercicio inició otro
conteo con base 9, capturó 11 y comprobó diferencia +2, dejando vacío el costo
de entrada. Confirmó y verificó existencia 11, movimiento de 2 unidades de Ajustes
de inventario a Existencias, costo unitario MXN 25, valor MXN 50 y promedio
conservado en MXN 25. Ambos resultados fueron confirmados por el usuario;
no extender esta evidencia a permisos de otros usuarios o concurrencia.
Las pruebas funcionales completas en esquema temporal siguen
descritas abajo. No se borraron ni revirtieron los datos del ejercicio.

Ejercicio sin diferencias (2026-12-08, desarrollo Mac), ejecutado y confirmado
por el usuario, sin inspección independiente del agente: inició con base 11,
capturó 11, comprobó diferencia cero y confirmó. Verificó documento Confirmado,
cero movimientos, existencia 11 y promedio MXN 25 conservado. Esta evidencia
manual cubre sólo ese caso; sin nuevas pruebas automatizadas ni cambios de
código/BD ejecutados por el agente al registrar el resultado. Revisión documental
con `git diff --check`.

Ejercicio de base desactualizada y reinicio (2026-12-08, desarrollo Mac), ejecutado
por el usuario: dejó un conteo iniciado con base 11; confirmó un segundo conteo
del mismo producto/ubicación con contado 12 y diferencia +1. Intentó confirmar
el primero con contado 11 y aportó el mensaje de rechazo: las existencias
cambiaron desde el inicio y no se aplicó el ajuste. Volvió a Borrador e inició
de nuevo; confirmó base 12 y contado vacío. Capturó 12 y confirmó, verificando
documento Confirmado, cero movimientos, existencia 12 y promedio MXN 25.
Evidencia manual reportada por el usuario, sin inspección independiente del agente;
no demuestra concurrencia simultánea ni permisos de otros usuarios. Sin nuevas
pruebas automatizadas o escrituras del agente en la BD al registrar el resultado;
`git diff --check` aprobado. Se conservan los documentos del ejercicio.

**Verificaciones del 2026-12-07:** TypeScript, ESLint del alcance, compilación Next
con webpack, test:inventory 12, test:orm 169, test:orm:install 37, test:modules 98,
test:access 27 y test:form-model 36 aprobados. Integración PostgreSQL real en
esquema aleatorio desechable: regresión de flujos ordinarios/aperturas; permisos,
snapshots y estados falsificados; cero explícito, sobrantes/faltantes/líneas mixtas,
sin diferencias, residuo al agotar, ausencia de promedio vs promedio cero,
recuento explícito, cambio físico de ida/vuelta, forecast y cambios de costo en
otra ubicación, AVCO completo vigente, privacidad/sucursal, rollback tardío,
conteos concurrentes y carrera conteo/recepción, historial sin movimientos y lote
de 50 productos. CHECKs de captura/revisión ejercitados con SQL sólo de fixture.
El esquema temporal se elimina al terminar; no cambia filas del ERP.

Ensayo adicional de las dos migraciones sobre copia del esquema anterior, con
CHECKs existentes y recepción/stock/AVCO/movimiento ficticios: conserva filas y
cantidades/costos, inicializa physical_version a cero y deja diff Prisma vacío.
Esquema temporal eliminado. No equivale a aplicación en la base del ERP.

Simplificación aplicada: compartir lockStock/lockValuations, escritura de movimiento
y guardado de AVCO dentro de Inventory para ordinarias, aperturas y conteos.
La regresión conserva permisos, orden de
locks, revisión, residuo, atomicidad y costo exacto. Upserts con actualización
obtienen directamente el lock y saldo vigente, sin consulta/actualización duplicada.
Se observó un rechazo genérico intermitente en el lote de 50; el diagnóstico
posterior capturó una transacción vencida a los 5.008 ms al guardar el documento
ordinario de 50 líneas con carga concurrente. Confirmar 50 productos midió
4,3–4,4 s antes del ajuste. Inventory.operation declara documentTimeoutMs=15000
para guardados/acciones/kanban mediante [límite por documento](ciclo-modelos.md#límite-transaccional-de-documentos-2026-12-07),
sin ampliar el default global ni modificar permisos/Serializable/rollback. El
fixture conserva errores de Prisma en aserciones fallidas para facilitar diagnóstico.
La ejecución final completa pasó con compilación concurrente: confirmación de
50 productos en 4.564 ms dentro de su límite de 15 s; métricas locales, no una
garantía de tiempo en otras máquinas. Compilación y verificaciones arriba aprobadas.
Oportunidad futura: extraer
una máquina de estados de documento si aparecen más clases y reduce duplicación;
aceptación: no ocultar autorizaciones/efectos y conservar rechazo de estados
falsificados, identidad congelada, auditoría y rollback en pruebas. No se implementó.

**Siguiente paso:** configuración y ejercicios manuales de faltante, sobrante,
sin diferencias y rechazo/reinicio por base desactualizada completados.
Diseño de tránsito preparado en el apartado inicial; sigue pendiente implementarlo.
Retomar los pendientes operativos acordados: tránsito/cuarentena/devoluciones y
correcciones de valoración según las fases acordadas; cargas masivas diferidas.

## Pendiente: cargas masivas después de madurar Productos e Inventario (2026-12-07)

El usuario acepta posponer las cargas masivas hasta haber madurado los módulos de
Productos e Inventario. **Sólo registrado; sin implementación ni activación de
transferencias por esta decisión.** Se precisan dos pendientes relacionados:

- Carga inicial masiva: catálogo de productos y sus referencias, existencias por
  sucursal/ubicación y valoración inicial para obtener el AVCO por producto/matriz.
  Usar aperturas autorizadas para saldos iniciales, conservando fecha de corte y
  trazabilidad. No exige reconstruir el historial completo del sistema anterior.
- Importación/exportación de operaciones por layout: función operativa separada,
  conservando el pendiente solicitado previamente; delimitar documentos/líneas,
  exportación de movimientos y tratamiento de estados al retomarla.

Concretar formatos/columnas, claves inequívocas, permisos, duplicados, reanudación
por lotes y conciliación con el origen. Revisar precisión de los promedios y valor
total de inventario de origen: la captura actual de apertura admite costo unitario
de seis decimales y no debe suponerse suficiente para cualquier migración.
Evaluar reutilizar el importador/exportador existente sin escribir saldos ni
movimientos confirmados directamente. Acuerdo y alcance pendiente en
[cargas masivas](ideas/operaciones-inventario.md#pendiente-cargas-masivas-tras-madurar-productos-e-inventario-2026-12-07).

Siguiente paso actual: continuar madurando los flujos básicos de ambos módulos;
después retomar las cargas masivas y concretar los layouts con el usuario. No
adelantar generadores, permisos, modelos o migraciones para este pendiente ni
condicionarlo a implementar valoración avanzada diferida. La tutoría de módulos
conserva su acuerdo independiente. Verificación de esta actualización:
sólo documentación y `git diff --check`, sin código, migraciones ni escrituras de BD.

## Aperturas de Inventario: implementadas y activadas (2026-12-07, Mac)

Implementación autorizada por el usuario para continuar el inventario básico.
Operation/OperationType/Movement agregan clase opening, sin nuevo modelo de
documentos. Auxiliar prepara/cancela; Administrador confirma desde Borrador por
confirmarApertura, con grupo revalidado en servidor. Destino interno del almacén
y sucursal, sin origen; líneas inline, producto único por documento, cantidad
inicial positiva según UdM y costo explícito. Cero exige motivo. Fecha de corte
documental y motivo de apertura obligatorios al confirmar; ejecución completa
con fecha real del servidor. No programa, reserva, alimenta pronóstico previo ni
crea backorders. Usa folio INV-, servicios, historial, reglas y privacidad existentes.

Confirmación atómica de movimientos, físico/pronóstico y AVCO producto/matriz.
Una apertura confirmada por producto/ubicación. Varias ubicaciones/sucursales se
pueden cargar hasta el primer movimiento ordinario confirmado del producto en su
matriz; después se rechazan nuevas aperturas, incluso con stock agotado. La consulta
global de integridad no publica datos de otras sucursales. Bloqueo de valoración
compartido con operaciones normales, transacción Serializable e índice parcial
único. Cerradas inmutables; correcciones mediante ajustes trazables siguen pendientes.
Contrato en [operaciones](ideas/operaciones-inventario.md#aperturas-iniciales-2026-12-07)
y [uso](../src/modules/inventory/README.md#aperturas-iniciales).

**Activadas con autorización explícita en desarrollo Mac:**

- `20261207120000_inventory_opening_types`: añade opening a tres enums.
- `20261207120100_inventory_openings`: añade opening_reason, permite origen nulo
  en Movement y agrega CHECKs de origen/estado/referencias y unicidad parcial por
  producto/destino. Sin eliminación de tablas, filas o columnas. La separación
  asegura commit de enums antes de usarlos en restricciones/índices de PostgreSQL.

Consulta previa `migrate status` del 2026-12-07: 122 migraciones en el proyecto,
únicamente estas dos pendientes. Tras autorización del usuario se ejecutó
`npm run orm:sync -- inventory --force`: revisó historial y SQL global, aplicó
sólo las dos migraciones anteriores, comprobó tres veces ausencia de diferencias
BD/esquema y regeneró cliente/contratos con TypeScript aprobado. No modifica filas
de negocio ni carga fixtures. No asumir activación en otra máquina/producción.
Consulta posterior `migrate status`: 122 migraciones y base actualizada, sin
pendientes. Es comprobación de historial/esquema, no auditoría adicional de datos.

Esquema/ledger preparados mediante installModels con actualización force y
propuesta revisada, sin editar hashes manualmente; contratos, referencias tipadas
y Prisma Client regenerados. El plan de fuentes posterior está vacío. Activación
confirmada por el flujo de sincronización, con aprobación escrita del usuario y
confirmación interactiva sólo para las dos migraciones. No se cambiaron filas del ERP,
asignaciones, credenciales ni entornos; sin commit/push/producción.

**Verificado el 2026-12-07:** TypeScript completo, ESLint del alcance,
compilación Next con webpack, test:inventory 8, test:orm:install 37,
test:modules, test:access y test:form-model 36 aprobados. Integración real de
Inventario en esquema PostgreSQL aleatorio desechable: apertura preparada por
Auxiliar y confirmada por Administrador sin bypass de superusuario; rechazo de
otros grupos/acciones, campos obligatorios, fracción UdM, costo cero, duplicados,
inmutabilidad, privacidad de costos/historial, aislamiento de sucursal, AVCO por
varias ubicaciones/sucursales e independencia entre matrices, bloqueo tras normal,
rollback tardío y carreras de aperturas y de apertura/recepción. También pasó el
flujo ordinario existente. CHECKs e índice parcial ejercitados con SQL directo
sólo en el esquema de pruebas. Durante la implementación el agente no confirmó
documentos ficticios en el ERP; el ejercicio posterior del usuario se distingue abajo.

Revisión visual posterior con la sesión iniciada por el usuario: catálogo de
tipos permite elegir Apertura y revertir sin guardar; alta ordinaria y lista
cargan sin errores. Se seleccionó una sucursal ya asignada sólo para el contexto
de sesión, sin cambiar permisos/asignaciones. En ese momento no había un tipo de
Apertura configurado en esa sucursal; el agente no creó catálogos ni operaciones.
Para inspeccionar el formulario de Apertura se usó una ruta temporal de desarrollo
con el OperationForm real, sus capacidades autorizadas y screen.defaults de clase
opening; acceso restringido a administrador y ruta retirada al terminar. Los
defaults por URL sólo admiten Many2one, por lo que no se amplió esa API para la
prueba. Se comprobaron botón Confirmar apertura, Fecha de corte/motivo/cantidad
inicial/costo, ocultación de origen/fecha prevista/backorder/ejecución manual,
UdM automática al seleccionar producto y conservación de seis decimales de costo.
Guard de navegación comprobado: Seguir editando conserva el borrador y Revertir
limpia líneas/motivo. Filtro real por clase Apertura devuelve cero sin errores y
se limpió al terminar; consola sin errores. No se guardó ni confirmó el borrador.
Los distintos grupos y la confirmación real siguen comprobados por integración
aislada, no mediante escrituras de prueba o cambios de usuario en el navegador.

**Ejercicio operativo confirmado por el usuario (2026-12-07, desarrollo Mac):**
el usuario solicitó probar el flujo y creó un producto dedicado, un tipo de clase
Apertura y la operación. Confirmó que guardar Borrador no añadió las cantidades;
tras confirmar, estado Confirmado y un movimiento de clase Apertura con 10 piezas,
costo unitario MXN 25 y valor MXN 250. Confirmó físico/pronóstico 10, por llegar/
por salir 0 y AVCO MXN 25. Una segunda apertura del mismo producto/ubicación,
preparada con cantidad/costo distintos, fue rechazada con el mensaje de apertura
existente o movimientos ordinarios en la matriz. Se indicó cancelar ese segundo
borrador y comprobar que los saldos siguieran en 10/MXN 25; el usuario confirmó
el cierre. Evidencia reportada por el usuario en este ejercicio, sin inspección
independiente adicional de registros/estados finales por el agente. No amplía la
verificación manual a los otros grupos ni a todas las reglas de concurrencia.
Los documentos de este ensayo existen en desarrollo; conservar su historial y
no intentar borrarlos ni corregir saldos directamente como limpieza automática.
Fue una prueba operativa, sin iniciar la tutoría de creación de módulos acordada
para después de terminar Inventario y Productos.

Oportunidad menor de presentación: el resumen del filtro de clase usa el código
de Selection. Aceptación: etiquetas de selección legibles sin cambiar valores
persistidos ni reglas de servidor. La etapa Programado que se veía en Apertura
se corrigió al implementar Conteos (barra por clase), sin modificar estados de BD.

Ensayo adicional de las dos migraciones sobre copia del esquema anterior, en otro
esquema aleatorio desechable: conservó una recepción confirmada ficticia, sus
líneas, existencias, AVCO y movimiento; sin diferencias Prisma con el esquema
nuevo después de migrar. Esquemas temporales eliminados al finalizar. No equivale
a aplicación de las migraciones en la base de desarrollo del ERP.

Corrección acotada del framework: orm:sync --plan de módulos runtime ignoraba que
uploads generados opcionales pueden existir y rechazaba el plan como si fuera a
retirarlos. Ahora omite ese inventario, igual que la sincronización runtime real;
no modifica ni retira esos archivos. Regresión con módulo/proyecto temporal sin
BD y suite de generador aprobadas. Oportunidad de simplificación: unificar el
inventario de artefactos de plan/ejecución si aparece otro desajuste; aceptación:
mantener plan sin escrituras, propiedad/hashes y protección de archivos editados.

**Siguiente paso:** conteos/ajustes activados en desarrollo Mac según el apartado inicial;
después continuar los casos de inventario básico restantes:
tránsito, cuarentena y devoluciones según sus reglas acordadas. FieldDecimal sigue
registrado sin autorización de implementación; tutoría posterior aún sin iniciar.
El usuario ya configuró un tipo de Apertura para el ejercicio; otros almacenes
requieren su configuración cuando se necesite, sin creación/asignación automática.

Registro del cierre del ejercicio: sólo documentación y `git diff --check`; sin
cambios de código, SQL ni escrituras adicionales del agente en la BD del ERP.

## Pendiente: formato de presentación de FieldDecimal (2026-12-06)

El usuario solicita registrar esta mejora, sin implementarla todavía. FieldDecimal
expone precision/scale para normalizar entradas, pero no decimales de presentación
independientes; el formato exacto de columnas de lista no habilita esa capacidad
en el input. Agregar configuración en TSX para mostrar importes a dos decimales y
cantidades según UdM (p. ej. tres), conservando escala y valor exacto del modelo,
RHF y BD. Mostrar precisión completa al editar; ningún redondeo visual debe
reescribir el valor ni marcar cambios por foco/blur. Costo unitario/AVCO pueden
requerir más decimales; no imponer dos/tres a todos los Decimal.

Contrato propuesto y criterios en [campos decimales](campos-decimales.md#pendiente-formato-de-fielddecimal-2026-12-06).
Siguiente paso para esta mejora: concretar la API de presentación y después
implementarla con ejemplo RHF/Zod en /sample y verificación de conservación de
precisión. Esta tarea sólo registra el pendiente; sin cambios de código/esquema,
pruebas funcionales ni BD. Verificado mediante `git diff --check` documental.

## Aprendizaje acordado después de Inventario y Productos (2026-12-06)

Al terminar ambos módulos, el usuario quiere ejercicios prácticos guiados para
comprender el recorrido del framework mediante un módulo personalizado: modelos
y relaciones, permisos, vistas, validaciones/hooks, acciones y sincronización.
Acuerdo registrado; ejercicios aún sin iniciar. La implementación actual sigue
delegada al agente. El ejercicio operativo propuesto de recepción parcial
(10 previstas, 6 recibidas y pendiente de 4) fue aceptado como propuesta; el
usuario ya lo está recorriendo y detectó la necesidad de navegar desde las
colecciones de pendientes/movimientos; no ha confirmado sus resultados finales.

Verificación de esta actualización: sólo documentación y `git diff --check`;
sin cambios de código, pruebas funcionales ni base de datos.

## Accesos relacionados en formularios (2026-12-06)

Implementado por solicitud del usuario: dropdown «Accesos relacionados» en la
cabecera general, junto a Guardar/Revertir y disponible en sólo lectura.
`ModelRelatedLinks` contiene declaraciones `ModelRelationLink name/label` en TSX;
reutiliza las colecciones readonly del modelo. Sin definición por botón en
manifest, campos de contador, cambios de esquema, generación ni migraciones.
Guía y ejemplo en [líneas y colecciones](lineas-one2many.md#accesos-relacionados-2026-12-06).

Inventario reemplaza las colecciones visibles backorderIds/movementIds por
Pendientes/Movimientos dentro del dropdown; lineIds sigue editable inline. No
se altera el flujo de stock, AVCO ni confirmación.

Contador cero deshabilitado, uno abre formulario y varios lista filtrada. La ruta
`/erp/<módulo>/<modelo>/<padre>/related/<campo>[/<hijo>]` valida relación publicada,
lectura de padre/destino, entrada directa, políticas de campo y reglas de empresa;
no acepta dominios. Un ID legible ajeno a la relación se rechaza. Cada consulta
mantiene la inversa fija y revalida; el destino reautoriza al abrir. Sin permiso se
omite opción; sin opciones o sin ID guardado se oculta el dropdown. Errores no se
representan como cero y ofrecen reintento. Hasta 16 relaciones por contenedor.

Navegación por guard de cambios pendientes, retorno al origen/lista relacionada,
contadores refrescados al guardar/ejecutar acciones y protección contra respuestas
anteriores. Dropdown con teclado, Escape y cierre exterior; probado a 320 px sin
recorte de opciones. Primer alcance: One2many readonly de destinos declarativos
con ruta convencional no nativa; no amplía permisos, crea hijos ni ejecuta acciones.
La lista relacionada usa presentación ListView estándar; no hereda el dominio de
la lista principal ni carga sus vistas personalizadas de lista/card/kanban.

Verificación local: test:modules 98, test:form-model 36 y test:form-navigation 13,
TypeScript, ESLint de alcance y compilación Next con webpack aprobados. Integración
real PostgreSQL en esquema temporal desechable: contadores cero/uno/varios,
paginación/filtros con inversa fija, rechazo de ID ajeno, revocación de lectura,
NoRead y aislamiento por sucursal, además del flujo completo existente. Navegador:
menú/contadores, apertura de pendiente del mismo modelo y movimiento, lista
relacionada→formulario→lista/origen, altas sin dropdown, flechas/Escape y móvil.
Sin escrituras de registros de negocio del ERP ni confirmaciones de movimientos
por el agente. La prueba de cambios pendientes se cubre por la suite del guard;
no se modificaron documentos reales para probarla visualmente.

Oportunidad de simplificación: unir la autorización de relación y el resumen en
un lector transaccional común si crece su uso. Aceptación: conservar políticas,
entrada explícita a ambos modelos, reglas de empresa, conteos autorizados y el
filtro inverso fijo sin publicar datos adicionales. Hoy reutiliza los servicios
existentes y limita el número de relaciones, sin crear consultas por línea.

## Inventario: primer flujo operativo implementado (2026-12-06)

El usuario delegó completar el inventario básico, sustituyendo los ejercicios
campo por campo; la tutoría del framework se retomará en un módulo personalizado.
Implementados Operation/Operationline, Stock, Valuation y Movement, con formularios,
listas, menús, acciones tipadas, permisos y reglas por sucursal/matriz. Contrato
vigente en [operaciones](ideas/operaciones-inventario.md) y uso en
[Inventory](../src/modules/inventory/README.md).

- Recepción de compra, entrega a cliente y traslado interno de la misma sucursal,
  incluso entre almacenes. Sin reservas ni conversiones UdM. Programar no mueve
  stock; mantiene por llegar/por salir y pronóstico total, que puede ser negativo.
  Confirmar suma líneas repetidas antes de validar stock físico, actualiza saldos,
  AVCO y movimientos y resuelve remanentes en una transacción Serializable.
- Preguntar/Siempre/Nunca aplicados; backorder enlazado nace Programado y hereda
  política/fecha. Volver a Borrador retira pronóstico y limpia ejecución preparada;
  reprogramar usa acción con parámetros. Estados/copias/fecha real/origen de
  backorder protegidos en servidor; confirmados y cancelados inmutables.
- AVCO producto+matriz en MXN, cantidades/costos capturados a seis decimales y
  cálculo interno a doce con BigInt. Salida consume residuo al agotar matriz;
  traslado no cambia promedio ni valor total. Costo cero de compra exige motivo.
- Consulta lee cantidades sin costos, incluso en líneas/historial. Auxiliar y
  Administrador operan, ven costos propios y AVCO de su matriz, sin publicar
  cantidades/valor total de otras sucursales. Alcance global también para admin.
  Extensiones de Inventory protegen identidad de catálogos con historial/planes.
- Framework: contexto de acción autorizado propagado a líneas, mínimos declarativos
  fieldPolicies visibles/bloqueados en Accesos, d.company.parentId revalidado,
  extensiones sólo de métodos sin tabla y formato monetario Decimal exacto.

**Activación local:** migración aditiva aplicada con autorización explícita el
2026-12-06 en desarrollo Mac mediante `npm run orm:sync -- inventory`:
`20261206120000_inventory_operations`: cinco tablas, cuatro enums, índices/FK y
CHECKs de saldo, pronóstico, cantidades, costos y estado/fecha. No elimina datos.
`orm:install -- inventory --update --write`, generación de contratos y Prisma Client
completados. Antes de aplicar, `migrate status` mostró 120 migraciones y sólo ésta
pendiente. `orm:sync` aplicó únicamente la revisada y verificó dos veces ausencia
de diferencias BD/esquema; regeneró cliente/contratos y aprobó TypeScript.
No modificó filas de negocio ni cargó fixtures en el ERP. No asumir activación
en otras máquinas o producción; no se hicieron commit/push. Servidor Next local
reiniciado para cargar el cliente Prisma regenerado.

**Verificado localmente el 2026-12-06:** compilación Next con webpack, TypeScript,
ESLint del alcance, test:inventory 7, test:form-model 36, test:orm:install 36,
test:orm 165, test:modules 97 y test:access 27 aprobados. Integración PostgreSQL
real en esquema aleatorio desechable con CHECKs de la migración: AVCO compartido e
independencia entre matrices, fecha documental DATE, forecast sin doble conteo,
parciales/políticas, protección de estados/revisiones, permisos y aislamiento,
rollback tardío, paso fraccionario/residuo, documento de 50 líneas y dos salidas
concurrentes sin sobreconsumo. No escribe tablas del ERP. Revisión de navegador con sesión local: listas de
Operaciones/Existencias/Movimientos/AVCO sin errores, alta sin guardar, copia del
tipo y selección de producto con UdM automática comprobadas; borrador revertido.
No se confirmaron operaciones de prueba en el ERP ni se repitieron los distintos
roles por navegador (cubiertos por integración real aislada). Scripts
`test:inventory` y `test:inventory:integration` disponibles.

**Pendiente operativo posterior (actualizado 2026-12-07):** tránsito entre sucursales y sus pérdidas/
recuperaciones, cuarentena, devoluciones vinculadas y excepcionales,
correcciones de valoración; conteos activados en desarrollo Mac según
el estado vigente. Pronóstico actual agrega todos los
Programados; consulta hasta fecha/aviso de atrasos pendiente. No habilitar estos
casos mediante orientaciones de ubicaciones ordinarias. Deterioro/VNR,
reversiones/recálculos/grupos y contabilidad siguen diferidos según
[diseño por fases](ideas/costeo-inventario.md). El primer flujo no equivale a toda
la especificación avanzada. Oportunidad: extraer una API interna de documentos
anidados sólo si aparece un segundo caso; aceptación: conservar permisos,
revisión padre, secuencia, auditoría y rollback sin duplicar el pipeline. Hoy el
backorder reutiliza el servicio interno dentro de la misma transacción.

## Framework: fecha de calendario sin hora (2026-12-04)

Caso real: documentDate de inventario, día sin hora aceptado. Implementado
Fields.Date con cadenas YYYY-MM-DD y Prisma DateTime @db.Date; validación de
calendario/años 0001–9999, conversión sólo en repositorios. Integra metadata,
ModelForm/One2many/parámetros, scaffold/eject, generador/binding, dominios, listas
calendar, filtros/rangos, transfer como texto e historial sin cambios de día.
DateTime y tipos históricos date/datetime de listas conservan su comportamiento.
Contrato y demo /sample#calendar-date en [fechas de calendario](campos-fecha.md).

Verificaciones locales: test:orm 163, test:modules 97, test:form-model 36,
test:orm:install 36 y test:list-transfer 17 aprobadas. Después se añadió y pasó
un sexto caso focalizado: ejecución del binding generado con delegado simulado;
los seis casos de date.test.ts pasan, con zonas UTC/México/Kiritimati/Apia.
TypeScript completo y ESLint de archivos de alcance aprobados; diff --check
aprobado excluyendo manifest de Inventory, que conserva whitespace previo del
ejercicio del usuario. No se modificó ese manifest para esta mejora.
Las pruebas no conectaron a una BD: schema @db.Date y adaptadores verificados en
código/generación y delegados simulados, sin DDL ni escrituras en tablas del ERP.
Comprobación histórica sin PostgreSQL; el 2026-12-06 documentDate sí pasó ida/vuelta
DATE en la integración real aislada de Inventory. Revisión visual de la demo pendiente. No se
regeneraron artefactos/hashes existentes ni se adelantó documentDate del ejercicio.
Oportunidad de simplificación del mapeo repetido a columnas y criterio en la guía.

## Inventario: diseño acordado conservado, aplicación según el alcance anterior

Diseño aceptado por el usuario; detalle y referencia funcional en
[costeo de inventario](ideas/costeo-inventario.md). Estas confirmaciones originalmente no añadieron código. El flujo ordinario se
implementó el 2026-12-06 según el estado vigente de arriba; las reglas restantes
de esta sección son diseño, no evidencia de implementación. Catálogos Warehouse/Location/OperationType y Product/Uom/Category
sí existen; sus comprobaciones se distinguen en las secciones correspondientes.
Las decisiones de deterioro y valoración avanzada de esta sección pertenecen
a la fase posterior indicada arriba, no a requisitos nuevos del alcance básico.

- Ámbito: AVCO por producto + matriz, compartido entre sucursales, en MXN;
  cantidades por sucursal/ubicación. Salidas bloqueadas si exceden disponibilidad
  del origen propio. Compartir costo no amplía acceso a otras sucursales.
- Entradas por compra: costo unitario final capturado manualmente por línea hasta
  disponer de Compras. Neto de descuentos, con gastos de adquisición atribuibles
  e impuestos no recuperables, excluyendo recuperables; sin cálculo fiscal ni
  prorrateo automático. Referencia funcional en el diseño (IFRS Foundation,
  módulo 13, párrafo 13.6, material 2018); no afirma cumplimiento normativo local.
- Costo explícito: sin default cero ni negativos; cero para mercancía sin cargo
  con motivo. Pendiente/editable en borrador, obligatorio y bloqueado al confirmar.
  Actualizar AVCO al confirmar la entrada. Correcciones posteriores por ajuste de
  valoración con motivo/historial, conservando la recepción original.
- Aperturas: cantidad y costo inicial explícitos por ubicación interna/sucursal,
  con historial, sin editar saldos directamente. Una confirmada por producto/
  ubicación; completar aperturas antes del primer movimiento normal del producto
  en su matriz. Permite cargar varias ubicaciones antes de operar; correcciones
  posteriores mediante ajustes trazables.
- Permisos: Auxiliar prepara borradores de aperturas/ajustes de valoración y
  Administrador confirma. Ambos confirman recepciones/entregas/traslados habituales
  de la sucursal activa. Reutilizar grupos existentes sin asignaciones automáticas.
- Lectura: Auxiliar y Administrador ven costos de sus operaciones y AVCO de la
  matriz de su sucursal activa. Consulta ve cantidades/operaciones sin costos ni
  valoración. Esto no da acceso a movimientos/saldos de otras sucursales ni a la
  valoración total de la matriz; autorización de servidor, no sólo presentación.
- Precisión: seis decimales de cantidades/costos capturados, doce de AVCO/
  valoración internos y dos en importes mostrados. Mitades alejándose de cero;
  presentación sin cambiar valor interno. Al agotar toda la existencia del
  producto en su matriz, la última salida consume el valor restante. Fields.Decimal
  sigue rechazando entradas con exceso de escala; no se modificó su comportamiento.

- Fechas: valoraciones según orden efectivo de confirmación, con fecha/hora del
  servidor inmutable; fecha de documento aparte como referencia. Sin reordenar ni
  recalcular operaciones anteriores al capturar un documento antiguo. Orden
  consistente por producto + matriz dentro de transacción. No implica cierre
  contable ni carga retroactiva de aperturas. Aceptado por el usuario.

- Devoluciones: ligadas a un movimiento original confirmado, parciales permitidas
  sin superar la cantidad pendiente de devolver; nueva operación conservando
  original e historial. Las de cliente reingresan al costo de la salida original,
  obtenido automáticamente, sin captura manual ni AVCO actual. Al confirmar,
  incorporar cantidad/valor y actualizar AVCO de la matriz, sin reescribir el
  original. Las de proveedor salen al AVCO vigente al confirmar, respetando stock
  de origen y cantidad retornable; reembolso comercial separado. Criterios
  aceptados por el usuario, sin implementación. Referencias funcionales de Odoo
  19 en el diseño, sin adoptar arquitectura ni implementar contabilidad.

- Ajustes físicos: cantidad real contada por producto/ubicación, diferencia
  calculada frente al stock registrado y operación con motivo/historial, sin
  editar saldos directamente. Auxiliar prepara y Administrador confirma. Aceptado
  por el usuario, sin implementación. Faltantes/sobrantes al AVCO vigente de la
  matriz al confirmar; sobrantes sin promedio por falta de existencias en la matriz
  requieren costo explícito del Administrador, sin default cero y con controles
  de costo acordados. Promedio vigente cero es válido y distinto de ausencia.

  Conteo con base/revisión por producto/ubicación; si hubo movimientos de cantidad
  desde su inicio, bloquear el ajuste y exigir conteo actualizado. Revalidar base,
  permisos, diferencia y escritura en transacción. Cambios sólo de costo u otras
  ubicaciones no invalidan el conteo local; valoración al AVCO vigente. Aceptado
  por el usuario, sin implementación.

- Estados: documentos operativos en borrador editables/cancelables según permisos;
  confirmados con producto/cantidades/ubicaciones/costos bloqueados y sin eliminación.
  Correcciones mediante nuevas operaciones vinculadas, con motivo/historial.
  Aceptado por el usuario, sin implementación. No afecta edición de catálogos ni
  decide permisos de notas/actividad.

- Disponibilidad: primera versión sin reservas, disponible igual al stock físico
  del origen. Borradores/cotizaciones futuras no apartan ni descuentan stock;
  para una venta, afecta inventario la entrega confirmada. Revalidar y ejecutar
  en transacción; rechazar cantidad ejecutada superior al stock vigente, sin
  reducirla automáticamente ni permitir negativos. Aceptado por el usuario, sin
  implementación de movimientos ni Ventas. Reservas futuras requieren caso propio.

- Parciales/backorders: sólo lo ejecutado afecta stock/valoración. Preguntar
  ofrece crear pendiente o cancelar resto; Siempre crea backorder; Nunca no crea
  y exige confirmación explícita para cancelar el resto de la operación de
  inventario, sin cancelar pedidos/cotizaciones. Cancelar el diálogo conserva el
  documento sin ejecutar. Decisión previa a escritura y ejecución/pendiente en una
  transacción. Guardar copia de política al crear, conservarla ante cambios del
  catálogo, tomar la del nuevo tipo si cambia en borrador y heredarla a backorders
  desde el original, sin edición manual de la copia. Aceptado por el usuario;
  sin implementación ni nuevos campos/modelos.

- Unidad: bloquear cambios de Product.uomId tras el primer movimiento confirmado
  del producto en cualquier matriz, por ser catálogo compartido. Permitir antes
  del primer movimiento, según permisos; sin reinterpretar cantidades históricas
  ni conversiones implícitas. Uom.quantityStep admite cualquier valor válido antes
  de uso; con historial de cualquier producto/matriz, sólo refinamientos con paso
  anterior múltiplo exacto del nuevo (1→0.1 y 0.25→0.05 sí; 0.001→0.01 y
  0.25→0.1 no). Mantener escala/mínimo y revalidar exactamente en servidor, sin
  reescritura histórica. Aceptado por el usuario, sin cambios de código.

- Matriz: sucursal con movimientos confirmados no puede cambiar ni quitar su
  matriz, incluso con saldo cero. Antes de operar se permite según permisos y
  jerarquía. Preservar ámbito de costo e historial. Aceptado por el usuario,
  sin implementar ni definir traslado entre matrices. La futura integración
  pertenece a Inventario, conservando Company independiente de ese módulo.

- Ubicaciones: con movimientos confirmados, bloquear cambios de type/companyId
  y warehouseId, incluso con saldo cero, para conservar clasificación y ámbito
  histórico. Cambiar mercancía de almacén requiere traslado entre ubicaciones.
  Antes de uso se aplican reglas
  de empresa/almacén vigentes. Nombre/activo conservan administración actual.
  Aceptado por el usuario el 2026-12-03; sin implementar.

- Tipo de producto: sólo Product.type goods genera movimientos/existencias;
  service queda fuera del inventario. Bloquear cambios de type tras el primer
  movimiento confirmado del producto en cualquier matriz; antes permitir según
  permisos. Aceptado por el usuario el 2026-12-03, sin implementar constraints ni
  filtros. Integración futura desde Inventario, sin acoplar Product a sus tablas.

- Almacén: bloquear cambios de Warehouse.companyId si cualquiera de sus
  ubicaciones tiene movimientos confirmados, incluso con saldo cero. Aceptado por
  el usuario el 2026-12-03, sin implementar. No habilita reasignaciones previas ni
  sincronizaciones automáticas; conservar contexto de sucursal y coherencia de
  ubicaciones/tipos de operación.

- Traslados internos de la misma sucursal: restar origen y sumar destino en una
  transacción, respetando disponibilidad y permisos. Mantener cantidad/valor total
  del producto en la matriz y su AVCO, sin recalcularlo. Incluye almacenes distintos
  de esa sucursal. Aceptado por el usuario el 2026-12-03, sin implementar.

- Traslados entre sucursales de la misma matriz: envío y recepción separados,
  con mercancía en tránsito. Al enviar, deja de estar disponible en origen;
  disponible en destino sólo al recibir. Tránsito incluido en inventario de
  la matriz, sin alterar total/valor ni AVCO por el traslado, sin disponibilidad
  para entregas. Cada sucursal confirma su etapa con permisos propios, sin ampliar
  accesos. Aceptado por el usuario el 2026-12-03, sin implementar. Representación
  del tránsito y autorización de referencias requieren diseño; no modifica
  Location ni OperationType.

- Recepciones parciales de traslados: no superar el remanente enviado; lo no
  recibido permanece en tránsito, sin cancelación ni pérdida automáticas por
  backorder. Enviar 10 y recibir 8 deja 2 en tránsito. Revalidar remanente y
  registrar recepción en una transacción. Aceptado por el usuario el 2026-12-03,
  sin implementar.

- Pérdidas reales en tránsito: Auxiliar reporta y Administrador de Inventario
  confirma baja vinculada al traslado, con cantidad/motivo, conservando originales.
  No superar remanente en tránsito; revalidar y registrar en una transacción.
  Permisos del ámbito autorizado, sin acceso implícito entre sucursales. Aceptado
  por el usuario el 2026-12-03, sin implementar; valoración acordada debajo.

- Administración del tránsito: sucursal emisora mantiene responsabilidad operativa
  del remanente hasta su recepción; su Auxiliar reporta pérdidas y su Administrador
  confirma bajas. Destino confirma lo recibido. Sucursal activa/permisos por etapa,
  sólo datos/referencias necesarios del traslado, sin lectura general de otra
  sucursal. Aceptado por el usuario el 2026-12-03, sin implementar. No decide
  responsabilidad legal, seguros ni registro contable.

- Valoración de pérdida en tránsito: AVCO vigente del producto/matriz al confirmar
  la baja, calculado en servidor, sin costo manual ni fijarlo al día del envío.
  Descontar cantidad en tránsito y valor de inventario en una transacción; aplicar
  precisión y consumo del valor restante si agota todo el stock de matriz.
  Aceptado por el usuario el 2026-12-03, sin implementar. Referencia funcional
  oficial contrastada y detallada en costeo-inventario.md; aplicación propia.

- Recuperación tras baja en tránsito: nueva operación vinculada a la baja, sin
  editar originales. Auxiliar de origen prepara y Administrador de origen confirma;
  no superar lo dado de baja aún no recuperado. Reincorporar al tránsito y luego
  recibir por flujo habitual, sin disponibilidad para entregas antes de recepción.
  Revalidar y registrar en una transacción. Aceptado por el usuario el 2026-12-03,
  sin implementar; valoración acordada debajo.

- Valoración de recuperación: costo registrado en la baja original, obtenido en
  servidor sin captura manual. Al confirmar, sumar cantidad/valor y calcular nuevo
  AVCO sobre stock vigente, sin recalcular movimientos anteriores; recepción
  posterior sólo cambia ubicación. Aceptado por el usuario el 2026-12-03, sin
  implementar. Ejemplo: 8 piezas con valor 800 más 2 recuperadas a 80 da 10 piezas,
  valor 960 y AVCO 96. Parciales deben respetar cantidad/valor recuperables y la
  última recuperación consumir valor pendiente sin residuos; aritmética por diseñar.

- Alcance de traslados: primera versión sólo dentro de la misma matriz;
  entre matrices distintas bloqueados por mantener valoraciones independientes.
  Flujo específico posterior ante necesidad real, con valoración, permisos y
  documentos vinculados; no asumir compraventa ni eludir con ajustes manuales.
  Aceptado por el usuario el 2026-12-03, sin implementar.

- Representación de tránsito: Location.type transit, una ubicación por sucursal
  emisora, companyId de esa sucursal y sin warehouseId. Incluida en cantidad/valor
  de matriz, sin disponibilidad para entregas y con remanentes por traslado para
  no consumir mercancía de otro envío. Aceptado por el usuario el 2026-12-03, sin
  implementar. Reutilizar ubicaciones evita un segundo saldo físico paralelo;
  conservar trazabilidad, totales sin duplicación y permisos por etapa.

- Pronóstico de cantidades: actual + por llegar − por salir, por ubicación/sucursal
  autorizada. Remanentes de operaciones autorizadas; excluir borradores y
  cotizaciones. Tránsito identificado dentro de por llegar, sin doble conteo.
  Informativo, sin reservas ni salidas de stock futuro. Aceptado por el usuario
  el 2026-12-03, sin implementar; fechas/horizonte acordados debajo. Distinguir stock
  disponible interno del total propio de matriz que incluye tránsito.

- Estados de recepción/entrega/traslado: Borrador sin stock/pronóstico;
  Programado alimenta remanentes previstos sin reservar ni mover stock/valor;
  Confirmado ejecuta cantidades reales y conserva inmutabilidad; Cancelado no
  aporta pronóstico. Lo ejecutado sale del pendiente, con remanentes según
  backorder sin duplicación. Aceptado por el usuario el 2026-12-03, sin implementar.
  Transiciones y autorización/coordinación entre sucursales pendientes; no extender
  estados a ajustes/aperturas/pérdidas/recuperaciones por anticipación.

- Fecha prevista de recepción/salida: obligatoria al programar, separada de
  documental y confirmación real. Reprogramar pendientes según permisos/historial,
  sin alterar ejecutados. Pronóstico hasta fecha incluye atrasados, identificados
  sin cancelación automática. Previsión de envío/recepción por etapa en traslados
  entre sucursales. Aceptado por el usuario el 2026-12-03, sin implementar; tipo/zona
  de fecha y coherencia entre etapas pendientes.

- Faltante pronosticado: permitir programar sin stock actual suficiente y advertir
  pronóstico negativo, sin bloquear planificación ni generar abastecimiento
  automático. Confirmar ejecución conserva bloqueo por stock físico vigente en
  origen; no autoriza negativos físicos. Aceptado por el usuario el 2026-12-03,
  sin implementar. Ejemplo: 5 actuales − 8 programadas = −3 previsto, con 5 físicas.

- Permisos de planificación: Auxiliar/Administrador programan y reprograman
  operaciones habituales pendientes de su sucursal activa; Consulta sólo lee.
  Cancelación antes de ejecución y sin mercancía enviada vinculada, con historial;
  no cancelar tránsito ni editar ejecutados. Revalidar permisos/revisión/estado
  en servidor. Aceptado por el usuario el 2026-12-03, sin implementar ni ampliar
  accesos/asignaciones. Rechazos/devoluciones pendientes.

- Creación de tránsito: al confirmar primer envío entre sucursales de la emisora,
  dentro de la misma transacción y con servicios/permisos vigentes; reutilizar
  después por companyId/type, sin depender de nombre. Una sola, incluidas inactivas
  y concurrencia; inactiva bloquea y requiere reactivación autorizada, sin duplicar
  ni reactivar automáticamente. No cambia altas de Company/Warehouse. Aceptado por
  el usuario el 2026-12-03, sin implementar; mecanismo de unicidad por diseñar.

- Visibilidad/recepción en destino: sólo traslados dirigidos a su sucursal activa
  desde programación, con datos operativos necesarios. Auxiliar/Administrador
  reciben sólo remanente efectivamente enviado; Consulta sólo lee, con política
  de costos vigente. Sin acceso general a saldos/movimientos/ubicaciones de origen.
  Autorización explícita en servidor y misma matriz, sin relajar reglas globales
  de catálogos. Aceptado por el usuario el 2026-12-03, sin implementar; contrato
  técnico de proyección/escritura vinculada pendiente.

- Corrección de programados: cambiar producto/cantidad/ubicaciones requiere volver
  a Borrador y programar nuevamente, sólo antes de ejecutar esa operación y sin
  mercancía enviada vinculada. Borrador sale del pronóstico y no se publica a
  destino; conservar historial y permisos de Auxiliar/Administrador de propietario.
  Sólo cambiar fecha permite reprogramación directa. Aceptado por el usuario el
  2026-12-03, sin implementar; ejecutados se corrigen por nuevas operaciones.

- Estado/fecha de backorder: de cantidades aún no ejecutadas, nace Programado y
  hereda fecha prevista/política del original. Fecha vencida se marca atrasada sin
  moverla automáticamente; puede reprogramarse según permisos. Sólo nuevo pendiente
  alimenta pronóstico, sin duplicar remanente en original. Cancelar resto retira
  demanda prevista sin tocar ejecutados ni mercancía ya enviada en tránsito.
  Aceptado por el usuario el 2026-12-03, sin implementar.

- Cantidades por línea: prevista positiva al programar; a ejecutar entre cero y
  prevista; remanente = prevista − ejecutada, según política de backorder.
  Confirmar exige al menos una línea positiva, sin documentos totalmente en cero
  ni excesos de planificación sin corregirla antes de ejecutar. Mantener UdM,
  fracción mínima, disponibilidad vigente y límite de enviado pendiente desde
  tránsito. Aceptado por el usuario el 2026-12-03, sin implementar.

- Rechazo antes de recibir un traslado: total/parcial con motivo; mercancía
  permanece en tránsito identificada para retorno vinculado al envío original,
  sin disponibilidad en destino. Disponible en origen sólo al confirmar recepción
  física. No es pérdida ni cancelación del envío; conserva total/valor de matriz
  y AVCO. Aceptado por el usuario el 2026-12-04, sin implementar. Remanentes
  concurrentes, efecto en pronóstico y dañados requieren diseño aparte.

- Permisos de rechazo/retorno: Auxiliar/Administrador de destino confirman rechazo
  con motivo; los de origen confirman recepción física del retorno. Consulta sólo
  lee datos operativos con política de costos vigente. Cada cual con sucursal
  activa/permisos/revisión; rechazo limitado al enviado no recibido ni resuelto,
  retorno al rechazado pendiente. Revalidar remanentes en transacción. Sin acceso
  general ajeno ni confirmar pérdidas como Auxiliar. Aceptado por el usuario el
  2026-12-04, sin implementar.

- Pronóstico del rechazo: quitar cantidad de por llegar a destino e incorporarla
  al por llegar a origen mediante retorno vinculado. Sin disponibilidad hasta
  recepción física en origen, sin salida futura de destino para mercancía nunca
  recibida y sin doble conteo de tránsito. Actualización coherente de remanentes/
  pronóstico e historial en transacción. Aceptado por el usuario el 2026-12-04,
  sin implementar. Fecha/estado acordados debajo; contrato técnico por definir.

- Estado/fecha de retorno por rechazo: nace Programado al confirmar rechazo,
  con fecha prevista propia de regreso capturada como estimación, separada de
  documental/ejecución real. Auxiliar/Administrador de origen reprograma con
  historial; vencido se marca atrasado sin cancelar ni mover fecha automáticamente.
  Por llegar de origen se incluye según esa fecha, sin disponibilidad antes de
  recepción física. Aceptado por el usuario el 2026-12-04, sin implementar.

- Mercancía propia dañada: separar en cuarentena, conservando cantidad física sin
  disponibilidad para entregas normales. Auxiliar reporta/recibe ahí; Administrador
  autoriza liberar, devolver o dar de baja con motivo/historial y permisos de
  sucursal. No genera pérdida ni valor cero automáticos. Aceptado por el usuario
  el 2026-12-04, sin implementar. Refina disponibilidad al stock físico apto para
  entregas; representación acordada debajo, valoración/deterioro aún por definir.

- Representación de cuarentena: Location.type quarantine, almacén requerido y
  companyId coherente con almacén/sucursal. Inventario propio sin entregas normales;
  movimientos controlados por Administrador. Liberar mediante movimiento a ubicación
  interna apta, sin cambiar tipo de ubicación con historial ni eludir permisos por
  traslado normal. Aceptado por el usuario el 2026-12-04, sin implementar;
  creación acordada debajo; compatibilidad de OperationType, acciones y valoración pendientes.

- Creación de cuarentena: una por almacén al primer ingreso autorizado de dañados,
  con servicios/permisos vigentes en su transacción; reutilizar por warehouseId/
  type sin depender de nombre. Inactiva bloquea ingreso y pide reactivación,
  sin duplicar ni reactivar automáticamente. No cambia alta de Warehouse ni crea
  por producto/incidente. Aceptado por el usuario el 2026-12-04, sin implementar;
  mecanismo de unicidad, movimientos concretos y valoración por definir.

- Cantidades/pronóstico de cuarentena: físico total, disponible y cuarentena
  separados; cuarentena no aporta entregable ni por llegar utilizable automáticamente.
  Aceptar 10 piezas, 8 aptas y 2 en cuarentena, son 10 recibidas sin backorder por
  esas 2. Liberar cambia disponibilidad sin duplicar total de matriz. Aceptado por
  el usuario el 2026-12-04, sin implementar. Reposición comercial y eventual
  liberación programada en pronóstico requieren diseño aparte.

- Daño detectado en stock: Auxiliar/Administrador confirma ingreso a cuarentena
  desde interna del mismo almacén con cantidad/motivo/historial. Revalidar stock,
  UdM, permisos y revisión en transacción; crear/reutilizar cuarentena según reglas.
  Reduce disponible sin alterar cantidad/valor total de matriz ni AVCO por el
  traslado. Sin salidas de cuarentena para Auxiliar. Aceptado por el usuario el
  2026-12-04, sin implementar; valoración por deterioro es independiente.

- Liberación parcial: Administrador confirma tras revisión con cantidad/motivo/
  historial, desde cuarentena a interna apta del mismo almacén. Revalidar stock,
  UdM, permisos y revisión en transacción; aumentar disponible y reducir cuarentena
  sin cambiar total, dejando resto bloqueado. Sin liberación por fecha ni reversión
  de valoración por mero movimiento. Aceptado por el usuario el 2026-12-04, sin
  implementar; deterioro/reversión de valor pendientes.

- Devolución de dañados ya recibidos entre sucursales: nueva operación vinculada
  a recepción/envío originales, de cuarentena por tránsito de quien devuelve a
  cuarentena de emisor original de misma matriz. Administrador confirma salida;
  Auxiliar/Administrador receptor recibe sin liberar. Limitar a stock real en
  cuarentena y recibido aún retornable, con motivo/historial y revalidación en
  transacción. Conserva total/valor/AVCO de matriz por el traslado. Aceptado por
  el usuario el 2026-12-04, sin implementar.

- Proveedor desde cuarentena: Auxiliar prepara y Administrador confirma devolución
  directa con recepción original autorizada, cantidad/motivo/historial y límites
  de stock/recibido retornable revalidados en transacción. Sin liberar antes ni
  usar salida normal. AVCO vigente al confirmar y reembolso separado para futuro
  Compras/contabilidad. Aceptado por el usuario el 2026-12-04, sin implementar;
  casos sin original y deterioro pendientes.

- Baja definitiva de cuarentena: Auxiliar prepara y Administrador confirma parcial/
  total con cantidad/motivo/historial, sin superar stock físico. Revalidar stock,
  UdM, permisos y revisión y ejecutar cantidad/valor en transacción, al AVCO
  vigente producto/matriz sin costo manual y con consumo de valor restante acordado.
  Conservar baja/originales. Aceptado por el usuario el 2026-12-04, sin implementar;
  integración con deterioro y corrección/reversión de bajas pendientes.

- Deterioro separado del costo AVCO: Administrador confirma con motivo/revisión
  documentada, sin cambiar cantidades ni habilitar entregas. Valor al costo y
  deterioro de mercancía evaluada separados; neto = costo − deterioro, sin repartir
  daño sobre mercancía sana por recalcular su costo. Ejemplo: 2 piezas a 80,
  costo 160, valor neto realizable 100, deterioro 60; siguen 2 con neto 100.
  Aceptado por el usuario el 2026-12-04, sin implementar. Referencia funcional
  IAS 2 oficial en guía; separación técnica propia sin afirmar cumplimiento fiscal.

- Salida de unidades deterioradas: retirar costo bruto AVCO y saldo de deterioro
  asociado en la misma transacción con historial; neto es su diferencia. Ejemplo:
  bruto 160 y deterioro 60, salida de ambas reduce neto 100. Parciales proporcionales
  a evaluación afectada; última salida consume saldo asociado sin residuos. No
  aplicar retirada a traslados que conservan inventario de matriz. Aceptado por
  el usuario el 2026-12-04, sin implementar. Asignación exacta, límites, cambios de
  AVCO, reingresos y reversión requieren reglas antes de modelar.

- Traslados internos con deterioro: acompaña unidades entre ubicaciones/sucursales
  de misma matriz, incluido tránsito/liberación física. Conservar costo bruto/AVCO
  y deterioro total de matriz; mover asignación proporcional, con evaluación y
  permisos por etapa, sin otro deterioro ni reversión por ubicación. Aceptado por
  el usuario el 2026-12-04, sin implementar; recuperación de valor por revisión aparte.

- Reversión de deterioro: Administrador del ámbito autorizado confirma nueva
  evaluación con motivo/vínculo al ajuste original, sólo para unidades aún en
  inventario. No superar deterioro pendiente ni neto mayor al menor de costo
  vigente/VNR revisado. Mantener cantidades/AVCO/disponibilidad, sin reversión
  por fecha/traslado/liberación. Ejemplo: costo 160, deterioro 60, neto 100;
  VNR revisado 140 revierte 40 y deja deterioro 20. Aceptado por el usuario el
  2026-12-04, sin implementar; asignación técnica pendiente y reglas acordadas debajo.

- Recálculo de deterioro por costo: Administrador autoriza VNR unitario; cambios
  de AVCO recalculan importe de unidades evaluadas aún en stock en la transacción
  que cambió costo, con nuevos ajustes vinculados e historial. Puede aumentar/
  disminuir; nueva estimación exige Administrador. Amplía autorización anterior:
  no aprobación individual de cada importe derivado ni acceso manual a evaluaciones
  ajenas. Aceptado por el usuario el 2026-12-04, sin implementar; mecanismo propio,
  no exigencia atribuida a IAS 2. Precisión y rutina interna pendientes.

- Límites del deterioro: entre cero y costo bruto vigente de unidades, neto entre
  cero y costo. VNR cero/negativo deja stock en cero de valor conservando estimación
  fuente, cantidades y cuarentena. Gastos adicionales aparte, sin obligaciones/
  asientos automáticos. Aceptado por el usuario el 2026-12-04, sin implementar;
  límite funcional propio, con precisión y representación de estimaciones/gastos pendientes.

- Revisiones de estimación: una vigente por conjunto evaluado; nueva revisión de
  Administrador sustituye estimación activa con motivo/historial y registra sólo
  diferencia frente al saldo vigente recalculado en servidor. Sin superposición
  de asignaciones ni exceso de stock/porción evaluable; revalidar permisos/revisión/
  cantidades en transacción. Ejemplo con costo 80 y 2 unidades: VNR 50→40 cambia
  deterioro 60→80, registra incremento 20. Aceptado por el usuario el 2026-12-04,
  sin implementar; identidad/asignación pendientes y revisión parcial acordada debajo.

- Revisión parcial: Administrador revisa sólo unidades aún asignadas a evaluación
  vigente; esa porción adopta nueva estimación y resto conserva anterior, con
  vínculo/historial y diferencia sólo de porción revisada. Ejemplo: de 10 a VNR 40,
  revisar 3 a 60 deja 3 a 60 y 7 a 40. Revalidar cantidades/permisos/revisión en
  transacción, sin duplicar ni liberar automáticamente. Aceptado por el usuario
  el 2026-12-04, sin implementar; identidad técnica pendiente y regla acordada debajo.

- Grupos en movimientos: identificar ingreso/evaluación y cantidad; asignación
  compatible única automática, varias requieren seleccionar grupo/cantidad,
  incluidas porciones sin evaluación. Suma igual a ejecutado sin exceder remanentes;
  revalidar permisos/stock/revisión en transacción. Traslado arrastra asignación,
  salida retira deterioro de grupos elegidos sin cambiar AVCO. Aceptado por el
  usuario el 2026-12-04, sin implementar; identidad/selector/contrato técnico pendiente.

- Corrección de baja errónea de cuarentena: con mercancía aún presente, Auxiliar
  prepara y Administrador confirma recuperación vinculada con motivo/presencia
  comprobada, sin editar baja original. Máximo dado de baja aún no recuperado,
  revalidado en transacción. Reingresa a cuarentena del almacén al costo de baja,
  actualiza AVCO y Administrador revisa VNR actual para deterioro con AVCO resultante.
  Liberación posterior separada. Aceptado por el usuario el 2026-12-04, sin implementar;
  no sustituye recuperación de pérdidas en tránsito.

- Cliente sin entrega original: entrada excepcional a cuarentena preparada por
  Auxiliar y validada/confirmada por Administrador, con cliente/comprobante externo,
  motivo, cantidad/UdM y costo unitario MXN con soporte. Sin default cero/negativos;
  cero con motivo. Actualiza stock/AVCO al confirmar sin liberar ni reembolsar
  automáticamente. Aceptado por el usuario el 2026-12-04, sin implementar;
  soporte, estados y relación con Directorio pendientes; límite e identidad acordados debajo.

- Límite de comprobante externo: Administrador valida saldo retornable inicial
  por comprobante/producto con soporte y devoluciones previas fuera del ERP.
  Sólo confirmadas consumen saldo; borradores no apartan. Control único en misma
  matriz entre sucursales y revalidación en transacción incluso con concurrencia,
  sin publicar datos ajenos. Ejemplo: máximo 10, confirmado 3, saldo 7. Aceptado
  por el usuario el 2026-12-04, sin implementar; identidad acordada debajo y correcciones pendientes.

- Identidad del comprobante externo: registro único por matriz + emisor de
  numeración + tipo/serie/folio + período si reinicia. Cliente/fecha son control;
  saldo único por producto agrupando líneas repetidas, parciales reutilizan
  registro y su identidad queda fija tras primera confirmación. Serie/período
  sin aplicar se omiten; folio transcrito conserva ceros, período del documento
  original y no de devolución. Ejemplo: Factura A-001234 tiene serie A, folio 001234.
  Aceptado por el usuario el 2026-12-04, sin implementar; normalización/clave técnica,
  emisor autorizado y corrección de identidad/límite requieren diseño.

Retomado el 2026-12-04: continuar definiendo reglas, sin implementar movimientos,
saldos ni migraciones. Git, README, reglas y continuidad revisados; manifest de
Inventory sólo registra Warehouse/Location/OperationType y Location todavía no
declara transit. Se mantienen decisiones de cantidades ya aceptadas, sin pedir
nueva aprobación. Identidad de comprobante externo definida y aceptada.

No queda pendiente de aceptación la identidad del comprobante. Su corrección
autorizada tras primer uso sigue sin regla aprobada, conservando movimientos
confirmados; permanece en pendientes. La prioridad posterior acordada es el
flujo operativo básico/documento/líneas, no ampliar controles de comprobantes.
Clave/normalización y autorización de referencias se resolverán al incorporar
esa excepción; sin modelos/DDL por estas definiciones.

Pendientes funcionales/técnicos: corte y concurrencia de aperturas; mecánica de
ajustes de valoración, incluido stock agotado; rangos y momentos de redondeo,
parciales de devoluciones/recuperaciones; tipo/zona de fechas previstas y coherencia
entre etapas; unicidad de tránsito; identidad de documentos/líneas/movimientos,
idempotencia, confirmación y autorización entre sucursales. Implementar después
las reglas acordadas de stock, backorders, pronóstico e integridad de catálogos.
Traslados entre matrices bloqueados en primera versión, no una capacidad pendiente
de habilitar por anticipación. Lista consolidada en el
[diseño de costeo](ideas/costeo-inventario.md#pendientes-de-definición).

Verificación de este cierre (2026-12-03): documentación contrastada con Git y las
fuentes de catálogos revisadas durante la sesión; git diff --check aprobado.
Cambios de este cierre sólo documentales; sin nuevas suites, navegador, consultas
de BD, generación ni SQL aplicado por el agente. Pruebas anteriores mantienen
su fecha/alcance en las secciones siguientes. Sin commit/push; continuidad entre
máquinas todavía requiere compartir estos cambios por Git con autorización.

Verificación de la reanudación (2026-12-04): lectura de fuentes y documentación,
git status y git diff --check; sólo cambios documentales, sin pruebas de ejecución,
consultas de BD, generación, SQL, commit ni push.

## Uom: recorrido básico de fracción mínima confirmado (2026-12-03)

El usuario añadió quantityStep a Uom: Decimal(24,6), requerido, default "1",
min "0.000001" y tracking. Representa el incremento permitido de cantidad,
no sólo un mínimo ni redondeo automático. Modelo revisado sin modificarlo.
TypeScript completo, ESLint del modelo y comprobaciones focalizadas de default,
normalización, valores positivos y rechazo de cero/negativos/exceso de escala/
exponentes/vacíos/números JavaScript aprobados localmente.

`npm run orm:sync -- product --plan` aprobado, sin consultar la base ni escribir:
SQL sólo añade product_uom.quantity_step DECIMAL(24,6) NOT NULL DEFAULT 1.000000.
El usuario confirma después la sincronización en desarrollo Mac. Contrastado:
migración 20261204020424_sync_product con esa única columna (nombre UTC),
esquema/ledger, referencias de formulario/env y Prisma Client con quantityStep.
TypeScript completo aprobado y plan de fuentes posterior vacío. No se consultó
independientemente el historial real de la base; aplicación confirmada por el
usuario, sin asumir otras máquinas ni producción.

El usuario confirma que funcionó la prueba guiada: Kilogramo con fracción mínima
0.001 se guarda y conserva 0.001000 al reabrir. Evidencia comunicada el 2026-12-03,
sin comprobación independiente de navegador/BD por el agente.
El usuario confirma después rechazo de cero y reversión del borrador según la
prueba guiada. Recorrido básico de quantityStep confirmado por el usuario;
sin comprobación independiente adicional ni nuevas suites/consultas del agente.
Las UdM previas reciben 1 por el
default de la migración y requieren configuración explícita si admiten fracciones.
Validación de múltiplos en cantidades pendiente del diseño de movimientos.

Origen manual del costo de entradas por compra aceptado; siguientes definiciones
y límites en la sección Inventario de este documento y el diseño de costeo.

## Decimal exacto del framework (2026-12-03)

Implementado con autorización explícita del usuario para continuar la mejora
antes de la fracción mínima de UdM. `Fields.Decimal({precision,scale})` persiste
como Prisma Decimal / PostgreSQL NUMERIC y publica cadenas canónicas de escala
fija. Límites/defaults como cadenas, validación exacta y rechazo de redondeos,
exponentes y números JavaScript. Hasta 38 dígitos, escala 0..precision.

Conectado a generación SQL/cliente, repositorios declarativos y legacy, espejos
cliente, historial, tipos de formulario/env, listas/filtros/dominios/grupos,
proyecciones de displayName y transferencias. `FieldDecimal` en ModelForm,
scaffold/eject, líneas editables y parámetros de acciones; ejemplo RHF/Zod en
`/sample#field-decimal`. Contratos:
[Decimal](campos-decimales.md) y
[FieldDecimal](../src/components/ui/form/FieldDecimal.md).

Alcance: sin DDL sobre tablas del ERP, cambios a Uom, movimientos, AVCO o reglas
nuevas de negocio. `compute`/`related`/uniqueTogether sobre Decimal no habilitados.
Las listas muestran todos los dígitos, sin formato monetario ni redondeo visual;
el formato exacto de importes se definirá al abordar costeo. XLSX Decimal exige
celdas de texto; CSV requiere importar como texto al abrir en Excel.

Comprobaciones locales del 2026-12-03: 158 pruebas ORM (incluyen 7 casos Decimal),
97 módulos, 36 generación, 17 transferencias y 35 formulario aprobadas. Tras
ajustar serialización, 42 regresiones focalizadas de grupos/transferencias/
extensiones/eject aprobadas. TypeScript completo, ESLint de archivos afectados
y git diff --check aprobados. Build de producción con `next build --webpack`
aprobado (compilación, TypeScript y prerender de rutas). `npm run build` con
Turbopack se detuvo tras permanecer sin avance en compile; no se cambió el
bundler por defecto ni la configuración. No hubo despliegue.
La suite scaffold detectó dos fallos al compilar sus proyectos temporales:
imports access/declare, membership y menu-policy ausentes y aumentos de tipos env
no incluidos; no se usa esa suite como evidencia de compilación global ni se
corrigieron sus fixtures en esta mejora. No se ejecutó una comparación de esa
suite contra HEAD limpio; errores independientes del control Decimal.

Integración `test:decimal:integration` aprobada contra PostgreSQL de desarrollo
en esquema aleatorio eliminado al terminar: NUMERIC(24,6), servicios,
guardado/lectura/actualización exactos, filtros, grupos, historial, rechazos y
rollback; incluye lectura/grupos del adaptador generado. El caso
9007199254740993.123456 conserva todos sus dígitos. No acredita producción ni
otra máquina. Navegador local: rechazo de séptimo decimal, corrección a 0.001,
resultado 0.001000 y costo grande exacto con RHF/Zod; revisión visual a 320px.

Siguiente paso vigente: quantityStep sincronizado y recorrido básico confirmado
por el usuario en la sección Uom. Antes de documentos,
implementar la aritmética con el redondeo acordado y cerrar las reglas operativas pendientes.
Oportunidad de simplificación: compartir formato monetario exacto cuando exista
el primer importe real; aceptación: presentación a dos decimales sin convertir
el valor a number, sin modificar el valor canónico ni su precisión interna.

## OperationType: sincronización confirmada por el usuario (2026-12-02, Mac)

El usuario completa la tutoría del catálogo OperationType en inventory, clave
operationtype. Campos de identidad, almacén/empresa, clase receipt/delivery/
transfer, backorderPolicy ask/always/never (default ask), ubicaciones opcionales,
active, displayName y normalización de code; uniqueTogether warehouseId/code.
Constraints de empresa/almacén y ubicaciones (lectura, misma empresa, distintas,
clase y almacén), con una consulta por ubicación. Manifest con r/cru/crud para
Consulta/Auxiliar/Administrador, regla warehouse-company ampliada conservando
bypassAdmin:false y menú Tipos de operación. Se conservaron las ediciones del
usuario, incluida etiqueta Traslado; no se implementó ejecución de backorders.
[Contrato de Inventario](../src/modules/inventory/README.md).

Comprobaciones vigentes de esta Mac:

- TypeScript completo y ESLint de OperationType/manifest aprobados el 2026-12-02.
- 19 comprobaciones previas del mismo día con env simulado: combinaciones por
  clase, empresas/almacenes, referencias no disponibles, opcionales, origen/
  destino iguales y una lectura por ubicación. Sin probar persistencia/permisos
  reales; no confundirlas con una integración de BD.
- `npm run orm:sync -- inventory --plan` aprobado: propone tabla nueva
  inventory_operationtype, enums de clase/backorder, cinco índices de relaciones,
  índice único warehouse_id/code y cinco FK Restrict. Sin eliminaciones. Prevé
  inversas en Company/User, ledger, formulario, referencias de acciones y env
  generados por el flujo oficial. Sin escrituras ni consultas de BD; no verifica
  historial/drift local. En ese plan no se aplicó SQL ni se generaron artefactos.
- El usuario confirma después ejecutada la sincronización y reinicio indicados.
  Presentes 20261203030721_sync_inventory (SQL aditivo coincide con el plan),
  InventoryOperationtype en esquema, ledger/inversas y referencias de formulario/
  acciones/env. Prisma Client local incluye el modelo. TypeScript completo y
  plan de fuentes posterior vacío aprobados; no se consultó de forma independiente
  _prisma_migrations ni la tabla real por el agente. No asumir otras máquinas.
- git diff --check aprobado. Revisión del agente sin modificar modelo/manifest,
  sólo documentación. Sin navegador, commit/push/pull ni consulta al remoto.
  Git base dev/inventory, HEAD 5537b03, con todos los cambios locales anteriores
  conservados; las fuentes nuevas y documentación aún sin commit.

El usuario confirma creada y reabierta la recepción guiada Recepciones / REC,
sucursal activa, almacén propio, clase receipt, backorder ask y destino interno
de ese almacén, conservando valores (2026-12-02). Origen vacío permitido como
predeterminado opcional. Evidencia comunicada por el usuario; no comprobación
independiente de navegador/BD por el agente. Los perfiles se confirman después,
con el alcance indicado abajo.

El usuario confirma después el rechazo de otro tipo en el mismo almacén con
código ` rec `, probando la unicidad con normalización (2026-12-02).

El usuario confirma también rechazos por origen/destino iguales y por origen
interno en receipt con destino vacío, y Revertir/reapertura conservando valores
originales (2026-12-02). Evidencia comunicada, sin navegador/BD del agente.

El usuario confirma perfiles de Inventario con cuenta no superadministradora:
Consulta sólo r, Auxiliar cru sin eliminar y Administrador crud, usando registro
de prueba (2026-12-02). Evidencia comunicada, sin navegador/BD del agente.

El usuario confirma separación por sucursal: al cambiar de A a B, REC de A no
aparece y su URL no permite consultarlo bajo B; mismo resultado con una cuenta
superadministradora asignada a ambas sucursales (2026-12-02). Evidencia comunicada,
sin comprobación independiente de navegador/BD por el agente.

El usuario confirma admitido otro tipo REC en otro almacén de la misma sucursal
(2026-12-02). Se cierra el recorrido funcional básico guiado de OperationType:
alta/reapertura, unicidad por almacén, dos rechazos de ubicaciones, conservación
del registro, perfiles r/cru/crud e aislamiento por sucursal incluido superusuario.
Evidencia del usuario, sin navegador/BD del agente. Resto de combinaciones por
clase/almacén sólo cuentan con las comprobaciones simuladas indicadas arriba.

El soporte decimal identificado aquí el 2026-12-02 se implementó el 2026-12-03
con autorización del usuario. Estado y comprobaciones vigentes en la sección
Decimal de este documento y [contrato](campos-decimales.md). Uom conserva
name/code/symbol/active, sin fracción mínima; continuar su definición en tutoría.

## Costeo: decisiones acordadas y pendientes (2026-12-02)

El usuario prioriza estas definiciones antes de continuar con la presentación
personalizada de Productos. Odoo sólo como referencia funcional, con modelos,
reglas, transacciones y UI adaptados al framework propio; tutoría paso a paso.

Acordado: valoración futura por producto + matriz, compartida entre sucursales e
independiente de otras matrices, método AVCO y moneda MXN en todas. Catálogo
Product compartido; cantidades por sucursal/ubicación. Company tiene dos niveles
mediante parentId. El companyId operativo conserva sucursal activa y permisos;
compartir costo no concede acceso a otras sucursales.

Cantidades fraccionarias y costo unitario con hasta seis decimales; importes MXN
visibles con dos, conservando precisión interna; fracción mínima configurable
por UdM. Acordado bloquear ejecución de salidas por encima de la disponibilidad
de la ubicación propia de origen, sin suplirla con saldo de otra ubicación/
sucursal. El faltante se gestiona según la política del tipo de operación,
ubicada allí y no en Warehouse.

La selección de backorder está declarada en OperationType; ejecución, generación
del pendiente y cancelación del restante aún por implementar/cerrar en detalle.
También quedan reservas/cálculo de disponibilidad con concurrencia, precisión
interna/redondeo, saldos iniciales, costo de recepción, devoluciones/ajustes,
traslados entre matrices y efecto de mover una sucursal con historial a otra
matriz. No hay documentos, movimientos, reservas, saldos ni valoración ejecutada.
No se añadieron campos de precisión a Uom por estas decisiones.
[Diseño y pendientes](ideas/costeo-inventario.md).

## Categorías: unicidad de nombres implementada (2026-12-01, Mac)

El usuario acepta nombre único entre hermanos y entre raíces, nombres repetidos
bajo padres distintos, comparación sin mayúsculas/espacios exteriores e inclusión
de categorías inactivas. Category.validarNombreUnico valida name/parentId en el
servidor, excluye su propio ID y devuelve error de name sin publicar datos de
otras categorías. Fields.Text ya recorta espacios exteriores y conserva la
escritura. Se escapan los comodines de ILIKE para tratar %, _ y barra inversa
como literales; acentos y espacios interiores permanecen significativos.

La existencia se comprueba globalmente, incluidas categorías ocultas por reglas,
dentro de la misma transacción Serializable del guardado. No se añadió índice
SQL ni uniqueTogether: el contrato actual exige campos obligatorios y no cubre
esta comparación/raíz null. Escrituras deben pasar por los servicios del modelo;
no se garantiza la regla con SQL/Prisma directo ni se limpian duplicados antiguos.
No se auditó ni modificó la base real por esta implementación. Contrato, razón
y límites en [Productos](../src/modules/product/README.md).

Verificación del 2026-12-01 en Mac: integración ampliada
`npm run test:product-search:integration` aprobada en esquema PostgreSQL aleatorio
desechable, retirado al terminar, con usuario no admin. Cubre raíces, hermanos,
padres distintos, inactivas, mayúsculas/espacios exteriores, caracteres literales,
autorrevisión, altas/renombrados/movimientos rechazados conservando revisión,
reglas que ocultan una colisión y concurrencia forzada. En dos altas con ambas
lecturas terminadas antes de escribir, se confirma una sola fila tanto en raíz
como bajo un padre; la otra transacción se aborta por serialización. La suite
conserva comprobaciones de identidad, Uom/categorías inactivas y jerarquía.
TypeScript completo, ESLint de Category/script, plan orm:sync sin SQL y
git diff --check aprobados. Sin repetir build ni navegador. El usuario confirma
después completada la validación funcional solicitada: rechazo de duplicados y
aceptación del mismo nombre bajo otro padre (2026-12-01). Evidencia comunicada,
sin atribuirle las pruebas de concurrencia, reglas o caracteres de la integración.
Sin migraciones aplicadas ni commit/push/pull.
Git base 5537b03 en dev/inventory; se conservan cambios locales de la política
de categorías inactivas y documentación del turno anterior.

Siguiente paso: revisar formulario/tarjetas de Productos, empezando por el
formulario de Product. El manifest conserva las vistas automáticas; aún no hay
layout personalizado. Proponer composición con imagen, nombre/SKU y datos
básicos existentes, sin añadir precios, impuestos ni lógica de inventario.
Si aparecen duplicados previos, acordar su corrección explícita, sin renombrar/
eliminar por iniciativa del agente. Esta confirmación sólo actualiza continuidad
y comprueba git diff --check; sin repetir pruebas, navegador ni consultas de BD.

Oportunidad de simplificación: el conflicto de serialización al COMMIT puede
llegar desde adapter-pg 7.10.1 como DriverAdapterError con cause.kind
TransactionWriteConflict/originalCode 40001. El servicio conserva el rechazo y
mensaje genérico de recargar, pero hoy lo clasifica como server al no recibir
P2034. La integración verifica el aborto real y ausencia de duplicados. Aceptación
para una mejora futura: reconocer ese conflicto como validación sin clasificar
fallos de red/commit desconocido como abortos ni añadir reintentos de acciones.
No se modifica el framework ni su política de reintentos en esta tarea.

## Categorías inactivas: política implementada (2026-12-01, Mac)

El usuario acepta impedir nuevas asignaciones a categorías inactivas, conservar
las relaciones existentes y mantener estados independientes sin cascada.
Product.categoryId y Category.parentId usan candidateDomain active:true y
constraints de servidor que sólo exigen destino activo/disponible al crear o
cambiar la relación. Las relaciones opcionales pueden quitarse. Desactivar o
reactivar no modifica hijos/productos; un hijo activo de padre inactivo sigue
siendo seleccionable. La validación de ciclos y máximo de cuatro niveles se
conserva incluso en ediciones con una relación histórica. Contrato en
[dominios](dominios-modelos.md#filtro-exclusivo-de-candidatos-many2one).

Git al comenzar: dev/inventory, HEAD 5537b03, sólo continuidad local del turno
previo. Implementación en ambos modelos y ampliación de la integración existente,
sin cambios al framework, índices ni política de unicidad de nombres. Sin
commit/push/pull. El plan orm:sync -- product --plan muestra migración vacía;
no aplica SQL ni modifica los datos reales del ERP.

Verificaciones del 2026-12-01 en esta Mac:

- TypeScript completo y ESLint de ambos modelos y del script de integración
  aprobados. 20 pruebas focalizadas de candidateDomain, dominios y context.env
  aprobadas; sin fallos ni omitidas.
- `npm run test:product-search:integration` aprobada en esquema PostgreSQL
  aleatorio desechable con usuario no admin. Cubre candidatos activos en ambos
  selectores, resolución histórica por ID/lote y filtros de colección, edición
  conservando relaciones inactivas, rechazo de altas/cambios manipulados sin
  cambiar revisión/vínculo, vínculos opcionales, estados independientes y
  vigencia de ciclos/profundidad. Conserva las comprobaciones de SKU y Uom.
  Ejecutada fuera del sandbox con aprobación para acceder a PostgreSQL local;
  el esquema se retiró al terminar. Sin modificar filas ni migraciones del ERP.
- `orm:sync -- product --plan` sin cambios físicos y `git diff --check` aprobado.
  Sin nueva comprobación de navegador ni build; los del 2026-11-30 conservan su
  alcance histórico.

El usuario confirma completada la validación funcional de esta política el
2026-12-01. Evidencia comunicada, sin nuevas pruebas ni navegador del agente
por esta confirmación; sólo continuidad y git diff --check. Cambios anteriores
siguen locales sobre HEAD 5537b03, sin commit/push/pull del agente.

La unicidad de nombres por padre se aceptó e implementó posteriormente;
su contrato y verificaciones vigentes figuran en la sección superior.
No se habilita actividad heredada de ancestros ni se crean módulos siguientes.

## Pendientes prioritarios implementados (2026-11-30, Mac; comprobaciones históricas)

Sobre dev/inventory, HEAD 96268b2, se implementa la prioridad acordada de
[búsqueda de identidad](ideas/busqueda-identidad-modelos.md), el filtro de
candidatos Uom y la errata de Category. Cambios locales sin commit/push/pull;
no se consultó el remoto. Esta sección sustituye las indicaciones inferiores
que todavía describen estas capacidades como pendientes; se conservan como
comprobaciones históricas con su alcance original.

Código actual:

- identitySearchFields opt-in del modelo, independiente de displayFields,
  validado contra Text locales públicos persistentes y una sola política de
  búsqueda general/lookup. Product usa sku/name. Nombre → Contiene compila OR
  entre esos componentes; SKU y displayName:false conservan filtros propios.
  Operador único Contiene, texto literal completo insensible a mayúsculas, sin
  consultar el formateador ni concatenar campos. URLs previas sin identity
  conservan su semántica. Lectura obligatoria de todos los componentes; reglas,
  dominios, conteos, paginación y exportación mantienen el predicado autorizado.
- Many2one candidateDomain limita búsquedas/modal/páginas, separado de domain
  y validación al guardar. Product.uomId ofrece sólo activas; ID/lote y filtros
  de colección conservan históricos legibles. La constraint existente sigue
  rechazando asignaciones nuevas inactivas y permite conservar la unidad previa.
  No se aplicó política nueva a Category. Label corregido: Categoría superior.
- Demo ficticia RHF/Zod `/sample#identity-search`, acciones de servidor sin
  persistencia y prueba SQL aislada `test:product-search:integration`. Contratos
  en [nombres](nombres-presentacion.md) y [dominios](dominios-modelos.md).

Comprobaciones de esta Mac el 2026-11-30:

- TypeScript completo y ESLint de todos los TS/TSX cambiados/nuevos aprobados.
- 318 pruebas aprobadas: ORM, módulos, generador/instalador y lista (incluye
  identidad, candidatos, URL, agrupación y transferencias). Sin fallos ni omitidas.
- `npm run test:product-search:integration` aprobada en esquema PostgreSQL
  aleatorio desechable: usuario no admin, reglas, general/lookup/filtro por
  SKU/nombre, etiquetas, ID, páginas/conteos, filtros combinados, consulta de
  exportación y Uom histórica inactiva frente a asignación nueva rechazada.
  El esquema se retira al terminar; no aplica migraciones ni modifica filas ERP.
- Navegador sobre demo ficticia: Nombre sólo ofrece Contiene, -001 deja TAL-001,
  selector encuentra tal-001, unidades ofrecen sólo Pieza y reabrir por ID
  conserva Caja inactiva. No se usó una sesión ERP ni productos reales; la
  semántica SQL se acredita por la integración, no por el proveedor en memoria.
- `orm:sync -- product --plan`: sin cambios físicos. Sin SQL de migración,
  edición manual de hashes/bindings ni activación de transfer Product.
- `npm run build` aprobado (Prisma Client, compilación, TypeScript y 20 páginas).
  El intento dentro del sandbox no avanzó y se interrumpió; la repetición fuera
  del sandbox con aprobación terminó correctamente. Tres avisos de tracing de
  filesystem dinámico en inventory/operation-lock del gestor de módulos, archivos
  ajenos al cambio. Sin despliegue. `git diff --check` aprobado.

Validación funcional confirmada por el usuario el 2026-12-01: búsqueda por SKU
o fragmento y por nombre desde Nombre → Contiene, selector que ofrece Uom
activas y conservación de una Uom histórica inactiva. Evidencia comunicada por
el usuario; no se repitieron navegador, suites ni consultas de BD en esta fecha.
Git contrastado: dev/inventory, HEAD 5537b03 («progreso actual»), árbol limpio al
comenzar; la implementación anterior ya está incorporada en ese commit. No se
consultó el remoto. Esta actualización modifica sólo la continuidad, con
git diff --check; sin commit/push/pull del agente.

Pendientes y orden para retomar:

1. Política de categorías inactivas resuelta en la sección del 2026-12-01.
   Unicidad de nombres por padre implementada después; ver sección vigente superior.
2. Revisar formulario/tarjetas de Productos según necesidades reales. Probar
   selección por SKU desde relaciones cuando exista el primer consumidor real;
   no crear cotizaciones/facturas sólo para probar el selector.

Pendientes posteriores, sin implementar por anticipación: movimientos,
existencias/cantidades, precisión/conversiones, variantes, precios/impuestos y
limpieza segura de assets remotos. Perfil sigue con tx.user.update directo,
pendiente separado sin adaptar en esta tarea. Los tres avisos de tracing del
build quedan registrados para revisar el empaquetado del gestor de módulos.

Cierre de continuidad solicitado el 2026-11-30: Git sigue en dev/inventory,
HEAD 96268b2, con la implementación y documentación locales sin commit.
Al compartir mediante Git, incluir también los archivos nuevos de identidad,
candidateDomain, integración y demo; no basta con los archivos ya rastreados.
Este guardado sólo actualiza este documento y comprueba git diff --check;
no repite suites, navegador ni consultas de BD, ni ejecuta commit/push/pull.

Oportunidad de simplificación: mantener identitySearchFields como única política
explícita y no añadir listas de búsqueda propias en cada vista/selector. Aceptación:
nuevos consumidores reutilizan el lookup autorizado y su etiqueta canónica sin
replicar SKU/name ni lógica de autorización en React.

## Puesta al día en Mac (2026-11-30, revisión previa histórica)

Revisión de AGENTS, README, continuidad reciente, plan de búsqueda de identidad,
Git y fuentes en `dev/inventory`, HEAD `96268b2` («progreso actual y pendientes
definidos»). Árbol limpio al comenzar y alineado con la referencia local
origin/dev/inventory; no se consultó el remoto. Este commit ya incorpora Category,
Product, cambios de Uom, contratos y cuatro migraciones de product que el cierre
Windows inferior describía sin commit; esa indicación queda histórica.

Contrastados modelos/manifest de product, esquema gestionado, contratos env,
registro de módulos y ruta actual de filtros/consulta. Uom tiene símbolo opcional
y display nombre (símbolo); Category limita cuatro niveles y publica la ruta;
Product es compartido, con SKU único normalizado, goods/service, imagen opcional,
UdM requerida y categoría opcional, y conserva Uom histórica inactiva mientras
rechaza asignaciones nuevas. Permisos/menús están declarados. Categiría sigue en
la etiqueta de parentId. El Prisma Client local publica los tres modelos de
product; no acredita migraciones ni funcionamiento del servidor/BD en esta Mac.
Perfil continúa con tx.user.update directo; no ejecuta el hook de Directorio.

Primera prioridad conservada: implementar el
[plan de búsqueda de identidad](ideas/busqueda-identidad-modelos.md), empezando
por un diseño mínimo opt-in. Product ya muestra [SKU] Nombre y marca ambos campos
searchable; el filtro de Nombre sigue compilando sólo sobre name. No confundir
esa declaración con la capacidad propuesta, todavía ausente. No adelantar
formulario/tarjetas, cotizaciones, facturas, movimientos ni conversiones.

Alcance de esta puesta al día: lectura de Git, documentación, fuentes y artefactos
locales; sólo se modifica esta continuidad, verificada con git diff --check.
Sin pruebas de código, navegador, consultas a BD, generación, SQL ni commit/push/
pull. Las pruebas y confirmaciones de Windows mantienen su fecha y alcance;
antes de usar o migrar esta base, comprobar su historial local.

## Primera prioridad al retomar: búsqueda de identidad (2026-11-30, Windows)

El usuario pide guardar progreso y registrar como primera prioridad el
[plan de búsqueda por componentes de displayName](ideas/busqueda-identidad-modelos.md).
Implementación pendiente: contrato explícito opt-in, filtro Contiene de la columna
de identidad sobre SKU O nombre, y verificación de buscador general/selector.
No iniciar antes mejoras de formulario/tarjetas ni cotizaciones/facturación.
El plan separa capacidad vigente, cambios propuestos, límites y aceptación.

Git al guardar: rama dev/inventory, HEAD c4084c0. Cambios locales de esta sesión
en fuentes, documentación, esquema/ledger y artefactos; nuevos modelos Category/
Product, contratos y cuatro migraciones sync_product (detalladas abajo). No hay
commit/push/pull por esta petición. Compartirlos juntos cuando el usuario lo
autorice; configuración privada, procesos y estado de BD no viajan mediante Git.
No se consultó el remoto ni la BD en este cierre. No asumir activación en Mac
ni producción a partir de las confirmaciones de desarrollo Windows.

Verificación del cierre sobre las fuentes finales de product: TypeScript
completo y ESLint de Uom/Category/Product/manifest aprobados. Revisión documental
con git diff --check aprobada. No se repitieron build, suites de integración,
navegador ni historial/drift de BD. Se conservaron todas las ediciones del usuario;
este guardado sólo actualiza documentación y no implementa el plan prioritario.

## Base de Productos validada (2026-11-30, Windows)

El usuario confirma el cierre funcional de Product: perfiles r/cru/crud con
cuenta no superadministradora, carga de imagen por Auxiliar/Administrador y
catálogo compartido al cambiar empresa, conservando unidades/categorías/imágenes.
Sumado a las confirmaciones inferiores, queda validado por el usuario el primer
catálogo Product con SKU normalizado/único global, goods/service, imagen opcional,
UdM obligatoria, categoría opcional, historial y protección de unidades utilizadas.
Evidencia comunicada; no comprobación independiente de navegador del agente.

Uom y Category también cuentan con comprobaciones funcionales comunicadas. Las
últimas comprobaciones técnicas del agente y las migraciones se detallan abajo;
no se ejecutaron nuevas suites ni consultas de BD por esta confirmación.

Estado final contrastado: Product declara displayFields sku/name y displayName
tipado [SKU] Nombre; searchable:true en ambos campos. No requiere SQL por estas
opciones locales. El usuario detecta que Nombre contiene -001 no encuentra la
etiqueta: el filtro aún consulta sólo name. La propuesta inicial de ampliar
searchable ya está en fuentes, pero no corrige el filtro por columna. Resolver
esa diferencia es ahora la primera prioridad, según el plan superior. No hay
implementación nueva del framework todavía ni prueba completa de búsqueda por
SKU en selector. Formulario/tarjetas quedan después; no iniciar movimientos,
precios/impuestos, conversiones ni variantes por adelantado.

Pendientes conocidos: filtro de candidatos Uom que oculte inactivas conservando
vínculos históricos (servidor ya rechaza nuevas asignaciones), decisión de política
para categorías inactivas/unicidad por padre, errata Categiría en label de Category
si sigue en fuentes, precisión/conversiones al introducir cantidades y limpieza
segura de assets remotos. No confundir esta base validada con ERP completo.

## Product: sincronización y recorrido de implementación (2026-11-30, Windows)

Criterio transversal acordado el 2026-11-30: orientar los próximos desarrollos a
un ERP básico adaptable a distintos tipos de empresa y sugerir proactivamente
los detalles necesarios, incluidos los pequeños. Regla duradera en
[AGENTS.md](../AGENTS.md#continuidad-entre-agentes-y-máquinas). Mantener tutoría
paso a paso; la ampliación del análisis no autoriza implementar todo por adelantado.

Category revisada antes de sincronizar: parentId opcional a ProductCategory,
childIds readonly y constraint que recorre ancestros con env.ProductCategory.read,
detecta ID propio/repetidos y rechaza ancestros no disponibles sin exponer datos.
Tipos env generados presentes. Anotación explícita del resultado de read resuelve
TS7022 en el bucle. Queda errata visual Categiría → Categoría en parentId.
TypeScript completo y `orm:sync -- product --plan` aprobados en esta Windows:
propone sólo product_category, índices parent_id/create_by y FK Restrict a sí
misma/User; conserva Uom. Sin consulta de BD, SQL aplicado ni pruebas funcionales
de la jerarquía. Siguiente paso: corregir etiqueta y ejecutar sincronización
completa, revisando destino/historial/SQL antes de confirmar.

El usuario confirma después completada la sincronización de Category. Presentes
ProductCategory en esquema gestionado (parentId opcional, inversa e índices y FK
Restrict), contrato de formulario y migración `20261130155352_sync_product`.
Aplicación en BD por confirmación del usuario, sin consulta independiente.
El usuario confirma las pruebas guiadas de raíz y tres niveles, rechazo al
intentar asignar un descendiente como padre, conservación de la raíz al descartar
el cambio y consulta de subcategorías. Evidencia comunicada, sin navegador del
agente. Siguiente paso: probar Restrict al borrar una categoría con hijos y los
perfiles r/cru/crud de Category con no admin. El usuario confirma posteriormente
estas comprobaciones: borrado con hijos rechazado conservando registros y
perfiles Consulta/Auxiliar/Administrador según r/cru/crud, incluido borrado de
categoría de prueba sin hijos. Evidencia comunicada, sin navegador del agente.
Siguiente tema solicitado: diseñar displayName de categorías jerárquicas; hoy
sigue devolviendo sólo name. Contrato actual admite rutas hasta tres saltos,
no recorrido recursivo de ancestros en el método síncrono. La etiqueta Categiría sigue
en las fuentes revisadas; pendiente visual menor, no corregida por el agente.

Decisión posterior de presentación: el usuario acepta tres saltos padre como
límite de gestión del catálogo (cuatro niveles contando la raíz). Mostrar ruta
completa raíz / ... / categoría mediante las dependencias de displayName,
sin ampliar el framework a profundidad arbitraria. Validación de profundidad
incorporada por el usuario y revisada según el detalle inferior. Después de sus
pruebas funcionales, declarar el display de hasta tres ancestros y regenerar sus
bindings. El display todavía usa sólo name. La sugerencia
de unicidad por padre y políticas de inactivos no implica una decisión aprobada.

Guía siguiente entregada para sustituir validarJerarquia: contar ancestros
(máximo tres), mantener detección de ciclos y, en edición, comprobar por
findFirst de Prisma la existencia de un descendiente a distancia 4 - profundidad
propuesta. Filtro parent.is anidado construido con ProductCategoryWhereInput,
dentro de context.tx y sin devolver datos. La comprobación de integridad incluye
hijos ocultos/inactivos, sin depender del filtrado de env.search. Mantener env
para leer ancestros autorizados. Código incorporado por el usuario y contrastado
con fuentes; TypeScript completo aprobado el 2026-11-30. Corregido el narrowing
de categoria nullable con throw directo. Sin SQL ni cambios físicos.
El usuario confirma las cuatro pruebas guiadas: cuarto nivel permitido, quinto
rechazado, traslado de rama que excedería el máximo rechazado y movimiento válido
aceptado. Evidencia comunicada, sin comprobación de navegador del agente. Siguiente
ejercicio: declarar displayFields de name y tres ancestros y displayName que
concatene desde la raíz con separador /; luego revisar fuentes y generar/enlazar
las nuevas proyecciones, sin SQL. Revisión posterior: displayFields y displayName
ya incorporados en Category; la captura aportada por el usuario muestra la ruta
de cuatro niveles y confirma su presentación. No se comprobó de forma
independiente la generación/enlace ni el navegador. Se sugirió ocultar la columna
redundante de categoría superior en lista conservándola en formulario; usuario
responde listo, pero no se observa vista personalizada de Category en fuentes.
No atribuir ese ajuste a un cambio de código comprobado. Siguiente ejercicio:
`npm run create:model -- product Product`; revisar la clase antes de definir SKU
único global, nombre, unidad obligatoria, categoría opcional y activo. El modelo
Product todavía no existe en las fuentes revisadas; sin scaffold ni SQL por el agente.

El usuario pide revisar Uom antes de seguir con Product. Nueva revisión de fuentes:
name/code/symbol obligatorios, código único normalizado, tracking sólo name/active,
display sólo name. Se pausa el siguiente ejercicio de Product para discutir
auditoría de código/símbolo, etiqueta de presentación, obligatoriedad del símbolo,
política de inactivos y referencias Restrict futuras. Precisión/redondeo y
conversiones requieren contrato de cantidades; no implementados ni autorizados
por esta revisión. No confundir sugerencias con decisiones de negocio aprobadas.

El usuario elige comenzar por la presentación de Uom: nombre (símbolo), con
fallback sólo nombre si no hay símbolo. Siguiente ejercicio: declarar displayFields
name/symbol y actualizar displayName; luego revisar y comprobar el resultado.
No implica hacer opcional symbol (sigue requerido) ni activar las demás sugerencias.

Cambio incorporado por el usuario: displayFields name/symbol y displayName tipado
con DisplayRecord<Uom, "name" | "symbol">; formato nombre (símbolo) y fallback
nombre. TypeScript completo aprobado el 2026-11-30 sobre las fuentes revisadas.
Dependencias locales escalares, sin rutas nuevas ni cambios de esquema. Pendiente
confirmación visual en lista y encabezado al reabrir; después sigue la propuesta
de tracking en code/symbol. Sin navegador, consultas a BD ni generación en esta revisión.

El usuario solicita continuar con la auditoría de Uom. Siguiente ejercicio:
completar tracking:true en symbol, revisar y probar una edición guardada
en el historial. Fuentes consultadas: code ya tiene tracking:true; symbol aún no.
No requiere SQL; no reconstruye cambios pasados. La respuesta de continuar
no se registra como confirmación visual independiente del display.

El usuario confirma completado el ejercicio de tracking y las pruebas guiadas
de edición guardada de código/símbolo con anterior/nuevo en historial y cambio
descartado sin nueva entrada. Evidencia comunicada, sin navegador del agente.
Siguiente decisión pendiente: mantener symbol requerido o permitir omitirlo en
unidades comerciales sin símbolo establecido. No cambiar nulabilidad sin esa
decisión y revisión del plan SQL; políticas de inactivos/referencias siguen pendientes.

El usuario aprueba símbolo opcional; ya retiró required:true de symbol en las
fuentes revisadas. TypeScript y `orm:sync -- product --plan --force` aprobados:
único SQL propuesto `ALTER TABLE product_uom ALTER COLUMN symbol DROP NOT NULL`;
actualiza además tipos env. Sin consulta de BD ni SQL aplicado por el agente.
Siguiente paso del usuario: `npm run orm:sync -- product --force`, revisar
destino/historial/SQL y confirmar; luego guardar/reabrir unidad sin símbolo y
comprobar display sólo nombre, conservando los símbolos existentes.

El usuario confirma completada esa sincronización y prueba guiada. Contrastados
symbol String? en esquema gestionado, symbol:string|null en env y migración
`20261130164509_sync_product_force`. Aplicación en BD y guardado/reapertura sin
símbolo con display sólo nombre y conservación de símbolos previos: evidencia
comunicada, sin navegador ni consulta independiente del agente.
Siguientes temas: política de nuevas asignaciones de Uom inactivas conservando
referencias existentes y Restrict al borrar unidades utilizadas, a incorporar
en la relación de Product cuando exista. No usar active:true como dominio sin
resolver edición de referencias antiguas; no implementar cascadas. La propuesta
no se considera probada ni aplicada. Se retoma scaffold de Product como siguiente
ejercicio del usuario; precisión/conversiones conservan su alcance posterior.

Product ya creado por el usuario y registrado como product.product; clase
revisada con name/active/displayName del scaffold. Aún sin permisos ni menú.
Siguiente ejercicio: añadir sku requerido/único global (propuesta maxLength 40),
uomId requerido a ProductUom y categoryId opcional a ProductCategory, ambos
Restrict y tracking. Después normalización, tipo de producto/servicio y política
de inactivos que preserve referencias existentes, antes de sincronizar.
No hay implementación de movimientos, cantidades ni conversión por este paso.

Fuentes posteriores de Product revisadas: sku requerido/único global de 40,
uomId requerido (label elegido por el usuario: UdM), categoryId opcional,
tracking y Restrict en ambas relaciones. Siguiente ejercicio: normalize de name
con trim y sku con trim/mayúsculas, preservando valores no string para validación.
Luego definir tipo y políticas de referencias antes de sincronizar. No cambiar
la etiqueta UdM ni imponer unicidad al nombre; sin generación ni SQL en esta revisión.

Normalize de Product ya incorporado y contrastado: trim de name y trim/mayúsculas
de sku. El usuario acepta añadir ahora una imagen principal opcional antes de
la primera sincronización. Siguiente ejercicio: image = Fields.Image con label
Imagen, folder lite-erp/product y tracking:true, siguiendo la infraestructura
existente; sin galería. Luego retomar tipo de producto/servicio y referencias
inactivas. No se ha comprobado configuración privada ni subida en esta máquina.

Imagen de Product incorporada por el usuario y revisada conforme al ejercicio.
Siguiente propuesta guiada: type Selection requerido, goods/Producto físico
(default) y service/Servicio, con tracking. Describe naturaleza, no existencia
de stock; el control de inventario se decidirá aparte al desarrollar movimientos.
Servicios conservan UdM obligatoria (hora, visita, unidad). Pendiente incorporar
y revisar este campo; permisos/menú y validación de referencias inactivas siguen
antes de la primera sincronización. Sin generación ni SQL por esta lectura.

Tipo incorporado y revisado: goods/Producto (label elegido por el usuario),
service/Servicio, requerido, default goods y tracking. Siguiente ejercicio:
constraint uomId que permita conservar el mismo ID de previous al editar y
exija unidad legible/activa al crear o cambiar, mediante env.ProductUom.read.
Sin domain active:true para no invalidar vínculos conservados. Esta etapa cubre
la validación de servidor; filtrado de candidatos en selector aún por resolver.
No sincronizar hasta revisar validación, permisos y menú.

validarUnidad ya incorporada por el usuario y contrastada con fuentes;
TypeScript completo aprobado el 2026-11-30. Pruebas de persistencia pendientes.
Revisión del contrato de dominios: active:true se valida también al guardar y
bloquearía unidades históricas; OR con d.draft(uomId) deja el dominio sin candidatos
si está vacío. No proponer ese atajo. La validación de servidor ya cubre la regla;
el selector sigue pudiendo ofrecer inactivas, rechazadas al guardar una nueva
asignación. Mejora propuesta pendiente: separar filtro de candidatos de la regla
de validez del vínculo conservado, con pruebas de apertura/edición/creación y
sin debilitar permisos. No está implementada ni se amplía el framework aquí.
Siguiente ejercicio: incluir product en concesiones crud/cru/r y menú Productos
fuera de Configuración; después revisar el plan de primera sincronización.

Manifest actualizado por el usuario y revisado: permisos de los tres perfiles
incluyen product y menú Productos fuera de Configuración. `orm:sync -- product
--plan` aprobado sobre fuentes finales: propone sólo enum goods/service, tabla
product_product, índice único sku, índices de relaciones/auditoría y FK Restrict
a Uom/Category/User; image opcional, uomId requerido, categoryId opcional. Conserva
Uom/Category. Prepara referencias form/actions/env. Plan sin consultas de BD,
escrituras ni SQL aplicado; enlace se verifica en sincronización completa.
Siguiente paso del usuario: `npm run orm:sync -- product`, revisar destino,
historial y SQL antes de confirmar (sin --force). Luego probar alta/reapertura,
SKU normalizado/duplicado, bienes/servicios, opcionales, unidades inactivas
nuevas frente a referencias conservadas, Restrict y permisos. Imagen/subida
requiere su propia comprobación funcional; no se verificó configuración privada.

El usuario confirma completada la sincronización de Product. Contrastados
ProductProduct en esquema gestionado, inversas de Uom/Category, referencias
generadas form/actions y migración `20261130165556_sync_product`. Aplicación en
BD registrada por confirmación del usuario, sin consulta independiente del
historial. Siguiente ejercicio funcional: guardar/reabrir producto físico con
SKU normalizado, rechazar duplicado por espacios/minúsculas, validar UdM
obligatoria y crear servicio sin categoría/imagen. Después probar unidades
inactivas conservadas/nuevas, Restrict, imagen, permisos y catálogo compartido.
Estas pruebas aún no se consideran ejecutadas. Sin SQL ni navegador por el agente.

El usuario confirma completadas las cuatro pruebas guiadas de Product:
guardado/reapertura con SKU normalizado, duplicado rechazado, UdM requerida y
servicio sin categoría/imagen aceptado. La captura aportada muestra la lista de
producto físico con SKU en mayúsculas, UdM con símbolo, categoría jerárquica y
miniatura; no acredita por sí sola transporte de subida ni persistencia de
imagen al reabrir. Evidencia funcional comunicada/captura, sin navegador del
agente. Siguiente ejercicio: desactivar UdM referenciada, editar otro dato del
producto conservándola, rechazar nuevas asignaciones de esa UdM y comprobar
Restrict al intentar borrarla. Luego imagen, perfiles y catálogo compartido.

El usuario confirma las cuatro pruebas de UdM: desactivación, edición del
producto conservando su unidad histórica, rechazo al crear otro producto con
esa unidad inactiva y borrado de unidad referenciada bloqueado conservando ambos
registros. Evidencia comunicada, sin navegador del agente. Pendientes: comprobar
imagen al guardar/reabrir y al descartar cambios, perfiles r/cru/crud de Product
y catálogo compartido entre empresas. Selector aún ofrece inactivas según la
limitación documentada; no confundir rechazo de servidor con filtrado de candidatos.

El usuario confirma las pruebas guiadas de imagen: guardar/reabrir conserva
imagen, sustitución descartada conserva la anterior, quitar/guardar/reabrir deja
sin imagen e historial registra sólo cambios guardados. Evidencia comunicada,
sin navegador del agente; no demuestra borrado de assets remotos (no implementado).
Siguiente paso: verificar r/cru/crud de Product con no superadmin y catálogo
compartido de productos al cambiar empresa. No asumir que los perfiles ya
probados de Uom/Category acreditan Product ni subida con esos perfiles.
Ampliar el límite en una personalización futura requiere adaptar validación y display
juntos, incluido el soporte del framework si supera tres saltos.

El usuario confirma completada la sincronización de product. Contrastados los
archivos locales: esquema gestionado ProductUom con name/code/symbol obligatorios,
code único global y sin empresa; entrada product en ledger, inversa de auditoría
en User, referencias generadas de acciones/formularios y migración
`20261130153205_sync_product`. La aplicación en BD se registra por confirmación
del usuario, sin consulta independiente del historial ni pruebas de navegador.
Las menciones inferiores a sincronización pendiente son anteriores a este cierre.

El usuario confirma después las comprobaciones propuestas de interfaz: guardar y
reabrir Uom, código normalizado a ML, símbolo mL conservado, rechazo de código
duplicado y visibilidad al cambiar empresa. Evidencia comunicada, sin navegador
del agente. Posteriormente confirma los tres perfiles con cuenta no
superadministradora: Consulta sólo lectura, Auxiliar crear/leer/editar sin
eliminar y Administrador CRUD. Evidencia funcional comunicada por el usuario,
sin comprobación independiente del agente.

Uom queda cerrado para este ejercicio. El usuario creó Category con el scaffold;
fuentes revisadas: name requerido de 120, active true y displayName por nombre,
registrado como product.category. Sin empresa, jerarquía ni código. Todavía no
incluido inicialmente en permisos ni menú; el usuario añadió después category a
las tres concesiones crud/cru/r y Categorías en Configuración, contrastado con
el manifest. Antes de sincronizar, el usuario acordó incorporar subcategorías
en el mismo modelo: parentId opcional y childIds readonly, varios niveles,
catálogo compartido, Restrict al borrar y activo independiente sin cascada.
Relaciones y constraint ya revisadas según la comprobación superior; el dominio
que excluye el propio ID no sustituye esa constraint. Product sigue sin crear.

## Puesta al día en Windows (2026-11-30)

Revisión de instrucciones, README, continuidad, historial y fuentes en
`dev/inventory`, HEAD `c4084c0` (progreso actual de inventario y productos).
Árbol limpio al comenzar y alineado con la referencia local origin/dev/inventory;
no se consultó el remoto. Ese commit incorpora los cambios que el cierre Mac
inferior describía sin guardar en Git; esa descripción queda histórica.

Contrastados registro de módulos, manifests/modelos de Inventario y Productos,
esquema gestionado de Inventario, ledger y extensión UserDirectory/servicio de
Perfil. Inventario conserva la regla por empresa activa también para admin y
el hook transaccional que crea Existencias al dar de alta un almacén, incluso
inactivo. Productos contiene únicamente Uom compartida, con normalización de
código y permisos declarados; siguen ausentes esquema, instalación y artefactos
generados de product. No hay Category, Product, movimientos ni existencias.
Perfil sigue escribiendo directamente, sin ejecutar el hook de UserDirectory.

Siguiente paso vigente: revisar el plan de sincronización de product y el destino
e historial de la BD local antes de proponer/aplicar SQL; después comprobar Uom
y perfiles no admin. Mantener el orden Uom → Category → Product y la tutoría paso
a paso, sin crear modelos siguientes por anticipación. El estado real de las
migraciones en esta Windows no se ha consultado; las pruebas/confirmaciones Mac
inferiores conservan su alcance histórico.

Alcance: lectura de Git y archivos, y esta actualización documental. Sin pruebas
de código, navegador, consultas a BD, generación, migraciones ni commit/push/pull.

## Punto de continuación: sincronizar Uom de Productos (2026-11-29, Mac)

Guardado solicitado por el usuario. Rama `dev/inventory`, HEAD `b4c8663`
(«progreso actual»), sin divergencia indicada con la referencia local
origin/dev/inventory; no se consultó el remoto. Árbol con cambios locales y
archivos sin seguimiento de Inventario, framework, migraciones y nuevo módulo
product. No se ejecutaron commit/push/pull. Al compartir, incluir fuentes,
documentación, esquema/ledger, artefactos generados y migraciones juntos;
las dependencias, configuración privada y procesos no se comparten mediante Git.

El usuario creó el módulo con ID **product** (nombre Productos), en lugar del ID
producto propuesto en la guía; usar el ID existente sin renombrarlo. Registrado
en src/modules/index.ts. ProductUom declara name requerido de 120, code requerido
y único global de 10, symbol requerido de 10 y active true. Normalize limpia
espacios y convierte sólo code a mayúsculas, preservando el símbolo (mL).
Sin empresa, dependencias de Company, dominios ni conversiones, conforme al
catálogo compartido acordado. El manifest ya declara admin/auxiliar/read con
crud/cru/r sobre uom y menú Configuración → Unidades de medida. No volver a
tratarlos como pendientes. No se asignaron usuarios automáticamente.

Verificaciones de las fuentes finales: TypeScript, ESLint de modelo/manifest y orm:sync -- product --plan
aprobados. Comprobación en memoria de normalización, vacíos obligatorios y
declaración unique del código; el plan propone tabla product_uom, índice único
code y auditoría/FK User. Sin SQL ni consultas de BD, instalación o artefactos
escritos por esta revisión. No hay prueba de duplicados persistidos todavía.
Sin `orm-product.prisma`, entrada product en ledger, contratos generados de product
ni migración sync_product en el árbol observado: **sincronización de product
pendiente**, sin acreditar su aplicación en BD ni consultar la BD al guardar.

Pendientes, en orden:

1. Ejecutar `npm run orm:sync -- product --plan` y después
   `npm run orm:sync -- product`; revisar destino e historial/SQL antes de aprobar.
   No necesita --force para este modelo nuevo. No aplicar migraciones ni asumir
   su estado en otras máquinas como efecto de ponerse en contexto.
2. Reiniciar dev si estaba abierto. En Productos → Configuración → Unidades de
   medida, comprobar guardado y reapertura; nombre/código/símbolo obligatorios;
   código con espacios/minúsculas normaliza y el duplicado se rechaza; mL conserva
   su escritura. Cambiar empresa debe conservar el catálogo compartido.
3. Comprobar permisos r/cru/crud con no admin y asignaciones explícitas por módulo.
   Conservar el pendiente de prueba de esos perfiles en Location; las demás
   comprobaciones funcionales de Inventario ya confirmadas están debajo.
4. Después de cerrar Uom, seguir con Category y Product: SKU único global, nombre,
   unidad obligatoria, categoría opcional y activo. No crear esos modelos ni
   conversiones/variantes/lotes/series por anticipación. Movimientos y existencias
   siguen sin implementación; su saldo futuro se separará por empresa/ubicación.

Otros pendientes conservan su alcance anterior: Perfil aún no ejecuta el pipeline
de User/Directorio; comprobaciones de Crear contacto/avatar siguen en su sección.
Entornos/producción, módulos distribuibles y demás propuestas no se activan por
este cierre. Code de Location/transit son opciones de diseño, no bloqueos para
continuar Uom. El menú `Alamacenes` de Inventario conserva su typo; corregir su
etiqueta manteniendo identidad estable al abordar navegación, sin hacerlo aquí.

Alcance de este guardado: lectura de Git/fuentes y actualización documental;
verificaciones de fuentes anteriores y finales se distinguen de SQL aplicado,
pruebas temporales y confirmaciones del usuario. Sin navegador, nueva conexión a
BD, aplicación de SQL, generación ni cambios de negocio en este cierre.
Chequeo de whitespace documental aprobado. El chequeo global detecta un espacio
final previo al cierre en src/modules/index.ts:26 (registro generado al crear
product); pendiente de limpieza cuando se edite ese registro, sin alterar módulos.

## Inventario: revisión de Location (2026-11-29, Mac)

El usuario creó Location y pidió validar su definición, sin delegar cambios del
modelo. Registrado como inventory.location en el manifest: name requerido de 120,
type requerido default internal (internal/supplier/customer/adjustment), warehouseId
opcional, companyId requerido y active true; displayName usa name. Sin code ni
normalización. @constraint(type, warehouseId) validateType exige almacén sólo
para internal y lanza ModelValidationError con fieldErrors.warehouseId. El usuario
añadió validateWarehouseCompany con env.InventoryWarehouse.read(id, [companyId]):
rechaza almacén no disponible o de otra empresa, y retorna sin consultar si no
hay almacén. El usuario confirma completada la sincronización: InventoryLocation
ya está en el esquema gestionado, con empresa obligatoria, almacén opcional y sus
inversas. Presentes los contratos de formularios/acciones/env generados y
`20261130031337_sync_inventory` (tabla, enum, índices y FK; sin retiros). No se
consultó de nuevo la BD en esta revisión; la aplicación conserva el alcance de la
confirmación del usuario.

Comprobaciones previas a instalar Location: TypeScript, ESLint del modelo y
`orm:sync -- inventory --plan` aprobados. Ese plan
propone tabla inventory_location, enum, índices y FK Restrict a Warehouse/Company/
User; no consulta BD ni escribe. Comprobación en memoria del contrato real:
internal sin almacén rechaza con error del campo; supplier/customer/adjustment sin
almacén aceptan; empresa null se rechaza. warehouseId declara ahora
d.eq(companyId, d.company.id), sin excluir inactivos por decisión posterior del
usuario; companyId conserva d.eq(id, d.company.id), con required. La selección y
validación de ambos mantienen empresa activa, incluidas virtuales sin almacén.
TypeScript aprobado sobre la nueva constraint; comprobación en memoria del
contrato con env simulado: misma empresa acepta, almacén no disponible/empresa
distinta rechazan con fieldErrors.warehouseId, virtual sin almacén no consulta.
Esa revisión inicial no probó persistencia de Location; la integración del hook
descrita más abajo sí ejercita su creación/edición en un esquema temporal.

La obligatoriedad condicional de warehouseId, empresa requerida y comprobación
explícita de almacén/empresa ya están declaradas. Almacenes inactivos admitidos:
se puede configurar/editar sus ubicaciones sin desactivar controles de empresa,
permisos o constraints. El estado de Warehouse y Location es independiente.
Permisos y regla global del manifest ya incluyen [warehouse, location] para los
tres perfiles, conservando bypassAdmin:false. Menú Ubicaciones → location añadido.
No marcar estos ajustes como pendientes. Añadir code/unicidad/normalización si se conserva esa identidad
propuesta; transit sólo si se necesita.

Verificación final de fuentes: TypeScript, ESLint de Location/manifest y
orm:sync -- inventory --plan aprobados; el plan físico ya es vacío. No consulta
historial/drift de BD ni sustituye pruebas de navegador.

El usuario confirma creadas desde el formulario una ubicación interna con almacén
y una virtual Proveedor sin almacén, ambas con empresa activa (2026-11-29).
También confirma el rechazo al intentar guardar una interna sin almacén, con el
error asociado al campo. No se registran nombres ni IDs de los datos usados.
Confirma después el cambio A→B, la exclusión de ubicaciones de A y el rechazo al
abrir su URL desde B, con apertura normal al volver a A. Evidencia funcional
comunicada, sin nueva comprobación del agente en navegador.
Evidencia comunicada por el usuario; no se consultaron registros ni se verificó navegador
desde el agente. No acredita todavía todos los casos de validación/aislamiento.

Creación automática de ubicación implementada por el usuario en Warehouse.afterSave:
sólo context.operation=create, mediante env.InventoryLocation.create con warehouseId
guardado, misma empresa y active true. Nombre Existencias · código del almacén,
conservando el límite de 120 sin recortar el nombre completo del almacén.
Decisión posterior explícita: también crear la ubicación al dar de alta Warehouse
inactivo. Para permitirlo se retiró active:true del dominio warehouseId de Location;
se mantiene el filtro por empresa y la constraint. El hook no omite altas inactivas
ni replica/cascada el estado: la ubicación nace activa como ya declaró el usuario.
Editar el almacén no crea otra ubicación ni sincroniza nombre/estado del hijo.

Verificación del hook y alta inactiva (2026-11-29, Mac): TypeScript, ESLint de los
dos modelos/script y orm:sync -- inventory --plan aprobados, sin diff físico.
test:inventory-company:integration ampliada y aprobada en esquema PostgreSQL
temporal: almacenes activos/inactivos crean exactamente una ubicación con identidad,
empresa y tipo correctos, edición sin duplicados, ubicación editable con almacén
inactivo y estado independiente. Rechazar create de Location mediante override
del usuario ficticio revierte Warehouse y actividad. Aislamiento y revocación
también aprobados, con no admin y superusuario; el esquema se eliminó al terminar.
El caso de borrado mixto usa un almacén fixture sin ubicaciones para que Restrict
no enmascare la comprobación de alcance. Sin datos del ERP, SQL de aplicación,
commit/push/pull ni navegador nuevos por esta corrección.

El usuario confirma en interfaz alta de almacén inactivo con su ubicación creada
y edición posterior sin duplicados (2026-11-29). Evidencia comunicada; se conserva
separada de la integración temporal del agente.

Siguiente desarrollo acordado: módulo producto con catálogo compartido entre
empresas; existencias futuras separadas por empresa/ubicación. Orden básico:
producto.uom (código único, nombre, símbolo, activo), categoría si se necesita y
Producto (SKU único global, nombre, unidad obligatoria, categoría opcional, activo).
Sin conversiones de unidades, variantes, lotes ni series por anticipación.
El usuario comenzó por Uom con el ID product; estado vigente en la sección
Productos superior. No se ejecutó scaffold ni SQL desde el agente;
el usuario realiza el ejercicio. No añadir companyId ni dominio por empresa al
catálogo compartido. Símbolo conserva mayúsculas/minúsculas; normalizar código y
espacios antes de la unicidad. No crear los modelos siguientes antes de cerrar Uom.

Conservan su pendiente los perfiles r/cru/crud de Location. Los tipos representan
usos previstos para movimientos futuros, no un motor de existencias implementado.
Hoy sólo internal exige almacén; supplier/customer/adjustment permiten omitirlo.
Sin autorización para crear movimientos o existencias por esta guía.
No crear movimientos,
existencias ni jerarquías de ubicaciones por anticipación.

## Inventario: Warehouse y acceso por empresa activa (2026-11-29, Mac)

Rama `dev/inventory`, HEAD `b4c8663` («progreso actual»), alineada con la referencia
local origin/dev/inventory, sin consultar el remoto. Hay cambios locales previos
en Warehouse y manifest, más las vistas y la migración sin seguimiento
`20261129023413_sync_inventory`; se conservan, incluido el historial ya aplicado.
El cierre Company ya está
en Git desde `0b374a2`; las indicaciones inferiores de compartir cambios sin commit
son históricas para ese cierre.

Avance contrastado con código:
- Inventario registrado junto a Ubicaciones, Directorio y Company; depende de
  Company. Warehouse se detalla aquí; Location fue añadido después y su revisión
  vigente está en la sección superior. El usuario ya declaró grupos admin/auxiliar/read
  y concesiones crud/cru/r sobre warehouse; contrastado con el manifest. El usuario
  confirma completada la prueba de los tres perfiles con no admin (2026-11-29);
  evidencia funcional comunicada, sin navegador ni asignaciones desde el agente.
  Los cambios locales declaran
  la pantalla default `warehouses`,
  menú y vistas personalizadas WarehouseForm/WarehouseList. El formulario usa
  ModelForm, un grupo y ModelExtensions. Tras la decisión de separar almacenes y
  ubicaciones, el usuario retiró type del modelo, formulario y WarehouseList.
- Almacén declara nombre y código requeridos (120/6 caracteres), empresa limitada
  a sucursales y activo true. DisplayName usa name. Cambios posteriores del usuario:
  companyId required, uniqueTogether [[companyId, code]] y normalize para trim de
  nombre/código y código en mayúsculas. Fallback de code en normalize ya corregido:
  conserva values.code si no es string.
  `orm:sync -- inventory --plan --force` comprobado: propone sólo company_id
  SET NOT NULL e índice único company_id+code. El plan no consulta BD ni escribe.
  El usuario confirma después completada la sincronización; fuentes contrastadas:
  esquema con companyId requerido y @@unique([companyId, code]), contratos
  actualizados y migración `20261130011032_sync_inventory_force` presente.
  No se repitió consulta de BD en esta revisión; la aplicación conserva el alcance
  de la confirmación del usuario.
  companyId ya es obligatorio en el esquema instalado, sin asignación automática
  desde el contexto. La pantalla conserva su filtro de colección por empresa.
- A elección expresa del usuario, acceso sólo a la **empresa activa**, no a todas
  las sucursales asignadas. Implementada regla global inventory.warehouse-company,
  domain: d => d.eq("companyId", d.company.id), todas las operaciones y
  bypassAdmin:false (también superusuario). companyId permite sólo esa sucursal
  mediante d.all(d.neq("parentId", null), d.eq("id", d.company.id)). Se exige
  selección resuelta en servidor; no se asigna empresa automáticamente al crear.
- El motor de rules admite el builder junto al actor/tx anterior, devolviendo
  expresión o array. Resuelve d.company.id mediante actorCompany dentro de la
  transacción, revalidando asignación y estado; sin empresa produce error también
  bajo OR/NOT. Sin draft/record, sin caché entre decisiones. bypassAdmin:false es
  opt-in sólo para reglas globales; el bypass normal de otros modelos y los
  estados explícitos de activación de reglas conservan su comportamiento.
  Las comprobaciones de resultado final y referencias del servicio rechazan y
  revierten escrituras fuera de alcance. No requiere SQL ni cambios de usuarios.
  Contrato en [Contexto de empresa](contexto-empresa.md#regla-por-empresa-activa-warehouse-2026-11-29).
- El commit inicial contiene la tabla inventory_warehouse y sus FK/índices en
  `20261128160446_sync_inventory`, pero todavía no persistía type. La posterior
  `20261129023413_sync_inventory` añadió el enum y type default sales; ambas se
  comprobaron aplicadas en desarrollo Mac. Preflight del 2026-11-29: cero almacenes,
  cero valores type y sin drift contra el esquema instalado anterior.
- Preparada `20261130005540_remove_inventory_warehouse_type`: DROP COLUMN type y
  DROP TYPE inventory_warehouse_type, dentro de una transacción con lock_timeout,
  bloqueo de tabla y guarda que aborta si aparecen almacenes antes de aplicarla.
  El nombre usa fecha UTC; la revisión se realizó el 29 de noviembre local.
  Antes de aplicar, migrate status mostró sólo ésta pendiente y el diff
  BD→esquema contenía exactamente esos dos retiros. **Aplicada con aprobación en
  desarrollo Mac el 2026-11-29** mediante db:deploy. Verificación posterior:
  111 migraciones al día y diff BD→esquema vacío. No había registros afectados.
  No asumir aplicación en Windows ni en otras bases.
- Añadido al instalador el camino explícito --update --remove-field Modelo.campo,
  separado de orm:sync: valida retirada de un único escalar sin índices/relaciones
  y enum sin uso, sin otros cambios de fuentes o SQL. Conserva integridad, locks,
  revisión de fuentes concurrentes y restauración. El esquema de Inventario y su
  propiedad se actualizaron mediante ese instalador, sin editar hashes. Prisma
  Client regenerado; los contratos tipados ya coincidían sin type. orm:sync --plan
  vuelve a pasar (sólo fuentes; la aplicación local se acredita por las consultas
  anteriores). Contrato en
  [Instalar modelos](instalar-modelos.md#retirada-revisada-de-un-campo-escalar-2026-11-29).
- El Prisma Client local ya publica CompanyCoreUser e InventoryWarehouse;
  esto sustituye el hallazgo de cliente antiguo de la puesta al día anterior,
  sin acreditar conexión, migraciones ni funcionamiento del servidor.
- El reloj ya incluye día/mes abreviado, conforme al cierre Windows inferior.
  Directorio conserva los pendientes funcionales anteriores y adaptar Perfil
  al pipeline de core.user continúa pospuesto.

Siguiente paso: reiniciar dev si estaba abierto y comprobar en navegador dos
sucursales: cambio de contexto, apertura por URL de un almacén ajeno, creación y
edición con empresa activa; la regla se aplica también al superusuario. La prueba
anterior de perfiles ya está confirmada por el usuario; no repetirla como pendiente
de declaración/asignación. El alcance por empresa ya está implementado y verificado
en integración temporal, sin comprobación autenticada nueva del agente.
El usuario decidió que el tipo
corresponde a ubicaciones (`inventory.location`); su definición inicial ya existe
y tiene la revisión superior, aún sin instalación ni cierre de reglas.
No ampliar el sincronizador por anticipación.
El texto del menú está escrito `Alamacenes`; revisar al continuar la presentación,
sin cambiar su identidad estable inadvertidamente.

Verificación: test:orm:install 36/36 (incluye rechazo normal/force, retirada acotada,
propiedad, SQL ajeno y revisión concurrente), TypeScript, ESLint focalizado y
git diff --check aprobados. Integración PostgreSQL en un esquema aleatorio propio:
la guarda de tabla no vacía revierte sin perder fila/type; vacía, retira campo/enum
y conserva tabla y demás campos. Esquema temporal eliminado al terminar. Las
consultas reales sólo publicaron conteos e historial, sin datos personales.
Sin navegador, build, commit/push/pull ni comprobación de otras máquinas.

Verificación del acceso por empresa (2026-11-29, Mac): test:access 26/26,
test:modules 96/96, test:orm 146/146, TypeScript, ESLint focalizado y diff --check
aprobados. La prueba de páginas de Grupos tenía catálogo obsoleto (sales/purchase
y cuatro páginas); fixture ajustado al catálogo actual de cinco, incluido
salesPurchase/emails/phones, sin cambiar comportamiento de Grupos. Integración
PostgreSQL `test:inventory-company:integration` aprobada: usuario con grupo de
Inventario sin grupo Company, superusuario, IDs ajenos, lista sin filtro de pantalla,
lookup/actividad/notas, altas incompatibles, edición/reasignación, rollback de
borrado mixto, cambio de contexto, falta de selección, revocación/inactivación.
También aprobada la integración existente test:company-session:integration.
Ambas usaron esquemas aleatorios propios eliminados al terminar; no se modificaron
datos, asignaciones ni migraciones del ERP. orm:sync -- inventory --plan aprobado
con diff físico vacío. Sin build ni prueba visual nueva para esta regla.

## Fecha en el reloj del header (2026-11-28, Windows)

En dev/inventory, Clock añade día y mes abreviado en español después de a. m./p. m.
(p. ej. 28 nov), usando la misma fecha local y actualización del reloj existente.
Sin año ni punto final del mes. time publica el instante ISO completo y su nombre
accesible incluye fecha y hora. ESLint focalizado aprobado; comprobados formatos
28 nov, 31 dic y 1 ene mediante Node. Sin prueba visual ni cambios de BD.

## Company: sucursales por usuario y contexto de sesión (2026-11-28, Windows)

**Cierre funcional confirmado por el usuario (2026-11-28, Windows):** confirma
verificada toda la lista de cierre: inicio de sesión con cero/una/varias
sucursales, selección automática y conservación al recargar; cambio de contexto
y protección del borrador al cancelar/fallar; revocación/desactivación; perfiles
no admin y consulta de Company/Ubicaciones; consumo de d.company.id. Es evidencia
funcional comunicada por el usuario, no una nueva ejecución del agente. No se
registran cuentas, datos ni detalles de la aplicación usada para esa comprobación.
Company queda cerrado para el alcance acordado. La sincronización entre pestañas
sigue siendo opcional, sin implementación ni autorización nueva.

Revisión posterior de cierre (2026-11-28, Windows): migrate status confirma las
108 migraciones al día, incluida company_user_assignments. Sustituye el pendiente
de aplicación inferior para esta máquina; esta revisión sólo consultó el estado,
no aplicó SQL. Ya no solicitar su aplicación como pendiente local. Las comprobaciones
funcionales inicialmente pendientes quedan cubiertas por la confirmación superior.
No crear Inventarios/Ventas por anticipación. Git comprobado tras la confirmación:
HEAD sigue en 2ee2d3e y los cambios siguen sin commit, incluida una edición local
de UserForm.tsx que se conserva. La confirmación de pruebas no ejecuta ni autoriza
por sí sola commit/push/pull; compartir el avance sigue pendiente de instrucción.

Ajuste visual posterior solicitado el mismo día: sin sucursales asignadas, el
header presenta BuildingComplex de Lucide (building-complex) en lugar del texto
del selector deshabilitado; conserva tooltip y nombre accesible. Con asignaciones,
el header muestra el mismo icono y sólo el código de la sucursal a su derecha;
el select nativo superpuesto conserva los nombres completos en sus opciones,
teclado y etiqueta accesible. Nombre/matriz completos en tooltip. ESLint focalizado
aprobado; sin navegador.

Implementado en `dev/company`, sobre HEAD `2ee2d3e`, sin commit/push/pull.
Se conserva la puesta al día documental anterior. Company extiende core.user con
companyIds Many2many (máximo 100), selección de sucursales en Usuarios y dominio
revalidado que rechaza matrices. El adaptador nativo admite ahora Many2many de
extensiones por su tabla compañera, conservando opciones de contraseña/columnas
de sistema/revocación/revisión. Corregida la resolución del módulo dueño de un
dominio Many2many de extensión, que antes sólo miraba los campos escalares.

Company aporta proveedor y selector mediante loaders de manifest; framework
compone el header y admite un solo proveedor. La sesión publica user.company
con id/name/parentId y obtiene las opciones del servidor sin guardarlas en JWT.
Una sucursal activa asignada se selecciona sola; con varias exige elegir, sin
asignación queda null. Admin también necesita asignaciones. Cambio protegido por
dirty guard, revalidación de asignación/estado en servidor, actualización de JWT,
invalidación del layout y recarga para retirar datos cliente del contexto anterior.

d.company.id disponible en dominios de colecciones/pantallas, acciones de listas,
relaciones y consultas env. Referencia serializable resuelta dentro de la tx;
sin selección lanza «Selecciona una empresa» incluso en OR/NOT o con borrador
incompleto. context.company disponible en métodos. No añade filtros automáticos,
reglas de registro ni modelos operativos. Asignación no concede CRUD de otras apps.
Contrato y límites en [Contexto de empresa](contexto-empresa.md).

Base de desarrollo Windows: migrate status consultado el 2026-11-28 confirma
aplicada la identidad anterior `20261128032519_company_identity`; sustituye la
incertidumbre de la puesta al día inferior sólo para esta máquina. Única pendiente
en la consulta inicial: **20261128180000_company_user_assignments**, preparada aquí
y posteriormente confirmada aplicada según la revisión superior. Añade tablas company_core_user y company_core_user_company_ids_rel,
índices y FK; sin modificar datos existentes. Esquema/ledger actualizados mediante
orm:install --update --write, Prisma Client y referencias de acciones generados.
No editar hashes manualmente. **Aplicar la migración antes de usar esta versión**:
la resolución de sesión necesita las nuevas tablas.
El diff de la BD local contra el esquema propuesto coincide exactamente con
esta migración (comparación sin comentarios ni BEGIN/COMMIT); sin drift adicional.

Verificaciones de esta tarea:
- TypeScript y ESLint focalizado aprobados. Build de producción aprobado;
  conserva las tres advertencias históricas de rastreo en inventory/operation-lock.
- test:modules 96/96 fuera del sandbox. test:orm 145/146 fuera del sandbox;
  único fallo: EPERM al crear un symlink de archivo en generator.test.ts.
  Las ejecuciones iniciales dentro del sandbox tuvieron además EPERM en temporales;
  no presentar la suite ORM como completamente aprobada.
- Integración PostgreSQL temporal aprobada: servicio de Usuarios rechaza matrices
  y guarda sucursales; repositorio nativo conserva contraseña y sessionVersion;
  selección automática/múltiple, admin sin asignaciones, inactivos/revocación,
  dominio resuelto, Restrict y rollback. Esquema aleatorio eliminado al terminar;
  ningún registro del ERP fue creado, asignado o modificado. Repetible mediante
  npm run test:company-session:integration.
- El agente no realizó revisión de navegador autenticado; el usuario confirmó
  posteriormente las comprobaciones funcionales descritas al comienzo.
  La integración temporal conserva su alcance propio. git diff --check al cierre.
- Sobre las fuentes finales, repetidos TypeScript, ESLint focalizado y 45 pruebas
  de Company/sesión/dominios/servicio/extensiones/nativo: aprobados.

Siguiente paso: compartir el avance mediante Git cuando el usuario lo indique.
Sin SQL ni verificaciones funcionales pendientes para el cierre local acordado.
No asignar usuarios reales automáticamente ni asumir activación en otras máquinas.
Pendientes funcionales anteriores de Directorio y Perfil conservan su alcance.

Oportunidad posterior: notificar cambios de empresa entre pestañas del mismo
navegador. Motivo: comparten cookie, pero otra pestaña conserva su presentación
hasta recargar. Aceptación: actualizar el contexto visible con dirty guard sin
descartar borradores ni modificar la selección por dispositivo. No implementado.

## Puesta al día en Windows (2026-11-28)

Revisión de continuidad en `dev/company`, HEAD `2ee2d3e` («progreso actual»),
árbol limpio al comenzar y sin divergencia indicada respecto de la referencia
local `origin/dev/company`; no se consultó el remoto. Este commit ya incluye
la implementación, pruebas, documentación y migración de Company que el cierre
Mac inferior describía sin commit. El pendiente de compartir esos archivos
locales queda sustituido por este estado de Git; no acredita sincronización
actual del remoto ni de otras máquinas.

Contrastados AGENTS, README, continuidad reciente, package.json, registro de
módulos, modelo/manifest/README de Company, esquema y SQL de identidad,
manifest de Directorio, extensión UserDirectory y servicio de Perfil. Los
módulos declarativos registrados son Ubicaciones, Directorio y Empresas;
core.user continúa como modelo nativo. Company declara código único, nombre
repetible, jerarquía de dos niveles, grupos y pantallas Empresas/Sucursales.
Directorio ya declara permisos de correos/teléfonos y páginas emails/phones;
no tratarlos como pendientes de implementación a partir de cierres antiguos.
Crear contacto y sincronizar avatar desde Usuarios usan context.env; Perfil
continúa con tx.user.update directo y su adaptación sigue pospuesta.

Siguiente paso: comprobar en esta Windows el historial de migraciones antes
de cualquier aplicación. `20261128032519_company_identity` sigue documentada
como preparada y pendiente de aprobación; esta revisión no determina si ya
se aplicó localmente. Después quedan la revisión funcional autenticada de
Company, los perfiles no admin y Crear contacto/sincronización de avatar.
Las pruebas aprobadas en Mac conservan su alcance histórico y no acreditan
dependencias, Prisma Client, servidor o base de datos de esta máquina.

Alcance de esta puesta al día: lectura de archivos y Git, y actualización de
esta continuidad. Sin pruebas de código, navegador, consultas a BD, generación,
migraciones ni commit/push/pull. Verificación documental: git diff --check.

## Implementación de sugerencias de Company (2026-11-27, Mac)

El usuario autorizó aplicar la revisión inferior. Cierre actual en `dev/company`,
HEAD `557fc8a` («progreso actual»), con cambios locales sin commit, incluidos
archivos nuevos de Company, sus pruebas y la migración. Conservar todas las
ediciones del usuario, incluido el formato actual de CompanyCompaniesCard.
Se preservó y amplió su normalize local. Sin commit/push/pull.

- Grupos Company Administrador (crud), Auxiliar (cru), Consulta (r), sólo sobre
  company.company, sin asignar usuarios ni modificar overrides reales.
- Identidad acordada por aplicación de la sugerencia: code obligatorio/único
  global, name obligatorio/repetible. Retirados unique de name y uniqueTogether
  code/name de la declaración y el esquema gestionado, mediante installModels
  con force, sin editar hashes a mano. Código conserva maxLength 5 y mayúsculas;
  nombre conserva maxLength 120 y la normalización del usuario.
- Constraint de jerarquía: impide autorreferencia, matriz que ya es sucursal y
  convertir una matriz con hijos en sucursal. Lecturas mínimas con tx para
  comprobar todos los hijos, sin publicar sus datos; dominios y autorización del
  servicio se conservan. Activo permanece independiente y sin cascadas.
- Altas de sucursal desde la matriz (parentId propuesto por ModelChildCollections).
  Tarjetas/Lista de Sucursales omiten Nuevo; su ruta de alta muestra el camino a
  Empresas y el formulario de edición omite Nuevo por presentación. La pestaña
  de hijos se deshabilita en una sucursal. El modelo sigue sin depender de la
  pantalla para autorizar/guardar, y las raíces mantienen parentId opcional.
- Correo con validación de servidor, trim de datos de contacto, RFC en mayúsculas.
  CP/RFC mexicanos se comprueban sólo con país MX seleccionado (campos opcionales,
  estructura/fecha sin certificación fiscal); otros países no reciben esas reglas.
  La lectura mínima de código de país usa la tx después de autorizar la referencia,
  sin exigir entrada directa a Ubicaciones mediante env. Prueba con env no disponible.
- Ambas pantallas ofrecen Lista/Tarjetas, búsqueda por name/code, filtro active y
  tarjetas con código e indicador de inactividad. Notebook companyInfo publica
  generalInfo/branches para ocultación por grupo, corrige defaultPage, quita el
  import FieldOne2many sin uso y usa compact/email/phone existentes.
- Retirada dependencia sin uso de Directorio. Company conserva datos propios y
  continúa como catálogo, sin aislamiento multiempresa. Contrato en
  [README de Company](../src/modules/company/README.md).

Migración **preparada, no aplicada**:
`20261128032519_company_identity` (nombre UTC; fecha local 2026-11-27).
Sólo DROP INDEX company_company_name_key y company_company_code_name_key;
conserva company_company_code_key y todos los datos. Incluye BEGIN/COMMIT, lock,
timeout y guardas de código. Hasta aprobar/aplicar SQL, la base todavía rechaza
nombres repetidos. Antes de preparar, migrate status confirmó las 106 migraciones
previas aplicadas y migrate diff no detectó drift en esta Mac.

Mejora acotada del instalador: force permite preparar/instalar fuentes que retiran
una unicidad compuesta redundante cubierta por unique simple conservado, sólo
declaración/nombre estándar del esquema instalado. SQL compuesto sigue bloqueado
en orm:sync y requiere revisión/aplicación manual; no se amplió el SQL automático.
Prueba temporal comprueba ambos retiros y conservación de propiedad/ledger.
Corregido fixture de action-references: su compilación aislada incluye tipos env
generados, igual que eject-cli; antes fallaba con usos reales de DirectoryPartner
y UbicacionesPais, no con el contrato de acciones que pretendía comprobar.

Verificación: test:modules 93/93 antes de añadir el caso de concesiones; Company
5/5 sobre fuentes finales; test:orm 144/144; test:orm:install 32/32;
test:form-model 34/34; Prisma validate, TypeScript completo, ESLint focalizado y
git diff --check aprobados sobre las fuentes finales. Build aprobado fuera del
sandbox, con tres advertencias de rastreo de archivos en inventory/operation-lock
del gestor de módulos (archivos sin modificar en esta tarea). El primer build se
interrumpió tras quedarse sin progreso en sandbox. Prisma Client local regenerado,
sin SQL aplicado. Navegador local sólo confirmó redirección
a login; no hubo revisión visual autenticada, escrituras de prueba ni asignación
de grupos reales.

Pendientes al cierre, en orden:
1. **Aprobación SQL pendiente.** La pregunta de aplicar
   `20261128032519_company_identity` quedó sin respuesta; la petición de guardar
   progreso no autoriza esa aplicación. Revisar nuevamente historial pendiente
   antes de aplicar por el flujo manual de desarrollo. Después comprobar
   migrate status/diff. No ejecutar producción ni reset/db push.
2. **Company autenticado:** comprobar Empresas/Sucursales en Tarjetas y Lista,
   búsqueda por código, filtro/indicador de inactivos, etiquetas de matriz y alta
   de sucursales desde su matriz. Tras aplicar la migración, comprobar nombres
   repetidos con códigos distintos y rechazo de códigos duplicados. Verificar
   jerarquía, validación por país y Restrict al borrar una matriz con sucursales.
   Las pruebas automatizadas anteriores no sustituyen esta revisión funcional.
3. **Permisos reales:** verificar consulta/auxiliar/admin y páginas por grupo con
   una sesión no admin, incluida selección de Ubicaciones sin entrada directa a
   sus catálogos. No asignar usuarios ni alterar overrides automáticamente.
4. **Directorio, pendiente anterior:** probar Crear contacto desde Usuarios,
   correo duplicado y sincronización de avatar; comprobar páginas/permisos con
   no admin. Adaptar el guardado de Perfil a core.user continúa pospuesto por
   el usuario. No confundirlo con una regresión de Company.
5. **Compartir entre máquinas:** código, pruebas, documentación, esquema/ledger
   y migración siguen locales. Commit/push requieren autorización; conservar
   también los archivos nuevos sin seguimiento al preparar ese guardado.

Oportunidad independiente: acotar el rastreo de archivos de inventory/operation-lock
del gestor de módulos. Criterio: eliminar las tres advertencias del build sin
ocultar avisos ni perder inventario, locks, mantenimiento o rutas necesarias.
No se implementó como parte de Company.

Este guardado de continuidad sólo modifica este documento; no repite las suites,
no consulta ni modifica BD y no ejecuta generación o migraciones. Las evidencias
anteriores conservan su alcance y fecha. Verificación documental: git diff --check.

## Antecedente: puesta al día en Mac (2026-11-27)

Revisión actual: rama `dev/company`, HEAD `557fc8a` («progreso actual»), árbol
limpio al comenzar y sin divergencia indicada respecto de la referencia local
`origin/dev/company`; no se consultó el remoto. Ese commit ya incluye los cambios
de Company y su tarjeta que el cierre Windows inferior describía sin commit.

Contrastados AGENTS, README, continuidad, historial, registro de módulos,
manifest/modelo/vistas de Company, extensión UserDirectory, guardado de Perfil,
esquema Prisma y archivos generados. Están registrados core.user, Ubicaciones,
Directorio y Empresas. Los filtros Empresas/Sucursales, nombre con código de la
matriz y colección readonly de sucursales están en fuentes; queda comprobar su
ejecución. Company conserva el import FieldOne2many sin uso. Los permisos de
correos/teléfonos y páginas emails/phones de Directorio ya están declarados.
Crear contacto y sincronizar avatar desde Usuarios usan env; Perfil sigue con
tx.user.update directo y su adaptación permanece pospuesta.

Corrección del pendiente de generación: Company es un módulo declarativo;
`modelService` construye su repositorio con el perfil compuesto en ejecución
(`src/lib/modules/registry.ts`), sin bindings de aplicación en src/generated/orm.
No asumir que necesita orm:bind por cambiar @displayName. Sí quedan por verificar
Prisma Client local, aplicación de las migraciones en esta Mac y lectura real de
parent.code. Siguiente paso sugerido: comprobar esos requisitos locales y después
ambas pantallas, etiquetas y apertura de sucursales en navegador.

Alcance: revisión de archivos y Git; sólo se actualizó esta continuidad. Sin
pruebas de código nuevas, navegador, consultas a BD, generación, migraciones ni
commit/push/pull. Las verificaciones Windows inferiores son históricas y no
acreditan el estado local de esta Mac. Verificación documental: git diff --check.

## Antecedente: revisión de Company y sugerencias (2026-11-27, Mac)

Análisis de fuentes solicitado por el usuario, sin implementación. Se preservó
su edición local de Company.normalize (trim/mayúsculas de name/code). Revisados
modelo, manifest, vistas, esquema/migraciones y contratos compartidos de acceso,
dominios, pantallas, Notebook y colecciones readonly. Sin pruebas nuevas ni BD o
navegador; los comportamientos siguientes se deducen del código.

Prioridades propuestas, pendientes de decisión:
- Declarar grupos y permisos de Company: no tiene groups/access; el contrato
  vigente exige grupo explícito para entrada directa de usuarios no admin.
- Completar la regla matriz→sucursal: el dominio limita la matriz elegida, pero
  falta rechazar que una empresa con sucursales pase a depender de otra raíz.
  Aceptación: no generar un tercer nivel al modificar una matriz existente.
- Definir unicidad: name y code son únicos individualmente, por lo que
  uniqueTogether(code,name) es redundante. Decidir si nombres/códigos de
  sucursal deben poder repetirse entre matrices antes de cambiar índices.
- Resolver Nuevo desde Sucursales: parentId opcional permite guardar una raíz
  fuera del filtro de esa pantalla. Crear desde la matriz ya propone parentId;
  acordar el flujo de alta directa sin tratar el dominio de pantalla como constraint.
- Validar/normalizar correo, RFC y CP según países y caso de negocio; publicar
  code/active en colecciones para búsqueda y consulta de inactivos, sin ocultarlos
  automáticamente. Definir qué implica desactivar una matriz.
- Aclarar uso de Directorio: Company declara la dependencia pero no usa sus
  modelos. Elegir datos propios o vínculo explícito con un contacto, evitando
  duplicar fuentes o sincronización sin reglas. El catálogo Company actual no
  implementa selección de empresa ni aislamiento de datos multiempresa.
- Ajustes pequeños: defaultPage generalInfo no coincide con generalInfoPage
  (hoy cae en la primera página); quitar import FieldOne2many sin uso. Si se
  requiere ocultación de pestañas por grupo, añadir id de Notebook y pages en
  manifest. No es necesario para el funcionamiento básico.

Simplificación propuesta: eliminar la restricción compuesta redundante sólo
después de acordar la identidad; criterio: misma protección de unicidad elegida,
con menos índices y declaraciones. No se preparó ni aplicó SQL. La siguiente
implementación debe partir de las decisiones de acceso, jerarquía e identidad.

## Cierre anterior: Empresas y Sucursales (2026-11-27, Windows)

Cierre de sesión: rama `dev/company`, HEAD `cf8922a`, con cambios locales sin
commit en AGENTS, esta continuidad y manifest/modelo/formulario de Company;
`CompanyCompaniesCard.tsx` es nuevo sin seguimiento. Conservar las ediciones del
usuario. No se realizó commit, push ni pull.

Avance en fuentes:
- Empresas filtra `parentId = null`; Sucursales filtra `parentId != null`.
  Sustituidos los dominios inválidos anteriores (campo partnerId inexistente y
  luego comparaciones booleanas). Falta comprobar en navegador que desapareció
  el error genérico; no confundir diagnóstico por código con prueba de ejecución.
- parentId excluye el registro actual y limita candidatos a empresas sin matriz.
  No se añadió una constraint de ciclos o validación jerárquica adicional.
- nombreCompleto combina código de la matriz y nombre propio con « · »; sin
  matriz conserva el nombre. Usa dependencias parent.code/name y proyección
  Readonly explícita (detalle del tipado abajo).
- Vista card de la pantalla companies expulsada y enlazada en manifest; publica
  name/image/parentId/provinceId/countyId en lista y columnas. Para eject:view en
  un modelo con screens hay que indicar `--screen=companies` o `--screen=branches`.
- CompanyForm tiene pestaña Sucursales con
  `<ModelChildCollections name="childIds" />`. La relación readonly del mismo
  modelo se presenta así; `fields` no es una prop de ese componente.

Pendientes al retomar:
1. Comprobar Prisma Client local, lectura de la nueva dependencia parent.code y
   aplicación de las tres migraciones Company en esta base; no se ejecutaron aquí.
   La revisión Mac superior aclara que el repositorio declarativo se construye
   en ejecución, sin orm:bind.
2. Revisar en navegador ambas pantallas, etiquetas y apertura de sucursales desde
   el formulario de la matriz. No se confirmó persistencia ni desaparición del
   error de la captura.
3. Retirar si ya no se necesita el import FieldOne2many sin uso en CompanyForm
   (advertencia de ESLint al cierre).
4. Mantener los pendientes de Directorio: prueba de Crear contacto/avatar/correo
   duplicado, páginas/permisos con usuario no admin y decisión pospuesta sobre
   el guardado de Perfil mediante core.user. Los accesos de correos/teléfonos y
   páginas emails/phones ya están declarados; no siguen pendientes de código.

Se identificó Strapi como la herramienta que el usuario intentaba recordar;
no se solicitó integrarla ni cambiar la arquitectura del proyecto.

Verificaciones del cierre sobre las fuentes actuales: `npx tsc --noEmit` aprobado;
`npx eslint src/modules/company` sin errores y con una advertencia por el import
FieldOne2many sin uso. `git diff --check` aprobado. Sin navegador, build, consultas
a BD, generación ni migraciones en esta sesión.

Comprobación posterior (mismo día): Company.nombreCompleto usa
`@displayName("parent.code", "name")`. Se sustituyó DisplayRecord por una
proyección Readonly explícita con parent nullable: sin displayRelations declarado,
ese helper no acepta rutas relacionadas. TypeScript completo (`tsc --noEmit`),
ESLint de Company y `git diff --check` aprobados; sin nueva prueba de navegador,
generación ni cambios en BD. Se preservaron los cambios del usuario en manifest y
la tarjeta expulsada.

Revisión de continuidad: rama actual `dev/company`, HEAD `cf8922a` («progreso
actual»), árbol limpio al comenzar. Esta sección sustituye las referencias a
`codex/partner` y los pendientes ya resueltos del resumen anterior.

- Registrados en fuentes: Ubicaciones, Directorio y ahora Empresas (`company`),
  además del núcleo `core.user`. Empresas depende de Ubicaciones y Directorio;
  tiene Company con código/nombre únicos, imagen, datos fiscales/de contacto,
  dirección encadenada y jerarquía parentId/childIds readonly. Hay formulario
  personalizado y pantallas de tarjetas Empresas/Sucursales. Esto describe código
  existente, sin acreditar funcionamiento en navegador.
- Hay tres migraciones versionadas de Empresas: `20261127185041_sync_company`,
  `20261127185307_sync_company` y `20261127191507_sync_company` (tabla, imagen y
  jerarquía). No se consultó su aplicación a la base local en esta revisión.
- El diagnóstico inicial de dominios inválidos ya fue corregido en fuentes;
  los pendientes actuales de ejecución están enumerados al inicio de la sección.
- El commit `93aa89b` ya incluye partneremails/partnerphones en los tres grupos
  declarados de Directorio (admin crud, auxiliar cru, consulta r). También están
  publicadas las páginas emails/phones; no existe la entrada purchase mencionada
  abajo. Queda comprobar comportamiento con usuario no admin, sin asumir
  asignaciones reales ni overrides a partir del manifest.
- Crear contacto desde Usuario y sincronizar avatar están implementados en la
  extensión UserDirectory mediante context.env. La decisión de retirada del
  2026-11-25 quedó sustituida por la reintroducción manual del 2026-11-27 descrita
  abajo. Perfil continúa con tx.user.update directo; su adaptación sigue pospuesta.

Alcance de la puesta en contexto inicial: lectura de AGENTS, README, continuidad, historial y fuentes relevantes;
sin pruebas de código nuevas, navegador, consultas a la base, migraciones,
generación, commit/push/pull. Sólo se corrige documentación de continuidad;
las pruebas de las secciones anteriores conservan su fecha y alcance.

## Resumen anterior al módulo Empresas (2026-11-27, Windows)

Rama codex/partner. Guardado en commit con todo el trabajo del día: tablas de
correos/teléfonos sin FormGroup, FieldOne2many.Column invisible/readOnly,
ModelChildCollections frame={false}, fondo de FormGroup /20, unicidad de correo
por contacto (uniqueTogether + --force que retira unique simple; migración
20261127161558_sync_directory_force aplicada en desarrollo Windows según
`prisma migrate status`), `context.env` fases 1–2 con alcance de extensiones y
crear contacto desde Usuario con sincronización de avatar.

Pendientes, en orden sugerido:
1. Probar en navegador «Crear contacto» desde Ajustes → Usuarios: alta con avatar,
   rechazo por correo duplicado y sincronización del avatar al guardar.
2. Decidir si Perfil guarda por el servicio de core.user (hoy tx.user.update
   directo: no ejecuta hooks ni sincroniza el avatar del contacto). El usuario lo
   pospuso el 2026-11-27.
3. Permisos de partneremails/partnerphones para los grupos de Directorio y prueba
   de páginas por grupo con un usuario no admin.
4. Quitar `purchase: "Compras"` de pages.additionalInfo si no será una pestaña
   (aviso «no pinta páginas declaradas»); UserForm.tsx tiene un import de
   FormHeader sin usar (aviso ESLint, cambio del usuario).
5. Repetir test:orm:install y test:orm donde se permitan symlinks (Mac): en Windows
   8 pruebas fallan con EPERM antes de su lógica.
6. Opcionales del framework: destino oficial de inserción `header` (hoy un
   FormHeader fuera de Inserter funciona por portal, sin orden ni validación);
   sudo() auditado y escrituras Many2many/One2many por env; integración de env con
   base temporal.

## En curso: crear contacto desde Usuario con `env` (2026-11-27)

El usuario retoma la creación de Partner desde User, ahora como acción manual de la
extensión de Directorio sobre core.user (sin creación automática). Guía dada:
acción `crearContacto` en src/modules/directory/models/user.ts (rechaza si ya hay
contacto o si existe uno con el mismo correo; crea con env.DirectoryPartner.create y
vincula devolviendo el patch `{ partnerId }`), `orm:generate -- directory
--actions-only --write`, FormButton en UserDirectoryForm visible sin partnerId, y
sincronización de avatar en `afterSave` de la extensión comparando
`context.previous.avatarUrl` (llamando `super.afterSave`). El usuario completó los
pasos: acción y afterSave en la extensión, referencia regenerada
(`DirectoryCoreUserActions` → "User", ["crearContacto"]) y FormButton dentro de un
FormHeader en UserDirectoryForm (funciona fuera de Inserter porque FormHeader es un
portal a la cabecera). Comprobado: tsc, ESLint, test:modules 89/89 y carga real del
registro (core.user publica crearContacto y afterSave). Pendiente: prueba en
navegador del usuario (crear contacto, correo duplicado, cambio de avatar desde
Ajustes → Usuarios).

Ajuste del framework hecho para esto: el env de un modelo incluye los módulos que
lo extienden y sus depends (los métodos de extensiones corren en el servicio base).
Comprobado con módulos reales (env de core.user ve Directorio y Ubicaciones), prueba
nueva en modules/environment.test.ts, test:modules 89/89, env 12/12, tsc y ESLint.
La prueba eject-cli incluye ahora los tipos generados de env en su compilación aislada.

Hallazgo: Perfil guarda con tx.user.update directo (src/lib/auth/profile-service.ts)
y no ejecuta hooks de User; un cambio de avatar desde Perfil no sincronizaría el
contacto. Recomendado: que Perfil guarde por el servicio de core.user; decisión
pendiente del usuario.

## Entorno de modelos `context.env`, fases 1 y 2 (2026-11-27)

Implementado a petición del usuario, sólo lectura: `context.env.<Modelo>` con
search/read/readMany/count en hooks, constraints, acciones, beforeRemove y
reacciones, sobre la misma transacción y actor, revalidando acceso por grupo,
reglas de registro y «No leer» del destino. Visibles: modelos del módulo, de sus
depends y core. Tipos generados para directory, ubicaciones y core
(`src/generated/orm/actions/<módulo>/environment.ts`; ubicaciones y core recibieron
también por primera vez sus `*.actions.ts`). Sin cambios en modelos de Directorio,
SQL ni datos; ningún modelo lo usa todavía.

Comprobado: environment (orm 6/6, modules 2/2) y generador de tipos; test:orm
137/138, test:modules 88/88, test:form-model 34/34, test:orm:install 23/30. Los
fallos restantes son EPERM al crear symlinks en Windows (fixtures temporales), antes
de su lógica. TypeScript (incluido un uso tipado temporal de DirectoryPartner,
UbicacionesPais y User con @ts-expect-error) y ESLint sin errores. No probado
contra la base real ni en navegador. Contrato en [Entorno de modelos](entorno-modelos.md).

Fase 2 (mismo día, a petición del usuario): create/write/unlink en hooks, @action
y beforeRemove por persist/remove del servicio destino (permisos y reglas de
escritura, No escribir, normalize, Zod, hooks, constraints, historial, refresco del
padre); write lee la revisión en la misma tx. @constraint, reacciones y cálculos
reciben env de sólo lectura (también en tipos de ReactionContext). Guardas por tx
(WeakMap): marco del registro en guardado/acción/borrado y error claro si env lo
modifica o toca sus líneas; máximo 3 escrituras anidadas. Valores sólo escalares
persistentes públicos.

Comprobado fase 2: environment-write 6/6 (pipeline, permisos, registro en curso,
líneas del registro en acción, profundidad, sólo lectura) con repositorio en
memoria; test:orm 142/143 (el fallo es EPERM de symlink), test:modules 88/88,
test:form-model 34/34, tsc (uso tipado temporal de create/write/unlink y bloqueo en
ReactionContext) y ESLint. /sample#model-reactions sigue ejecutando reacciones en
servidor. Sin prueba contra PostgreSQL real: la reversión de toda la transacción
ante un error de guarda se apoya en la transacción de Prisma, no en la prueba en
memoria. Ningún modelo de Directorio usa env todavía.

Siguiente (requiere caso real y aprobación): sudo() explícito y auditado; escrituras
Many2many/One2many por env; integración con base temporal.

## Continuidad actual: teléfonos adicionales y roles comerciales (2026-11-26)

Rama codex/partner, HEAD 9d684ee. Árbol con cambios locales del usuario y del
ajuste de orm:sync --force: modelos/vistas/manifest de Directorio, artefactos,
esquema/ledger, migraciones y pruebas/documentación del generador. Conservarlos;
no asumir árbol limpio ni regenerar vistas personalizadas. Este guardado sólo
actualiza continuidad; sin commit/push/pull ni cambios de código o datos.

### Avance completado

- El usuario confirma **Teléfonos adicionales implementado**. PartnerPhones está
  registrado como DirectoryPartnerphones. name es el número (Text requerido,
  longitud 20, tracking); type opcional mobile/landline/other; usage obligatorio
  sin default (sales/purchase/collection/logistics/general); contact y extension
  son textos opcionales; active inicia true. partnerId Many2one obligatorio,
  no único, Restrict. Partner.phoneIds es One2many editable, inverse partnerId,
  maxRows 20. La pestaña phones presenta número, tipo, uso, contacto y extensión.
- Resuelto el error «Columna de línea no publicada: sendDocuments»: era una columna
  copiada en phoneIds que sólo existe en PartnerEmails. La columna permanece en
  emailIds; no se añadió un sendDocuments a teléfonos. La pestaña ya se etiqueta
  «Teléfonos adicionales». Ambas colecciones/columnas se comprobaron en memoria.
- Roles comerciales añadidos por el usuario: isCustomer e isSupplier Boolean,
  independientes, default false y tracking true. PartnerForm muestra ambos con
  FieldBoolean dentro de Stack. El contrato publica los dos campos para formulario;
  en memoria se aceptan las cuatro combinaciones (ninguno, cliente, proveedor, ambos).
  No cambia Persona/Empresa ni Contacto/Entrega/Facturación. Aún no forman parte
  de list.fields; mostrarlos/filtrarlos en Lista/Card es una ampliación opcional.
- 2026-11-27: las pestañas emails y phones de PartnerForm colocan FieldOne2many
  directamente en NotebookPage, sin el FormGroup fullWidth que añadía fondo y
  padding alrededor de la tabla (NotebookPage ya quita el borde de la línea).
  Comprobado con ESLint y tsc; sin revisión en navegador por el agente.
- 2026-11-27: `prisma migrate status` en desarrollo Windows indica la base al día
  (102 migraciones); las tres de Directorio (correos force, teléfonos, roles) ya
  están aplicadas, por el usuario.
- 2026-11-27: FormGroup aclara su fondo de bg-base-200/40 a bg-base-200/20 a
  petición del usuario (todos los formularios). Comprobado en /sample: los grupos
  renderizados en cliente calculan alfa 0.2; el SSR del dev server abierto seguía
  sirviendo /40 (aviso de hidratación) hasta reiniciarlo.
- 2026-11-27: ModelChildCollections admite `frame={false}` (default true): sin
  FormGroup/legend y sin borde/sombra de la lista embebida. PartnerForm lo usa en
  la página otherAddresses, sin padding de NotebookPage. Comprobado con ESLint,
  tsc y test:form-model; no revisado en navegador (requiere sesión iniciada).
  Contrato en docs/formularios-modal.md.
- 2026-11-27: FieldOne2many.Column admite `invisible` (boolean; no dibuja la
  columna, el valor sigue en RHF, exige al menos una visible) y `readOnly`
  (boolean o función por fila, combinado con tabla/fila/capacidades). Sólo
  presentación; el servidor no cambia. Contrato en
  src/components/ui/form/FieldOne2many.md; demo /sample#one2many-model (fecha
  readOnly en líneas con ID). Comprobado: test:form-model (34/34, incluye caso
  nuevo), ESLint, tsc y navegador sobre la demo (línea guardada bloqueada, nueva
  editable, sin errores de consola). No se aplicó todavía en PartnerForm.
- El ajuste del sincronizador para nulabilidad de Many2one quedó implementado y
  comprobado con el alcance de la sección inferior. El usuario retiró el import
  Files sin uso y corrigió correo a name en normalize/constraint de PartnerEmails.
  No volver a presentar esos errores de fuente como pendientes actuales.

### Esquema, migraciones y alcance de comprobación

Los archivos actuales ya declaran PartnerEmails.partnerId y PartnerPhones.partnerId
obligatorios y las dos columnas de roles Boolean default false. Migraciones locales:
20261127032543_sync_directory_force (partner_id NOT NULL de correos, con guardas),
20261127034352_sync_directory (teléfonos) y 20261127040716_sync_directory (roles).
Ledger y referencias generadas cambiaron. Su existencia no acredita aplicación
actual a la BD; no se consultó ni modificó por estas revisiones/este guardado.
El usuario había confirmado la tabla de correos vacía antes de preparar el ajuste.

Evidencia: revisión de fuentes, carga real del manifest en memoria, comparación de
las columnas JSX de emailIds/phoneIds con sus modelos y cuatro combinaciones de
roles mediante el normalizador del contrato. El usuario da por completos teléfonos;
la revisión de roles no incluyó navegador/persistencia. Las pruebas anteriores del
generador y de páginas por grupo conservan su fecha y alcance; no atribuirlas a
todas estas ediciones posteriores. Cierre documental: git diff --check.

### Pendientes vigentes y mejoras opcionales

1. Revisar concesiones de partneremails/partnerphones para los grupos de Directorio:
   el manifest actual sólo enumera partner/businessactivity/partnertags en access.
   Conservar permisos y acceso heredado del padre; no configurar usuarios/grupos
   reales automáticamente como efecto de guardar este avance.
2. Añadir emails y phones a pages.additionalInfo si ambas páginas deben poder
   ocultarse desde Grupos. Hoy el catálogo sólo tiene las cuatro páginas originales.
   Sigue pendiente la comprobación de páginas por grupo en navegador con no admin;
   la aplicación de su migración en Windows conserva la evidencia anterior.
3. Formato de teléfonos: cerrado por el usuario (2026-11-27). FieldText
   widget="phone" guarda el número ya formateado (p. ej. «+52 33 1811 5836»),
   confirmado por el usuario en la columna phones. No hay normalización en el
   modelo: entradas fuera del formulario (importación, acciones) no pasan por el
   widget. type opcional y usage requerido sin default siguen igual.
4. Unicidad de correos (2026-11-27): el usuario eligió única por contacto y
   borró antes los correos de prueba. PartnerEmails quita unique:true de name y
   declara uniqueTogether [["partnerId","name"]]. Se amplió orm:sync --force para
   retirar unique simple (sólo DROP INDEX del índice <tabla>_<columna>_key derivado
   de las declaraciones, en evolution/prepare/assertSyncSQL) y comprobar duplicados
   de uniqueTogether en preflight y guarda bajo lock. `orm:sync -- directory --plan`
   lo rechaza sin --force; con --plan --force propone sólo DROP INDEX
   directory_partneremails_name_key + CREATE UNIQUE INDEX (partner_id, name).
   Pruebas: force/evolution/sync/unique-indexes 15/15; test:orm:install 22/29, los 7
   restantes fallan en Windows al crear el symlink de node_modules del proyecto
   temporal (EPERM), antes de su lógica; repetirlos donde se permitan symlinks.
   ESLint y tsc sin errores. Pendiente del usuario: `npm run orm:sync -- directory
   --force` para preparar/aprobar/aplicar la migración; no aplicada.
5. Opcionales: publicar roles en listas/tarjetas o crear pantallas por rol; detección
   de posibles duplicados fue sólo una sugerencia, sin implementación solicitada.
   No hacer fusiones automáticas ni tratar las direcciones como contactos duplicados.

Conservan su alcance los pendientes anteriores: vínculo manual User–Partner,
formulario de página de Direcciones dedicado opcional, transfer por pantalla,
tipado de referencias { model, screen }, ciclos en BusinessActivity, ajuste RFC y
las oportunidades generales documentadas. La guía de Otras direcciones sigue cerrada.

## Continuidad anterior: obligatoriedad de PartnerEmails.partnerId (2026-11-26)

Rama codex/partner, HEAD 9d684ee. El ejercicio de correos ya está guardado en ese
commit, no sin commit como indica el cierre Windows anterior. El usuario corrigió
normalize/constraint para usar name y retiró Files de lucide-react de Partner
(con cambios locales de formato); conservar esas ediciones. El registro de módulos
core+ubicaciones+directory cargó en memoria antes de este ajuste.

El usuario confirmó haber eliminado el último correo adicional: tabla sin registros
según su comprobación, no mediante una consulta del agente. Mantener required:true
en PartnerEmails.partnerId: expresa la regla correcta de pertenencia al contacto.
El esquema instalado todavía declara partnerId String? y la relación opcional.

La revisión `orm:sync -- directory --plan --force` reprodujo el rechazo: force sólo
admitía el cambio en el escalar String, no en la relación propietaria que también
cambia de nulabilidad. Se ajusta el validador para aceptar únicamente el cambio
coherente de FK String y descriptor relacional, conservando identidad/destino,
fields/references y acciones explícitas. Las relaciones compuestas y las inversas
siguen fuera de ese ajuste. Sin force, el modo aditivo continúa rechazándolo.

También se corrige forceChecks para comprobar la columna física generada: partnerId
se almacena en partner_id. Antes, la búsqueda por el nombre lógico podía omitir la
comprobación de nulos de una columna mapeada. Preflight y guardas bajo lock usan el
mismo nombre físico; los mensajes mantienen el campo lógico.

Verificación previa a aplicar: 15 pruebas de evolution/force/install aprobadas en
copia aislada. Incluyen ambos sentidos de nulabilidad, rechazo de cambios de destino,
FK, mapeo/acciones, cambios parciales, controles de nulos sobre columna mapeada e
instalación/registro gestionado con Prisma en proyecto temporal sin conexión a BD.
Guía actualizada en [Sincronizar aplicaciones](sincronizar-aplicaciones.md#cambiar-restricciones-con---force).

Verificación final sobre el repositorio: TypeScript sin emisión/incremental,
ESLint focalizado y las 8 pruebas evolution/force aprobadas. El plan real actualizado
`orm:sync -- directory --plan --force` ya pasó sin escrituras ni consulta a BD;
su único DDL propuesto es ALTER TABLE directory_partneremails ALTER COLUMN
partner_id SET NOT NULL. Los 15 casos previos incluyen instalación con Prisma
en proyecto temporal y comprobación del ledger.

Siguiente paso, desde terminal del usuario: `npm run orm:sync -- directory --force`
para comprobar datos y revisar/aprobar la migración. Este ajuste de código no
acredita aplicada la migración a la base local; no se cambió SQL/ledger del ERP
ni se consultaron sus datos.
Los otros pendientes de correos (unicidad global, catálogo de página y permisos)
y la prueba de páginas por grupo mantienen su alcance.

## Continuidad anterior: correos adicionales de Directorio (2026-11-26, Windows)

Rama codex/partner, HEAD d76374c (commit del usuario con páginas por grupo).
Migración `20261126120000_group_page_visibility` **aplicada con aprobación** en
desarrollo Windows el 2026-11-26 (`npm run db:deploy`); no asumir otras máquinas.
Falta la prueba en navegador de páginas por grupo: requiere que el usuario inicie
sesión (admin para configurar, luego un usuario no admin del grupo).

Ejercicio del usuario en curso, **sin commit**: modelo `PartnerEmails`
(src/modules/directory/models/partneremails.ts, contrato DirectoryPartneremails:
name=correo, partnerId, usage Selection billing/collection/purchasing/sales/
logistics/general, sendDocuments, active), `Partner.emailIds` One2many
(inverse partnerId, maxRows 10) y página «Correos adicionales» (`emails`) en
PartnerForm con FieldOne2many. Migraciones 20261126224841 y 20261126225957
(sync_directory) generadas por orm:sync y aplicadas (`migrate status` al día).
Decisiones explicadas: correo principal en el contacto + colección de buzones
con uso; personas distintas son contactos hijos; `sendDocuments` marca los que
reciben envíos; `isDefault` descartado hasta que exista un proceso de envío.

Pendientes detectados (del usuario, no corregidos por el agente):
- `@constraint("email")`/normalize usan `email`, pero el campo es `name`: el
  manifest falla con «Restricción inválida/duplicada: validateEmail». Cambiar a
  `name` (o renombrar el campo y su displayName).
- `partner_id` quedó nullable en SQL (la primera migración se generó antes de
  `required: true`); el modo aditivo no lo endurece: revisar con
  `orm:sync -- directory --force` cuando no haya filas sin contacto.
- `name` tiene `unique: true` global: un correo no puede repetirse entre
  contactos. Confirmar si es lo deseado; si no, validar duplicados por contacto
  con `@constraint("emailIds")` en Partner.
- Agregar `emails: "Correos adicionales"` a `pages.additionalInfo` del manifest si
  debe ocultarse por grupo (sin eso, la consola de desarrollo avisa).
- partner.ts importa `Files` de lucide-react sin usarlo; los modelos los carga
  orm:sync desde scripts: retirar el import.

## Continuidad anterior: páginas por grupo implementadas (2026-11-26, Windows)

Rama codex/partner sobre 06fa8a6; el usuario lo incluyó en d76374c. Plan aprobado por el
usuario (catálogo `pages` en el manifest; alcance modelo+pantalla+form/modal+
notebook+página) e implementado; contrato y lista de archivos en
[Páginas por grupo](ideas/permisos-campos.md#implementado-2026-11-26), guía en
docs/backend.md y src/components/ui/form/Notebook.md. Directorio declara
`pages.additionalInfo` (cuatro pestañas de PartnerForm).

Migración `20261126120000_group_page_visibility` (tabla vacía access_page_hidden)
**sin aplicar**: su SQL coincide con `prisma migrate diff` entre el esquema de HEAD
y el nuevo (comparación de archivos, sin BD). Hasta aplicarla, los usuarios no
administradores fallan al resolver capacidades y abrir un grupo en Ajustes falla;
los administradores no consultan la tabla en sus capacidades. Aplicarla requiere
aprobación. `npm run db:generate` sí se ejecutó (sólo genera el cliente).

Verificación (2026-11-26): TypeScript y ESLint de los archivos tocados aprobados;
nuevas pages.test.ts 4/4 (catálogo, extensiones, proyección, carga por grupos),
admin.test.ts +1 (catálogo de Directorio 2×2×4, rechazo de páginas no declaradas,
de otro módulo y no admin) y notebookPolicy.test.tsx 4/4 (render: sin pestaña,
fallback, todas ocultas, sólo el id nombrado). test:modules 86/86, test:access
22/22 (capabilities.test.ts recibió el mock de accessPageHidden), test:form-model
33/33, test:form-navigation 13/13, test:views 4/4, test:collection-load 8/8,
test:list-grouping 17/17, test:applications 16/16. Sin navegador ni BD: falta la
prueba real (aplicar migración, ocultar en un grupo con un usuario no admin y abrir
Contactos/Direcciones y el modal), así como el aviso de errores ocultos, que sólo
se ejerce con efectos en navegador.

## Continuidad anterior: siguiente pendiente, páginas por grupo (2026-11-25)

Revisión local de documentación, fuentes y Git. Rama codex/partner, HEAD 6f06474
(progreso actual). Screens está implementado y aplicado a Contactos/Direcciones;
la guía de Otras direcciones sigue cerrada. UserDirectory conserva únicamente el
vínculo manual opcional/único con Partner; no restaurar creación automática ni
sincronización de imágenes. El cierre Windows inferior conserva su evidencia.

Cambio local del usuario comprobado en manifest de Directorio: grupos admin
(Administrador, CRUD e import/export), auxiliar (CRU) y read (Consulta, R), sobre
partner/businessactivity/partnertags, más formato de list.fields. Se conserva esa
edición; leer el manifest no acredita asignaciones de usuarios, overrides ni
comportamiento real de permisos en BD. Este guardado sólo actualiza documentos.

**Siguiente implementación solicitada:** ocultar NotebookPage desde Grupos en los
formularios de modelos. Usar name como identificador estable de página, dentro
del alcance modelo + pantalla + form/modal + Notebook estable, sin id adicional
obligatorio por página. label permanece como texto visible. Ocultar es presentación:
los permisos de campos/datos y la validación del modelo siguen siendo independientes.

Plan y aceptación en [Páginas por grupo](ideas/permisos-campos.md#siguiente-pendiente-ocultar-páginas-por-grupo-2026-11-25).
Plan de implementación redactado el 2026-11-26 (misma sección, «Plan de
implementación»): catálogo `pages` en el manifest, tabla `access_page_hidden`,
`config.hiddenPages` por pantalla/layout y sección «Páginas» en Grupos. Espera las
decisiones A (fuente del catálogo) y B (alcance) del usuario. Aún no implementado. Al retomarlo, definir publicación del catálogo y selección
segura de páginas, conservar borradores y resolver alcance/herencia de grupos.
Este pedido guarda el pendiente; no inicia cambios de código, esquema ni SQL.

Los demás pendientes se conservan por separado: comprobación local del vínculo
User–Partner/migración, formulario de página de Direcciones opcional, transfer por
pantalla (importación/exportación, actualmente sólo en default) y tipado de
referencias { model, screen }, además de las oportunidades generales anteriores.
La nueva prioridad no convierte esos puntos en implementaciones ni los cierra.

Verificación de este guardado: git diff --check y enlaces locales de los documentos.
Sin repetir pruebas de código ni consultar BD, navegador, servidor o remoto.
No commit/push/pull, migraciones ni nuevas asignaciones/restricciones de grupos.

## Cierre de continuidad (2026-11-25, Windows)

Rama `codex/partner`, HEAD `7abffb1` (`se remueve experimento de crear contacto en
user`). Árbol limpio antes de esta actualización documental: el avance de código y
la retirada del experimento ya están guardados en Git. Contrastados el último
commit, el modelo UserDirectory y su vista: permanece el vínculo opcional y único
con un contacto existente; no hay acción de creación ni sincronización de imágenes.

Siguiente paso: confirmar la aplicación local de `20261125184206_sync_directory`
y comprobar en Usuarios → Otra información selección, cambio, limpieza y guardado
del contacto, rechazo de un contacto ya vinculado y que guardar User no modifique
la imagen de Partner. La evidencia y el alcance están en «User ↔ Partner: vínculo
opcional manual», más abajo. No asumir migración aplicada por existir sus archivos.

Otros pendientes de pantallas: formulario dedicado de direcciones opcional,
transfer por pantalla y tipado/autocompletado de `{ model, screen }`; se conservan
en su lista específica. Las oportunidades generales siguen en su sección final.

Este cierre sólo actualiza documentación y comprueba `git diff --check`; no repite
pruebas de código ni verifica navegador, servidor, base de datos o remoto. Las
verificaciones anteriores conservan su fecha y alcance. Sin commit/push/pull en
este cierre; esta nota queda como cambio local para el siguiente commit autorizado.

## Punto de continuación vigente: pantallas nombradas (2026-11-25)

Windows, rama codex/partner, HEAD bc7224b al iniciar esta retirada. Los avances de pantallas/UI están en
9d42f65, 9126518, 8b2661e, 19b10ea, 4dfd801 y cb9b146 (sobre ced123c); el experimento
User ↔ Partner se inició en a626650; su creación/sincronización se retira ahora
por decisión del usuario (subsección final). Sin consultas al remoto. Primera versión
de `screens` implementada en el framework según el plan; contrato en
[Pantallas nombradas](pantallas-modelos.md). Sustituye al pendiente 1 de la sección
siguiente. Directorio **no** se modificó: su manifest compila igual (pantalla
implícita default, mismos IDs de menú, vistas y dominio, comprobado cargándolo).

Código: `src/lib/modules/screens.ts` (compilación/validación/selección), define.ts
(spec, ModuleModel.screens/defaultScreen, menús `{ model, screen }`), service.ts
(list/kanban aceptan el dominio de pantalla), actions.ts (modelList/modelKanban
reciben el ID y lo resuelven en servidor), registry.ts (dominio default),
ModelRoute (selección por `?screen=`, 404 si desconocida, vistas/etiqueta),
config.ts (`config.screen`, screenQuery/screenHref), ModelCollection y ModelForm
(enlaces, retorno, defaults), manifest/navigation/ApplicationNavigation y la ruta
raíz del módulo (`screen` en enlaces y menú activo), eject.ts/eject-view.ts
(`--screen=<id>`).

Decisiones tomadas al implementar: con screens se rechazan view/views/domain del
modelo; ID `default` reservado; ID desconocido responde 404; defaults literales
validados al compilar, precedencia Field < pantalla < propuesta explícita y sin
aplicarse en modales; relaciones/modales de otros modelos usan la pantalla default;
transfer sólo en la default (export lee esa fuente).

Verificación (2026-11-25, Windows): TypeScript sin emisión aprobado; ESLint de los
archivos tocados aprobado; nuevas screens.test.ts 8/8 y screen-domain.test.ts 3/3;
test:modules 82/82, test:form-model 29/29, test:views 4/4, test:list-grouping 17/17,
test:form-navigation 13/13, test:access 21/21, test:applications 16/16. test:orm
131/132 y test:scaffold 10/12: las mismas fallas ocurren sin estos cambios (symlink
EPERM en Windows y proyecto aislado del scaffold). Sin navegador, servidor, build,
SQL, migraciones ni consultas a BD; la navegación real con sesión queda pendiente.

Aplicada en Directorio el mismo día a petición del usuario: `partner` declara
`contacts` (default; card+lista, type=contact, defaults type contact, vistas previas)
y `addresses` (lista; type en delivery/invoice, defaults type delivery, PartnerForm
como formulario y PartnerModal como modal). Menú: «Contactos» conserva `partner-list`;
«Direcciones» es `partner-addresses-list` (`?screen=addresses`). Sin migración ni SQL.

Comprobado en navegador (Windows, dev, sesión del usuario, sin escrituras): Contactos
igual que antes (2 registros, tarjetas/lista, enlaces sin `screen`); Direcciones con
título/menú activo propios, filtro aplicado (0 registros, coherente con `childIds`
vacío en ambos contactos), «Nuevo» con `?screen=addresses&returnTo=…`, alta con
Tipo = Entrega y breadcrumb de vuelta a Direcciones; alta desde Contactos con Tipo =
Contacto; `?screen=otra` → 404; sin errores de consola.

Guardado comprobado con autorización del usuario (2026-11-25): desde Direcciones se
creó en la base de desarrollo Windows «PRUEBA PANTALLAS - ENTREGA» (Empresa, Calle
de prueba, Tipo Entrega propuesto, principal RG ESTRUCTURAS DE ACERO). Tras guardar,
la URL del registro conserva `?screen=addresses`; el breadcrumb vuelve a Direcciones,
que lista 1 registro con enlace que conserva la pantalla. Contactos sigue con 2
registros sin incluirla y «Otras direcciones» del principal la muestra (1 registro).
Sin errores de consola. El registro de prueba se conserva; borrarlo es decisión del
usuario.

Documentación web (2026-11-25): /documentation pasa a tener dos guías con
navegación compartida (`src/app/documentation/DocumentationGuide.tsx`):
«Crear módulos» (/documentation, fuente docs/crear-modulos.md, sin cambios de
contenido) y «Backend» (/documentation/backend, fuente nueva docs/backend.md) con
manifest, screens, menús, dominios (operadores, `actor` de la sesión, createBy),
dominio de pantalla frente a rules, defaults y eject por pantalla. Sin tablas
Markdown: react-markdown no tiene remark-gfm instalado. Se comprobó que los
dominios con `actor.id`, `createBy` y `createdAt` compilan con compileCollectionDomain
(la respuesta previa al usuario dudaba de createBy; sí es válido). Verificado:
TypeScript, ESLint de la ruta y navegador (ambas guías, índice lateral, enlaces
entre guías, móvil y 1280px, sin errores de consola). El menú agrupado
Contactos → Directorio/Direcciones del manifest es edición del usuario sin commit.

Guía «Importar y exportar» (2026-11-25): /documentation/importar-exportar, fuente
docs/importar-exportar.md, en el grupo Backend de la barra lateral (las guías del
mismo grupo comparten encabezado). Explica claves simples/compuestas, transfer,
permisos, Many2one de 1/2/3 saltos (Ubicaciones real), Many2one fuera de la clave,
Many2many add/replace con clave simple y compuesta, One2many con líneas y
sublíneas, valores por tipo, errores comunes y límites. El módulo de práctica
«Tienda» (Cliente, Pedido, Línea, Entrega, Etiqueta, Producto) no existe en el ERP:
se compiló en memoria con composeModules junto a core/ubicaciones y el validador
aceptó sus contratos; los encabezados y los mensajes de error citados son los
reales. CodeBlock ahora etiqueta por lenguaje (Terminal, TypeScript, TSX, CSV,
Texto, JSON) en lugar de mostrar TypeScript para todo. Verificado: TypeScript,
ESLint y navegador (las tres guías responden 200, índice y etiquetas correctos);
dos 500 transitorios durante la edición, ya resueltos.

Corrección (2026-11-25): los filtros de colección de un Many2many (p. ej. Etiquetas
en Directorio) fallaban con «No se pudo consultar la relación»: relationLookup con
filter:true exigía el campo en list.fields (control añadido en 5422540), pero los
Many2many se publican aparte. Ahora acepta también los Many2many del modelo
(registry.ts). Comprobado en navegador: el lookup lista «cliente» y el filtro
«Tiene alguna de» se aplica (2 registros). TypeScript, ESLint, test:modules 82/82,
test:access 21/21 y test:list-grouping 17/17 aprobados.

Tarjetas clicables (2026-11-25, petición del usuario): en CardView toda la tarjeta
abre el registro con un enlace real estirado (RecordCard `clickable`, que sólo pasa
CardViewClient); sin fila «Abrir registro», también con renderCard (enlace invisible
debajo y contenido con pointer-events-none salvo a/button/input/label/select/textarea).
Kanban sin cambios. Comprobado en navegador con PartnerCard (sin pie; imagen, centro
y borde inferior caen en el enlace; clic abre el registro) y por render en servidor
de las cinco variantes. TypeScript, ESLint, test:views, test:collection-load y
test:form-model aprobados. Mismo día: ancho mínimo de columna de CardView y su
esqueleto de 18rem a 21rem (petición del usuario; 24rem se probó y quedaba
demasiado alargada). Navegador a 1920 px: 5 columnas de 371×149 px; con 24rem
móvil (1 columna) y 1366 px no desbordaban.

Anterior/siguiente en formularios (2026-11-25, petición del usuario: sólo dentro
de la página, sin cruzar paginación). FormView admite `pager`; ModelForm lo conecta
con recordPager.ts: useListView guarda los IDs de cada página (no agrupada) en
sessionStorage por URL y el formulario los busca por su returnTo. Guard de cambios
sin guardar en cada movimiento; conserva returnTo y `screen`. No aplica a kanban,
listas agrupadas, modales ni registros nuevos. Verificado: TypeScript, ESLint,
test:collection-load 8/8 (4 nuevas del pager), test:form-navigation 13/13,
test:form-model 29/29, test:views 4/4; navegador en Directorio: 1/3 con anterior
desactivado → 2/3 → 3/3 con siguiente desactivado, y con un cambio pendiente aparece
«Cambios sin guardar» (se eligió seguir editando y se revirtió; sin escrituras).

Pendientes de esta función:
1. Opcional: expulsar `PartnerAddressesForm` con `--screen=addresses` para un
   formulario de direcciones dedicado (hoy reutiliza PartnerForm).
2. Transfer por pantalla (pasar el ID a export/import) y tipado/autocompletado de
   `{ model, screen }`; sección en docs/crear-modulos.md (/documentation).

### User ↔ Partner: vínculo opcional manual (2026-11-25)

Decisión vigente del usuario: crear los contactos por separado en Directorio y
relacionarlos desde Usuarios sólo cuando sea necesario. Se retiraron la acción
crearContacto y el hook afterSave que sincronizaba avatarUrl → image. User y Partner
mantienen sus imágenes y datos independientes.

Código actual: src/modules/directory/models/user.ts conserva únicamente la extensión
UserDirectory con partnerId opcional, unique y onDelete Restrict. La vista
UserDirectoryForm conserva la inserción del usuario en group:otherInfoGroup y el
FieldMany2One editable. El manifest usa insertions.form; se respetaron los cambios
locales del usuario en UserForm (Notebook/Otra información), manifest, tema y layout.
Botón, useWatch e imports de acciones retirados; referencias regeneradas mediante
orm:generate -- directory --actions-only --write, sin consultar BD ni modificar SQL.

Antecedente histórico: a626650 implementó creación directa de Partner por una acción
sobre User y sincronización de imágenes por Prisma directo, omitiendo el servicio de
Partner. El usuario guardó después bc7224b. Este cierre retira esos comportamientos,
conservando el vínculo uno a uno y los registros existentes. La migración
20261125184206_sync_directory crea la tabla compañera directory_core_user, índices
y FK; se conserva íntegra. No se revierte el esquema ni se eliminan contactos,
vínculos o imágenes previamente copiados. No se confirmó en esta sesión la aplicación
de esa migración a desarrollo Windows: los archivos generados no acreditan su aplicación.

Pendientes vigentes:
1. Confirmar el resultado final de orm:sync/aplicación local de la migración si no
   está ya confirmado por el usuario. Esta retirada de métodos/botón no necesita DDL.
2. Comprobar en Usuarios → Otra información selección, cambio, limpieza y guardado
   de Contacto, rechazo de contacto ya vinculado a otro usuario y ausencia del botón
   Crear contacto. Guardar el usuario no debe cambiar la imagen del contacto.
3. Decidir sólo si surge una necesidad real si se desea un flujo entre servicios;
   context.save y sincronización automática dejan de ser requisitos de este caso.

Simplificación: se elimina la escritura cruzada con Prisma directo y la lógica
especial de duplicados por correo; el servicio de Directorio administra las altas y
el guardado habitual de User administra el vínculo con autorización y unicidad.
Criterio de aceptación: vincular contactos existentes sin crearlos ni modificar sus
datos desde Usuarios. Sin navegador ni comprobación de persistencia en este cierre.

Verificación de esta retirada (2026-11-25, Windows): TypeScript sin emisión ni
incremental aprobado; ESLint focalizado de modelo/vista aprobado y git diff --check
sin errores. Sin SQL, consultas a BD, borrado de datos ni commit/push/pull.

## Punto de continuación anterior: Directorio y UI (2026-11-24)

Puesta al día contrastada con documentación, fuentes y Git. Rama codex/partner,
HEAD 4821b76 (punto de progreso); los cambios de UI, modelos, artefactos y
migraciones descritos en el cierre anterior ya están incluidos en ese commit.
El árbol local conserva la guía cerrada de Otras direcciones y la corrección de
alcance del dominio: define.ts, registry/service, manifest, modelo/vistas de Partner,
pruebas y documentación. PartnerModal y la regresión de dominios son archivos nuevos
sin commit. Conservar todas las ediciones. El siguiente pendiente solicitado es
implementar screens; su diseño se documenta, todavía sin iniciar esa función.
Esta actualización sólo registra continuidad;
sin commit/push/pull. Este punto sustituye como estado actual las descripciones
de Directorio del 2026-11-23; esas secciones conservan su evidencia histórica.

### Implementado durante esta sesión

- Many2one y su buscador modal sin placeholder predeterminado; One2many no tenía
  placeholders propios. Búsqueda/selección y mensajes de colección vacía intactos.
- FormMediaLayout reutilizable y adaptable, con media, posición, ancho y ancla
  media:<id>. inside añade a la columna de campos; before/after/replace actúan
  sobre el layout completo. Directorio usa actualmente id="formMedia", por lo
  que el destino es media:formMedia (el id inicial form-media ya fue renombrado
  por el usuario). La demo mantiene su propio id form-media.
- density normal/compact en ModelForm/FormView/FormLayout; PartnerForm y la vista
  BusinessactivityForm actual activan compact. Medidas, límites y comprobaciones
  en la sección de densidad inferior. Demos /sample#form-media-layout y #form-density.
- /documentation incluye Notebook/NotebookPage y densidad; docs/crear-modulos.md
  sigue siendo su fuente única. Contratos específicos enlazados más abajo.

### Directorio actual, fuentes y confirmación del usuario

El usuario amplió el módulo con PartnerTags y BusinessActivity, registrados como
partnertags y businessactivity. Nombres de destino: DirectoryPartnertags y
DirectoryBusinessactivity; derivan de las claves del manifest, no del casing de
las clases. Menú Contactos y Configuración → Etiquetas / Actividad empresarial.
depends conserva sólo ubicaciones; core/User es dependencia implícita.

Partner tiene tagIds Many2many (máximo 10, create:true), activityIds Many2many
(máximo 3), parentId autorrelacional y saleUserId/purchaseUserId hacia User activo.
parentId excluye sólo el propio registro; el filtro que excluía type="contact" fue retirado. El modelo
conserva dirección encadenada y beforeSave que arma completeAddress. No se añadió
creación/sincronización automática de usuarios o contactos. PartnerTags normaliza
name con trim/minúsculas. BusinessActivity declara name, description, code único
opcional, parentId y active; @displayName("parent.name", "name") concatena
«Padre / Nombre», sin resolver recursivamente todos los ancestros.

PartnerForm conserva FormMediaLayout, datos fiscales, etiquetas/actividades y
pestañas Otras direcciones (colección childIds en modal), Ventas, Compras y Otra
información. PartnerCard ya usa ListCellValue con widget many2one para Estado y
Municipio, reutilizando $labels del servidor; renderCard recibe IDs, no objetos
relacionales completos. Manifest publica ocho campos: image/name/phones/street/
streetNumber/vat/provinceId/countyId. completeAddress sigue en el modelo pero ya
no está publicado ni presentado en esa tarjeta. Card inicial y Lista estándar
siguen habilitadas. Función exportada de PartnerCard aún se llama PartnerList.

El usuario cambió el tema de corporate a cmyk en globals.css y layout.tsx;
dark sigue declarado. No revertir ni atribuir ese cambio a la densidad.
Existen esquemas/artefactos y migraciones locales de las ampliaciones; esta lectura
no acredita cuáles están aplicadas ni su persistencia en Windows u otras máquinas.

### Comprobación funcional confirmada (2026-11-24)

El usuario confirma comprobados en la aplicación real el guardado, las relaciones
y las presentaciones de Directorio. Se retira ese punto de los pendientes vigentes.
Es evidencia reportada por el usuario; el agente no repitió esas pruebas ni consultó
la BD. La confirmación no acredita el historial exacto de migraciones ni su
aplicación en otras máquinas. No repetir la verificación como requisito para
continuar, salvo que nuevos cambios o fallos lo justifiquen.

### Otras direcciones: guía cerrada (2026-11-24)

Guía ejecutada por el usuario sobre el mismo modelo Partner. childIds declara
Fields.One2many("DirectoryPartner", { inverse: "parentId", readonly: true,
label: "Otras direcciones" }); la pestaña presenta ModelChildCollections con
name="childIds" y openIn="modal". Es consulta paginada, fuera del borrador/guardado
del principal; parentId se propone al crear y cada dirección guarda por separado.
La FK ya existía; esta relación por sí sola no añade otra columna SQL.

Se detectó y reprodujo que defineModule rechazaba la autorrelación de consulta,
aunque la guía de modales la ejemplificaba. El usuario retiró child === parent
únicamente del validador de childCollections; las líneas editables conservan su
restricción y los demás controles de la inversa siguen vigentes. La declaración
autorrelacional y childIds real se comprobaron en memoria sin BD.

El usuario completó la prueba guiada de alta/edición con el formulario reutilizado.
Después ejecutó eject:view para modal: PartnerModal.tsx registrado en views.modal.
La vista dedicada usa ModelForm compacto con nombre, partnerType, type, correo,
teléfono, principal en lectura, dirección/ubicaciones y ModelExtensions. Sin
childIds, pestañas, imagen ni responsables. El bloqueo de parentId es presentación;
completeAddress permanece derivado en beforeSave y los valores omitidos se conservan.
views.modal aplica a los modales de Partner, no sólo al abierto desde esta pestaña.

Alcance acordado: un nivel, principal → direcciones adicionales. validateParent,
constraint async sobre parentId, permite principal sin padre y direcciones bajo
un principal; rechaza autorreferencia, destino inexistente, padre que ya tiene
padre y convertir un contacto con hijos en hijo de otro. Se ejecuta en el pipeline
de guardado con context.tx; esta lógica no requiere migración. No se añadió la
constraint a BusinessActivity ni se limpiaron datos existentes automáticamente.

Verificación actual del agente: 7 casos del método real con tx simulado aprobados
(sin padre, alta/edición válidas y cuatro rechazos); TypeScript sin emisión/archivo
incremental y ESLint focalizado de modelo, vistas y manifest aprobados. Pruebas de
nested/form-view 7/7 y git diff --check aprobados. Sin nuevas consultas a BD, SQL,
subidas, navegador ni pruebas de concurrencia/persistencia de esta ampliación.

Cierre solicitado por el usuario el 2026-11-24 tras completar la guía. Quedan
implementadas la colección autorrelacional, alta/edición en modal dedicado y
validación de un solo nivel. El ejercicio queda cerrado; no repetirlo ni iniciar
otra ampliación por este cierre. La evidencia del agente mantiene el alcance
anterior: no se ejecutaron nuevas pruebas de navegador, persistencia o SQL.

Se explicó el recorrido de parentId: inverse → defaults de la colección →
ModelFormModal → contexto React de presentación → valores iniciales de ModelForm.
Al guardar viaja en values.parentId; el context del servidor aporta tx/actor/
operación/identidad. Los defaults se aplican al crear; editar carga el valor guardado.
El campo readOnly del modal limita la presentación, no cambia la política servidor.

### Dominio principal separado de childIds (2026-11-24)

Corrección solicitada tras cerrar la guía: un domain type=contact en el modelo
Partner también recortaba childIds y ocultaba Entrega/Facturación. La consulta
readonly reutilizaba defineListAction, que combinaba el dominio principal del
servicio con la inversa. Ahora childCollectionList usa defineChildListAction:
una fuente interna vinculada a una inversa Many2one pública y un ID válido del
padre, que conserva la consulta compartida y omite sólo el dominio principal.
La comprobación de lectura del padre/campo, permisos y reglas del hijo, política
de campos, filtros, conteos y paginación permanecen en sus rutas autorizadas.
No hay opción enviada por el navegador para elegir u omitir este alcance.

Partner declara domain: d => d.eq("type", "contact"). Lista/Card principales
muestran contactos; childIds consulta todos los tipos permitidos por sus reglas
bajo parentId del contacto abierto. Kanban y defineListAction propios conservan
el dominio principal. No cambia la lectura individual ni el guardado.

Verificación: copia aislada aprobada antes de aplicar. Sobre las fuentes finales,
TypeScript sin emisión/incremental, ESLint focalizado y 20 pruebas de servicio/
dominios aprobados (4 regresiones nuevas y 16 existentes), con repositorio y
tx simulados. Cubren aislamiento por padre/reglas, Entrega/Facturación, filtros,
conteo/paginación, rechazo de parámetros manipulados y autorización. Las 74 pruebas
de módulos quedaron aprobadas: 73 en la suite inicial y la prueba de CLI modal al
repetirla con permiso para crear/limpiar su carpeta temporal, antes bloqueada por
el sandbox. Guías, comentario del contrato y git diff --check actualizados.
Sin SQL, migración, generación de modelos ni consultas a BD; pendiente comprobar
este ajuste concreto en la interfaz real. El cierre de la guía se conserva.

### Siguiente implementación: pantallas nombradas (2026-11-24)

El usuario pide guardar el avance y poner como siguiente pendiente la propuesta
screens por modelo, motivada por dos listas/formularios distintos para la misma
entidad. La sintaxis mostrada en la conversación es ilustrativa; screens,
defaultScreen y menu.screen aún no existen en el framework.

Diseño propuesto: objeto screens indexado por ID; cada pantalla reúne etiqueta,
view inicial, domain y defaults, más views list/card/kanban/form/modal con loaders
diferidos. Menú sólo referencia modelo+screen. Conservar la pantalla al abrir,
guardar y volver, con dominio/defaults resueltos en servidor y publicación/permisos
del modelo intactos. Los manifests actuales deben continuar como pantalla default.
Primera versión sin acciones de navegación separadas. Documentar/validar fallbacks,
selección de destino modal/relacional y precedencia de defaults antes de cerrar API.

Plan y criterios en [Pantallas nombradas por modelo](ideas/pantallas-modelos.md).
Este guardado actualiza sólo documentación y AGENTS; no implementa pantallas ni
modifica código de aplicación/framework. Se mantienen las comprobaciones históricas
registradas: TypeScript, ESLint y 94 pruebas de la corrección anterior aprobadas;
sin repetirlas por este cambio documental. git diff --check comprobado al cierre.
Sin commit/push/pull ni SQL.

### Pendientes al retomar

1. ~~Implementar pantallas nombradas screens~~: implementado el 2026-11-25; ver el
   punto de continuación vigente arriba.
2. Si se mantiene la jerarquía de BusinessActivity, añadir su validación contra
   ciclos de varios registros. La protección de un nivel en Partner ya está
   implementada; la clase BusinessActivity aún no declara esa constraint.
3. Sigue pendiente el ajuste de formato RFC descrito en su sección: ambas ramas
   conservan [A-Z0-9]{3}, en lugar de [A-Z0-9]{2}[0-9A]. No se modificó por adelanto.
   Validación de varios correos/teléfonos y grupos/permisos de Directorio quedan
   para definir con el caso real; no fueron implementados por estas explicaciones.
4. Limpieza opcional: renombrar la función PartnerList de PartnerCard y retirar
   imports de tipos sin uso en los nuevos catálogos cuando se revise su código.
   Aceptación: mismos contratos/presentación, sin regenerar vistas personalizadas.

Los pendientes generales ya registrados conservan su alcance: acciones por
selección en listas, tipado base+extensión, distribución de módulos, estrategia
de entornos, visibilidad de páginas/presentaciones, agrupación relacional/fechas,
limpieza segura de imágenes y portabilidad Windows. No se iniciaron por esta sesión.

Evidencia previa de esta sesión: TypeScript y ESLint focalizado, test:form-model
29/29, render de inserciones y comprobaciones de navegador en demos ficticias,
detalladas en las secciones inferiores. Esa evidencia es anterior a las últimas
ediciones del usuario (incluido tema y tarjeta); no se repitió una suite completa,
build, SQL ni pruebas autenticadas al guardar este punto. Verificación de este
cierre documental: git diff --check aprobado; sin tocar código ni datos.

## Densidad compacta de formularios (2026-11-24)

ModelForm, FormView (por herencia de props) y FormLayout admiten density normal o
compact. Opt-in activado en PartnerForm de Directorio, preservando los cambios
actuales del usuario. Variables CSS locales por formulario, sin provider nuevo;
normal restablece tokens. Inputs/selects 32px, gap de composición 8px, gap block
4px, padding FormGroup 12px, radios compactos y Many2many flexible. Texto habitual
14px y labels inline de 112px conservados. Los tamaños explícitos prevalecen sobre
el token de daisyUI; no se reduce imagen, textarea, header/statebar/auditoría.
Stack conserva su distribución de hasta tres columnas con el gap correspondiente.

Demo /sample#form-density con RHF/Zod y selector normal/compact sin remontar,
datos ficticios y validación local sin persistencia ni subidas. Guía publicada en
docs/crear-modulos.md; contrato en ui/form/FormLayout.md y enlaces en FormView,
Notebook y FormMediaLayout.

Verificaciones Windows: TypeScript y ESLint focalizado aprobados; test:form-model
29/29, git diff --check aprobado. Navegador: normal 40px/16px de gap/16px padding;
compact 32px/8px/12px con fuente 14px, radios de 32px y Stack en dos columnas.
Alternar densidad conserva el nombre dirty; nombre vacío se rechaza, corregirlo
valida y deja el formulario limpio. A 375px y 320px sin overflow de la demo;
formulario normal vecino mantiene controles de 40px. One2many conserva clases
explícitas móviles de 32px y tabla desktop 32px/14px. La última corrección del token
de altura se comprobó en navegador para respetar h-* personalizados. Sin nuevo
build, prueba autenticada de Directorio, SQL, generación ni escrituras reales.
Las modificaciones de modelos/migraciones del usuario son independientes de este
cambio y no se ejecutaron ni revirtieron como parte de su implementación.

## Notebook y NotebookPage en /documentation (2026-11-24)

Guía añadida a docs/crear-modulos.md, fuente única de /documentation e índice
automático: formulario de Notas con campos existentes, props, selección controlada,
descriptores pages desde servidor, anclas notebook/page e inserciones, composición,
conservación de borradores, errores RHF y teclado. Enlace a /sample#notebook.
No modifica componentes, modelos ni vistas de negocio. Metadatos de la página
actualizados. Verificación: sintaxis de los cuatro bloques TSX mediante TypeScript,
ESLint de la página y git diff --check aprobados; navegador comprueba el apartado,
su entrada en el índice y los ejemplos publicados. Sin build, SQL, generación ni
pruebas nuevas del comportamiento de Notebook; se contrastó la guía con sus fuentes.

## FormMediaLayout reutilizable (2026-11-24)

Ampliación posterior: con id publica el destino media:<id> mediante el hook
compartido useInsertionAnchor. Admite before/after/replace sobre el layout completo
e inside al final de la columna de campos. El id="form-media" añadido por el
usuario en Directorio se conserva y ahora es direccionable. Demo ampliada con
campo opcional insertado y validación en el mismo RHF. Contratos actualizados.
Verificación: 11/11 pruebas de inserciones (incluye render, orden, sustitución y
contexto RHF de media), TypeScript, ESLint focalizado y git diff --check aprobados.
Sin nueva prueba de navegador para esta ampliación ni escrituras de BD/generación.

Nuevo componente de composición en ui/form: slot media y children, posición
left/right y mediaWidth opcional (auto, longitud CSS o píxeles). Dos columnas desde
32rem del ancho del componente, apiladas con imagen arriba por debajo del umbral;
separación de 16px y alineación superior. Sin formulario/contexto RHF nuevos ni
cambios de FieldImage. Directorio lo usa para imagen y tipo/nombre/correos/teléfonos;
RFC/CURP siguen debajo a todo el ancho del grupo. Contrato en
[FormMediaLayout](../src/components/ui/form/FormMediaLayout.md).

Demo /sample#form-media-layout con RHF/Zod, posición/ancho, envío local y reset.
TypeScript, ESLint focalizado y git diff --check aprobados. Navegador: a 1280px
columna visual auto de 104px junto a campos; derecha con 10rem produce columna de
160px. A 375px se apila sin overflow del layout. Envío local valida nombre ficticio
e imagen null; reset ejecutado. Sin subir imágenes ni guardar datos reales,
sin comprobar el formulario autenticado de Directorio ni ejecutar SQL/generación.

## Relaciones sin placeholder predeterminado (2026-11-24)

FieldMany2One deja vacío el input sin selección, sin «Buscar y seleccionar…»;
el buscador del modal tampoco añade placeholder. Se retira el texto explícito
de la demo Many2OneSample. Se conserva la prop opcional para vistas personalizadas,
así como búsqueda, selección, etiquetas accesibles y autocomplete off.
FieldOne2many no tiene placeholders propios: sus celdas Many2one heredan el cambio;
el mensaje de colección vacía permanece. ESLint de los tres TSX modificados y
git diff --check aprobados. Sin nueva prueba de navegador, BD ni generación.

## Puesta al día en Windows (2026-11-24)

Revisados AGENTS.md, README, continuidad, historial Git y fuentes de los módulos,
núcleo y Directorio. Rama codex/partner, HEAD 4bc81a9; árbol limpio al comenzar.
Ese commit incorpora el avance de Directorio descrito abajo, incluidas sus vistas,
artefactos y migraciones. El registro de módulos contiene ubicaciones y directory;
core declara sólo User. La lectura del código confirma Card inicial, Lista estándar,
formulario personalizado y completeAddress calculado en beforeSave.

Siguen sin nueva comprobación el navegador, la persistencia y las migraciones de
Directorio en esta máquina. El patrón RFC conserva [A-Z0-9]{3} y su ajuste sigue
pendiente. Próximo paso del ejercicio: verificar las presentaciones y el guardado
real cuando se retome, sin adelantar modelos, permisos ni automatismos. Esta revisión
sólo corrige documentación; git diff --check aprobado, sin pruebas de código,
generación, SQL, acceso a BD ni commit/push/pull.

## Directory: Card, dirección completa, menú y multivista (2026-11-23)

Estado comprobado en fuentes: directory.partner declara 19 campos. El manifest
publica explícitamente image, name, phones, street, streetNumber, vat y
completeAddress en list.fields. Esto resuelve el error de image, que quedaba fuera
de los primeros 12 campos de la política automática; el límite sigue intacto.
Los campos publicados se comparten entre Lista y Card; columns sólo presenta.

PartnerCard.tsx contiene el renderCard personalizado: imagen lg (96 × 96) a la
izquierda y nombre de presentación, teléfonos, dirección completa y RFC a la
derecha. Conserva widget image. El archivo fue renombrado desde PartnerList;
su función exportada aún se llama PartnerList, sin afectar al import por defecto.
Renombrar esa función a PartnerCard es una limpieza opcional, no un bloqueo.

El manifest declara view: "card", views.card con loader de PartnerCard,
views.list: true y el formulario personalizado. Lista estándar ya está habilitada;
no existe actualmente PartnerList.tsx ni hace falta para esa presentación.
Personalizar la tabla con un archivo propio queda para cuando el usuario lo
requiera. Menú explícito menu: { Contactos: "partner" }.

La multivista comparte datos/política y muestra el selector al disponer de varias
presentaciones. Orden fijo del selector: Lista → Tarjetas → Kanban (sólo las
habilitadas), independiente del orden del objeto views. Selección: ?view válido
en URL → view del modelo → list si se omite view. Cambiar presentación conserva
búsqueda/filtros/orden y reinicia paginación, agrupación y selección. Contrato en
[colecciones de modelos](colecciones-modelos.md).

completeAddress es Text persistente opcional, maxLength 500. beforeSave async
concatena calle+número exterior, CP, municipio, estado y país; consulta sólo name
de los tres destinos con context.tx, omite partes vacías y devuelve null si todo
está vacío. normalize corre antes. Se recalcula al guardar cada contacto; renombrar
un catálogo por separado no recompone direcciones guardadas ni rellena registros
antiguos automáticamente. El esquema generado declara VARCHAR(500), y existen
migraciones locales para alta/ampliación del campo; esto no acredita su aplicación
a la BD ni a otras máquinas. No es compute persistido del framework.
PartnerForm ya incluye los cuatro controles Many2one de ubicación.

Verificaciones de esta sesión: la corrección inicial de publicación pasó
TypeScript, ESLint focalizado y 8 pruebas de colección. Tras las ediciones del
usuario, comprobación actual en memoria del manifest: 19 campos, 7 publicados,
Card inicial y alternativas list/card con selección por URL. beforeSave real
comprobado con tx simulado en dos casos ficticios (dirección completa y vacíos);
no acredita persistencia ni permisos de consultas reales. No se repitieron tsc ni
ESLint sobre estas últimas ediciones. Sin BD, SQL, generación, subidas ni navegador.

Pendientes inmediatos: comprobar Card/Lista, selector, retorno y guardado real de
completeAddress al crear/editar, incluida dirección incompleta y vacía; confirmar
migraciones aplicadas en el entorno de trabajo antes de atribuir persistencia.
Validación RFC pendiente descrita abajo. La mejora general de selección automática
de columnas continúa separada; el caso concreto de Directory ya está resuelto.

## Validación guiada de RFC y CURP en Partner (2026-11-23)

El usuario añadió normalize para trim/mayúsculas de vat/curp y constraints
validateRfc(vat,partnerType) y validateCurp(curp), usando ModelValidationError
como Err. Ambos campos permanecen opcionales. RFC comprueba formato por tipo y
calendario con base 2000 para el año abreviado; CURP comprueba estructura, entidad,
fecha y siglo según posición 17. El usuario eligió seguir con formato/fecha del
RFC sin bloquear por cálculo de dígito verificador. CURP tampoco calcula checksum
ni consulta RENAPO. Sin tratamiento especial de RFC genéricos en esta versión.

Verificación de las declaraciones reales: 13 casos ficticios en memoria mediante
contract.normalize/constrain, con errores asociados al campo, vacíos, normalización,
RFC por tipo, fechas imposibles, bisiestos CURP 1900/2000 y estructura/entidad.
Fixture eliminado, sin BD ni guardados. ESLint focalizado aprobado. TypeScript
falló inicialmente por tipos .next obsoletos de la ruta retirada de Contactos;
next typegen regeneró sólo tipos locales y tsc pasó después. Sin build ni SQL.

Pendiente inmediato comunicado en la guía: el patrón de RFC entregado inicialmente
admite cualquier letra final. Ajustar en ambas ramas [A-Z0-9]{3} a
[A-Z0-9]{2}[0-9A], conforme al tipo RFC del XSD del SAT; sigue siendo validación
de formato sin calcular el verificador. El caso ficticio con Z final demuestra
la aceptación actual; no se editó el modelo del usuario para corregirlo. Después,
comprobar errores y conservación del borrador desde el formulario real.

## Fields.Image en /documentation (2026-11-23)

Añadido el apartado «Campos de imagen con Fields.Image» a docs/crear-modulos.md,
publicado en /documentation con entrada automática en el índice. Incluye modelo
mínimo, folder, persistencia de URL HTTPS, required/tracking opcionales y maxLength
de URL; FieldImage normal/avatar, shape y uploader heredado de ModelForm. Explica
sincronización y configuración privada de Cloudinary en .env.local, subida antes
de guardar la URL y conservación del archivo remoto al quitar/cancelar.

Verificación puntual Mac: extraído y ejecutado en memoria el modelo de la guía,
comprobando carpeta, default vacío, URLs válidas, rechazo de HTTP/credenciales y
required; sintaxis de los bloques TSX comprobada. Fixture temporal eliminado,
sin BD ni subidas. ESLint focalizado y git diff --check aprobados. Navegador
integrado verifica sección, índice y ejemplos normal/avatar. Sin build, SQL,
configuración de credenciales ni cambios al modelo del usuario.

## Fields.Selection en /documentation (2026-11-23)

Añadido por solicitud del usuario el apartado «Campos de selección con
Fields.Selection» a docs/crear-modulos.md, fuente de /documentation e índice
automático. Ejemplo Persona/Empresa de Directorio: value/label, default, tracking,
nulabilidad y required sólo cuando el negocio lo exige. Incluye FieldSelect
heredando opciones, presentación dropdown/radios, nota de statebar, comandos de
sincronización y separación de colores/badge de las opciones del Field.

Verificación puntual Mac: modelo del ejemplo extraído y ejecutado en memoria
en fixture temporal eliminado; defaults, valores válidos/inválidos, null y required
comprobados, y sintaxis de los bloques TSX revisada. ESLint de la página y
git diff --check aprobados. Navegador integrado muestra el apartado, enlace de
índice, bloques y explicaciones como listas (Markdown de la página no interpreta
tablas GFM). Sin build, SQL, instalación de Directorio ni pruebas persistentes.
El modelo del usuario no se modificó por esta documentación.

## Punto de continuación: Directory (2026-11-23)

Al guardar este punto el 2026-11-23, la rama era codex/partner, HEAD 9244e34,
con cambios del usuario sin commit. La retirada del Partner nativo y User autónomo
están en 337af62; la declaración inicial de directory está en 9244e34. El avance
posterior quedó incorporado en 4bc81a9, comprobado el 2026-11-24 con árbol limpio.
Los detalles del avance y las comprobaciones están en la sección Directory: Card,
dirección completa, menú y multivista.

Partner → directory.partner / DirectoryPartner mantiene partnerType obligatorio
sin default, type inicial contact, active true y displayName basado en name.
Depende de ubicaciones; countryId → País, provinceId → Estado con dominio por
país, countyId → Municipio por estado y townId → Localidad por municipio; los
cuatro campos son opcionales. El modelo conserva crossStreets y zipNumber Text,
tracking de dirección, normalización y constraints de RFC/CURP/CP del usuario.
completeAddress añade el campo 19 y su armado antes de guardar.

El ledger local registra directory y sus artefactos; esquema/migraciones locales
incluyen ubicaciones y completeAddress VARCHAR(500). Se comprobaron sólo archivos,
no estado de aplicación de migraciones ni datos persistidos. La evidencia histórica
de pruebas anteriores conserva su alcance; no atribuirla a todas las ediciones
posteriores del usuario.

Siguiente paso del ejercicio: validar el formulario y las dos presentaciones en
el entorno real, conservando el ritmo del usuario. Lista estándar ya funciona por
configuración; una lista TSX personalizada es opcional y queda para después.
Revisar el ajuste pendiente del patrón RFC indicado arriba. Acordar separación y
validación de varios correos/teléfonos cuando lo requiera el caso. No añadir campos,
relación con User ni automatismos por anticipación. Grupos/permisos de negocio
siguen pendientes de definición explícita; el menú no concede acceso.

Pendientes vigentes separados del ejercicio:

1. Acciones de modelo por selección de lista: referencias tipadas, recorrido por
   registro en servidor, parámetros comunes y lote atómico. Sigue como propuesta;
   [contrato](ideas/acciones-formulario.md#pendiente-acciones-de-modelo-por-selección-en-listas-2026-11-23).
2. Tipado compuesto de vistas completas base+extensión, para sustituir
   Record<string, unknown> sin alterar composición ni permisos.
3. Revisar publicación de columnas cuando el límite de 12 y el orden excluyan
   campos solicitados. Motivo: caso anterior de active/estadoId en el piloto;
   aceptación: selección de campos predecible y explícita conservando límites y
   política del servidor. Directory ya publica siete campos explícitos y resuelve
   su caso de image; queda sólo evaluar una mejora general con un caso nuevo,
   sin ampliar el límite por anticipación.
4. Vincular User y contactos de Directorio sólo cuando se concrete el caso.
   La creación automática de contacto desde extensión/hook aún no está diseñada
   ni implementada; definir atomicidad, permisos, duplicados y composición de hooks.
5. Distribución de módulos entre proyectos, estrategia de entornos, visibilidad
   de NotebookPage/presentaciones, limpieza segura de imágenes, agrupaciones por
   relaciones/fechas y portabilidad de fixtures Windows conservan sus contratos.
   Compute persistido y ampliaciones de índices se evalúan con un caso real;
   actualmente no existe index:true para Fields ni índices normales declarables.
6. Los cinco [conceptos de Django](ideas/conceptos-django.md) son sugerencias:
   chequeos, efectos después del commit, consultas reutilizables, comandos por
   módulo y aplicaciones distribuibles. No son implementaciones activas.

FormButton confirm y apertura tipada desde TSX están implementados; no volver a
listarlos como desarrollo pendiente. Evaluar su ergonomía al usarlos en una app
real. La revisión del modal del antiguo contactosextra ya no aplica al piloto
retirado. No recrear ese módulo ni adelantar Directorio por este guardado.

## Retirada de core.partner y User autónomo (2026-11-23)

Autorizado por el usuario después de desinstalar contactosextra como piloto.
Sólo core.user permanece nativo: nombre/correo/teléfono/avatar se almacenan en
users. Retirados el registro/clase de Partner, la app y rutas de Contactos,
proveedores manuales de Partner y sincronización de revisiones delegadas.
Autenticación, Perfil, Usuarios, autores/auditoría y generadores consultan User.
Las restricciones del creador siguen sus campos de User; pruebas específicas
comprueban que ocultar su nombre no concede lectura por la ruta de auditoría.

La migración 20261123220000_user_standalone_profile copia perfiles a users, avanza
updatedAt y retira la FK a partners; no elimina datos. Conserva partners como
LegacyPartner ignorado por Prisma Client y partner_id como legacyPartnerId
histórico no publicado. Al cerrar esa retirada, Directorio aún no existía; su
declaración posterior se describe arriba. No se añadieron relaciones ni automatismos
por la retirada. Contrato/activación en [User autónomo](user-autonomo.md).
Esta decisión sustituye el diseño anterior de Partner compartido del núcleo y
deja sin objeto la revisión pendiente del modal real del piloto retirado.
Los ejemplos vigentes de /documentation usan Biblioteca; los diseños antiguos
de Contactos se identifican como históricos.

Estado de la base Windows: migración aplicada con aprobación explícita del usuario.
Preflight sin intentos fallidos; db:deploy aplicó únicamente
20261123220000_user_standalone_profile. Comprobación posterior mediante conteos y
huellas internas: 4 cuentas y 6 contactos históricos intactos, credenciales,
permisos de cuenta, sesiones e IDs de enlace conservados; cero perfiles diferentes
de su origen y FK retirada. Prisma Client 7.10.1 regenerado; migrate status confirma
83 migraciones al día. No se borraron registros. Reiniciar dev si estaba abierto;
no asumir aplicación en otras máquinas ni producción.
Comprobación posterior de sólo lectura con el código actual: core registra sólo
User, rechaza core.partner y abre Usuarios y Perfil con contrato válido, sin hash
ni legacyPartnerId publicados. Sin login real de navegador ni subida Cloudinary;
la carpeta remota existente se conserva para no exigir cambios del preset.

Verificación actual: Prisma validate/generate y TypeScript/ESLint focalizado
aprobados. Prueba de migración en esquema sintético aprobada: copia con/sin
contacto, avance de revisión, credenciales/sesiones/enlaces intactos, contactos
sin usuario conservados y nueva cuenta independiente. Integración core temporal
aprobada: altas, extensión CRM de User, relaciones de otro módulo, permisos,
contraseña, sesión, lastLogin y concurrencia Usuarios/Perfil; proyecto y esquema
eliminados. Integración domains temporal aprobada y limpiada: búsquedas autorizadas,
extensiones/colecciones de User, identidad, revisiones, hooks y rollback.

Las pruebas focalizadas de autenticación, servicio, User nativo, consultas/listas,
presentación relacional generada y restricciones del creador pasaron. La suite
amplia no se declara íntegramente aprobada: mantiene el fallo conocido de symlink
de archivo en Windows. Eject y referencias de acciones/formularios pasaron 3/3
secuencialmente tras dar 90 s al compilador del fixture y mostrar su error de
proceso en la aserción (antes agotaba 30 s bajo carga). No se omitieron aserciones.
Applications pasó 16/16 al ejecutarlo con React cliente, como indica su comando
(react-server no sirve para Lucide). Integración HTTP aprobada con build Next:
login, altas/edición de Usuarios, Perfil, contraseña, permisos, sesiones, ruta de
Contactos retirada y tema; proyecto/esquema eliminados. El fixture se corrigió
para copiar docs y reconocer notFound transmitido con HTTP 200 de Next.
Formularios y navegación pasaron 41/41 tras adaptar los proveedores de selección.
Integración completa del framework aprobada: persistencia/evolución, relaciones,
auditoría, filtros/grupos, concurrencia, hooks e historial; orm:sync con cancelación,
continuación, evolución, fallo de tipos y repetición; restricciones SQL y guardas
de longitud/duplicados/nulos/drift/carrera; create:model/create:views con rutas,
modal, listas/tarjetas/kanban y persistencia autorizada. Proyecto y esquema
temporales eliminados. TypeScript final y git diff --check aprobados.

Simplificación aplicada: un solo perfil y una revisión por cuenta, sin writes
delegados ni invalidación cruzada de dos tablas. Fixtures copian docs para el build
de /documentation; tsconfig excluye .legacy-test-* para no compilar proyectos
temporales como fuentes de la app principal. No se hicieron commit/push/pull.

## Sugerencias de Django registradas (2026-11-23)

Por petición del usuario se registran cinco sugerencias, sin iniciar implementación:
chequeos del proyecto, operaciones después del commit, consultas de negocio
reutilizables, comandos propios de módulos y aplicaciones distribuibles.
Esta última enlaza el pendiente existente, sin duplicar su estrategia.
Motivos, condiciones y criterios de aceptación en
[Conceptos de Django](ideas/conceptos-django.md).

Chequeos del proyecto se recomienda como primera idea por evaluar por los problemas
recientes de publicación e inserciones; no cambia prioridades acordadas.
Siguiente: retomar cada sugerencia con un caso real y concretar su alcance antes
de implementar. Cambio sólo documental, revisado con git diff --check;
sin nuevas pruebas de código, generación, migraciones ni acceso a BD.

## Confirmación opcional de FormButton (2026-11-23)

Implementado por autorización del usuario: confirm?:string en FormButton, consumido
por el ciclo de FormView sin enviarlo al DOM. useAlerts pregunta antes de parámetros,
validación, guardado y acción. Cancelar cualquiera de los pasos no escribe ni limpia
borradores. Sin texto mantiene el flujo anterior. Un lock síncrono cubre todos los
pasos; al volver de diálogos se comprueban montaje, identidad/modelo, disponibilidad
y bloqueos vigentes. El estado dirty proviene de la suscripción vigente de RHF,
para conservar guardar→acción después de la espera. No cambia metadata @action,
Server Actions, servicios, permisos, revisiones, transacciones ni reintentos.

Demo ficticia /sample#form-actions permite comparar con/sin confirm y simular fallos
de guardado/acción. /sample#action-parameters muestra confirmación antes de argumentos.
Ejemplo añadido a /documentation#confirmar-antes-de-ejecutar-una-accion; contratos
actualizados en FormView.md, acciones-formulario y acciones-parametros.
No se habilitaron preguntas en vistas reales de Contactos ni se alteraron los cambios
del ejercicio del usuario (active, acciones, inserciones y artefactos de Prisma).
No requiere SQL, generación de acciones ni modificación de datos de negocio.

Comprobación Windows para este cambio: TypeScript y ESLint focalizado aprobados;
formularios 28/28 y navegación 13/13. Tipos negativos comprueban que confirm sólo
acepta texto, y render estático verifica que no llega como atributo HTML.
Build aprobado fuera del sandbox con los tres avisos previos de tracing del gestor.
Navegador en demos ficticias: cancelar conserva texto dirty y log vacío; aceptar
produce guardado→acción con la revisión recién guardada; fallo de guardado conserva
borrador y no ejecuta; sin confirm se ejecuta directamente. Con parámetros,
cancelar la confirmación no abre argumentos; cancelar argumentos no escribe;
aceptar ambos produce guardado→acción. Fallo posterior de acción conserva nombre
y revisión previamente guardados, comprobado con el log de la demo. Se verificó
la sección nueva de /documentation en el navegador. Pruebas sin datos reales ni nueva integración
de BD, porque el cambio es cliente y conserva los servicios existentes.
La revisión visual detectó y corrigió una lectura obsoleta de isDirty tras esperar:
se usa el snapshot vigente de useFormState antes de decidir si guardar.

Siguiente: usar la prop en las vistas que el usuario elija. Las acciones de lista
por selección permanecen pendientes, con su contrato separado debajo.

## Pendiente registrado: acciones por selección en listas (2026-11-23)

El usuario acepta registrar la propuesta de publicar referencias tipadas mediante
selectionActions en la vista, con habilitación explícita de la acción en el modelo
(list:true provisional). El framework recorre la selección y reutiliza el método
individual en servidor; parámetros comunes y transacción única con rollback total.
No hay API implementada ni autorización para iniciarla por esta anotación.
Plan, límites y aceptación en
[Acciones por selección](ideas/acciones-formulario.md#pendiente-acciones-de-modelo-por-selección-en-listas-2026-11-23).
Siguiente al retomarlo: concretar el contrato y consumidores antes de implementar;
las operaciones colectivas con array quedan condicionadas a un caso real.
Sólo documentación, comprobada con git diff --check; sin pruebas de código ni BD.

## Apertura tipada de formularios desde TSX (2026-11-23)

Implementación autorizada en codex/partner. Conservados cambios previos de reglas
y continuidad; no se modificaron vistas personalizadas de Contactos ni sus modelos.
ModelFormButton usa referencias generadas de modelo/campos, view form/modal, ID
opcional, defaults escalares sólo en creación, origin persistido opcional y onSaved.
ModelFormTargets prepara destinos adicionales en servidor; ModelRoute prepara su
modelo y sus colecciones readonly. Slots anidados se combinan, y la configuración
de cada apertura autorizada prevalece en ModelForm sobre el template de la página.
No se introduce windowActions ni un registro cliente global de módulos.

La acción de apertura devuelve datos; revalida sesión, entrada al módulo, lectura,
crear para altas, registro al editar, origen y valores iniciales/campos/Many2one.
Abrir no escribe ni guarda el principal. Se conserva el servicio de guardado y sus
reglas, revisión, hooks, historial y rollback. El botón bloquea dobles clics y el
lock del padre, informa carga/timeout/reintento manual y reutiliza el modal con
cierre protegido. Callback de refresco tras éxito; useModelChildCollectionsRefresh
invalida colecciones readonly sin recargar página ni perder el borrador principal.

Generación: orm:sync y orm:generate completos incorporan referencias en
src/generated/orm/forms; --forms-only revisa/genera sin BD ni SQL. Se generaron las
referencias de core, contactosextra y ubicaciones mediante el CLI, sin tocar hashes
a mano. Extensiones tipan campos base+extensor, sin ID de compañera ni secretos.
Contrato en [Formularios en modal](formularios-modal.md#apertura-de-formularios-desde-tsx).
Ejemplo completo añadido a docs/crear-modulos.md (fuente de /documentation):
composición servidor para Biblioteca y dirección de entrega de Contactos con
origin, defaults y refresco; no se crearon esos botones en apps por anticipación.

Comprobaciones Windows: módulos 74/74 fuera del sandbox; TypeScript y ESLint
focalizado aprobados; formularios 28/28 y navegación 13/13. Generadores de acciones/formularios: pruebas focalizadas y
CLI temporal aprobados, con tipos negativos, plan sin escrituras y preservación
de archivos personalizados. Se corrigieron imports temporales absolutos para
Windows y la inclusión explícita de las declaraciones globales de NextAuth.
Integración capabilities aprobada en proyecto/esquema temporales eliminados:
apertura sin escritura, origen/referencia inexistentes, modelo no registrado,
consulta sin crear/escribir, defaults ignorados al editar y sesión revocada.
Build aprobado fuera del sandbox con los tres avisos previos de tracing del gestor.
Los fallos iniciales de filesystem del sandbox no se ocultaron: se repitieron los
fixtures fuera de él. No se aplicaron migraciones ni se cambiaron datos del ERP.

Navegador integrado en demo ficticia /sample#form-dialog: creación con valor
propuesto, guardado del hijo y refresco de su lista con principal dirty y contador
cero; edición conserva valor persistido; ERROR rechaza guardado y conserva el
borrador; cancelar cierre lo conserva y confirmar sólo descarta el modal. Esta
prueba no acredita una revisión autenticada de Contactos ni todas sus políticas.
Los ejemplos completos de /documentation (DeliveryButton, Toolbar y composición
servidor) compilaron en un proyecto temporal eliminado, generando Biblioteca desde
los propios bloques de la guía y sin conexión a BD.
En /documentation se comprobó la sección, sus ejemplos y el índice navegable.
Corregido el lector del índice para CRLF de Windows (antes no detectaba encabezados).
La prueba inicial detectó el límite de manifest cliente de Next al intentar
retornar JSX desde una acción; corregido con slots preparados en el árbol RSC y
respuesta de apertura sólo con datos, sin importar loaders al cliente.

El usuario acepta el enfoque basado en composición React/TSX, referencias tipadas
y servicios existentes. La validación funcional en una aplicación real queda para
cuando surja esa necesidad durante su desarrollo; no implica que ya se haya probado
ese caso ni autoriza crear una aplicación de demostración por anticipación.
Esta anotación sólo actualiza documentación, sin nuevas pruebas de código ni BD.

Siguiente: aplicar y evaluar el flujo cuando aparezca ese caso real al
ritmo del usuario. El tipado completo de vistas de extensiones y los pendientes
generales conservan su alcance separado. Oportunidad aplicada: compartir slots,
validación y diálogo existentes en vez de replicar el ciclo de edición por botón.

## Criterio de diseño reafirmado (2026-11-23)

Ante necesidades reales, usar Odoo como referencia funcional y adaptar sus ideas
al ecosistema actual, con prioridad a sencillez y menor verbosidad. Regla duradera
en [AGENTS.md](../AGENTS.md), sección Maduración continua del framework. No cambia
los pendientes ni inicia una refactorización o implementación. Actualización sólo
documental; verificada con git diff --check, sin pruebas de código ni acceso a BD.

## Revisión de pendientes vigentes (2026-11-23)

Revisión documental contrastada con Git y código, sin nuevas pruebas ni acceso
a BD. Las migraciones y la recuperación del merge ya están resueltas.

1. Verificación visual pendiente del modal real de Contactos: crear/editar
   subcontacto, relación al principal, cierre protegido y refresco sin perder
   borradores. La demo ficticia tiene evidencia previa; no acredita esta prueba.
2. Apertura explícita y tipada desde TSX: implementada el 2026-11-23, ver cierre
   superior. Contrato y ejemplos en [Formularios en modal](formularios-modal.md#apertura-de-formularios-desde-tsx).
3. Mejora posterior: tipar los campos base+extensión de vistas completas para
   sustituir Record<string, unknown>, sin cambiar la composición en ejecución.

Pendientes generales separados de esa continuación: distribución de módulos
entre proyectos, estrategia de entornos, visibilidad de NotebookPage/presentaciones,
compute persistido ante un caso real, limpieza segura de imágenes, agrupación por
rutas/periodos y portabilidad de fixtures Windows. Conservan sus contratos y no
se implementan por esta revisión. Required por grupo sólo se reconsidera ante
un caso real. El diagnóstico visual de autocomplete Many2one sigue abierto.
Los hallazgos de Flota/Fabricantes son históricos: esos módulos están retirados,
y cualquier mejora compartida requiere reproducir el caso en consumidores vigentes.

Corregidas dos notas obsoletas abajo: migración de permisos y simplificación de
relaciones/vistas ya implementada en su primer alcance. No se repiten eject,
importaciones ni pruebas históricas como parte de esta revisión.

## Migraciones recuperadas en Windows (2026-11-23)

Tras confirmar el usuario que corrigió las claves, preflight RepeatableRead/READ
ONLY comprobó cero grupos duplicados Municipio+código y ausencia del índice.
Se resolvió el intento fallido de `20261122000000_localidad_municipality_code_unique`
con migrate resolve --rolled-back, y db:deploy aplicó esa migración y las dos
aditivas de Contactosextra: `20261122221113_sync_contactosextra` (tipo de contacto)
y `20261122223159_sync_contactosextra` (contacto principal, índice y FK Restrict).
Migrate status confirma las 80 migraciones al día en desarrollo Windows.
Consulta READ ONLY confirma el índice de Localidad único y válido; db:generate
completó Prisma Client 7.10.1. No se editaron ni borraron registros de negocio
por el agente. No se ejecutaron suites ni revisión visual de Contactos; reiniciar
dev si estaba abierto para cargar el cliente generado. El bloqueo descrito abajo
queda resuelto; las comprobaciones de Mac permanecen históricas y separadas.

## Recuperación de continuidad tras merge (2026-11-23)

Revisión en `codex/partner`, HEAD inicial `12f8d46`, árbol limpio. El merge de
main había eliminado las secciones recientes de continuidad de partner y la nota
de migración fallida de main. Recuperadas ambas desde los padres del merge, sin
modificar código, datos ni historial de Git. Las menciones de cambios sin commit
más abajo describen sus cierres históricos; ahora esos avances están en `040829b`.
No se repitieron las pruebas históricas ni se consultó la base en esta revisión.
El diagnóstico de Localidad corresponde a la consulta anterior de esta sesión;
su recuperación no acredita una nueva comprobación de la base.

Siguiente: conservar el layout modal personalizado y retomar la revisión visual
de Contactos y el plan de apertura tipada desde TSX. La recuperación de la
migración en Windows se completó posteriormente; ver el cierre superior.

## Histórico: migración de Localidad bloqueada en Windows (2026-11-23, resuelta)

Al ejecutar db:deploy, el usuario encontró P3009 para
`20261122000000_localidad_municipality_code_unique`. Diagnóstico local mediante
transacciones RepeatableRead/READ ONLY: el intento falló por PostgreSQL 23505;
existe un grupo duplicado Municipio+código (dos localidades distintas), sin
referencias desde la extensión de Contactos. El índice único no existe; la
migración conserva finished_at y rolled_back_at nulos. No se modificaron datos
ni el historial de migraciones, ni se ejecutó deploy/resolve.

Siguiente: el usuario debe indicar las claves correctas de los registros antes
de corregir datos; después comprobar duplicados, resolver el intento fallido
como rolled-back y reintentar la migración con autorización. No marcarla como
aplicada mientras falte el índice. La aplicación documentada en Mac sigue siendo
evidencia exclusiva de aquella máquina. Sin nuevas pruebas de código.

## Punto de continuación guardado (2026-11-22)

Rama comprobada: `codex/partner`. El avance permanece en el árbol local, con
archivos modificados y nuevos sin commit/push. Este guardado actualiza sólo la
documentación; no ejecuta sincronización, migraciones ni nuevas pruebas de código.
Las verificaciones de las secciones siguientes corresponden a sus implementaciones.

**Completado:** dominio para excluir el registro actual, subcontactos en modal
con guardado independiente, referencias tipadas de FormButton, documentación web
con ejemplos y eject de layouts modales independientes. La vista editable de
subcontactos es `src/modules/contactosextra/views/CorePartnerModal.tsx`, registrada
en `extends["core.partner"].views.modal`; conservar sus futuras personalizaciones.
Los contratos y las comprobaciones están detallados debajo y en
[Formularios en modal](formularios-modal.md#vista-modal-independiente-y-eject).

**Pendientes al retomar:**

1. Comprobar visualmente el modal real de Contactos con sesión iniciada: creación/
   edición, inversa al principal, cierre protegido y refresco de la colección.
   La demo ficticia ya se comprobó; no equivale a esta revisión de la aplicación.
2. Siguiente implementación acordada: apertura explícita y tipada desde TSX,
   `ModelFormButton` como nombre provisional. Modelo/vista, ID opcional y defaults
   sólo al crear; reutilizar el modal y preservar borradores, autorización y revisión.
   [Plan y aceptación](formularios-modal.md#apertura-de-formularios-desde-tsx).
   Continúa como propuesta; no hay API implementada ni registro windowActions.
3. Mejora posterior sin bloquear aplicaciones: tipar los campos compuestos de
   extensiones para sustituir Record<string, unknown> en sus vistas completas.
   Motivo y aceptación al final del cierre del eject.

La guía y los cambios de aplicaciones siguen al ritmo del usuario. Los pendientes
generales de entornos y distribución de módulos conservan sus documentos y no
cambian de prioridad con este guardado. Próxima sesión: contrastar Git y estos
archivos, revisar la comprobación visual pendiente y continuar con la tarea que
indique el usuario; no repetir eject sobre el archivo ya generado.

## Eject de formularios modales independientes (2026-11-22)

Implementado por autorización del usuario. `views.modal` presenta el formulario
completo del modelo en modal, independiente de views.form; también se registra
en extends. ModelRoute prepara el slot del hijo en servidor; sin modal conserva
el formulario normal. Views.form de extensiones sigue siendo un bloque parcial.
El override más dependiente gana; overrides sin relación de dependencia rechazan
la composición. insertions.modal independiente; en fallback a form se conserva
el contenido de cada extensor salvo sustitución explícita por insertions.modal.
ModelExtensions consulta los slots activos para evitar perder o duplicar campos.

CLI: `eject:view -- módulo modelo modal [--dry-run]` para modelos propios y
`eject:view -- extensor dueño.modelo modal [--dry-run]` para destinos ya extendidos.
Carga sólo el grafo de dependencias y core, sin BD; conserva manifest, vistas de
página e inserciones. Mantiene rechazo de sobrescrituras, symlinks, configuración
ambigua y manifest cambiado durante escritura. Genera Fields/ModelForm y las
relaciones de consulta, sin copiar servicios ni diálogo; líneas editables inline.
Campos de otras extensiones automáticos; la actual se maqueta sin duplicar sus
inserciones modales existentes. Modelos propios tipados con FormValues; extensiones
siguen con Record<string, unknown>, por el límite del descriptor actual.

Ejecutado dry-run y eject real de contactosextra → core.partner: generado
`src/modules/contactosextra/views/CorePartnerModal.tsx` y registrado views.modal
en su manifest. El usuario puede editar ese archivo; página de Contactos conserva
su diseño e inserciones. Documentados comandos/precedencia en formularios-modal,
módulos declarativos e inserciones; ejemplo añadido a /documentation. Demo
ficticia /sample#form-dialog compara grupo modal y pestañas de página de consulta
para el mismo registro/esquema. No añade reglas de negocio ni valores iniciales.

Verificación Mac: módulos (70), formularios/inserciones (28), TypeScript y ESLint
focalizado aprobados. Fixture CLI con proyecto temporal eliminado comprueba plan
sin escrituras, generación propia/extendida, compilación del TSX generado, lookup
externo, conservación de personalizaciones/symlinks e inserciones sin duplicados,
con URL de BD deliberadamente inválida. Build aprobado fuera del sandbox; conserva
los tres avisos anteriores de tracing del gestor. Navegador integrado: layouts
distintos, guardado del hijo preserva borrador/contador cero del principal,
cancelar cierre conserva el borrador modal; reabrir guardado limpio. Nota de demo
inicializada a vacío para no introducir dirty al registrar su control. Sin errores
de consola en esa demo. /documentation muestra el apartado nuevo y comando.

Límite comprobación visual: Contactos requiere sesión en el navegador integrado;
no se abrió ni guardó un registro real con el layout nuevo. No se cambiaron datos
de negocio ni se aplicaron migraciones. Sin commit/push. **Siguiente pendiente:**
apertura explícita y tipada desde TSX (ModelFormButton provisional), según
[el plan](formularios-modal.md#apertura-de-formularios-desde-tsx).
La nota histórica de punto de continuación inferior queda sustituida por este cierre.

Oportunidad de simplificación: tipar los campos compuestos de extendModel para
eliminar Record<string, unknown> en vistas completas de extensiones. Aceptación:
nombres/tipos base+extensor comprobados por TypeScript, sin importar código servidor
al cliente ni cambiar composición en ejecución. Fuera del alcance de este eject.

## Ejemplo de acciones en /documentation (2026-11-22)

Añadido por solicitud del usuario el apartado «Acciones de formulario tipadas» a
docs/crear-modulos.md, fuente única de /documentation. Continúa Notas con una acción
Archivar sobre active existente: modelo completo con regla de negocio, generación
--actions-only, eject del formulario y TSX completo con referencia NotasNotaActions.
Explica autocompletado, permisos y guardado previo, rechazo de una nota ya archivada
y pasos para comprobarlo; enlace a la demo ficticia existente. Índice automático,
metadata y texto lateral de la página actualizados.

Comprobación puntual en proyecto temporal eliminado: extraídos los bloques de la
guía, ejecutada generación de referencias y eject/dry-run sin BD, modelo/formulario
compilados con las declaraciones globales del proyecto y método archivar probado
en memoria (éxito y rechazo). ESLint de page.tsx y git diff --check aprobados.
Navegador integrado verifica el apartado, su enlace en el índice y bloques de
código en /documentation#acciones-de-formulario-tipadas. No se creó el módulo Notas
en el ERP ni se probó persistencia con registros reales. Sin SQL, migraciones,
commit/push ni repetición del build por este cambio de documentación/presentación.
El modal independiente/eject se completó posteriormente; ver el cierre vigente arriba.

## Referencias tipadas en FormButton (2026-11-22)

Implementado por autorización del usuario antes de añadir acciones a aplicaciones
reales. Conservados decoradores de negocio e inserciones de vistas, como pidió.
FormButton recibe `ModelActionReference` generada, con modelo y nombre literales;
TypeScript detecta miembros mal escritos, strings y objetos manuales. El modelo
del provider se comprueba en ejecución, junto a la publicación efectiva; referencia
ajena/ausente, snapshot ausente y consulta ocultan el botón. ModelForm conecta
actionModel=config.name; formularios manuales lo explicitan. El despacho sigue
enviando sólo el nombre al endpoint fijo, con autorización/validación servidor
intactas. No confundir esta mejora con el pendiente de apertura de formularios.

Generador: src/generated/orm/actions/<módulo>/<NombreContrato>.actions.ts y export
<NombreContrato>Actions, sin métodos, grupos ni parámetros. Incluye acciones
heredadas; una extensión exporta referencias desde su compañera dirigidas al base.
orm:sync genera también para runtime; orm:generate completo las incluye y
--actions-only permite plan/--write/--check sin Prisma/BD. Core admite ese modo
para sus contratos nativos. Writer existente mantiene hashes/protecciones.
Contrato y ejemplos vigentes en
[Acciones de formulario](ideas/acciones-formulario.md#referencias-tipadas-y-generación-2026-11-22).

Adaptadas las demos de acciones, parámetros y capacidades y la prueba de políticas;
no se añadieron acciones de negocio a Contactos ni a otros módulos actuales.
Los generadores de vistas no emitían FormButton con strings; no se introdujeron
botones automáticamente. Documentación de su uso desde TSX actualizada. Dirección
duradera en AGENTS ya prioriza React/TypeScript y necesidades reales.

Verificación Mac: ORM y módulos (64) aprobados; generador/instalación (23),
formularios (28), TypeScript y ESLint focalizado aprobados. Build aprobado fuera
del sandbox con los tres avisos previos de tracing del gestor. Fixture nuevo de
CLI comprueba plan sin escrituras, generación, contrato TypeScript real, --check,
renombrado y protección de archivos editados, con URL de BD deliberadamente
inutilizable; proyecto temporal eliminado. Su primera versión fuera del workspace
no resolvía tsx/configuración de decoradores; usa un proyecto temporal bajo el
workspace, como las otras integraciones, sin modificar el motor de decoradores.
Plan de referencias de core y contactosextra comprobado sin escribir/BD.

Integración de parámetros aprobada en proyecto/esquema PostgreSQL temporales
eliminados: generación e import del contrato real, rechazo de nombres/props
incorrectos en tsc, ejecución por nombre derivado de la referencia, grupos/reglas,
lectura de destinos, revisión, parámetros, errores y rollback. Payloads con objeto
de referencia en lugar de nombre o con método interno rechazados. Sin SQL nuevo
ni cambios de datos de negocio del ERP. No se ejecutó orm:sync contra su base real.

Navegador integrado en demos ficticias: dirty → guardar → confirmar con revisión
guardada; cancelar parámetros no escribe y confirmar respeta guardado → acción;
consulta/operador/responsable conservan visibilidad/autorización simuladas. Sin
errores de consola; no se probaron registros reales. Sin commit/push. Siguiente
pendiente de ese cierre era modal independiente/eject, ahora completado arriba.
Simplificación: generar una referencia reutilizable por método, sin repetir
nombres en botones ni duplicar el ciclo de guardado/ejecución.

## Histórico: plan de eject de vista modal independiente (2026-11-22)

Plan histórico implementado después; ver el cierre vigente arriba y
[el contrato actual](formularios-modal.md#vista-modal-independiente-y-eject).
Progreso guardado entonces a petición del usuario en la rama `codex/partner`. Los modales
de subcontactos están conectados; las comprobaciones de implementación del cierre
inferior son históricas de esa tarea, no pruebas repetidas al guardar este estado.
`ModelFormModal` ya admite children con una vista propia, pero
`ModelChildCollections` reutiliza el formulario normal resuelto por ModelRoute.
Todavía no existen `views.modal`, `insertions.modal` ni eject de ese tipo.

**Siguiente pendiente acordado:** permitir personalizar y hacer eject de la vista
modal de forma independiente de la vista de página. Registrar `views.modal` con
fallback a `views.form`, ampliar eject:view, admitir inserciones de modal y permitir
que un módulo extensor aporte esa vista para el modelo extendido. Caso concreto:
vista de subcontactos en contactosextra para core.partner, conservando intacta la
vista principal de Contactos. Plan y criterios en
[Formularios en modal](formularios-modal.md#vista-modal-independiente-y-eject).

**Pendiente posterior reformulado (2026-11-22): apertura de formularios desde TSX.**
Después del eject, un componente explícito y tipado (nombre provisional
`ModelFormButton`) declara modelo/vista, ID de destino opcional y defaults de
creación. Manifest para registro/dependencias/permisos/vistas; TSX para interacción;
modelo/servicio para negocio y validación definitiva. Caso conceptual: desde
sale.order proponer `saleOrderId: record.id` al crear ventas.entrega, otro modelo
con Fields, restricciones y guardado propios. Validar referencias/permisos en
servidor; defaults no alteran registros al editar ni fijan relaciones inmutables.
Si requiere ID del principal, exigir guardarlo explícitamente; conservar su
borrador y refrescar sólo la colección afectada tras éxito. No crear Ventas.

Sustituye el alcance inicial de registro `windowActions`/`FormOpen` por ID: sólo
reconsiderar ese registro si aparece una necesidad real que la composición TSX
no resuelva. Evitar copiar comportamientos/arquitectura de Odoo por inercia;
conservar mejoras útiles y los contratos actuales de negocio, relaciones y permisos.
Sin reestructuración general ni implementación en esta tarea. Nombres/props por
concretar. Plan y aceptación en
[Apertura de formularios desde TSX](formularios-modal.md#apertura-de-formularios-desde-tsx).

Al retomarlo, revisar generador/registro/resolución de vistas y concretar la sintaxis
para destinos extendidos y la precedencia entre módulos antes de editar código.
Reutilizar ModelForm, servicios, permisos, revisiones y protección de borradores;
el eject sólo genera presentación editable, sin otro diálogo ni ciclo de guardado.
No implementar este pendiente hasta que el usuario lo indique; mantener la tutoría
a su ritmo. Sigue pendiente la comprobación visual del ModelForm de Contactos con
la sesión del usuario; la demo ficticia y el backend temporal sí se comprobaron.

Este cierre sólo actualiza documentación de continuidad/contrato y AGENTS.md.
Verificación: contraste con Git y fuentes, y git diff --check; sin nuevas pruebas
de ejecución, SQL, commit ni push. Los cambios actuales siguen en el árbol local;
compartirlos con otra máquina requiere Git por autorización del usuario.

## Formularios modales y subcontactos (2026-11-22)

Implementado por acuerdo del usuario: `ModelFormModal` reutiliza ModelForm con
guardado independiente, sin cambiar URL ni guardar/descartar al principal.
`ModelChildCollections openIn="modal"` conecta Nuevo/filas y refresca la consulta
vigente tras éxito. ModelRoute resuelve formularios e inserciones como slots de
servidor para sus colecciones publicadas; no envía loaders del manifest al cliente.
FormDialog usa diálogo nativo/portal, guard de borrador propio y lock de FormView;
Escape/fondo/cerrar confirman sólo ese borrador. Navegar fuera conserva protección
conjunta. Submits de formularios en portal no disparan ni bloquean el del principal.
Los modales no incluyen Nuevo interno ni eliminación. Se mantienen permisos,
validaciones y revisión en las acciones fijas de servidor existentes.

Cambio de aplicación autorizado: restaurado `readonly:true` en childIds del
PartnerExtra del usuario y añadido `openIn="modal"` a su ModelChildCollections.
No se implementaron líneas One2many editables en extensiones. PartnerType conserva
contact por defecto; elegir Entrega al crear esa clase de dirección. Contrato,
API, defaults, límites de vistas personalizadas y alcance de slots en
[Formularios en modal](formularios-modal.md).

Verificación Mac de este cambio: TypeScript, ESLint focalizado, módulos 64/64,
formularios 28/28, navegación/borrado 13/13 y build aprobados. Build dentro del
sandbox quedó sin progreso; detenido únicamente ese proceso y repetido fuera:
aprobado con los tres avisos previos de tracing del gestor. El primer intento
fuera se solapó con el bloqueo anterior y se repitió tras liberarlo.
orm:sync -- contactosextra --plan devuelve diff vacío, sin consultar la base ni
aplicar SQL. No se aplicaron nuevas migraciones al ERP.

Integración de dominios ampliada, en proyecto/esquema PostgreSQL temporales
eliminados: colección readonly sobre Partner extendido, inversa en compañera,
alcance por padre, rechazo de padre ausente/sin permisos y campo ajeno; guardar
hijos no avanza revisión del principal y guardar principal conserva hijos
omitidos. Conserva las regresiones de dominios existentes. Primera ejecución
falló por esperar una excepción en vez del resultado de error del padre ausente;
corregida sólo la expectativa y repetida con éxito.

Demo ficticia RHF/Zod `/sample#form-dialog` comprobada en navegador integrado:
Nuevo, edición/reapertura, refresco, cancelación de cierre, Escape, descarte del
hijo conservando principal, validación rechazada sin cerrar, cierre deshabilitado
durante guardado, cero formularios anidados en DOM y ningún guardado del principal.
Probado con principal dirty y limpio; sin errores de consola. El foco vuelve al
activador al cancelar cuando sigue disponible. Esta demo ejercita FormDialog y
ListView; no sustituye la prueba visual del ModelForm de Contactos autenticado ni
se usaron registros reales para verificarlo. Siguiente guía: el usuario prueba
crear/editar un subcontacto de Entrega desde la pestaña Contactos y reabrirlo.
Sin commit/push. Simplificación aplicada: una presentación modal del formulario
configurado, evitando duplicar layouts/servicios y preservando la tutoría.

## Identidad en dominios: d.record.id (2026-11-22)

Ampliación implementada por autorización expresa del usuario durante la guía.
`domain: d => d.neq("id", d.record.id)` excluye el registro dueño al editar;
sin identidad al crear, neq es verdadero y eq falso. La referencia sólo admite
eq/neq sobre id del destino, en Many2one/Many2many; se rechazan otros caminos,
operadores, arrays y uso en colecciones. AND/OR/NOT y el bloqueo completo por
dependencias draft vacías mantienen su semántica. No agrega Fields, defaults,
columnas SQL ni atributos editables. Contrato en
[Dominios](dominios-modelos.md#identidad-del-registro-actual).

Proveedor cliente transporta `record: {id}` separado de draft y observa el ID
metadato de la propia fila en líneas anidadas. Invalida cachés al cambiar la
identidad. Endpoint estricto verifica existencia/lectura/reglas del dueño dentro
de RepeatableRead antes de habilitar lectura relacional del destino; las
selecciones históricas legibles conservan etiqueta con domainValid:false.
Guardar usa exclusivamente identidad del servicio, validada junto a revisión,
y vuelve a validar después de hooks con el ID real, incluso en altas y líneas.
Transferencias conservan la identidad del documento en la comprobación del dominio.

Único cambio de aplicación realizado por el agente en esta ampliación: añadir
ese domain a parentId del PartnerExtra existente. Preservadas las ediciones del
usuario (partnerType, parentId, constraint de ciclos, alias ModelTypes, selector
y migraciones previas) y la documentación web todavía sin commit. Sin nuevo SQL,
sin escrituras de negocio ni pruebas con registros reales del ERP.

Verificaciones Mac: ORM 123/123 (incluye 12 pruebas de dominios), módulos 64/64,
formularios 28/28, transferencias 17/17, TypeScript y ESLint focalizado aprobados.
Build aprobado fuera del sandbox con los tres avisos previos de tracing del gestor.
Integración de dominios en proyecto/esquema temporal propio aprobada y eliminado:
creación/edición, búsqueda/paginación, ID/lote, fuente ajena/inexistente, payloads
alterados, Many2many, extensión de Partner y líneas con identidad propia;
guardado/acciones y hook tardío de alta rechazan autorreferencias sin escribir
registro ni historial. Los fallos iniciales fueron defaults null/arrays ausentes
en el fixture ampliado, corregidos sin relajar validación. Integración de
transferencias País/Estado/Municipio/Localidad repetida y aprobada en esquema
temporal eliminado. No demuestra el caso específico de transferencia de una
autorreferencia; éste comparte la validación de persistencia comprobada.

Demo RHF/Zod ficticia `/sample#record-domain`, dentro de Dominios: navegador
integrado verifica edición A → opciones B/C y creación → A/B/C tanto en búsqueda
rápida como modal. La primera apertura agotó tiempo mientras compilaba /sample;
la pestaña terminó cargando y la comprobación posterior pasó. No se inspeccionó
el Chrome autenticado del usuario. El usuario confirmó el filtro en su prueba.
El usuario confirmó la prueba guiada: A principal, B de tipo Entrega vinculado a
A, persistencia al reabrir y rechazo de A→B→A; sin comprobación independiente
del agente con esos registros. Sigue la lista de subcontactos en la pestaña
Contactos y el modal quedaron pendientes de esta ampliación de dominios; ahora
implementados según el cierre anterior. Corrección tras revisar la observación del
usuario: la afirmación de que extensionFields rechaza también readonly era
incorrecta. Fields.One2many readonly devuelve ChildCollectionField con otro tag;
el rechazo isOne2many se refiere a líneas editables. Comprobación en memoria sin
BD ni archivos: una extensión sintética de Partner con parentId y childIds
readonly se compone, publica childCollections.childIds y mantiene la colección
fuera de clientFields. No hace falta recrear el soporte de consulta. Falta
comprobar la consulta real y su presentación en este caso de Contactos.
El usuario añadió childIds de consulta hacia Partner con inversa parentId y
readonly:true. Declaración revisada, ESLint del modelo aprobado y orm:sync
-- contactosextra --plan sin BD/escrituras devuelve diff vacío: sin SQL nuevo.
El usuario conectó ModelChildCollections en la pestaña Contactos. Después reportó
el error «las extensiones todavía no admiten One2many»: revisión del archivo
entonces confirmó que quitó readonly:true de childIds. Ese plan reprodujo el
rechazo de la variante editable; esto no invalida el plan vacío ni la composición
de consulta comprobados antes con readonly:true. Restaurado después por el agente
al implementar el modal acordado; la edición de subcontactos se hace en su propio
formulario/modal. No se ha implementado edición de líneas
One2many en extensiones ni se propone activarla por este error.
Sin modificaciones de modelo/vista por el agente ni SQL en esta
revisión. Mantener
constraint contra ciclos: excluir self no evita A→B→A. Sin commit/push.
Simplificación aplicada: una referencia declarativa compartida, sin lookups
personalizados por vista ni un campo ficticio que copie el ID.

## Guía de subcontactos en contactosextra (2026-11-22)

El usuario solicita tutoría paso a paso: él edita/ejecuta y el agente revisa,
sin adelantar cambios de aplicación. Acordado extender core.partner desde
contactosextra: partnerType Selection contact/delivery/invoice, obligatorio,
default contact para principales y subcontactos normales, tracking. Después se
diseñará parentId, consulta de subcontactos en la pestaña Contactos y creación/
edición en modal reutilizando ModelForm; implementada después por acuerdo del
usuario (cierre al inicio). No confundir con --form modal del scaffold anterior.

Revisión de fuentes: el usuario añadió partnerType con los valores/default
acordados y FieldSelect en el bloque existente group:contacto/inside, antes de
tagIds, heredando opciones del modelo. ESLint de ambos archivos aprobado.
orm:sync -- contactosextra --plan aprobado, sin BD/escrituras: propone sólo enum
contactosextra_core_partner_partner_type (contact/delivery/invoice) y columna
partner_type NOT NULL DEFAULT 'contact' en la compañera. Esto asignará contact
a sus filas existentes al aplicar. Artefactos de fuentes propuestos incluyen
orm-contactosextra.prisma, inversas de user.prisma y registro de instalaciones;
el historial/SQL global y la BD sólo se comprueban en la sincronización completa.
El usuario ejecutó la sincronización y confirmó su finalización. SQL generado
20261122221113_sync_contactosextra revisado: sólo el enum y la columna acordados.
Migrate status de desarrollo Mac confirma 79 migraciones y esquema al día;
TypeScript aprobado. user.prisma sólo reordena los bloques de inversas gestionadas.
No se inspeccionaron ni modificaron registros reales para comprobar sus valores.
El usuario confirmó la comprobación propuesta de default Contacto y persistencia
de Entrega al guardar/reabrir; sin comprobación visual o de valores de BD por el
agente. parentId Many2one("Partner") opcional ya añadido por el usuario en
PartnerExtra, label Contacto principal, onDelete Restrict y tracking, revisado
en fuentes. Constraint de autorreferencia ya
añadida por el usuario y revisada; usa su nuevo alias ModelTypes de
src/types/model-types.ts (values readonly genérico y ModelContext). ESLint de
ambos archivos aprobado. Plan sin BD/escrituras aprobado para parentId: columna
nullable parent_id, índice y FK a partners.id con Restrict; sin borrados.
El usuario amplió el método async: recorre parentId mediante
context.tx.contactosextraCorePartner por recordId, proyectando sólo parentId y
detectando repeticiones con Set sembrado con context.id. Es una comprobación
interna de integridad con error genérico, sin publicar IDs de antecesores; no
sustituye autorización del vínculo del servicio. Código presente, sin prueba de
persistencia/ciclos todavía. El aviso inicial era TypeScript (TS2322/TS2353), con
ESLint aprobado, debido al Prisma Client aún sin parentId; resuelto después de
la sincronización ejecutada por el usuario. Migración
20261122223159_sync_contactosextra revisada: sólo columna nullable, índice y FK
Restrict previstos. Migrate status confirma 80 migraciones al día en desarrollo
Mac; TypeScript aprobado. No se ejecutó SQL ni se modificaron registros por el
agente. Siguiente del usuario: añadir FieldMany2One name="parentId" tras
partnerType en el bloque existente group:contacto/inside de PartnerInsertions,
sin otro lookup ni opciones duplicadas; reiniciar dev y luego probar parentesco,
persistencia, autorreferencia y ciclos. La identidad vigente está en
ModelContext.id, no en values. Principal sin
parentId; tipo y parentesco son
conceptos independientes. No se modificó su modelo/vista ni se aplicó SQL por
el agente en esta revisión. Cambios previos de documentación web y formato del
usuario conservados.

La ampliación de dominios solicitada durante este ejercicio está implementada
por autorización posterior; ver el cierre de d.record.id arriba. El formulario
ya incorpora parentId. La lista de subcontactos y el modal se implementaron en la
tarea posterior acordada, con límites/verificaciones en el cierre al inicio.

## Documentación web: Crear módulos (2026-11-22)

Implementada por solicitud del usuario la ruta pública `/documentation`, con
primer apartado Crear módulos. Dos ejercicios independientes: Notas (un modelo)
y Biblioteca (Autor/Libro con Many2one); comandos, modelos y manifests completos,
grupos/menús, sincronización revisada, comprobaciones manuales y eject:view opcional.
No se crearon esos módulos en el registro ni se modificaron datos o esquema del ERP.

Fuente única `docs/crear-modulos.md`, renderizada en servidor mediante
react-markdown (dependencia directa añadida con su lockfile). Página cacheable
con lectura de archivo de ruta fija y tracing acotado al documento; sin lectura
de BD, secretos ni ejecución de ejemplos. Índice lateral derivado de sus títulos,
índice desplegable móvil y bloques con botón de copia/estado/error accesibles.
CSS propio acotado a documentation-article: evita modificar estilos del ERP.
La regla CSS existente del proyecto procesa todos los .css; se utilizó una hoja
con prefijo en lugar de depender de exports de CSS Modules, que en la revisión
inicial no aplicaban la clase. Contenedores relativos evitan que estados sr-only
generen scroll del documento por fuera del panel. README y referencia enlazados.

Verificaciones: TypeScript y ESLint focalizado aprobados; cinco fragmentos TS
extraídos del Markdown cargados en una carpeta temporal propia eliminada, ambos
manifests compuestos con relaciones/menús/permisos sin consultas de BD. Compilación
final tras ajustes visuales aprobada, ruta prerenderizada y tres avisos previos
de tracing del gestor conservados. Navegador integrado: lectura de ambos ejemplos, anclas de índice,
tipografía y bloques visibles, sin errores de consola. A 375×812, índice móvil
funcional y scroll horizontal limitado al código, sin overflow de página; escritorio
a 1280×720. Copiar mostró «Código copiado»; la lectura del portapapeles de la
herramienta devolvió vacío, por lo que no se acredita su contenido en ese navegador.
No se pudo inspeccionar el Chrome del usuario; esta revisión usa otra sesión.
Viewport temporal restaurado y `git diff --check` aprobado al cierre.

Siguiente: el usuario revisa `/documentation`; añadir capítulos conforme se
soliciten. Simplificación aplicada: Markdown único para web y repositorio, sin
duplicar tutoriales en TSX ni escribir un parser de Markdown. Sin commit/push.

## Diagnóstico de autocomplete Many2one (2026-11-22)

Revisión de código con árbol limpio al comenzar: FieldMany2One fuerza
autoComplete="off" después de inputProps; FormLayout y el buscador del modal
también lo declaran. El desplegable propio se abre por onFocus/onClick y consulta
el lookup autorizado; aria-autocomplete="list" describe esa interacción accesible.
No se encontró una omisión del atributo. Sin cambios de componentes ni pruebas
de ejecución nuevas. Inspección de Chrome bloqueada por permisos de control del
equipo; queda por identificar el desplegable observado por el usuario antes de
atribuirlo al navegador o proponer un cambio de comportamiento. Mantener búsqueda
relacional y la regla de no usar campos señuelo ni readonly temporal.

## Localidad: importar/exportar (2026-11-22)

Implementación solicitada en `codex/partner`, HEAD inicial `7abd557`, árbol limpio
al comenzar. Localidad declara transfer con clave `[municipioId,codigo]` y
uniqueTogether correspondiente. Gestor y Administrador de Ubicaciones conceden
import/export por defecto; los overrides se conservan. Se reutiliza la ListView
y el servicio general, ampliando de dos a tres los saltos de referencias para
Municipio→Estado→País; el cuarto se rechaza. Plantilla de seis columnas con
códigos externos de texto, sin IDs ni creación implícita de destinos. Contrato y
ejemplo en [Importar/exportar listas](importar-exportar-listas.md).
Se mantienen los límites, la confirmación del plan y los permisos por campo,
reglas de registro, transacciones y concurrencia existentes. No se cargaron datos
reales, no se implementó CLI nacional ni se adelantaron cambios de otras apps.

Artefactos gestionados actualizados mediante orm:install --update --write y
Prisma Client generado. Migración preparada:
`20261122000000_localidad_municipality_code_unique`, sólo un CREATE UNIQUE INDEX
sobre municipio_id+codigo. Preflight de desarrollo Mac: cero grupos duplicados,
diff de BD de sólo ese índice y 78 migraciones versionadas, únicamente ésta
pendiente. Tras aprobación, db:deploy aplicó únicamente esta migración en
desarrollo Mac el 2026-11-22. Verificación RepeatableRead/READ ONLY: historial
terminado sin rollback, índice único/válido, cero duplicados y consulta del
cliente real correcta sin publicar registros. migrate status confirma las 78
migraciones al día. No asumir aplicación en otras máquinas ni producción.

Verificaciones actuales: test:list-transfer 17/17, test:modules 64/64, TypeScript
y ESLint focalizado aprobados. Integración PostgreSQL aprobada en esquema temporal
propio eliminado: revisión sin escrituras, altas, unicidad por municipio en BD,
ceros iniciales, repetir sin cambios ni historial, actualizaciones con columnas
omitidas/reordenadas, filtro/selección y reimportación CSV/XLSX, duplicados,
referencias faltantes, claves cambiadas en cualquiera de los tres saltos,
revocación de permisos y rollback completo ante fallo tardío de hook. También
comprueba que las revisiones de municipios no cambian al guardar localidades.
Se ajustó el fixture histórico a grupos explícitos y lectura relacional vigente.
Sin nueva revisión visual autenticada. Build aprobado fuera del sandbox, con los
tres avisos previos de tracing del gestor. `git diff --check` aprobado.

El usuario confirmó el 2026-11-22 que la funcionalidad de Localidades funciona
en su prueba. No detalló operaciones ni formato; esta confirmación acredita el
uso probado, sin extenderla a todas las combinaciones. Tarea cerrada, sin nuevas
cargas ni pruebas del agente por esta confirmación. Sin commit/push.
Simplificación aplicada: conservar un único contrato recursivo de referencias,
sin crear otro importador ni duplicar acciones/vistas para Localidad.

## Menús por grupo (2026-11-21)

Implementación autorizada en `codex/partner`, HEAD inicial `5422540`. Conservados
los cambios locales del usuario: nuevo grupo Administrador en Ubicaciones y
formato de la descripción de Contactos. No se configuran políticas ni miembros
reales. Required por grupo quedó fuera del alcance salvo una necesidad real;
la obligatoriedad del modelo permanece.

Grupos incorpora Menús con catálogo de aplicación/ID/destino; ocultación opt-in
de enlaces y contenedores, herencia por implies, bypass admin y eliminación de
contenedores vacíos. No cambia acceso por URL, CRUD, lectura relacional ni cajón.
La raíz convencional abre el primer menú visible/autorizado y muestra un mensaje
si no hay ninguno. Contactos/core comparte metadata sin React para administración
desde scripts/servidor; ID, dependencias y modelos permanecen literales en su
manifest para conservar la inspección del gestor. Contrato en
[Grupos por módulo](ideas/access-manager.md#menús-por-grupo-2026-11-21).

Verificación actual en Mac: acceso 21/21, aplicaciones 16/16, gestor de módulos
21/21, TypeScript y ESLint focalizado aprobados. Build aprobado fuera del sandbox
con los tres avisos previos de tracing del gestor. Integración de capacidades
aprobada en proyecto/esquema propios eliminados: guardado/retiro de excepciones,
lotes ajenos rechazados, contenedores, herencia, bypass admin, lectura directa del
registro y lookup conservados, permisos idénticos y ausencia de borrado de otras
políticas. La carga de menús se limita al snapshot de navegación y no añade
consultas a los servicios de campos/CRUD. Sin revisión visual nueva.

Migración aditiva preparada: `20261121233000_group_menu_visibility`, una tabla
vacía AccessMenuHidden con PK de grupo/aplicación/menú. Prisma Client generado;
preflight de desarrollo local `liteerp4_dev` confirma 77 migraciones versionadas y
únicamente esta pendiente. Tras aprobación, `db:deploy` aplicó sólo esa migración
en desarrollo Mac el 2026-11-21. Verificación RepeatableRead/READ ONLY: historial
terminado sin rollback y `accessMenuHidden.findMany` del cliente real ejecutado
sin error. No se modificaron políticas, asignaciones, permisos ni registros de
negocio. No acredita aplicación en Windows ni producción. Las integraciones usan
su SQL en esquemas temporales propios.

Siguiente: usuario configura Menús y comprueba con una cuenta no admin. No marcar
políticas reales por anticipación. Cambios sin commit/push.
Oportunidad de simplificación aplicada: reutilizar registro, IDs y navegación
compartida, y separar la carga de políticas visuales de las verificaciones CRUD.
`git diff --check` comprobado al cerrar; no se repiten suites históricas de Windows.

## Campos y acciones por grupo (2026-11-21)

Código implementado por autorización del usuario. Grupos incorpora Campos
(No leer/No escribir/Invisible/Sólo lectura) y Acciones (bloqueo de métodos
publicados), sólo para elementos del módulo dueño. Revalida administrador,
sesión y nombres publicados al guardar políticas; no cambia asignaciones ni
overrides existentes. No leer implica No escribir; restricciones positivas
se acumulan con implies; admin conserva bypass. Invisible/Sólo lectura son UI.
Contrato completo y límites en [Campos y acciones](ideas/permisos-campos.md).

El servicio elimina valores privados de DTOs, listas e historial, protege
lookups/displayName, related/compute, reacciones, referencias y líneas anidadas.
El cliente omite esos campos de defaults/RHF/Zod. Guardar un campo protegido
omitido recupera su snapshot/default del servidor; no acepta adivinar un valor
sin lectura. Conserva validaciones, propiedad de líneas, revisiones y rollback.
Corregidos durante integración el descarte prematuro de una inversa falsificada
y el orden seguro por ID cuando el nombre no es legible.

Límites deliberados: acciones sin contrato de dependencias se bloquean si hay
campos sin lectura en el documento o sus líneas. Transferencias se deniegan ante
campos privados de modelos tocados y, al importar, sin escritura del dueño/líneas.
Servicios Prisma/manuales requieren su propia integración; notas libres no se
analizan. Required por grupo y visibilidad de NotebookPage siguen pendientes.
Demo ficticia RHF/Zod en /sample#field-action-access; sin datos ni persistencia real.

Verificación en Windows: test:access 19/19, test:form-model 28/28 y suite de módulos
64/64 (incluido contrato cliente, seguida de la nueva regresión de líneas privadas
aprobada). ORM final 120/121: la restante falla por EPERM de Windows al crear un
symlink de archivo en generator.test.ts; no se presenta como suite aprobada ni se
desactiva. Pruebas focalizadas de políticas, servicio, defaults privados y cliente
aprobadas; TypeScript, ESLint de afectados y build aprobados. El build conserva
tres avisos previos de trazado filesystem del gestor. Integraciones PostgreSQL
capabilities, One2many y transferencias generales aprobadas en proyectos/esquemas
temporales, eliminados al terminar, sin escrituras de negocio en la base del ERP.
One2many repetida tras proteger acciones del padre con datos privados de hijos.
Sin nueva revisión visual autenticada del asistente. Después de verificar la
migración, el usuario confirmó el 2026-11-21 que la funcionalidad funciona bien
en su prueba real. Esta confirmación valida el uso probado por el usuario;
no acredita una revisión exhaustiva de todas las combinaciones de restricciones.

**Migración verificada en desarrollo Windows (2026-11-21):** tras autorización
explícita para aplicar 20261121220000_field_action_restrictions, la comprobación
previa ya la encontró aplicada. No se ejecutó otro deploy. Prisma migrate status
confirma 76 migraciones y esquema al día. Transacción RepeatableRead/READ ONLY:
historial terminado sin rollback, ambas tablas y sus columnas presentes, y
accessFieldRestriction.findMany/accessActionRestriction.findMany del cliente real
ejecutadas sin error. La migración crea las dos tablas con PKs compuestas;
Prisma Client ya generado. Esta verificación no modifica políticas, asignaciones
ni registros de negocio. No acredita aplicación en otras máquinas o producción.

Fase de Campos/Acciones cerrada con comprobaciones automatizadas y confirmación
del usuario. No queda pendiente aplicar esta migración en la base local verificada.

Pendientes de esta línea de trabajo, sin iniciarlos automáticamente:

- Diseñar visibilidad de NotebookPage y restricciones por
  presentación completa antes de implementarlos; no forman parte de esta fase.
- Resolver la prueba de symlinks de archivos que falla con EPERM en Windows,
  conservando la comprobación de seguridad del generador.
- Evaluar dependencias explícitas para acciones si un caso real requiere
  ejecutarlas con campos privados, manteniendo protección de entradas, salidas
  y errores. El bloqueo conservador actual sigue vigente.
- Al retomar en otra máquina, compartir código/documentación mediante Git cuando
  se autorice y comprobar su historial de migraciones; la verificación local no
  acredita su base. Los cambios del trabajo siguen locales, sin commit ni push.

Siguiente paso: acordar con el usuario qué pendiente o ejercicio retomar; no
adelantar cambios de aplicaciones, políticas ni asignaciones de negocio.
Oportunidad de simplificación: reducir lecturas repetidas
de políticas en documentos grandes mediante contexto por actor/transacción,
sin caché global ni pérdida de revocaciones; criterio en el contrato enlazado.

Este cierre de continuidad sólo actualiza documentación: git diff --check
aprobado. No se repitieron suites, migraciones ni cambios de datos para guardarlo;
la evidencia técnica anterior corresponde a las comprobaciones de esta fase.

## Accesos limitados al módulo del grupo (2026-11-21, fase anterior)

Implementado el siguiente paso acordado: groupDetail enumera sólo los modelos
propios del módulo del grupo. Ubicaciones → Gestor muestra País, Estado, Municipio
y Localidad; Base y Contactosextra ya no se incluyen. Los ajustes guardados de
Ubicaciones se conservan. setModelAccess valida el módulo de todos los modelos
del lote antes de escribir y rechaza íntegramente peticiones mixtas/ajenas.
No se borraron overrides históricos ni se cambiaron asignaciones o permisos reales.

Verificación: test:access 14/14, con regresiones de filtro, conservación de ajustes,
rechazo de un lote mixto sin escrituras y guardado válido del módulo. TypeScript,
ESLint de admin y su prueba y git diff --check aprobados. Sin SQL ni migraciones.
La revisión visual no pudo completarse: Computer Use no pudo determinar la URL
de Chrome con suficiente confianza y se detuvo, sin guardar desde el navegador.
Las comprobaciones de navegador de las secciones anteriores son históricas.

Fase siguiente acordada entonces: pestañas Campos y Acciones, con las restricciones
(no leer/no escribir/invisible/sólo lectura; acción bloqueada oculta y denegada
en servidor). Elementos sin configuración conservan su comportamiento normal.
El contrato de payloads parciales, salidas derivadas y persistencia de políticas
siguió por concretar en esta fase. La ampliación posterior está descrita arriba.
Ver [permisos por campo](ideas/permisos-campos.md).

## Guardado de miembros corregido (2026-11-21)

Corregido `values.users.forEach` con users undefined al guardar desde MembersForm.
El bloqueo usaba disabled=isSubmitting; RHF excluye los campos disabled del
payload. Ahora usa readOnly durante el envío y conserva el valor registrado.
Añadido esquema Zod estricto para la selección (vacía válida, ausente inválida)
y manejo de excepciones de envío en FormLayout, sin perder selección/borrador.
No sustituir un valor ausente por []: podría retirar miembros involuntariamente.

Verificación: reproducida la omisión con createFormControl real de RHF al activar
disabled durante isSubmitting, y comprobada la conservación sin disabled; envíos
locales con cero, uno y varios IDs y rechazo de valor ausente. TypeScript, ESLint
del componente y git diff --check aprobados. Sin peticiones de guardado ni cambios
de miembros/permisos en la BD durante esas comprobaciones. Posteriormente el
usuario confirmó que sus pruebas con una cuenta funcionaron; no equivale a una
nueva prueba automatizada ni publica datos de esa cuenta.

## Notebook de Grupos corregido (2026-11-21)

Corregido el error de Notebook al abrir Gestor. La página servidor construía
NotebookPage como hijos de un componente cliente que los compara por identidad;
además no existía FormProvider alrededor de las pestañas con formularios nativos.
Notebook admite ahora `pages` (descriptores con slots) y crea las NotebookPage en
su propio límite cliente. NotebookPage permite uso sin RHF, sin inventar otro
formulario; mantiene suscripciones, errores y revelado cuando existe provider.
Contrato en [Notebook](../src/components/ui/form/Notebook.md).

Verificado: `test:form-model` 27/27, incluidas páginas por datos sin provider,
rechazo de children inválidos/entradas ambiguas y las regresiones de RHF e
inserciones. Comprobación real en Edge sobre Gestor: pantalla renderizada sin
excepción, tabla de permisos visible y cambio a Reglas mostrando su contenido.
Sólo navegación de pestañas, sin guardar miembros/permisos ni escrituras de BD.
TypeScript, ESLint de los cuatro archivos afectados y `git diff --check`
aprobados. No se repitió build: la comprobación en navegador cubrió el límite
RSC que la compilación anterior no había detectado.

## Corrección local al abrir Grupos (2026-11-21)

La conexión actual de `.env.local` usa desarrollo local y su tabla
`access_model_overrides` no tiene `can_import`/`can_export`. Prisma migrate status
confirma tres migraciones pendientes: `20261120210000_list_transfer_permissions`,
`20261120223000_estado_country_code_unique` y `20261120223001_sync_ubicaciones`.
Esto explica el error de groupDetail; no es un cambio requerido al manifest.
El registro histórico de aplicación en Windows no acredita esta base actual.
SQL revisado: dos columnas booleanas NOT NULL/default false y dos índices únicos
(País+código de Estado, Estado+código de Municipio). Comprobación readonly actual:
cero grupos duplicados en ambas claves. Tras autorización explícita del usuario,
`npm run db:deploy` aplicó correctamente las tres migraciones. Verificado después:
75 migraciones, historial al día y `accessModelOverride.findMany` para
`ubicaciones.gestor` mediante el cliente real de la app en una transacción
RepeatableRead/READ ONLY, sin error. No se asignaron usuarios ni se modificaron
permisos o registros de negocio. Sin nueva revisión visual; recargar Grupos para
comprobar la pantalla. No fue necesario cambiar código ni generar otra migración.

## Primer grupo de Ubicaciones (2026-11-21)

El usuario eligió Ubicaciones y el perfil Gestor. Declarado `ubicaciones.gestor`
en su manifest: leer, crear, editar y eliminar País/Estado/Municipio/Localidad;
importar/exportar sólo País/Estado/Municipio, que ya publican `transfer`.
Localidad conserva CRUD sin habilitar transferencias. Sin usuarios asignados,
cambios de BD, migraciones ni generación. Los cambios anteriores siguen sin commit.
Verificación de este ajuste: TypeScript, ESLint del manifest, carga real de la
declaración con comprobación de sus cuatro concesiones y `git diff --check`
aprobados. Sin comprobación visual nueva. Las integraciones siguientes son históricas
para ese alcance y no se repiten por esta declaración.

Siguiente: abrir Ajustes → Grupos → Ubicaciones → Gestor y elegir sus usuarios.
No asignarlos por anticipación. Los grupos iniciales retirados descritos abajo
son antecedentes; éste es el primer perfil nuevo acordado.

## Progreso guardado (2026-11-21, grupos por módulo)

Implementación autorizada por el usuario tras revisar el diseño: grupos y permisos
en manifests, miembros administrados desde Ajustes → Grupos, varios módulos por
usuario y **máximo un grupo explícito por módulo**. Sustituye tanto el grupo único
global como la propuesta anterior sin límite por módulo. Inicio en `main`,
HEAD `beb68f8`, árbol limpio. Sin commit/push/pull ni despliegue.

**Implementado:**

- Retiradas las declaraciones iniciales de core.internal y sus concesiones de
  lectura a Partner/Ubicaciones; retirada también la pertenencia implícita.
  No se crearon perfiles de negocio de reemplazo. Por ahora sólo admin tiene
  entrada a las apps; declarar/asignar los nuevos grupos con el usuario.
- Grupos refleja el registro de manifests y conserva la ruta administrativa
  `/erp/ajustes/accesos`. Usuarios mediante FieldRelationTag, guardado bloqueado,
  protección de borradores y error del servidor sin perder selección. Permisos
  y reglas en pestañas; overrides existentes conservados por compatibilidad.
- Validación de pertenencia en servidor antes de escribir, bajo Serializable;
  también al resolver permisos. Conflictos almacenados deniegan en vez de combinar
  puestos. Cambiar exige quitar la asignación anterior; `implies` reutiliza
  permisos sin conceder pertenencia explícita ni entrada a otros módulos.
- Entrada directa requiere grupo explícito del dueño y permisos efectivos: cajón,
  menús, rutas, metadatos, acciones y servicios transaccionales. Snapshot privado
  por petición; grupos heredados de otro módulo no publican CRUD/quick-create
  directos. Admin conserva bypass; Ajustes/core.user siguen administrativos.
- Relaciones Many2one/Many2many publicadas consultan desde el origen autorizado,
  aunque no exista entrada al destino. Lookup mínimo ID/etiqueta, reglas del
  destino y del padre recursivo, dominios y validación de referencias al guardar.
  Contexto interno limitado a actor/transacción/destino, sin escritura. Adaptados
  formularios/líneas, filtros, etiquetas de listas, related/displayName, historial,
  parámetros de acciones y claves externas de transferencias. Las relaciones
  existentes no se borran si sus destinos quedan ocultos por reglas.
- Corregida la proyección de acciones para conservar parámetros/lookups del
  contrato permitido; antes los reducía a nombre/label al proyectar capacidades.

**Datos y límites:** no se modificaron asignaciones, overrides ni reglas del ERP,
ni se aplicaron migraciones al ERP. Las pruebas de integración sí aplican SQL en
sus propios esquemas temporales. IDs de grupos sin declaración se ignoran;
reutilizarlos requiere revisar sus filas antiguas, sin purgarlas automáticamente.
La unicidad se garantiza en el servicio con Serializable, sin nueva restricción
SQL; escritores Prisma/SQL externos deben respetarla. El selector compartido
admite 100 usuarios seleccionados; la acción mantiene su límite anterior de 1.000.
Sin permisos nuevos por campo, pestaña o acción; `invisible` no es seguridad.

**Verificado en Windows para este alcance:** acceso 11/11, aplicaciones 14/14,
módulos 62/62 (fuera de sandbox; dentro fallan fixtures de filesystem), transferencias
16/16 y regresión de colección 8/8 (subconjunto de módulos), TypeScript, ESLint de
los archivos afectados y `git diff --check`. Build Next aprobado fuera de sandbox
con los tres avisos previos de tracing del gestor; el intento aislado se detuvo
por falta de progreso. Integraciones temporales aprobadas: capacidades/servicios,
parámetros de acciones, transferencias generales y Many2many. Capacidades verifica
el rechazo del segundo grupo, una sola asignación confirmada en carrera real de
PostgreSQL, consulta relacional mínima sin lectura directa y referencias/reglas.
Actualizadas las regresiones para crear relaciones mientras son legibles y luego
archivar el destino, y para separar bloqueo por regla de ausencia de entrada.
Extensiones aprobada: permisos del base y reglas, Many2many, quick-create, vista
Next/RSC, una sola instancia de RHF y retirada con respaldo sólo en el fixture.
Todos los proyectos/esquemas temporales fueron eliminados.
No se hizo revisión visual nueva en navegador. La evidencia antigua de otras
máquinas permanece histórica.

**Siguiente paso:** declarar desde cero el primer grupo real y sus accesos en el
módulo que el usuario elija; después asignar una cuenta y comprobar la interfaz.
No reintroducir lectura universal ni inventar perfiles por anticipación. Excepciones
por campo/acción siguen como diseño pendiente. Oportunidad: reducir las
revalidaciones repetidas dentro de una petición/transacción sin relajar revocación,
reglas ni aislamiento; contrato en [Grupos por módulo](ideas/access-manager.md).

## Progreso guardado (2026-11-20, punto de continuación)

Histórico: las decisiones y prioridades siguientes fueron sustituidas por el cierre del 2026-11-21.


### Siguiente pendiente: Grupos y acceso directo frente a relaciones (2026-11-20)

El usuario solicita anotarlo como siguiente pendiente, no implementarlo. Mantener
los grupos en manifests de cada módulo, detectarlos desde Ajustes → Grupos y
asignar usuarios existentes mediante tags. Un usuario puede pertenecer a varios
grupos; se descartó expresamente la propuesta de grupo único/Many2one en Usuarios.
La UI de nombre/activo y páginas de modelos, campos, acciones y aplicaciones
es una propuesta por concretar sobre Accesos, conservando identidades/asignaciones.

Separar entrada directa a aplicaciones de lectura relacional: sin entrada no hay
tarjeta ni navegación por URL, pero un catálogo puede seguir consultándose desde
otra aplicación con permisos/reglas y proyección mínima. Caso: Contactos permite
seleccionar País/Estado/Municipio sin habilitar entrada a Ubicaciones ni edición
de catálogos. Lectura relacional no concede automáticamente entrada directa.
Excepciones de campos/acciones son opt-in; los omitidos conservan el comportamiento
normal. Combinación de grupos, precedencia, alcance de acciones y configuración
en manifest/BD siguen por diseñar; «false siempre gana» no fue una decisión.

**Al retomar:** diseñar primero ese caso y los contratos de rutas/endpoints,
grupos implícitos/heredados y administración; después acordar fases. Alcance,
oportunidades y aceptación en [el pendiente](ideas/access-manager.md), enlazado
con [permisos por campo](ideas/permisos-campos.md). Esta prioridad sustituye los
siguientes pasos de ejercicios anotados en cierres anteriores.

Revisión documental en rama `production`, HEAD `8194259`, árbol limpio al empezar;
el commit ya contiene la retirada de lupas y la corrección XLSX anterior está en
`cc79787`. Contrastados registro de aplicaciones, administración de grupos y
rutas con el código: hoy visibilidad/navegación siguen lectura efectiva del modelo,
sin el contrato nuevo. Sólo documentación y `git diff --check`; sin código, pruebas,
consultas de BD, migraciones, despliegues ni cambios de acceso/asignaciones.

### FieldMany2One sin lupas en el control (2026-11-20)

Rama `codex/partner`, HEAD inicial `cc79787`, árbol limpio al retomar. Retiradas
las lupas del input y de «Buscar más…» en el componente compartido; eliminado
el padding izquierdo reservado al icono. Se conservan sugerencias, búsqueda,
teclado, limpieza y flecha de apertura. El modal de búsqueda no se modifica.
Contrato en [FieldMany2One](../src/components/ui/form/FieldMany2One.md).

Verificación: ESLint del componente, TypeScript y `git diff --check` aprobados.
Cambio de presentación, sin nuevas pruebas ni revisión visual en navegador,
SQL o cambios de datos. Pendiente comprobar visualmente los campos, por ejemplo
en `/sample#field-many2one`. Cambios sin commit.

### Corrección de dimensiones vacías en XLSX (2026-11-20)

Rama `codex/partner`, HEAD inicial `c20ad1c`, árbol limpio al empezar. Corregida la
lectura de Excel: los límites se comprobaban con las dimensiones guardadas por el
editor antes de quitar el área vacía final. Un archivo con 125 filas de datos y
cinco columnas, pero filas registradas hasta la 1000, se rechazaba incorrectamente.
Ahora se mide la última celda con contenido, ignorando filas/columnas vacías finales
y hojas vacías. Se conservan huecos interiores y números de fila; cero, false y
fórmulas con resultado vacío no se descartan. Siguen vigentes 200 filas físicas,
12 columnas y las protecciones de tamaño/ZIP/fórmulas. CSV no se modifica.

Verificación actual en Mac: `test:list-transfer` 16/16, ESLint de ambos archivos,
TypeScript y `git diff --check` aprobados. Lectura del archivo aportado comprobada
con el parser real: 125 filas de datos/cinco columnas, sin modificar el archivo.
Regresiones sintéticas cubren formato hasta fila 1000/columna Z, celdas vacías
explícitas, 200 filas admitidas, exceso real de filas/columnas y huecos interiores.
Sin consultas de BD, importaciones, migraciones ni nueva revisión de navegador/build.
Cambios sin commit. Siguiente: usuario vuelve a revisar el archivo desde Municipio;
la lectura corregida no demuestra todavía la validación de negocio ni su aplicación.

### Transferencias generales: fechas, Many2many y One2many (2026-11-20, vigente)

Trabajo iniciado en `codex/importexport`, HEAD inicial `d67333c`, árbol limpio.
Usuario autorizó ampliar tipos y eligió One2many por filas, agregando/actualizando
y conservando las líneas omitidas. Implementación ya versionada en `802eac7`
(`servicio transfer terminado`); árbol limpio al comenzar esta actualización de
progreso. No habilita otros modelos ni modifica el esquema/migraciones del ERP.

- DateTime admite YYYY-MM-DD como medianoche UTC, ISO con zona y celdas nativas
  de fecha Excel; exporta ISO UTC. Calendario inválido y horas sin zona se rechazan.
- `transfer.many2many` declara claves externas y mode add/replace obligatorio;
  celdas JSON con claves simples, compuestas o anidadas. No creación implícita.
  Firma/revalida referencias, lectura, dominios y límites; la UI explica el modo.
- `transfer.lines` agrupa prefijos de columnas por clave del padre y de cada línea;
  mode merge conserva omitidas y nunca borra. Una cadena por nivel, hasta tres
  niveles. Clave única global o uniqueTogether con la inversa del dueño; el servidor
  resuelve ID/revisión desde el documento autorizado completo. Rechaza contradicciones,
  duplicados normalizados, acceso parcial y cambios de clave desde hooks.
- Revisión/confirmación reutilizan los servicios transaccionales existentes; los
  resultados se comparan sin depender del orden no persistido de líneas/vínculos.
  Exportar expande líneas y comprueba selección por padres. Mantiene 200 filas
  físicas/12 columnas al importar y 2.000 padres filtrados/filas al exportar.
- `create:model` no cambia: habilitación manual en el manifest, sin acciones,
  botones ni vistas adicionales. [Contrato y ejemplo](importar-exportar-listas.md).
- Configuración aclarada: `transfer` se declara por modelo dentro del manifest.
  No todos los modelos necesitan `uniqueTogether`: una clave Text de un solo
  campo usa `unique: true`; una clave compuesta requiere `uniqueTogether`.
  En One2many es habitual combinar la inversa del padre y el código de línea;
  una clave Text global única también es válida. Reutilizar restricciones existentes,
  sin añadir claves ni migraciones por anticipación.

**Verificado en esta Mac:** `test:list-transfer` 14/14, `test:modules` 62/62,
`test:orm` 116/116, TypeScript y ESLint focalizado. Integración histórica de
País/Estado/Municipio aprobada. Nueva `test:list-transfer:relations:integration`
aprobada en módulo/proyecto/esquema propios: fechas, add/replace, claves compuestas,
documento→línea→sublínea, noops al reordenar, conservación, vacíos de fecha/número
opcionales en líneas, Excel/CSV,
permisos parciales/revocados, límites, claves alteradas por hooks y rollback durante
revisión y confirmación (incluida segunda fila tras una escritura exitosa).
Todos los recursos de integración fueron eliminados. Sin importaciones/migraciones
en el ERP ni revisión visual nueva. Build aprobado fuera del sandbox con los
tres avisos previos de tracing del gestor de módulos; el intento dentro del
sandbox se detuvo tras quedar sin progreso. `git diff --check` aprobado.
Actualización posterior de progreso (2026-11-20): contrastados Git, contrato y
validación de claves; sólo documentación y `git diff --check`, sin repetir suites,
build, consultas de BD, migraciones ni importaciones. La evidencia anterior
corresponde a la implementación, no a una nueva comprobación en otra máquina.

**Siguiente:** comprobar el comportamiento visual con un modelo que el usuario
elija habilitar; las capacidades nuevas sólo están activadas en el fixture de
prueba. Carga inicial de Municipios y estrategia de entornos siguen pendientes;
no asumir migraciones de Windows aplicadas en esta Mac. Planes firmados siguen
siendo efímeros por proceso (15 minutos), sin soporte para varias instancias.

**Oportunidad de mejora:** varias colecciones One2many independientes no se pueden
representar sin ambigüedad en la misma tabla actual; diseñar varias hojas/tablas
antes de admitirlas. Aceptación: claves externas, conservación de omitidas,
errores localizados, permisos por rama y una sola transacción por documento,
sin multiplicar filas por productos cartesianos. Grandes lotes, mapeo de encabezados
y firma compartida permanecen pendientes; no se amplían límites por anticipación.

### Cierre anterior: País, Estado y Municipio operativos (2026-11-20)

Revisión de continuidad en Mac (2026-11-20): rama `main`, HEAD `ff970cd`
(`primera fase de export e import`), árbol limpio al comenzar. Ese commit ya incluye
importación/exportación, Municipio y el arreglo de orm:sync (50 rutas), incluidas
las tres migraciones: `20261120210000_list_transfer_permissions`,
`20261120223000_estado_country_code_unique` y `20261120223001_sync_ubicaciones`.
Las tres están aplicadas en desarrollo Windows (`migrate status` al día); no asumirlas
en otra máquina. Commit/push los hace el usuario. El maxRows 100 de País es suyo.
Contrastados manifests/modelos de core, Contactos, contactosextra y Ubicaciones,
inserciones de Contactos, límites de transferencias e historial Git. Esta revisión
sólo corrige documentación y comprueba `git diff --check`; no ejecuta suites,
servidor, consultas de BD, generación, migraciones ni importaciones. El estado de
la BD y los procesos de esta Mac no se ha comprobado. Las referencias a ramas,
cambios sin commit y siguientes ejercicios de secciones anteriores son históricas;
este cierre determina el punto de continuación.

**Completado:**

- ListView estándar: plantillas, importación/exportación Excel/CSV, permisos
  import/export por grupo/modelo, revisión por fila + simulación del lote con
  rollback, plan firmado y aplicación atómica.
- País (`codigo`) y Estado (País+código, `paisId.codigo`): confirmados por el usuario.
- Municipio (fase 3): referencias Many2one con clave compuesta del destino y saltos
  anidados (máx. 2): columnas `estadoId.paisId.codigo` + `estadoId.codigo`. El usuario
  declaró `uniqueTogether` y `transfer`; índice único aplicado; integración temporal
  completa («✓ Municipio») y probado por el usuario en la ListView. Contrato en
  [transferencias](importar-exportar-listas.md#municipio-referencia-con-clave-compuesta-fase-3).
- orm:sync: un diff que sólo agrega índices únicos (simples o `uniqueTogether`) ya no
  se bloquea en el aviso de Prisma; se prepara desde `migrate diff --script` tras
  comprobar duplicados por grupo y se aprueba con «aplicar». Usado por el usuario
  para `20261120223001_sync_ubicaciones`. [Guía](sincronizar-aplicaciones.md).
- Etiquetas en Contactos: ver «Etiquetas en Contactos» más abajo.

**Verificaciones vigentes:** `test:list-transfer` 8/8, `test:list-transfer:integration`
completo, `test:modules` 62, unique-indexes + sync.test 5/5, `test:orm:install` 15/21
(6 fallos = EPERM previo de symlinks en Windows), `tsc` y ESLint de lo tocado.

**Pendientes, en orden propuesto:**

1. Código y tres migraciones ya versionados juntos en `ff970cd`; no queda pendiente
   aquel commit. Antes de operar en esta Mac, comprobar su configuración e historial
   de migraciones sin asumir la aplicación registrada en Windows.
2. Carga inicial de Municipios INEGI (~2.470; Oaxaca ~570): por CLI como Estados,
   porque la ListView admite 200 filas por archivo y 2.000 por exportación. Diseñar
   y presentar el importador antes de escribirlo; no ejecutar cargas reales por el
   agente. Antes, confirmar que repetir el de Estados sin `--aplicar` da 32 sin cambios.
3. Localidad: misma receta (identidad Municipio+código, `uniqueTogether`, `transfer`
   con tres saltos). Hoy el límite es 2 saltos: Localidad→Municipio→Estado→País
   necesita 3; decidir ampliarlo o una clave distinta antes de tocar Localidad.
   Volumen (~300 mil) exige CLI/lotes. No editar Localidad todavía.
4. Comprobaciones reales del usuario: repetición sin cambios y exportar→reimportar
   de País/Estado/Municipio con filtros/selección y una cuenta no admin.
5. Prueba de integración para el error «columnas juntas» (referencia fuera de la
   clave); hoy sólo la cubre el código.
6. Siguientes capacidades del importador: Many2many (agregar frente a reemplazar),
   One2many, Date/DateTime, mapeo de encabezados y lotes grandes con idempotencia.
7. Planes firmados para varias instancias (hoy efímeros por proceso, 15 min); no
   habilitar multiworker sin contrato compartido. Estrategia de producción pendiente.
8. Contactos: enlace «Etiquetas» en Configuración y decidir `drawer: false` en
   Ubicaciones. Notebook `extras` ya está insertado por la extensión, con páginas
   Contactos/Venta/Compra; Contactos conserva contenido provisional.
9. Portabilidad de pruebas: EPERM de symlinks en `test:orm`/`test:orm:install`; no
   omitir protecciones ni presentar esas suites como aprobadas por completo.

**Oportunidad de simplificación:** revisión por fila + simulación del lote repite
trabajo deliberadamente para conservar errores localizados y detectar efectos
acumulados. Evaluar una revisión única por lote sólo si el volumen lo justifica;
aceptación: mismas validaciones/hooks/permisos, errores por fila, rollback completo,
límites y concurrencia, sin confirmar escrituras durante la revisión.

Este cierre sólo actualiza documentación y verifica `git diff --check`; no repite
suites, consultas de BD, importaciones ni migraciones. Las verificaciones de código
registradas abajo corresponden a sus respectivos alcances ya ejecutados.

### Límite acumulado al importar Estados: revisión corregida (2026-11-20)

Usuario recibió rechazo al confirmar en fila 154. Causa en código: País.estadoIds
es One2many editable con maxRows=50; varias filas del mismo País podían validar
individualmente y exceder el total al aplicarse juntas. No se relajó el guardado.
Corregido el importador: después de revisar filas simula el lote completo con el
mismo flujo de aplicación, en Serializable con rollback obligatorio; un rechazo
acumulado marca la fila y no entrega token de confirmación. Sin mutar modelos,
permisos o límites. El error de límite ahora indica el máximo y se distingue de
lectura parcial; primero se verifica acceso a la colección, sin filtrar conteos
de registros restringidos.

El usuario eligió explícitamente **conservar líneas editables** frente a convertir
a consulta paginada; después aumentó maxRows de 50 a 100 en Pais y confirmó que
la importación funcionó (2026-11-20). Cambio contrastado con el código; éxito de
la carga real confirmado por el usuario, sin comprobación independiente del agente.
Mantener maxRows=100, acceso heredado, escritura y revisión del País.
Archivos separados no permiten superar 100 Estados
totales por País. El importador rechazará cualquier lote que exceda ese contrato.
No cambiar a readonly ni aumentar el máximo sin una decisión posterior.

Reproducción histórica con maxRows=50 en esquema temporal: 51 Estados del mismo País validan por separado,
pero la revisión completa marca la fila 52, sin confirmar Estados, revisión del
padre ni historial. Integración de País/Estado aprobada y esquema eliminado;
TypeScript y ESLint focalizado aprobados. Sin nuevas migraciones ni escrituras
en registros del ERP. Contrato en [importar/exportar](importar-exportar-listas.md).
Regresión final: list-grouping 17 y build aprobados, con los mismos tres avisos
de tracing del gestor; sin nueva revisión visual en navegador.
Tras el aumento del usuario a 100: la prueba de límite usa el maxRows declarado;
integración temporal aprobada con 101 Estados y rechazo en revisión de la fila 102,
sin filas/revisiones/historial confirmados. Esquema eliminado; ESLint del script
y git diff --check aprobados. El modelo fue editado por el usuario.

### Estado: fase 2 de transferencias implementada e índice único aplicado

Autorizada por el usuario tras el plan; rama codex/importexport, conservados todos
los cambios sin commit de fase 1. Estado publica key [paisId,codigo] y campos
paisId/codigo/name/active, con relations.paisId.key=codigo. Plantillas/exportaciones
usan paisId.codigo; se normaliza/resuelve País con lectura/reglas, sin crear
relacionados, aceptar IDs ni buscar por nombres. La identidad compuesta permite
repetir un código en países distintos. Municipios no se modificó ni habilitó.

Framework: uniqueTogether en la clase de modelo (sólo campos persistentes públicos
obligatorios, sin extensiones), propagado al contrato/generador como @@unique.
Validación de contratos de transferencia al componer módulos. El servicio busca
claves simples/compuestas bajo autorización; resolver País sólo lee sus escalares,
sin cargar todas sus líneas. Las referencias se firman y revalidan antes de todas
las escrituras; la revisión del padre avanzada por hermanos del mismo lote no
invalida falsamente el plan. Resultado y dominios finales se revalidan; la caché
de referencias de exportación es sólo del snapshot readonly de esa petición.
Contrato y límites en [importar/exportar](importar-exportar-listas.md).

`orm:install -- ubicaciones --update --write` generó esquema/registro gestionados
(incluido reordenamiento de inversas User, sin cambio funcional); Prisma Client
regenerado. Migración `20261120223000_estado_country_code_unique` aplicada el
2026-11-20 en desarrollo Windows con aprobación explícita del usuario:
CREATE UNIQUE INDEX ubicaciones_estado_pais_id_codigo_key en pais_id,codigo.
Preflight: era la única pendiente, sin migraciones fallidas y 0 grupos duplicados.
`migrate deploy` terminó correctamente. Verificados historial finalizado e índice
único válido sobre pais_id,codigo en pg_index; ninguna migración pendiente.
No se importaron ni editaron registros del ERP para probar esta fase. No asumir
esta aplicación en otras máquinas.

Verificación: test:list-transfer 7, integración temporal de País y Estado aprobada,
incluidos tres Estados de dos países, hermanos en un lote, revisión del padre,
noops, unicidad de BD fuera del importador, Excel/CSV→reimportación, referencias
faltantes/IDs/duplicados, renombrar y reasignar código del País, permisos heredados,
revocación, dominio y exportación histórica legible, fallo tardío de afterSave con
rollback de Estados/padres/historial. Esquema temporal eliminado. TypeScript,
ESLint focalizado, modules 62, list-grouping 17 y build aprobados (tres avisos de
tracing previos del gestor). test:orm 115/116: EPERM previo al crear symlink de
archivo; test:orm:install también limitado por EPERM de symlinks en fixtures de
Windows, no presentarlo como aprobado. Sin revisión visual nueva.

Continuación de esta fase: el usuario ya confirmó la importación de Estado tras
aumentar maxRows a 100; no repetirla como efecto de ponerse en contexto.
Destinos Many2one con clave compuesta y
referencias de varios saltos, necesarios para Municipio, siguen pendientes;
no adelantar su aplicación ni eliminar el importador específico INEGI.

### Importar/exportar ListView: fase 1 implementada y migración aplicada en desarrollo

Rama `codex/importexport`, árbol limpio al iniciar. Opt-in `transfer` en el manifest;
País publica codigo/name/active, con codigo único. Aunque declara estadoIds, sus
líneas no se transfieren y se conservan al actualizar. Menú Acciones sólo en la
ListView estándar: plantillas Excel/CSV, revisión por filas, confirmación firmada,
altas/cambios/sin cambios, exportación de seleccionados o todos los filtrados.
Permisos import/export en grupos y Ajustes → Accesos, además de CRUD y reglas.
Detalle, límites, semántica de vacíos y siguientes fases en
[el contrato](importar-exportar-listas.md).

La revisión prueba el servicio completo por fila en una transacción que siempre
se revierte; la aplicación revalida el plan y guarda el lote en Serializable,
sin reintentos automáticos. Se comprueban documento/revisión, permisos y resultado
aprobado; fallo tardío revierte filas e historial. Plan efímero por proceso,
15 minutos, sin persistir archivos ni nuevas credenciales. Date/relaciones,
mapeo alternativo de columnas y trabajos grandes siguen pendientes.

Migración `20261120210000_list_transfer_permissions` aplicada el 2026-11-20 a
desarrollo local Windows con aprobación explícita del usuario: sólo agrega
can_import/can_export NOT NULL DEFAULT false a access_model_overrides. Prisma
Client generado previamente. Preflight confirmó que era la única pendiente y
que no había migraciones fallidas; `migrate deploy` terminó correctamente.
Verificados historial con finished_at y ambas columnas Boolean NOT NULL DEFAULT
false en information_schema. No se importaron países ni se cambiaron permisos
o datos de negocio. No asumir esta aplicación en otras máquinas.

Verificaciones actuales: test:list-transfer 5 (formatos/límites/contratos), integración PostgreSQL en
esquema list_transfer_test_<aleatorio> eliminado (crear/cambiar/noop, autor/historial,
conservación de Estados, rechazo de duplicados/errores, rollback tardío, planes
alterados/repetidos/obsoletos y revocación de permisos; exportación por filtros y
selección en ambos formatos, afterSave rechazado y sesión desactivada); access 6, modules 62, list-selection 8,
list-grouping 17, lifecycle 2, TypeScript y ESLint focalizado aprobados. Build
aprobado fuera del sandbox con tres avisos de tracing en el gestor de módulos;
la ejecución en sandbox se detuvo tras quedar sin progreso. Modules pasó fuera
del sandbox tras EPERM en fixtures temporales dentro de él. Sin revisión visual
nueva del diálogo en navegador. `git diff --check` aprobado. Los siguientes pasos enumerados más abajo son
históricos de Contactos y no sustituyen esta prioridad.

Siguiente: reiniciar dev si seguía abierto y comprobar Acciones de País con plantilla, revisión/cancelación,
confirmación y exportación. No aplicar migraciones ajenas automáticamente.

Revisión posterior de contexto (2026-11-20): rama `codex/partner`, HEAD `c7e14da`
(Implementación de etiquetas). El framework descrito abajo ya está en Git. Cambios
locales al retomar: este documento y PartnerInsertions (Notebook `extras` insertado
tras `group:contacto`, con páginas Contactos/Venta/Compra y contenido provisional).
En código ya existen `tagIds` con `create: true`, FieldRelationTag en el formulario,
Column en la lista, `drawer: false` en contactosextra y la migración
`20261120174528_sync_contactosextra` de la tabla de vínculos. No se comprobó su
aplicación en la BD ni el comportamiento visual/persistencia en esta revisión.
El nombre PartnerTags se conserva. La revisión actual corrige aquella anotación:
Contactos sí declara la dependencia contactosextra, pero su manifest no contiene el
menú Etiquetas. Añadir el enlace a `/erp/contactosextra/partnertags` sigue pendiente,
sujeto a lectura efectiva del catálogo, sin ampliar accessModels ni conceder
permisos. Siguen pendientes la decisión
de ocultar Ubicaciones y la guía de dirección. La lista siguiente conserva el plan
anterior: no repetir los pasos ya presentes en código ni asumir SQL pendiente.
Verificación del enlace: `test:applications` (14), ESLint del manifest y
`git diff --check` aprobados; sin nueva revisión visual ni consultas de BD.
Revisión de fuentes/Git únicamente, sin pruebas, consultas de BD ni migraciones;
`git diff --check` aprobado para esta actualización documental.

### Etiquetas en Contactos (revisado 2026-11-20)

Framework de esta línea terminado y ya en commits del usuario (`c7e14da`, `161d61c`, merge
`d48aef1`): inserciones en formularios y colecciones, Many2many en extensiones,
`drawer: false`, `create: true` en Many2many, FieldRelationTag sin textos de ayuda (sólo
estados excepcionales) y Many2many en colecciones. Detalle en las secciones de abajo.

Hecho por el usuario (comprobado en el código; `prisma migrate status` al día, `tsc` limpio;
sin revisión en navegador por el agente):

- Tabla `contactosextra_core_partner_tag_ids_rel` creada por sync (`20261120201830`).
  `PartnerTags` conserva el nombre plural: renombrarlo ya implicaría migración.
- `tagIds` con `create: true` y `maxSelected: 20`; `FieldRelationTag name="tagIds"` en
  `PartnerInsertions`; `<Column field="tagIds" label="Etiquetas" />` en
  `PartnerListInsertions`.
- `drawer: false` en contactosextra; Contactos ya tiene `contactosextra` en `depends`.

Pendiente del usuario, a su ritmo:

1. Enlace «Etiquetas» en Configuración de Contactos (`/erp/contactosextra/partnertags`, model
   `contactosextra.partnertags`): aún no está en el manifest de Contactos.
2. Decidir `drawer: false` en Ubicaciones.
3. Notebook ya presente en `PartnerInsertions`, tras `group:contacto`, con `id="extras"`
   y páginas Contactos/Venta/Compra. La primera conserva «En construcción»; las otras
   presentan `saleUserId`/`purchaseUserId`. No crear otro Notebook por anticipación.
   Contrato en [inserciones](inserciones-vistas.md).

La guía de dirección continúa con el cierre de importación/exportación de arriba:
Municipio ya está habilitado; sigue diseñar su carga inicial por CLI.

## Many2many en colecciones: columnas y filtros (2026-11-20)

Pedido por el usuario («poder filtrar por etiquetas»), sin orden ni agrupación (acordado).
Widget `tags` en columnas, filtro alguna/todas/sin/con (1–10 IDs legibles), IDs legibles y
nombres por fila. Repositorio declarativo: `many2manyWhere`/`many2manyIds` (propios y vía fila
compañera). Inserciones de lista aceptan Many2many. Verificado: `test:modules` 62, `test:orm`
115/116 (EPERM previo), list-grouping/relation-filter/collection-load/list-selection y filtros
de lista, `test:extensions:integration` completo en temporal, `tsc`, ESLint (aviso previo) y
demo `/sample#tag-collections` en navegador (chips, filtro «tiene todas» con nombres en la
cabecera y en la URL sólo IDs). Contrato en
[Many2many](relaciones-many2many.md#many2many-en-colecciones-etiquetas). Siguiente del usuario:
`<Column field="tagIds" />` en `PartnerListInsertions` tras el `orm:sync` pendiente.

## Crear desde el selector de Many2many (2026-11-20)

Pedido por el usuario, sólo Many2many. `Fields.Many2many(target, { create: true })` ofrece
«Crear "texto"» en FieldRelationTag; `modelQuickCreate`/`relationQuickCreate` reutiliza un
nombre existente o crea con sólo `name` por el servicio del destino; la opción sólo se publica
a quien puede crear en el destino. Al componer exige destino declarativo con Text `name` y sin
otros obligatorios sin default. Cambio respecto a la propuesta: `create` no se combina con
`domain` (rechazado al declarar) en lugar de validar el dominio al crear. Verificado:
`test:orm` 115/116 (EPERM previo), `test:modules` 60, `test:form-model` 25,
`test:extensions:integration` completo en temporal, `tsc`, ESLint (aviso previo) y demo
`/sample#many2many-model` en navegador. Contrato en
[Many2many](relaciones-many2many.md#crear-desde-el-selector-create-true). Siguiente del usuario:
`create: true` en `PartnerExtra.tagIds` (no requiere orm:sync: no cambia el esquema).

## Opción `drawer` del cajón de aplicaciones (2026-11-20)

Pedido por el usuario: contactosextra apareció en el cajón al añadir su catálogo
`PartnerTags`, porque todo módulo con modelos propios se registra como aplicación.
`defineModule({ drawer: false })` (y `drawer` en `ApplicationManifest`) oculta sólo la tarjeta:
la página del cajón usa `applications.drawerFor(user)`; navegación, rutas, enlaces desde otras
aplicaciones y permisos siguen con `forUser`. Por defecto `true`, sin cambios en módulos
existentes. Verificado: `test:applications` 14 y `test:modules` 60 (pruebas nuevas), `tsc` y
ESLint (sólo el aviso previo de `erp/page.tsx`). Sin navegador. Contrato en
[módulos declarativos](modulos-declarativos.md#1-declarar-el-módulo). Siguiente del usuario:
`drawer: false` en contactosextra (y decidir si también en Ubicaciones), enlace «Etiquetas» en
Configuración de Contactos, y renombrar/unificar carpetas antes de `orm:sync`.

## Many2many en extensiones: implementado (2026-11-20)

Autorizado por el usuario con las tres decisiones del [diseño](ideas/many2many-extensiones.md):
vínculos colgados de la fila compañera, `core.user` fuera de la primera versión y grupo del
módulo en el formulario automático. Contrato en [Many2many](relaciones-many2many.md#many2many-en-extensiones).
Sin commit.

- Código: `extensionMany2many` (extend.ts); el modelo compañero incluye los Many2many (el
  generador crea la tabla del extensor); `compose` valida destino/dependencia, nombres, límite
  de 4 y repositorio propio, y publica `ModelExtensionInfo.many2many`; el repositorio lee y
  escribe los vínculos dentro de la fila compañera; ModelForm los ubica en el grupo del módulo.
- Verificado: `test:modules` 59 (nueva prueba de extensiones con Many2many), `test:form-model`
  25, `test:orm` 114/115 (EPERM de symlinks en Windows, previo), `tsc`, ESLint.
  `test:extensions:integration` en temporal: instalación con SQL de la tabla y sus FK, y el
  bloque Many2many completo (alta, lectura ordenada, cambio sólo de vínculos con revisión e
  historial, inexistentes/repetidos, destino ilegible, Restrict y Cascade) **aprobados**.
- **Arnés de integración corregido (mismo día, autorizado):** desde `91862ee` Contactos declara
  `depends: ["ubicaciones"]` y los modos que reemplazan `src/modules/index.ts` y dibujan páginas
  del ERP respondían 500 («No está registrada la dependencia ubicaciones»).
  `scripts/modules.integration.ts` ahora calcula, leyendo los manifests de las aplicaciones
  manuales y de sus módulos, las dependencias declarativas requeridas y las registra junto a
  los módulos de ensayo (`renderIndex`) en los modos de extensiones y principal. Sin nombres
  fijos; sus tablas ya existen porque el esquema temporal aplica todas las migraciones.
- Verificado tras la corrección: `test:extensions:integration` completo (incluido render Next y
  retirada del extensor con `DROP TABLE "soporte_taller_equipo_marcas_rel"`) y
  `test:modules:integration` completo, ambos en proyecto/esquema temporales eliminados.
- Retirar Ubicaciones en el ERP real **ya está bloqueado** por el gestor: su inventario lee
  también los manifests de aplicaciones manuales (`inspectManifest`), Contactos aparece en
  `dependents` de Ubicaciones y la revisión de retirada añade «Aplicaciones dependientes». Una
  nota anterior lo daba como riesgo abierto por error. Fijado con prueba en
  `catalogue.test.ts` (`test:module-manager` 21/21). Sin cambios de código del gestor.
- Siguiente del usuario: declarar `tagIds` en PartnerExtra con destino
  `ContactosextraPartnertags`, `orm:sync -- contactosextra` (revisar el SQL) e insertarlo con
  `<FieldRelationTag name="tagIds" />`.

## Pendiente: Many2many en modelos extendidos (2026-11-20) — implementado arriba

Solicitado por el usuario al consultar cómo declarar una relación para presentarla
como tags en una extensión de modelo, como PartnerExtra. Actualmente `extendModel`
rechaza Fields.Many2many; FieldRelationTag ya presenta las relaciones declaradas
en modelos propios. Registrar este pendiente no inicia su implementación.

- Objetivo: permitir declarar Many2many desde una extensión y presentar el campo
  con FieldRelationTag en vistas personalizadas o inserciones, reutilizando el
  contexto y guardado del formulario base.
- Diseñar antes de implementar propiedad y ciclo de vida de la tabla intermedia
  del módulo extensor, composición de extensiones y compatibilidad con modelos
  nativos como core.partner. No duplicar Partner ni escribir vínculos desde la vista.
- Aceptación: generación/instalación/bindings y retirada coherentes con la propiedad
  del módulo; defaults/esquemas/tipos y lookup autorizados; permisos del dueño y
  destino, revisión compartida, hooks, constraints e historial conservados;
  vínculos y registro guardados en una transacción con rollback. Verificar en
  proyecto/esquema temporales y demo RHF/Zod, incluyendo inserciones y rechazo
  de destinos inexistentes o no accesibles.
- Contrato y alcance actual: [Many2many](relaciones-many2many.md). No se modifican
  modelos, migraciones ni datos con esta anotación.
- **Diseño propuesto (2026-11-20):** [many2many-extensiones](ideas/many2many-extensiones.md): vínculos colgados de la fila compañera del módulo extensor (generador y propiedad existentes), escritura anidada en su upsert, `core.user` fuera de la primera versión. Pendiente de decisiones del usuario y de autorización.

## Stack: tres columnas adaptables (2026-11-20)

- Stack distribuye Fields en una columna por debajo de 24rem de ancho propio,
  dos desde 24rem y tres desde 42rem. Conserva dirección block, separación,
  anclas de inserción y contexto del formulario. Contrato en [Stack](../src/components/ui/form/Stack.md)
  y demo RHF/Zod existente en `/sample#stack` actualizados.
- Cambio de presentación compartida; no modifica modelos ni BD. La guía sigue
  pausada en la comprobación de repetición de estados descrita abajo.
- Ajuste posterior: cuadrícula con `auto-fit` para colapsar columnas vacías;
  dos campos ocupan mitades y uno todo el ancho. Admite inserciones sin contar
  hijos React. En varias filas mantiene las columnas alineadas.
- Verificación: ESLint de Stack y SampleForms, 11 pruebas existentes de
  modelFields (incluido contexto/dirección de Stack) y `git diff --check`
  aprobados. Sin nueva revisión visual en navegador.

## Importación y exportación desde ListView: alcance de fases siguientes

Solicitado por el usuario el 2026-11-19. Fase 1 de campos simples implementada el
2026-11-20, con activación en la BD del ERP pendiente (ver arriba). El alcance
original de abajo conserva las capacidades previstas para fases posteriores;
no implica que relaciones, mapeo interactivo o trabajos grandes ya existan.

- Integrar en Acciones de ListView la exportación Excel/CSV de seleccionados o
  de todos los registros que coincidan con los filtros, respetando permisos de
  registros y campos en el servidor.
- Importación Excel/CSV: mapear columnas a Fields y resolver creación o
  actualización mediante claves únicas declaradas (folio/código, no nombres).
- Mostrar antes de confirmar un plan con altas, actualizaciones, registros sin
  cambios y errores por fila/campo. Revalidar permisos y datos al aplicar para
  detectar cambios posteriores a la revisión; reutilizar servicios, validaciones,
  folios y lógica de negocio del ORM, sin escrituras directas que los omitan.
- Many2one: resolver por clave única del modelo destino; señalar referencias
  inexistentes, ambiguas o no accesibles. No crear relacionados automáticamente
  por defecto; cualquier creación deberá habilitarse expresamente por modelo.
- Many2many: resolver varias claves y distinguir explícitamente entre agregar
  relaciones y reemplazar las existentes.
- One2many: agrupar líneas por clave del padre y guardar cada padre con sus
  líneas en una transacción, ejecutando la lógica de ambas clases.
- Fases propuestas: campos simples y Many2one primero; Many2many y líneas
  después. Para cargas grandes, lotes con reporte y reintentos idempotentes,
  explicitando qué lotes se aplicaron si la importación queda incompleta.
- Dependencias de catálogos: importar en orden (países, estados, municipios).
  Aprovechar la experiencia de la importación de estados, conservando su CLI
  específico hasta que exista el flujo general.

## Corrección posterior: dropdowns de relaciones (2026-11-19)

- FieldMany2One y FieldRelationTag comparten RelationDropdown: calculan espacio
  visible en viewport y contenedores con scroll, abren arriba si conviene y
  limitan altura con scroll interno. Conservan el subárbol del Field para
  funcionar dentro de diálogos nativos; recalculan en scroll/resize.
- Ejemplo local RHF/Zod sin BD en `/sample#relation-dropdown`, con selector
  superior/inferior, etiquetas y modal. Verificados en navegador apertura en
  ambos sentidos, altura de scroll del contenedor sin crecimiento, selección
  por teclado y selección con ratón dentro del modal.
- Validación: TypeScript, ESLint de archivos afectados y `test:form-model`
  (25 pruebas, incluidas tres de geometría). Sin migraciones ni escrituras de BD.
- La guía sigue pausada en la comprobación de idempotencia de estados descrita
  abajo. Se preservaron cambios previos del usuario en importar-estados.ts y
  el manifest de Ubicaciones.

## Progreso guardado (2026-11-19, Contactos e importación de estados)

**Pausa solicitada por el usuario.** Rama comprobada `codex/partner`, HEAD
`7e6d64b` (sistema de insertions implementada), con cambios locales y archivos
nuevos sin commit. Este cierre no ejecutó commit/push/pull, consultas de BD,
importaciones ni suites nuevas. Preservar código/vistas/migraciones del usuario.
Leer este punto antes de los resúmenes históricos inferiores.

**Punto exacto al retomar:** el usuario ejecutó la importación real de estados de
México y confirmó «sí funcionó». Falta su comprobación de repetición sobre esos datos:

```sh
npm run ubicaciones:import -- TU_LOGIN
```

Sin --aplicar, esperar 0 crear, 0 actualizar, 32 sinCambios y 0 conflictos si no
hubo cambios posteriores. No dar esta comprobación por hecha ni repetir la carga
como efecto de ponerse en contexto. Después diseñar importación de Municipios,
por Estado y con revisión/idempotencia/servicios; Localidades después.

### Completado en esta sesión

- Ubicaciones concede sólo lectura de sus cuatro catálogos a core.internal.
  Administración sigue admin. Usuario confirmó consulta y bloqueo de crear,
  editar y eliminar con cuenta no admin.
- Contactos declara depends ubicaciones y Configuración con Países/Estados/
  Municipios/Localidades. Framework permite enlaces a modelos publicados de una
  dependencia directa y ruta exacta /erp/<dependencia>/<clave>; visibilidad por
  lectura del destino, sin snapshot se oculta. AccessModels de Contactos conserva
  core.partner: el menú no concede acceso ni CRUD. Usuario confirmó navegación.
  Los enlaces abren Ubicaciones; no se ocultó su tarjeta ni se incrustaron rutas.
- Importador INEGI completo: scripts/importar-estados.ts y helper
  src/modules/ubicaciones/imports/estados-inegi.ts. Plan por defecto; --aplicar
  exige TTY y la palabra aplicar, aborta conflictos y termina sin escribir si no
  hay cambios. Admin/versión/País MX/plan/revisiones revalidados en Serializable;
  servicios transaction.persist/snapshot conservan validación, hooks, auditoría y
  revisión del propietario. Sin reintentos automáticos, borrados ni reset de activo.
  No consulta INEGI desde Fields ni durante la transacción de escritura.
- Fuente, uso y operación en [Importar estados](importar-estados.md). Consultados
  fuente/documentación/términos INEGI; claves geográficas, sin equivalencia SAT asumida.
  El agente sólo aplicó datos de prueba en esquema exclusivo; la carga real fue
  ejecutada y confirmada por el usuario. No hubo verificación independiente propia
  de esa carga real.

### Verificaciones realizadas antes de la pausa

- test:applications 13 y test:modules 58 para navegación de dependencias; tsc y
  ESLint focalizado aprobados.
- test:ubicaciones:import aprobado en esquema import_states_test_<hex>, eliminado:
  32 altas, autor/historial, repetición sin escrituras, actualizaciones preservando
  activo, registros manuales conservados, revisiones/actores/País inválidos y
  conflictos; rechazo tardío con rollback de filas/país/historial; concurrencia.
- CLI probado en procesos con fuente/TTY ficticios: plan, cancelar, confirmar,
  sin cambios, flags inválidos, no TTY, no admin y producción bloqueada.
- TypeScript, ESLint focalizado y git diff --check aprobados al cerrar la
  implementación. En esta petición de guardar progreso, sólo revisión documental.

### Pendientes posteriores

1. Confirmar revisión sin flag tras la importación real; después Municipios y
   Localidades (importadores aún no existen). Revisar fuentes, claves por padre,
   volumen, conflictos, concurrencia y preservar lógica/auditoría; no cargar todo
   automáticamente ni crear código de ejercicios por adelantado.
2. Unicidad compuesta/identidad geográfica y mantenimiento de catálogos ante cambios
   de fuente se revisan al ampliar importadores. Estado/Municipio/Localidad no tienen
   clave global única. No asumir equivalencia con catálogos SAT/Carta Porte.
3. Lista Contactos publica máximo 12 campos; Localidad queda fuera hasta ajustar
   list.fields. Reglas CP/RFC actuales son mexicanas: revisar política antes de
   habilitar domicilios extranjeros.
4. Limpieza opcional: PartnerExtraForm.tsx ya no tiene consumidores; existe además
   un archivo vacío src/modules/ubicaciones/scripts/importar-estados.ts. El comando
   npm usa scripts/importar-estados.ts en la raíz. No se borraron estos archivos.
5. Pendientes previos 3–6 de la sección histórica siguiente siguen vigentes:
   ventas/facturación, residuo de secuencias de Tickets, limpieza legacy y mejoras
   anteriores. Tickets sigue retirado; no restaurarlo.

Guía general: [Catálogos de dirección](catalogos-direccion.md). La próxima sesión
comienza con revisión de Git/documentación y la comprobación pendiente del usuario;
no asumir procesos dev activos ni estado remoto/BD de otra máquina.

## Progreso guardado (2026-11-19, cierre de sesión anterior)

Rama `codex/partner`; revisión de continuidad posterior: HEAD `07949eb`
(incluye el cierre documental), árbol limpio al comenzar. El código de la sesión
está guardado en `80173dc` y `ae16fd4`.
Sin push/pull comprobado en esta revisión.

Revisión de contexto del 2026-11-19: contrastados AGENTS, README, este estado,
Git, PartnerExtra, Ubicaciones y los puntos de entrada del motor de líneas y
colecciones hijas. Corregida la guía de catálogos, que aún presentaba anidados y
domain País→Estado como pendientes. Sólo documentación y `git diff --check`;
sin nuevas suites, navegador, consultas de BD, generación ni migraciones.

**Hecho en la sesión (detalle en las secciones siguientes):**
- One2many anidados (fase B): documento → línea → sublínea, árbol en una transacción,
  límites 100 por relación/500 por documento, sublíneas expandibles en FieldOne2many.
- Relaciones de consulta (fase A): `Fields.One2many(..., { readonly: true })`, colección
  paginada del hijo en el formulario del padre, «Nuevo» con padre preasignado. Regla del
  usuario: hijos numerosos se crean desde su propio formulario.
- Colecciones sin `<form>` propios (búsqueda y filtro de columna) para poder embeberse.
- Filas de One2many compactas (corregido el `table!` que hacía !important el padding de
  daisyUI) y celdas sin línea inferior en reposo (visible en hover, foco y error).
- Ubicaciones (usuario): `Estado.municipioIds` ya es relación de consulta; `Pais.estadoIds`
  sigue como líneas editables (`maxRows: 50`). Contactosextra: `estadoId` ya declara
  `domain: d => d.eq("paisId", d.draft("paisId"))`, conservando `validarPaisEstado`.

**Verificado por el agente:** suites e integraciones listadas en las secciones de fase A/B y
filas compactas (incluido build en proyecto temporal); medición en navegador sólo sobre
`/sample`. **Confirmado por el usuario el 2026-11-19:** lista/búsqueda de municipios
desde Estado, «Nuevo» con estado preasignado, creación y regreso; dominio País→Estado
en Contactos, aviso al cambiar país, corrección/guardado/reapertura y búsqueda sin
candidatos con País vacío. El agente no repitió estas pruebas en navegador.

**Inserciones de vistas extendidas implementadas el 2026-11-19** ([contrato](inserciones-vistas.md)).
**Colecciones (2026-11-19, autorizado con 4 decisiones):** `insertions.list|card|kanban` con `<Column>`; destinos `column:<campo>` (before/after/replace), `columns:end` (inside) y `card:title|body|footer`; sólo campos publicados de la extensión o de sus dependencias; 12 columnas máx. (se omiten las de los últimos módulos); lista sin `columns` no aplica inserciones; ancho/alineación del `<Column>`. Contexto de extensiones ahora con id de modelo y tipo de vista. Verificado: test:modules 58 (collection-insertions.test.ts), test:form-model 22, test:collection-load 4, test:extensions:integration (build Next en temporal), tsc, eslint completo (sólo aviso previo de erp/page.tsx); navegador en `/sample#collection-insertions` (lista, error/omitidos, tarjetas y kanban sin duplicados, sin issues de Next). Aplicado a Contactos (guiado, escrito por el usuario): `PartnerListInsertions.tsx` inserta RFC y Estado después de `column:email`; manifest con `insertions.list`. El usuario confirmó la lista en el navegador. La política derivada de core.partner publica 12 campos: `localidadId` queda fuera de la colección.

Contactosextra ya migró a inserciones (guiado, escrito por el usuario): ContactForm publica
`group:contacto`, `stack:identidad` y `stack:medios`; `PartnerInsertions.tsx` coloca el RFC
después de `field:name` y el grupo `direccion` después de `group:contacto`; el manifest usa
`insertions.form`. El usuario confirmó en el navegador valores guardados, cadena de dominios,
guardado/recarga y ausencia de avisos. `PartnerExtraForm.tsx` queda sin referencias, pendiente
de que el usuario lo borre. Siguiente: se
retoma la guía de dirección (permisos de catálogos, navegación, importación).

**Avance de dirección y pendientes posteriores:**
1. `PartnerExtra.municipioId` opcional ya añadido por el usuario y revisado en fuentes:
   destino UbicacionesMunicipio, Restrict, tracking y dominio por `estadoId` correctos.
   El usuario indicó terminado el paso de sincronización. Migración
   `20261119205510_sync_contactosextra` revisada: columna municipio_id nullable,
   índice y FK Restrict correctos; esquema Prisma actualizado y selector ya conectado
   en PartnerExtraForm. Sin consulta propia de migrate status ni nueva prueba de
   ejecución del agente. Usuario confirmó filtro Estado→Municipio, aviso al cambiar
   Estado, corrección/guardado/reapertura y ausencia de candidatos sin Estado.
   Localidad también añadida por el usuario: declaración opcional/Restrict/tracking,
   dominio por municipioId y selector revisados. Migración
   `20261119210420_sync_contactosextra` correcta (nullable, índice y FK Restrict).
   Usuario informa sincronización y funcionamiento correctos; sin repetición propia
   de pruebas de navegador/BD ni confirmación desglosada de casos de Localidad.
2. Ejercicio de dirección: lectura de catálogos para no administradores y navegación
   desde Configuración de Contactos; importación oficial después.
3. Para ventas/facturación (cuando se inicie ese módulo): tipo `Decimal`/dinero,
   compute/onchange dentro de filas de One2many, Many2many en hijos de líneas (impuestos) y
   revisar el límite de 100 conceptos por relación.
4. Residuo de Tickets: fila `TicketsTicket.name` en `model_sequences` y corrección de
   `cleanupSQL` para limpiar contadores al retirar módulos (ambas pendientes de aprobación).
5. Limpieza: retirar `lib/users/service.ts`, `user.schema` y proveedores legacy
   `user`/`partner` cuando dejen de usarse en pruebas y `/sample`; aviso de lint previo
   (`ChartColumnBig` sin usar en `erp/page.tsx`).
6. Pendientes previos sin cambios: extensión de User probada (`extendModel(User)`), related
   a través de Partner/User, sincronización de `core`, permisos por campo, compute
   persistido, distribución de módulos, estrategia de entornos y Tickets (pausado).

## Pendiente prioritario: inserciones en vistas extendidas (2026-11-19)

Petición del usuario: registrar este trabajo como siguiente pendiente, antes de
retomar permisos/navegación de la guía de dirección. Sólo propuesta acordada;
no implementada y esta anotación no autoriza cambios de código.

Motivo: distribuir campos y composición de una extensión entre elementos del
formulario base sin editarlo ni limitarse al bloque actual de ModelExtensions.

Semántica acordada:

- El manifest registra un único archivo de inserciones por extensión/formulario
  mediante `insertions: { form: () => import("./views/PartnerInsertions") }`, dentro
  de la entrada `extends` del modelo base.
- El archivo exporta un componente con `<Inserter target="field:email"
  position="after">...</Inserter>`; sus hijos pueden ser Fields, grupos o notebooks.
- Sólo posiciones `before`, `after`, `inside` y `replace`.
- Un Inserter por combinación destino + posición dentro del archivo; puede contener
  varios elementos. Esto no impide que varios módulos extiendan el mismo modelo.
- `inside` sólo para contenedores identificados; un único `replace` por destino.
- Destinos inexistentes y conflictos entre extensiones deben producir errores
  claros, con reglas deterministas de resolución.
- Destinos explícitos y estables (por ejemplo `field:email`, `group:contacto`),
  resueltos por el framework; no XPath arbitrario sobre el DOM.

**Implementado el 2026-11-19** con autorización del usuario y sus tres decisiones (fallback en producción, gana el dependiente en replace, sólo formularios). Contrato [inserciones-vistas](inserciones-vistas.md), diseño [ideas/inserciones-vistas](ideas/inserciones-vistas.md). Anclas en FieldVisibility (todo Field* de primer nivel), FormGroup/Stack con `id`, Notebook/NotebookPage con `id` y `group:general` en ModelFields; registro durante el render y re-registro en efecto de layout (StrictMode); manifest `insertions.form` exclusivo con `views.form`; `config.extensions` publica `depends`/`insertions`. Verificado: test:form-model 22 (incluye insertions.test.tsx: orden, replace por dependencia/conflicto, inside sobre reemplazado, publicador, ausentes/duplicados, render SSR con RHF y Notebook), test:modules 53, test:extensions:integration y test:core:integration (proyecto/esquema temporales, con build Next; fixture extension-check actualizado por `depends`), tsc y eslint (sólo los 2 avisos previos); navegador en `/sample#insertions` (orden, error en página insertada revela su pestaña con contador, envío con valores insertados, escenario de conflicto con avisos y fallback). Contactos real comprobado por el usuario tras migrar contactosextra (el agente no lo abrió: requiere sesión).

Siguiente paso al retomarlo: revisar ModelExtensions, composición de ModelForm y
Fields/contenedores; presentar un diseño concreto para destinos, orden/conflictos
entre módulos y compatibilidad con vistas personalizadas/condicionales antes de
implementar. No asumir que React puede reubicar componentes sólo por su nombre.

Criterios de aceptación: inserción declarada en TSX sin edición del formulario base,
un solo contexto RHF/formulario/guardado, locks y dirty guard conservados, errores
revelables en grupos/notebooks, autorización y validación de servidor intactas.
`replace` cambia presentación, sin eliminar obligaciones del modelo. Conservar las
vistas personalizadas existentes y definir convivencia con `views.form` y el fallback
de ModelExtensions, sin migrarlas automáticamente. Añadir demo ficticia en `/sample`
y comprobaciones de posiciones, destinos ausentes, duplicados/conflictos y contexto.

Verificación de esta anotación: `git diff --check`; sin implementación, suites,
navegador, SQL ni cambios en aplicaciones. Los cambios actuales del usuario en
ContactForm y PartnerExtraForm se conservan.

## Relaciones de consulta: fase A implementada (2026-11-19)

Autorizada por el usuario, con la regla: hijos numerosos se crean desde su propio formulario.
Sin commit.

- `Fields.One2many(target, { inverse, readonly: true })` devuelve un tipo distinto
  (`ChildCollectionField`); `defineModel` lo separa en `childCollections`, fuera de
  documento, defaults, Zod y guardado. `defineModule` exige hijo del mismo módulo con
  Many2one inverso al padre.
- Servidor: `childCollectionList` (registry) y la Server Action fija `modelChildren`: lee al
  padre con su servicio (permisos/reglas), lista el hijo con `defineListAction` y dominio
  `<inverse> = id`. `ModelClientConfig.collections` publica la config del hijo (un nivel).
- Cliente: `<ModelChildCollections />` en ModelForm (por defecto en ModelFields);
  ModelCollection con `embedded` y `createDefaults`; ModelForm aplica `default_<campo>` de
  Many2one al crear. CollectionToolbar y ColumnFilter ya no usan `<form>` (Enter conserva el
  comportamiento con onKeyDown).
- Verificado: test:nested:integration con 2,500 hijos (página, total, búsqueda, filtro
  manipulado sin efecto, reglas del hijo, lectura del padre exigida, campo no declarado),
  test:modules 52 (nested.test.ts), tsc y lint (sólo el aviso previo de erp/page.tsx). Regresión:
  test:orm 114/115 (EPERM), form-model 14, collection-load 4, list-grouping 17, list-selection 8,
  relation-filter 1 e integraciones one2many, domains, capabilities, core y legacy (con build).
  Sin navegador: la sección de consulta y el «Nuevo» con padre no se revisaron visualmente.
- Siguiente del usuario en Ubicaciones: declarar `Estado.municipioIds` con `readonly: true`
  y crear municipios desde su formulario (o «Nuevo» en la lista del estado).

## One2many anidados: fase B implementada (2026-11-19)

Autorizada por el usuario tras el diseño. Sin commit.

- Servidor: `owned()` carga documentos completos con sus líneas; `validateLines` acepta
  sublíneas; un cambio de sublínea guarda su línea; `countDocumentRows` ≤ 500 por documento;
  quitar una línea elimina sus sublíneas con `withLines` (abajo hacia arriba); borrado suelto
  conserva Restrict. `defineModule` admite hasta 3 niveles y rechaza ciclos.
- Cliente: `ModelLineConfig.lines` recursivo, esquemas/createRow recursivos, `lineAt`/`lineField`
  en useModelField, FieldVisibility y dominios de fila; FieldOne2many con sublíneas expandibles.
- Verificado: test:nested:integration (proyecto/esquema temporales) con árbol de 3 niveles,
  revisión por rama, rutas de error, rollback de afterSave/constraint, maxRows, IDs/inversas
  manipulados, concurrencia desde la sublínea, baja de abajo hacia arriba, Restrict suelto y
  acceso heredado; test:modules + nested.test.ts, test:form-model 14, tsc y lint.
  Regresión aprobada: test:modules 51, test:orm 114/115 (EPERM de symlink en Windows),
  integraciones one2many, domains, capabilities, extensions, core y legacy (con build).
  Lint: sólo queda un aviso previo (ChartColumnBig sin usar en erp/page.tsx, ya en Git).
  Sin navegador: la UI expandible no se revisó visualmente.
- Ubicaciones: el guard ya no rechaza `Pais.estadoIds` + `Estado.municipioIds`, pero un estado
  con más filas que su `maxRows` impedirá abrir el País; para ese catálogo sigue indicada la
  fase A (consulta paginada). No se modificaron sus modelos.

## Progreso guardado y pendiente urgente: One2many anidados (2026-11-19) — resuelto

> Resuelto el mismo día con las fases B (anidados) y A (relaciones de consulta); se
> conserva como historial.

Por petición del usuario, guardar este punto y registrar como urgente el soporte
de varios niveles de líneas. Rama revisada codex/partner, HEAD 35adbf9; cambios
locales de dominios, aplicaciones y ajuste visual conservados, sin commit/push/pull.
Caso real: Pais.estadoIds → Estado.municipioIds → Municipio. Las dos declaraciones
siguen presentes en fuentes y el manifest queda rechazado por el límite vigente
de un nivel. No se retiraron campos ni se eliminó el guard para ocultar el problema.

Siguiente pendiente urgente: diseñar y presentar [One2many anidados](ideas/one2many-anidados.md),
con límites, transacción, permisos, concurrencia de ancestros y UI inline; esta
anotación no inicia implementación. Distinguirlo de añadir hasta cuatro One2many
hermanos, capacidad ya disponible. Al retomar, revisar Git y acordar el diseño o
la variante temporal de un nivel antes de ejecutar sincronizaciones o pruebas
de la app; no asumir que Ubicaciones abre actualmente.

Avance conservado: filas One2many compactas (4px por lado en tabla), motor de
dominios implementado y PartnerExtra.estadoId ya declara domain por paisId en
fuentes, con validarPaisEstado conservado. No se comprobó en navegador la aplicación
del dominio en Contactos debido al rechazo del manifest; no marcarla verificada.
Municipio/Localidad en PartnerExtra, lectura/navegación de catálogos e importaciones
siguen pendientes. Esta tarea sólo actualiza documentación; diff --check aprobado,
sin suites, BD, SQL ni cambios de código.

## Filas compactas de One2many (2026-11-19)


Diagnóstico posterior de Ubicaciones: el usuario añadió Pais.estadoIds y
Estado.municipioIds como One2many. defineModule rechaza Pais.estadoIds porque
Estado, su hijo, ahora declara líneas propias. El contrato vigente admite un
solo nivel de documento; paisId de Estado es required/no único/Restrict correcto.
Para recuperar esa variante, conservar Pais.estadoIds y retirar municipioIds
de Estado, manteniendo Municipio.estadoId y su catálogo separado; una navegación
filtrada es una alternativa a líneas anidadas. Sin cambios en sus modelos ni
ampliación del motor por este diagnóstico. No eliminar el guard para habilitarlo.

Ajuste visual posterior (2026-11-19): por petición del usuario, FieldOne2many
reduce de 12px a 4px por lado el padding vertical de las celdas del body en
disposición de tabla, incluyendo índice y acciones. Controles, encabezados,
padding lateral y disposición apilada conservados. Cambio compartido; no modifica
vistas/modelos de Ubicaciones ni el siguiente ejercicio de dominios. Verificación
focalizada de ESLint y git diff --check; sin pruebas de lógica, BD ni medición
nueva en navegador para este ajuste CSS.

## Dominios compartidos implementados (2026-11-19)

Autorización posterior del usuario: implementar el constructor acordado
`domain: d => ...`. [Contrato vigente](dominios-modelos.md). Motor existente
ampliado con eq/neq/in/notIn/comparaciones/texto y all/any/not; dependencias
explícitas d.draft en Many2one/Many2many y dominio base de la entrada del modelo
en manifest para Lista/Card/Kanban. No se envían funciones/where/modelos destino
desde el navegador. Fuente de relación fija por dueño/campo, sesión y lectura
revalidadas, scopes combinados con AND. Conteos/páginas/grupos/columnas Kanban
comparten el dominio del servidor.

Dependencias vacías dejan todo el dominio sin candidatos; false/0 se conservan.
Las selecciones legibles incompatibles se resuelven por ID con domainValid:false,
se avisan y se conservan para corregirlas. Sin limpieza automática de IDs ni
vínculos. Guardado comprueba selecciones finales antes de escribir y después de
hooks, dentro de la transacción; acciones/movimientos y extensiones comparten
esa validación. Los parámetros y bindings legacy rechazan dominios de relación.
Relaciones dentro de One2many usan su propia fila; no se filtran líneas.

Verificaciones en Windows: integración test:domains:integration aprobada en
proyecto/esquema PostgreSQL temporales, eliminados; cubre candidatos, ID/lote,
reglas/permisos/sesión, payload manipulado, vacíos, selección antigua, Many2many,
extensión de core.partner, hooks/acciones con rollback y colecciones/grupos/Kanban.
TypeScript, ESLint focalizado, 22 pruebas de dominios/servicio, 13 form-model y 48
de módulos aprobados. test:orm: 114/115; la restante falla por EPERM al crear un
symlink de archivo en Windows incluso fuera del sandbox. No se omitió ni se
presenta como aprobada. Build de Next aprobado, con tres avisos de tracing de
filesystem en inventory/operation-lock existentes; el primer intento quedó sin
progreso en sandbox y se detuvo. El build permitió corregir el proveedor de
formulario de la demo antes de la aprobación final.

Demo ficticia RHF/Zod en /sample#domains. No se modificaron modelos, vistas ni
migraciones de Contactosextra/Ubicaciones; tampoco configuración privada, permisos
o datos del ERP. Sin commit/push/pull. Siguiente ejercicio: usuario aplica
País→Estado en PartnerExtra, conservando por ahora validarPaisEstado; después
seguir Municipio/Localidad, lectura de catálogos y navegación acordada.

Comprobación en navegador de esa demo: cambio México→Canadá ofrece sólo Ontario/
Quebec, conserva selección/chip mexicanos con aviso, y País vacío produce «Sin
coincidencias» en Estado. Comboboxes con autocomplete off. No se realizó una nueva
medición responsive ni una prueba de interacción de relaciones dentro de líneas.

Oportunidad pendiente: inferencia TS de campos/valores entre clases referidas por
nombre Prisma. Hoy los Fields validan referencias al componer módulos; los
servicios tipados limitan nombres de campos en defineListAction. Aceptación y
otros límites en el contrato enlazado, sin abstracciones adicionales anticipadas.

## Punto de continuación anterior (2026-11-18)

El usuario pidió registrar el progreso y continuar después. Revisión de continuidad
del 2026-11-19: rama `codex/partner`, HEAD `35adbf9` (`primera fase terminada`),
árbol limpio al comenzar. Ese commit ya incluye los cambios de dirección,
Ubicaciones, vistas y documentación descritos abajo; las menciones posteriores a
cambios sin commit corresponden al cierre anterior. Preservar sus personalizaciones.
Se contrastaron README, AGENTS, las guías de dirección/dominios y las fuentes de
PartnerExtra, Ubicaciones, ContactForm y ModelExtensions. Sin nuevas pruebas de
ejecución, inspección de BD, migraciones ni commit/push/pull en esta revisión.

**Pendiente de aquel cierre, ya implementado el 2026-11-19:** [dominios de relaciones y colecciones](ideas/dominios-relaciones-colecciones.md).
Domain en Many2one/Many2many con dependencias del borrador, AND/OR/NOT mixtos y
reutilización del motor para fuentes de Lista/Card/Kanban. One2many exige distinguir
relaciones seleccionables de filtros visuales que no deben borrar líneas ocultas.
Declaración junto al modelo/fuente, validación y consultas en servidor, conservando
permisos y paginación. Caso inicial: Estado filtrado por País. El contrato y
autorización posteriores sustituyen la propuesta de esta pausa; ver sección actual.

**Guía actual:** [Catálogos de dirección](catalogos-direccion.md). Tickets sigue
retirado. Core/Ajustes y Contactos ya estaban consolidados en fuentes. El usuario
extendió core.partner desde contactosextra con street, exteriorNumber,
interiorNumber, zip y vat; validaciones de CP y formato básico de RFC, sin consulta
SAT/validación de fecha/checksum. PartnerExtraForm personalizado y registrado.
ModelExtensions se ajustó por petición del usuario: vista propia en Fragment sin
FormGroup/legend automáticos; fallback automático conserva FormGroup.

Ubicaciones creado con Pais, Estado, Municipio y Localidad, jerarquía de Many2one
obligatorias/Restrict; claves Text conservan ceros. País tiene código único de dos
letras, normalize trim/mayúsculas y constraint de formato; claves de los demás
modelos no son globalmente únicas. Usuario confirmó sincronizaciones y pruebas
propuestas; agente revisó clases/esquemas/SQL, sin repetir pruebas en navegador.
Se conserva Ubicaciones como módulo compartido. Navegación futura desde
Configuración de Contactos acordada, todavía no implementada.

Contactosextra declara depends ubicaciones. PaisId y estadoId opcionales/Restrict/
tracking ya añadidos y sincronizados por el usuario. Ambos FieldMany2One verificados
en su vista. Constraint validarPaisEstado comprobada: exige País si hay Estado y
consulta select paisId bajo scope de lectura autorizado, usando context.tx/actor
con import dinámico de access/engine. El usuario confirmó la prueba propuesta de
selección/guardado/reapertura, rechazo sin País y ambos vacíos. No hay domains de
lookup ni limpieza automática al cambiar País. Municipio/Localidad aún no están
relacionados con PartnerExtra.

Migraciones revisadas de esta práctica (confirmación de aplicación por el usuario;
no se consultó nuevamente migrate status en esta sesión):

- contactosextra: 20261119023507 exterior_number, 023729 interior_number,
  023945 zip, 030718 vat, 040019 pais_id y 041214 estado_id.
- ubicaciones: 20261119032428 País, 033221 Estado, 034226 Municipio y 035126 Localidad.

Verificaciones propias realizadas durante la sesión: tsc --noEmit y ESLint de
ModelForm tras el cambio de layout, después tsc y ESLint de PartnerExtra con su
constraint. Sin nueva verificación visual ni SQL ejecutado por el agente.
Verificación de este cierre: fuentes del selector Estado y notas contrastadas,
enlaces documentales nuevos y git diff --check limitado a documentación.

Después de resolver domains: aplicar País→Estado en el ejercicio, continuar
relaciones a Municipio/Localidad y coherencia de dirección; revisar lectura de
catálogos para no administradores (ahora admin por defecto), navegación acordada,
e importación oficial más adelante. Condicionar reglas mexicanas CP/RFC antes de
aceptar países extranjeros. Carta Porte/traslado requiere homologación explícita
SAT; no asumir equivalencia de codigo con claves INEGI/SAT. Sin integración fiscal,
catálogos externos, importadores, ni despliegues implementados por esta sesión.

## Prioridad actual: Partner/User nativos y app Ajustes (2026-11-18)

**Guía de extensión Partner iniciada:** el usuario pidió hacer los pasos él mismo.
`contactosextra` ya creado por el usuario con models vacío y registrado en
src/modules/index.ts, verificado en fuentes. Usuario decidió avanzar primero con
dirección básica y después catálogos/APIs. Paso actual: crear models/partner.ts con
PartnerExtra = extendModel(Partner, ...), sólo street Text opcional/maxLength 160/
tracking. Ya creado por el usuario en model/partner.ts (carpeta singular válida),
registrado en extends core.partner y generado en Prisma. Revisada migración
20261118225040_sync_contactosextra: tabla compañera con street nullable, recordId
único/Cascade a Partner, auditoría/FK Restrict a User; sin cambios de columnas en
partners/users. No se consultó migrate status ni se comprobó la persistencia.
Sigue probar Calle en Contactos: guardar/reabrir con texto y luego vacío. La vista
conserva ModelExtensions, así que el campo se presenta automáticamente. Después
exteriorNumber/interiorNumber/zip uno por uno.
No ejecutar create:model para duplicar Partner. No se crearon archivos de aplicación por el agente;
El usuario pidió campos de dirección: calle (street), número, número exterior y
código postal (zip), más ciudad/estado/país seleccionables. Confirmó alcance
principalmente México y números interior/exterior separados.
Investigadas fuentes oficiales: catálogo CP de Correos de México, servicio JSON
geoestadístico INEGI v2 y GeoNames (API/descarga internacional). Recomendación
presentada: catálogos locales reutilizables y Many2one, con códigos/números como
Text; distinguir municipio/localidad si se usa México. Catálogos sin implementación:
no hay modelos geográficos, importaciones, SQL ni llamadas externas desde UI.
Revisión documental: diff --check.

**Vistas de Usuarios personalizadas (2026-11-18):** petición posterior a la base
de fase 5. UserForm/UserList en ajustes/usuarios/views, registrados en core.user;
no se modifica eject:view. Campos explícitos con ModelForm/ModelCollection,
password writeOnly, último acceso readOnly y extensiones futuras conservadas.
ModelExtensions admite excludeFields para no duplicar el contacto delegado que
UserForm ya presenta. Sin SQL ni cambio de permisos. tsc, ESLint focalizado y 13
pruebas form-model y build/HTTP de regresión aprobados: campos delegados una sola
vez, input password y permisos admin; auth/Contactos/tema intactos en su proyecto/
esquema temporal eliminado. Sin revisión visual nueva; git diff --check aprobado. La edición previa
del usuario en ContactForm se conserva. Detalle en [core/Ajustes](ideas/core-ajustes.md#vistas-personalizadas-de-usuarios-2026-11-18).

**Fase 5 iniciada por el usuario.** Contactos ya usa core.partner con ModelRoute,
ModelForm/Collection y permisos efectivos; protección cruzada de revisión con
Usuarios/Perfil implementada. El usuario eligió añadir campos propios mediante
extendModel: dirección básica elegida y street ya declarado en contactosextra.
Sigue número exterior tras confirmar las pruebas de Calle. Detalle y evidencia
actual en [fase 5](ideas/core-ajustes.md#fase-5-en-curso-contactos-declarativo-2026-11-18).
30 pruebas focalizadas, 48 de módulos, 11 de aplicaciones, tsc/ESLint e integración
core temporal aprobados. Build y regresión legacy (auth/Contactos/tema, HTTP
autenticado admin/lector) aprobados; proyectos/esquemas temporales eliminados.
Sin inspección visual nueva. git diff --check aprobado; sin SQL ni consultas
a datos del ERP. Avance actual sin commit; cambios/documentación previos conservados.

Decisión del usuario: pausar Tickets y priorizar un módulo declarativo **nativo**
`core` con Partner y User, sin icono en el cajón, y una app nueva **«Ajustes»** donde
Usuarios será un menú. Motivo: `createBy` legible/agrupable, Many2one a personas desde
cualquier módulo y fase 3 de herencia dependen de que User/Partner sean declarativos.

- **Tickets retirado** por el usuario con «Eliminar datos»: commit `71d3358`, migración
  `20261118165807_uninstall_tickets` (historial y overrides limpios; DROP de tickets_*
  y enums), `src/modules` vacío, ID `tickets` libre. Avance previo en Git en `68a31d5`.
  Comprobado por el agente con consultas de sólo lectura: sin tablas `tickets_*` ni
  actividad, última migración aplicada.
- **Residuo detectado:** `model_sequences` conserva `TicketsTicket.name` (2026, valor 3).
  La retirada no limpia contadores de folios (`cleanupSQL` en operation-engine.ts).
  Pendiente: corrección del framework y limpieza de esa fila, ambas con aprobación.
- **Fase 0 hecha:** inventario y plan en [Partner/User nativos y Ajustes](ideas/core-ajustes.md).
  Decidido por el usuario: Ajustes con Usuarios, Accesos y Módulos; Contactos después como
  app propia que extiende `core.partner`; contacto creado automáticamente al crear usuario;
  Perfil en el avatar. Enfoque A aprobado (adaptador nativo, sin DDL sobre users/partners).
  Decisiones provisionales implementadas: lectura de Partner para cuentas activas,
  User sólo admin y contacto automático en altas. Revisarlas con el caso de Contactos.
- **Fase 1 de core implementada** (rama `codex/core`, commit `dae4f6e`): módulo nativo `core`
  con `core.partner` sobre `partners`, grupo implícito «Usuario interno» con lectura,
  Many2one y `extendModel` hacia Partner desde cualquier módulo sin `depends`. Sin DDL en
  el ERP. Detalle y verificación en [core-ajustes](ideas/core-ajustes.md#fase-1-implementada-2026-11-18-rama-codexcore).
- **Fase 2 implementada** (commit `dae4f6e`): `core.user` sobre `users` con contacto delegado
  (`inherits`), contraseña `writeOnly` hasheada, revocación de sesión, `beforeRemove` y
  Many2one a User. [Detalle](ideas/core-ajustes.md#fase-2-implementada-2026-11-18-rama-codexcore).
- **Fase 3 implementada** (commit `dae4f6e`): app Ajustes con Usuarios (`core.user` vía
  `ModelRoute`), Accesos y Módulos; rutas antiguas redirigen; «Usuario interno» implícito.
  [Detalle](ideas/core-ajustes.md#fase-3-implementada-2026-11-18-rama-codexcore).
- **Fase 4 implementada** (commit `dae4f6e`): `createBy` «Creado por» con etiqueta, filtro y
  agrupación por creador mediante `creatorLookup`. [Detalle](ideas/core-ajustes.md#fase-4-implementada-2026-11-18-rama-codexcore).
  Fase 5 iniciada; ver avance y siguiente campo pendiente arriba.
- Concurrencia User/Partner corregida durante fase 5: Contactos invalida la revisión
  de la cuenta vinculada; Usuarios y Perfil avanzan ambas. Verificaciones nuevas
  en esquema temporal, distintas de las pruebas históricas de fases 1–4.
- En la Mac, `migrate deploy` de la retirada borrará sus datos de Tickets.

## Auditoría en ModelCollection: implementada (2026-11-18)

Esta sección describe la primera implementación. La fase 4 de core, arriba,
la amplió: createBy ya se publica como creador legible, filtrable y agrupable;
no sigue vigente su rechazo descrito en las notas históricas siguientes.

Implementada a petición del usuario antes de retomar Tickets. Caso real:
`{field:"createBy"}` en TicketList se rechazaba por no estar publicado.

- Opción explícita por modelo en el manifest: `{ model, audit: true }`. Publica en la
  política de lista del servidor tres columnas fijas: `createByUser.partner.name`
  («Creado por», contacto con avatar), `createdAt` y `updatedAt`, ordenables y
  filtrables, no buscables ni agrupables. Sin `list.fields`: 9 campos + 3 de
  auditoría (límite 12); con `list.fields` explícito se ubican a mano.
- `ModelClientConfig.audit`; `modelCollection` usa descriptores fijos
  (`auditCollectionColumns` en `src/lib/orm/audit.ts`): sólo label/ancho/orden
  personalizables. `createBy` (ID de User) se rechaza en manifest y vista con mensaje
  que indica la columna legible. Sin `audit: true` no se publica nada.
- El servicio y el repositorio ya soportaban la auditoría (`audit: true` del registro);
  no hubo cambios de SQL, esquema ni migraciones.
- Verificado: test:modules 41/41 (prueba nueva de publicación, columnas fijas, rechazos y
  ubicación explícita), tsc, ESLint y test:capabilities:integration en proyecto/esquema
  temporales con `ensayo.categoria` (`audit: true` en el fixture): orden por
  `createdAt`, filtro por creador, proyección con nombre y fecha sin `createBy` ni
  credenciales, y rechazo de orden por auditoría en un modelo sin la opción. Sin
  navegador ni cambios en archivos de Tickets.
- Siguiente en la tutoría: el usuario añade `audit: true` a `ticket` en su manifest y
  cambia `{field:"createBy"}` por `{field:"createByUser.partner.name"}` en TicketList
  (más fechas si las quiere); después, filtro de Categoría y relación con Técnico.
  Contrato en [Auditoría](auditoria-modelos.md#colecciones-de-módulos-declarativos-audit-true-2026-11-18).

## Historial Many2one: etiquetas autorizadas (2026-11-18)

Corrección autorizada por el usuario tras ver el ID de Categoría en historial.
readActivity resuelve displayName actual por destino/lotes <=100 en la misma
transacción RepeatableRead. Registry usa el lookup del servicio destino con
autorización y reglas vigentes mediante lookupInTransaction, compartido con lookup.
Incluye eventos antiguos sin reescribirlos. Nulos conservan Sin valor; destinos
eliminados/restringidos/no declarativos muestran Registro no disponible sin ID ni
etiqueta antigua. Errores de sesión/consulta conservan el fallo de actividad.
No se modificaron vistas/modelos de Tickets, SQL ni datos del ERP para este fix.
Servicios manuales requieren activityLabels autorizado explícito. Contrato y
semántica de nombres actuales en [Actividad](actividad-registros.md).

Verificación focalizada: 22 pruebas de actividad/servicio/presentación, TypeScript
y ESLint de los archivos modificados aprobados. Incluye deduplicación/lotes,
renombrados, valores vacíos, destinos no disponibles, no reescritura de eventos,
errores y lookup bajo autorización en la transacción proporcionada. test:modules
40/40 aprobado fuera del sandbox (la primera ejecución falló por EPERM de fixtures
temporales). test:capabilities:integration aprobado con PostgreSQL: cambios,
renombrado, regla por registro, denegación CRUD, borrado del destino previo y
revisión intacta. Incluye compilación de rutas/vistas/fixture; proyecto y esquema
temporales eliminados. El intento inicial quedó bloqueado por red del sandbox;
fuera de él, la primera pasada detectó un tipo opcional en una aserción nueva,
corregida, y la repetición completó todas las comprobaciones. Sin comprobación
visual nueva ni build de producción. git diff --check del alcance aprobado.

Simplificación aplicada: lookup y lookupInTransaction comparten autorización,
proyección y displayName; el historial evita duplicar reglas o abrir una transacción
por relación. El avance de tutoría sigue pendiente en el filtro de Categoría.

## Tickets: selector y columna de categoría conectados; sigue filtro (2026-11-18)

El usuario creó Categoria y se verificó su clase generada con name/active y
displayName(name), import y registro categoria en el manifest, conservando las
vistas de Ticket. Siguiente paso del ejercicio 6: añadir minutosRecomendados
Integer obligatorio/min 0/default 0/tracking. Campo ya añadido y revisado: el
primer plan compartido tenía minutosRecomendado en singular; el usuario lo corrigió
a minutosRecomendados y se confirmó en fuentes. Categoria ya aparece en Prisma
y en 20261118155543_sync_tickets: CREATE TABLE con minutos_recomendados,
defaults, índice y FK de creador esperados. El usuario confirmó sincronización y
pruebas propuestas de guardar/reabrir y rechazo de minutos negativos. El agente
revisó esquema/SQL, sin navegador ni consulta de migrate status. El usuario creó
Tecnico: revisados clase con name obligatorio/maxLength 120/tracking,
active default true/tracking y displayName(name), import y registro en manifest.
Tecnico ya aparece en Prisma y la migración 20261118155906_sync_tickets crea
tickets_tecnico con defaults/índice/FK de creador esperados. El usuario confirmó
sincronización y prueba de guardar/reabrir un técnico. Agente revisó esquema/SQL,
sin repetir navegador ni consultar BD. Menú ya declarado con Tickets y grupo
Configuración (Categorías/Técnicos), verificado en fuentes y confirmado por el
usuario. categoriaId Many2one opcional a TicketsCategoria con label Categoría/
tracking true ya añadido y sincronizado según confirmación del usuario. Revisados
clase, Prisma y 20261118160359_sync_tickets: columna nullable, índice y FK Restrict.
El usuario conectó FieldMany2One en TicketForm y confirmó las pruebas propuestas
de búsqueda, selección, guardar/reabrir y limpiar. Fuentes revisadas: selector
categoriaId y columna `{field:"categoriaId"}` ya presentes en TicketList.
Sigue comprobar etiqueta legible en lista y filtro de categoría (seleccionar,
ver resultados, quitar filtro); no crear tecnicoId antes de esa comprobación. Sin consultas
a BD ni pruebas nuevas; revisión de fuentes y git diff --check de documentación.
El chequeo global anterior detectó espacios al final de línea en el manifest;
el usuario lo formateó después. No se modificó ese archivo durante esta revisión.

El usuario continuó tras las instrucciones de recuperación del fallo de colors;
no hay comprobación nueva del navegador del agente que certifique su resolución.

## Tickets: fallo de carga al editar colors (2026-11-18)

El usuario reportó ChunkLoadError al cargar TicketList desde el manifest. El log
local de Next muestra primero `[Server HMR] Update failed, full reload needed:
SyntaxError: Invalid shorthand property initializer`, seguido del fallo de chunk.
La fuente actual `{field:"estado", colors:{nuevo:"neutral"}}` es válida:
TypeScript aprobado, proyección modelCollection con Ticket real acepta la columna
y node --check del chunk indicado pasa. No se cambió código por este diagnóstico.
El error inicial de sintaxis ya no está en el archivo actual; queda por confirmar
recuperación del runtime con recarga completa o reinicio de dev. No se borró .next
ni se iniciaron procesos adicionales. Consulta HTTP local impedida por el sandbox;
sin comprobación autenticada de navegador. No atribuir el fallo a colors ni cambiar
el import dinámico del manifest sin evidencia. Retomar Categoria después de resolver.

## Tickets: ejercicios 4–5 completados; sigue Categoría (2026-11-18)

El usuario añadió compromisoAt DateTime opcional/tracking y compartió el plan:
añadir compromiso_at TIMESTAMPTZ(3) nullable. Después indicó que terminó orm:sync.
Revisión de fuentes confirma clase y Prisma, con migración
20261118145412_sync_tickets que sólo añade esa columna. No se consultó migrate
status ni se verificó persistencia desde navegador del agente. El usuario confirmó
terminar las pruebas de guardar/reabrir fecha y hora y después el campo vacío.
Ejercicio 4 completado por esa confirmación. El usuario completó después el paso
de presentación del ejercicio 5; fuentes verificadas: import displayName,
@displayName("name", "asunto") y retorno folio · asunto con DisplayRecord tipado.
La comprobación visual corresponde a la confirmación del usuario, sin navegador
del agente. No cambió el formato de la serie ni se renumeraron datos.
Sigue ejercicio 6: crear sólo Categoria con create:model, revisar antes de añadir
minutos recomendados o sincronizar. No crear Tecnico ni relaciones por adelantado.

Se encontraron también manifest modificado y vistas locales en tickets/views;
la anotación previa «sin vistas expulsadas» describe el punto del 2026-11-17.
TicketForm usa header para name e incluye FieldDate/compromisoAt type datetime,
comprobado por lectura de fuentes. El manifest también registra TicketList local.
No se editaron esos archivos. Sin pruebas de código nuevas en esta revisión.
El avance nuevo de Tickets sigue sin commit. Revisión documental: git diff --check
aprobado; sin pruebas de código nuevas.

## Sequence: readOnly explícito en la vista (2026-11-18)

Por solicitud del usuario, `sequence` ya no añade `readOnly` al descriptor ni
fuerza esa prop desde useModelField. Los folios persistidos recuperan búsqueda,
filtros y orden con la política de colecciones habitual. FieldText permite
`readOnly` explícito en TSX. Por aclaración posterior del usuario, los campos
con secuencia se presentan con `widget="header"` en formularios: ModelForm lo
elige por convención y eject:view lo declara en las nuevas vistas. La demo
`/sample#model-sequences` usa header, sin input editable. Las vistas personalizadas
existentes no se regeneran. Se conservan
placeholder Nuevo, borrador vacío, required/unique persistidos y protección del
folio en servidor frente a cambios del cliente/hooks/acciones. Sin SQL ni cambios
en Ticket o sus vistas. Contrato actualizado en [Folios](folios-secuencias.md).

Verificación: 10 pruebas focalizadas de secuencias/colecciones y 12 de
test:form-model aprobadas; incluyen consultas de folios, readOnly omitido/false/true
y rechazo de folios falsificados/cambios desde hooks. TypeScript, ESLint de los
archivos de código modificados y git diff --check aprobados. Para la convención
header posterior: 7 pruebas de eject:view, TypeScript y ESLint focalizado aprobados.
Sin navegador ni integración
PostgreSQL nueva; estas pruebas de servidor usan un repositorio simulado.

## Tickets: punto de continuación guardado (2026-11-17)

El usuario pidió guardar el avance para continuar después. Rama revisada:
`codex/tickets`. No crear más campos ni avanzar ejercicios hasta que retome.
Guía vigente: [Tickets desde cero](tutorial-tickets.md).

**Completado:** ejercicios 0–3 y parte del 4. El usuario creó el módulo y Ticket;
manifest/import/registro verificados. El modelo contiene name (folio
TCK/{year}/, padding 6, reset anual), asunto obligatorio/maxLength 160/tracking,
descripcion opcional/maxLength 4000/list false, prioridad baja/normal/alta
(default normal), estado nuevo/enProceso/enEspera/resuelto/cerrado (default nuevo),
estimacionMinutos (min 0/default 0), presupuestoMinutos (min 0/default 120),
requiereVisita (Boolean/default false) y active (default true). Los campos de
prioridad, estado, minutos, visita y activo llevan tracking. displayName devuelve
name; todavía no se expulsaron vistas ni se añadieron reglas de negocio propias.

**Base y migraciones:** el usuario autorizó explícitamente eliminar Flota local.
El agente aplicó las tres pendientes de Flota/core de folios con db:deploy,
regeneró Prisma Client y comprobó entonces migrate status sin pendientes.
Después, el usuario ejecutó los planes y sincronizaciones de Tickets. Verificados
clase, esquema y SQL de estas migraciones (creación o adición aislada esperada):

- 20261118045907_sync_tickets: tabla Ticket, índice único name, creador y FK.
- 20261118050452_sync_tickets: descripcion opcional.
- 20261118051154_sync_tickets: enum/columna prioridad, default normal.
- 20261118051444_sync_tickets: enum/columna estado, default nuevo.
- 20261118051747_sync_tickets: estimacion_minutos, default 0.
- 20261118052138_sync_tickets: presupuesto_minutos, default 120.
- 20261118052359_sync_tickets: requiere_visita, default false.

**Evidencia:** usuario confirmó altas/reapertura y folio, descripción fuera de lista,
persistencia de prioridad/estado, límites de minutos y última prueba de visita.
El agente revisó fuentes/esquemas/SQL; no repitió esas pruebas en navegador ni
consultó nuevamente migrate status tras cada sincronización. Última revisión:
requiereVisita coincide en clase, Prisma y SQL. git diff --check aprobado.
No se crearon registros de práctica desde el agente ni se ejecutaron suites nuevas.

**Siguiente paso al retomar:** continuar ejercicio 4 con `compromisoAt`, DateTime
opcional (fecha y hora de compromiso, instante UTC). Explicar el concepto, pedir
al usuario añadir sólo ese campo y compartir `orm:sync -- tickets --plan`; revisar
antes de aplicar. Después probar guardar/reabrir. No introducir Date sin hora.
Revisar Git y estado real de la máquina al retomar; no asumir que dev sigue activo.
Código, esquemas y migraciones están versionados en `408b593`, comprobado el
2026-11-18. El estado remoto no se comprobó; esta revisión no hizo commit ni push.
El resto del recorrido y los pendientes están en la guía. Flota no se restaura.

## Acciones con parámetros implementadas (2026-11-17)

Autorizado por el usuario. @action admite params declarados con Fields; se derivan
Zod estricto, defaults y metadatos serializables. ActionParams infiere tipos. Firma
nueva record/params/context y legacy record/context conservada. Validación en la
transacción tras permisos/grupos/reglas/revisión; Many2one verifica lectura del
destino. No se invocan getters/toJSON del input. Parámetros inmutables y patch por
el guardado existente, sin mezclar argumentos con valores ni historial del modelo.

ModelForm y FormButton abren ActionParametersDialog, con RHF/Modal separados del
formulario principal. Cancelar no guarda; confirmar valida parámetros, guarda el
documento si corresponde y ejecuta la acción con revisión actual bajo un lock.
ActionParameterError/parameterErrors separados; argumentos confirmados se conservan
en memoria para reintentar mientras viva la instancia. No se reintentan mutaciones.
Sin parámetros durante transiciones Kanban; declaración se rechaza. Sin User/Partner
manuales, uploads, arrays, virtuales ni sequence en parámetros. [Contrato](acciones-parametros.md).

Demo /sample#action-parameters (memoria, sin BD): comprobados en navegador cancelar
sin llamadas, nota obligatoria, orden guardar → acción, rechazo con «rechazar»,
conservación de nota al reabrir y corrección exitosa. Se preserva el título editado y
los parámetros no aparecen en RHF del documento. Sin crear Tickets ni tocar Flota.

Verificación: test:orm 106, test:modules 38, test:form-model 12 y ESLint aprobados.
La integración PostgreSQL test:action-parameters:integration verificó defaults,
tipos, campos extra, actor/grupos/reglas, IDs de destino, revisiones, sesión,
contexto inmutable, firma legacy, errores de negocio y rollback de hooks/historial,
en un proyecto/esquema temporal eliminado. Build y regresiones de One2many/folios
aprobados; cancelación, validación, rechazo y reintento comprobados en navegador. No requiere
migración nueva; la migración de folios y las pendientes de Flota siguen sin aplicar
en la base real. Sin commit ni push; cambios previos conservados.

## Folios por modelo implementados (2026-11-17)

Autorización del usuario tras revisar el ejemplo de `name = Fields.Text({sequence})`.
Text deriva required/unique/readonly y permite borrador vacío mediante formSchema;
ModelForm/FieldText muestran Nuevo sin exigir el número antes de guardar. El
servidor asigna el folio antes de normalize/beforeSave/constraints, rechaza valores
falsificados y protege el resultado tras hooks y acciones. Ediciones conservan
el folio. Contadores compartidos ModelSequence por modelo.campo/período, BIGINT,
upsert atómico y hash de formato dentro de la transacción del documento; cinco
intentos sólo ante P2034 de altas con secuencia. Reinicio anual UTC opcional.

Migración `20261117233000_add_model_sequences` revisada: sólo crea model_sequences.
Prisma Client regenerado. Consulta de status real (sin SQL de escritura): tres
pendientes en localhost:5433/liteerp4_dev/public: 20261117154411_sync_flota,
20261117190856_uninstall_flota y la nueva. **No ejecutar deploy sin revisar las de
Flota: la retirada borra sus tablas en esta Mac.** No se aplicaron migraciones en
el ERP, ni se cambiaron secretos/entornos. No se creó Tickets ni se restauró Flota.

Verificados test:orm (103), test:modules (38), test:form-model (12),
test:orm:install (19), TypeScript, ESLint y build Next 16.4.6 (tres avisos conocidos).
Integraciones sequences, Many2many y One2many aprobadas en proyectos/esquemas
propios, eliminados. Secuencias verificó cinco altas simultáneas, serie por campo,
reinicio UTC, permisos, datos falsificados, cambios de formato, edición/acciones,
fallos en normalize/beforeSave/constraint/afterSave y rollback de contador/documento.
Navegador local: demo RHF/Zod mostró Nuevo/readonly, recibió TCK-2026-000001 del
servidor y volvió al borrador; simulación sin contador ni persistencia real.

[Contrato, migración y límites](folios-secuencias.md). Sin asignación diferida al
confirmar, series por empresa/sucursal, reset manual o nuevos campos sequence en
extensiones/bindings legacy. No se hizo commit ni push. Las piezas previas de
Many2many y su ajuste visual se conservaron en el árbol local.

## FieldRelationTag: etiquetas dentro del control (2026-11-17)

Por solicitud del usuario, etiquetas y buscador comparten un flujo flex con salto
de línea; se retiró la distribución fija en dos bloques verticales. Los botones
Limpiar/Buscar más permanecen dentro y pueden saltar en contenedores estrechos.
Se conservan lista accesible, nombres completos, autocompletado off, RHF, lookup,
validación y callbacks. Demo Many2many añade Cargar ejemplo con dos IDs ficticios.
Verificados TypeScript/ESLint y navegador local: muestra seleccionada, distribución
compacta a 1200 px y salto en ancho de 320 px, Retroceso elimina la última etiqueta
y cargar ejemplo restaura ambas. En controles inline muy estrechos, los nombres
largos ocupan varias líneas. Sin cambios de BD, permisos, commit ni push.

## Many2many declarativo implementado (2026-11-17)

Autorizado por el usuario con «implementa». Declaración Fields.Many2many, tipado,
formSchema/defaults, tabla intermedia gestionada con PK compuesta y FK, repositorio
runtime y validación transaccional de IDs/acceso antes/después de hooks. Revisiones,
rollback y acciones conservados; cambios sólo de vínculos registran un resumen de
actividad. ModelForm, buildModelUI, FieldRelationTag con load autorizado y eject:view
comparten el contrato. Catálogo/retirada reconocen las tablas intermedias mediante
marca interna en el esquema instalado verificado por hashes.

Caso conservador explícito: vínculos existentes a destinos no legibles bloquean
apertura/edición para no publicar IDs ni perder vínculos ocultos. Sin Partner/User,
inversa editable, extensiones, hijos One2many, consultas de colecciones ni reacciones
sobre el arreglo; ver [alcance, ejemplos y límites](relaciones-many2many.md).
Demo ficticia RHF/Zod /sample#many2many-model. No se creó Tickets ni se restauró Flota.

Verificación local Mac: test:orm 99, test:modules 38, test:form-model 11,
test:orm:install 19 y test:module-manager 20 aprobados; tsc, ESLint y build
Next 16.4.6 aprobados (tres avisos previos de trazado). Integraciones Many2many y
One2many aprobadas con proyectos/esquemas temporales, eliminados. La primera incluye
SQL real, permisos/reglas, IDs falsificados, snapshots/actions, rollback tardío,
concurrencia, FK, historial, plan de retirada, eject:view y TS del formulario.
La regresión de extensiones comprobó servicios y Next/RSC por HTTP, pero no terminó:
la retirada con respaldo requiere pg_dump/pg_restore, ausentes en esta Mac. No se
omitió ese requisito ni se ejecutó una retirada sin respaldo. Sin interacción visual
de navegador, SQL en el ERP, cambios de entorno privados, commit ni push.

## Pendiente urgente: capacidades restantes del ORM (2026-11-17)

Prioridad elevada por petición expresa del usuario. Quedan estas capacidades para
incorporar cuando una aplicación concreta las necesite:

- **Permisos por campo:** lectura/escritura autorizadas en servidor y presentación
  por grupo; alcance y criterios en [el diseño pendiente](ideas/permisos-campos.md).
- **Compute persistido:** store:true, recomputación y evolución de datos;
  alcance y criterios en [el diseño pendiente](ideas/compute-persistido.md).

Registrar urgencia no inicia su implementación ni la tutoría de Tickets. Los
contratos pendientes se diseñarán con el caso real, conservando permisos,
transacciones y concurrencia. Esta actualización sólo cambia documentación;
verificada con git diff --check, sin nuevas pruebas de código ni consultas a BD.

## Herencia de modelos: fase 2 (2026-11-17)

Implementada por autorización posterior del usuario, sin esperar a Tickets. La fase
1 permanece en `dd70ff9`; la fase 2 está versionada en `0c0e945`.

- Colecciones publican campos extendidos, con búsqueda/filtros/dominios/orden/grupos
  traducidos a la compañera. Los grupos se paginan en SQL, incluido un grupo vacío
  final, sin descargar registros ni enumerar IDs. Sin compañera: null en consultas,
  reglas y colecciones; defaults sólo al abrir formulario y persistidos al guardar.
  Compute con dependencia obligatoria extendida ausente queda vacío. Añadidos
  filtros vacío/no vacío para numéricos/booleanos y falso SQL explícito para
  filtros vacío sobre campos no anulables.
- `extends` conserva la forma corta y admite `{model, views:{form:()=>import(...)}}`.
  La ruta servidor entrega contenido React mediante ModelExtensionViews;
  ModelExtensions lo monta bajo el mismo RHF/FormView, sin formularios anidados ni
  pasar loaders del manifest al navegador. Sin vista propia conserva el grupo automático.
- El extensor declara reglas para sus destinos explícitos; el catálogo de permisos
  usa contratos compuestos y traduce el alcance antes de usarlo incluso en relaciones.
  CRUD sigue siendo el del base y los grupos locales de @action pertenecen a su
  módulo declarante. Related puede proyectar campos extendidos del destino, con
  enmascarado de registros no legibles. Image reutiliza las firmas autorizadas;
  unique sólo opcional sin default, con índice en la compañera y rollback conjunto.
- Límites conservados: sin Partner/User (fase 3), One2many/líneas ni sensitive en
  extensiones; sin unique obligatorio/con default. Contrato y ejemplos en
  [Módulos declarativos §7](modulos-declarativos.md#7-extender-un-modelo-de-otro-módulo-herencia).
- Verificación en esta máquina Windows: test:modules 38/38, test:orm 92/93 (único
  fallo: EPERM de symlink de archivo en generator.test.ts, ya conocido); filtros
  12/12, comprobaciones focalizadas de servicio/compute/dominios/accesos aprobadas,
  tsc, lint y build aprobados (tres avisos de trazado conocidos).
  test:extensions:integration, test:one2many:integration y test:modules:integration
  aprobadas en sus proyectos y esquemas temporales, incluido el ciclo del gestor.
  test:form-model 10/10. Next/RSC por HTTP autenticado: vista diferida propia,
  Fields enlazados y un solo formulario base. Sin inspección visual ni interacción
  de navegador. La primera comprobación HTTP agotó 90s durante la compilación;
  con margen mayor pasó. El fixture ahora copia .gitignore y acota Tailwind a su
  src para no escanear salidas/respaldos/junctions. No hay subidas externas reales.
- No se instalaron módulos en el ERP, no se creó SQL para sus datos ni se modificó
  Flota. Las pruebas de imagen firman con configuración ficticia, sin subir archivos.

Oportunidad acotada pendiente: compartir el resultado puro de composeModules entre
registro de servicios y catálogo de acceso, que hoy lo construyen por separado.
Motivo: evitar ejecutar los mismos mixins dos veces al iniciar. Aceptación: una
composición inmutable compartida, sin ciclos de importación ni caché de permisos
privados; mismas pruebas de extensiones, módulos y capacidades. No impide usar la fase 2.

## Flota retirada (2026-11-17)

Decisión del usuario tras ensayar el flujo: desinstaló Flota en desarrollo con
«Eliminar datos», hizo merge a `main` y en la base de producción de prueba ejecutó
db:deploy, db:generate y build sin errores (confirmación del usuario).

- Commit `e11bfd8` «flota:remove», en `main` y `codex/flota` (ya en origin): borra
  `src/modules/flota`, deja `src/modules/index.ts` vacío y añade la migración
  `20261117190856_uninstall_flota` (limpia historial, asignaciones, overrides y
  estados de reglas de Flota; DROP de flota_fabricante/modelo/vehicle/mantenimiento).
- `prisma/.app-retirements.json` vacío: el ID `flota` queda libre.
- Código recuperable desde Git en `882a2c8`. Respaldo de la base previa en
  `.module-operations/backup-66282816ac5e6492a681d8c9719f7041/database.dump`, sólo en
  Windows (ignorado por Git); conservarlo si se quieren recuperar esos datos.
- **Mac:** al hacer pull y `migrate deploy`, la migración borrará sus datos de Flota.
- Comprobado por el agente en Git/archivos (rama main al día con origin); sin
  consultas a la BD. La tutoría de Flota queda cerrada; la siguiente guía es
  [Tickets de servicio interno](ideas/tickets-servicio.md).

## Pendiente urgente: distribuir módulos entre proyectos (2026-11-17)

Prioridad elevada por el usuario. Llevar un módulo a otro proyecto mediante ZIP de
fuentes, con exportar/importar y validaciones (compatibilidad, dependencias, choque
de ID, limpieza, seed opcional, extracción segura). La prueba manual del concepto
(copiar carpeta, desinstalar con eliminar datos, pegar e instalar) se razonó con el
gestor actual, sin ejecutarla. Sólo documentación; diseñar y presentar antes de
implementar. [Estrategia](ideas/modulos-distribuibles.md).

## Entornos: separación revertida (2026-11-17)

A petición del usuario se revirtió la separación por ambientes del 2026-11-15
(commits cdb164b y 89513f6) para planear otra estrategia. Motivo: en la máquina
Windows, `.env.local` apuntaba a la base de producción y varios scripts lo leen
directamente (module:manage, prisma/seed.ts, integraciones). Además `npm run build`/`start`
no tenían guarda de rama, ambas bases compartían servidor y rol superusuario, y la
guía describía la configuración de la Mac.

- Código: prisma7.config.ts vuelve a `.env.local`. Se retiraron los scripts
  db:check, db:check:production, db:status:production, db:deploy:production,
  build:production, start:production y test:database-environment, además de
  scripts/database-environment.ts, src/lib/database-environment(.test).ts,
  docker/compose.production-db.yml y docs/entornos-y-bases.md. AGENTS.md y README
  se actualizaron. Se conserva la entrada `/.environment-backups/` de .gitignore.
- Archivos privados (Windows): respaldados en
  `.environment-backups/revert-2026-11-17T15-24-56-386Z/`; `.env.local` usa ahora
  la URL de desarrollo (localhost:5433/lite-erp4); `.env.development.local` y
  `.env.production.local` se retiraron de la raíz.
- No se borró ninguna base ni contenedor: `lite-erp4-production` (vacía, 0 tablas)
  sigue en el servidor local; en la Mac, los contenedores/volúmenes de producción y
  sus archivos privados siguen como estaban. **Al abrir la Mac hay que aplicar el
  mismo ajuste en sus archivos privados** (`.env.local` hacia la base de desarrollo
  y retirar los dos `.env.*.local`), porque Git no los transporta.
- Verificado: `prisma migrate status` contra lite-erp4 (40 migraciones, al día),
  tsc, lint y `npm run build` con Next 16.4.6 (tres avisos de trazado conocidos).
  Sin SQL, sin cambios de datos, sin commit.
- Estrategia acordada el 2026-11-17: bases por entorno, producción con Docker
  Compose sólo en la máquina Windows (carpeta aparte con `main`), Mac sólo
  desarrollo, `APP_ENV` y helper único de configuración. Implementación pendiente
  de autorización. [Estrategia y plan](ideas/entornos-bases.md).

## Relaciones con reglas del destino (2026-11-17)

Corrige la fuga de etiquetas Many2one: lookup y etiquetas de lista ya aplicaban el
alcance del destino, pero las rutas de `@displayName` (p. ej. Modelo →
`fabricante.name`) y los campos `related` (formulario y colecciones) se proyectaban
sin las reglas del modelo destino. Ahora `createModelService` acepta
`relationAccess` y el registro de módulos lo resuelve con `authorizeModel` (lectura
y reglas, superusuario sin restricción) en la misma transacción, por lotes y con
caché por operación (`src/lib/orm/relation-access.ts`). El repositorio declarativo
carga el ID de cada salto y enmascara como null lo no legible y lo que cuelga de él.
Decisión del usuario: lo no legible se muestra **vacío**; también se cambiaron
«No disponible»/«Selección no disponible» por vacío en celdas, grupos y FieldMany2One.
El ID guardado se conserva. User/Partner no tienen reglas de módulo. Repositorios
generados por orm:bind (scaffold legacy, sólo admin) ignoran el parámetro.

Pendiente conocido: asignar al guardar una referencia que el actor no puede leer
todavía no se rechaza (autorización de referencias).

Verificado: tests nuevos de enmascarado (4) y etiquetas (5), test:orm 91/92 (el fallo
es EPERM de symlinks en Windows), modules 28, list-grouping 16, list-selection 8,
form-model 10, relation-filter 1, access 5; test:modules:integration completa con la
regla nueva del fixture (categorías activas para usuario y related categoriaNombre:
formulario, lista, etiqueta vacía e ID conservado) y test:one2many:integration; tsc
y lint. Sin navegador ni cambios en Flota o datos reales. Sin commit.

## Política de contraseñas: mínimo 8, máximo 72 bytes (2026-11-17)

Decisión del usuario: sustituye la política 4–8 del 2026-11-11. `newPasswordSchema`
exige al menos 8 caracteres y como máximo 72 bytes UTF-8 (límite de bcrypt), sin
reglas de símbolos/mayúsculas ni recorte. Aplica a altas y cambios en Usuarios y
Perfil; las credenciales guardadas (incluido el admin del seed con `1234`) siguen
entrando, porque login y contraseña actual no cambian. Corregida la inconsistencia
de UserEditor y el texto de ChangePasswordForm; docs/authentication.md actualizado.
Verificados test:auth (9) con límites 7/8/72/73 y multibyte, test:auth:integration
en proyecto/esquema temporales, tsc y ESLint. Sin cambios de datos ni de hashes.

## Idea inicial de Tickets (2026-11-17; sustituida por la guía)

El usuario autorizó después preparar el recorrido completo desde cero. Seguir
[tutorial-tickets.md](tutorial-tickets.md) y el punto de continuación al inicio de
este estado. Los ejercicios aún no comienzan. Folios, parámetros y Many2many ya
existen; Date sin hora, adjuntos y avisos después del commit siguen pendientes.

## Herencia de modelos entre módulos: fase 1 (2026-11-17)

Implementada a petición del usuario en la rama `codex/herencia`, commit `dd70ff9`.
Equivalente al `_inherit` de Odoo con mixin `extendModel` y `super`:

- `src/lib/modules/extend.ts` (API), `define.ts` (`extends`, validación y modelo
  compañero; compilación por modelo extraída a `compileModuleModel`), `compose.ts`
  (composición en el registro por dependencias), `repository.ts` (select/create/upsert
  anidados, defaults sin fila), `ModelForm.tsx` (`<ModelExtensions />` y grupo por
  extensión), plantilla de `eject:view`, inventario del gestor (`extends` → modelo
  compañero) y `onDelete: "Cascade"` interno en FieldMetadata.
- Hallazgo: los decoradores legacy no admiten clases anónimas; la clase se declara con
  nombre dentro del mixin.
- Verificado: test:modules 34 (6 nuevas), test:extensions:integration en proyecto/esquema
  temporales (instalar base y extensión, SQL con Cascade/único y sin tocar la tabla base,
  registro previo con defaults, guardado/creación/revisión, super, acción e historial,
  accesos del base, cascada, desinstalar base bloqueado, eliminar extensión con respaldo),
  test:modules:integration y test:one2many:integration (regresión), tsc, lint y build.
  Sin navegador: la UI del grupo de extensión no se revisó visualmente.
- La fase 2 se dejó pendiente al cerrar este commit y posteriormente fue autorizada
  e implementada: ver la entrada de fase 2 al inicio de este documento. Fase 3: Partner/User.
  [Diseño y criterios](ideas/herencia-modelos.md).

## Flota: intervalo recomendado con @onchange (2026-11-17)

Ejercicio completado por el usuario: Modelo.intervaloServicioKm (migración
20261117154411_sync_flota, sólo ADD COLUMN con default 10000), FieldNumber en
ModeloForm y @onchange proponerIntervalo en Vehicle con tx de sólo lectura.
Validado por el usuario en el navegador (proponer, cambiar, ajuste manual
conservado, existente sin cambios, rechazo de 0). Agente: revisión de fuentes y
SQL, tsc y carga de reactionRules; `prisma migrate status` al día. Sin commit.
Detalle en [tutorial](tutorial-flota.md). Se conserva la consulta explícita con tx; las rutas en reads quedan como
[sugerencia condicionada](ideas/rutas-reads.md), no como pendiente activo.

## Cierre de Flota y siguiente ejercicio pendiente (2026-11-17)

Usuario pidió guardar el progreso y dejar el próximo ejercicio sin implementar.
Vehicle declara intervaloServicioKm (Integer obligatorio, default 10000, min 1,
tracking); VehicleForm lo muestra con FieldNumber dentro de Stack. La migración
20261117020637_sync_flota añade únicamente intervalo_servicio_km INTEGER NOT NULL
DEFAULT 10000. SQL y fuentes revisados; el usuario indicó que terminó orm:sync,
sin comprobación independiente de aplicación en BD por el agente.

finalizarMantenimiento exige estado mantenimiento y una línea con el kilometraje
actual del vehículo; devuelve disponible y proximoServicioKm = kilometraje +
intervaloServicioKm. Usuario confirmó rechazo sin la línea y éxito al registrarla,
y cálculo con intervalo personalizado. También dio por terminado el bloque tras
la prueba propuesta desde Kanban; no hubo repetición independiente en navegador.
El acceso heredado de Mantenimiento según Vehicle quedó confirmado por el usuario.

**Pendiente al retomar:** intervalo recomendado por Modelo, aplicado a Vehicle al
seleccionar modeloId mediante @onchange, permitiendo ajuste individual. Aún no se
añadió el campo a Modelo ni se implementó la reacción. Revisar primero el contrato
actual de decoradores/reacciones y el acceso autorizado a la relación; distinguir
la ayuda del navegador de la validación definitiva en servidor. No sobrescribir
el intervalo personalizado en cada guardado. Guiar un paso cada vez: campo en
Modelo → revisar sincronización → presentación en su formulario → reacción en
Vehicle → pruebas de selección/cambio y ajuste manual. No adelantar sus archivos.

Git observado al cierre: HEAD 2f0707f (cambios de acceso revertidos), cambios locales
del ejercicio en Vehicle/VehicleForm, esquema/registro de instalación, migración
y tutorial. Este cierre sólo actualiza documentación; sin commit, push, SQL ni
pruebas nuevas de ejecución. Next 16.4.6 conserva la verificación del bloque anterior.

## Actualización de seguridad de Next.js (2026-11-16)

Revisión del 2026-11-17 en otra máquina: `next upgrade --agent=security` volvió a
proponer 16.4.3 → 16.4.6 porque node_modules local no se había reinstalado; fuentes,
lockfile y agentUpgrade ya estaban en Git (2f0707f, origin/codex/flota). Con dev
detenido se ejecutó `npm ci`: next --version 16.4.6, npm audit --omit=dev sin
vulnerabilidades (7 moderadas sólo en dependencias de desarrollo), tsc, lint y
`next build` aprobados con los tres avisos de trazado conocidos. Esa máquina no tenía
`.env.development.local`: `npm run build` falla en `prisma generate` por falta de
DATABASE_URL; se generó el cliente con una URL ficticia sólo para el proceso (no
conecta). Crear ese archivo privado por máquina según [estrategia de entornos vigente](ideas/entornos-bases.md).
GitHub no se consultó: gh no está instalado.

Ejecutado `next upgrade --agent=security`: objetivo seleccionado 16.4.6 desde
16.4.3. Next y eslint-config-next quedan fijados en 16.4.6; lockfile actualizado
y experimental.agentUpgrade="security" en next.config.ts. Commit 9e52b62 en
codex/next-security-16-4-6, verificado en worktree aislado; los mismos tres archivos
están aplicados en el checkout codex/flota, conservando la reversión de Accesos.
Verificados instalación npm ci, next --version, ESLint, 113 pruebas de access,
applications, form-model y orm, y build con TypeScript en el checkout actual.
Persisten tres avisos previos de trazado del gestor de módulos. No se ejecutó SQL.
Sin push ni PR: gh no está disponible para consultar duplicados abiertos.

## Accesos ampliado: revertido y pendiente (2026-11-16)

El usuario pidió retirar las ampliaciones recientes de Accesos por dudas sobre su
funcionamiento y retomarlas más adelante. Se eliminan catálogo de modelos/Fields,
editor de menús, filtros de navegación por ocultación y sus refactors auxiliares.
Se recupera la versión básica de grupos, miembros, ajustes CRUD y reglas.
[Alcance futuro pendiente](ideas/access-manager.md).

El commit ffe0e9f mezcla estas ampliaciones con Flota/One2many: reversión selectiva
en el árbol de trabajo, sin revertir todo el commit ni reescribir Git. Se conservan
Flota, cambios visuales de formularios, One2many, validaciones y acceso de líneas
por el padre. Las asignaciones y permisos básicos de la base no se modifican.

Se conserva la migración ya aplicada 20261116221339_add_menu_visibility y se añade
20261117013335_revert_menu_visibility (DROP sólo de access_menu_hidden), aplicada
con aprobación en localhost:5433/liteerp4_dev/public. Había 0 filas. Respaldo JSON
privado verificado en .environment-backups/access-menu-revert-2026-11-17T01-42-59-566Z.json;
no versionarlo. El comando comprobó el checksum de la migración original y que sólo
la reversión estaba pendiente; deploy confirmó todas aplicadas. Producción intacta.
Prisma Client regenerado y rutas retiradas de la compilación.

Verificados test:access (5), test:applications (10), test:module-manager (20),
test:capabilities:integration y test:one2many:integration en esquemas temporales,
Prisma validate, TypeScript, ESLint y build (repetido tras el aviso de seguridad
conocido de Next.js). Pruebas temporales limpiadas. Git confirma que esta reversión
no modifica src/modules/flota, src/lib/orm, src/lib/modules ni src/components.
Reiniciar dev si algún proceso conserva el cliente/rutas anteriores. Trabajo en el
árbol local; no se creó commit ni se reescribió el historial Git.

## Flota: acceso heredado a las líneas (2026-11-16)

El usuario confirmó validaciones de fecha futura y kilometraje del padre, también
desde la vista independiente del hijo. Confirmó pruebas de los grupos consulta,
operador y responsable con cuentas no administradoras: lectura, creación/edición y
eliminación según lo declarado en manifest. Eligió que Mantenimiento sólo vea
registros de vehículos a los que el actor tiene acceso.

El núcleo de accesos ahora deriva el propietario desde One2many y combina con
AND el alcance de lectura actual del padre. Protege consultas directas, listas,
lookups y escrituras; no enumera IDs ni duplica domains. La lectura del padre no
otorga CRUD al hijo. Capabilities niega el hijo si falta permiso de lectura del
padre. No requiere regla adicional en manifest de Flota ni cambios de BD.
Verificados test:access (5), test:modules (28), test:one2many:integration,
test:capabilities:integration, TypeScript y ESLint. Build aprobado al repetirlo,
con los avisos previos de trazado y un aviso de seguridad de Next.js instalado:
la primera ejecución se detuvo por ese aviso después de compilar; no se actualizaron
dependencias entonces; actualización a 16.4.6 verificada en la sección anterior. Las integraciones
eliminaron sus proyectos/esquemas temporales, sin datos reales modificados.

## Flota: líneas operativas y ajuste visual (2026-11-16)

El usuario añadió mantenimientos (One2many con inversa vehicleId) a Vehicle y
sus columnas name/fecha/kilometraje dentro de NotebookPage en VehicleForm.
Confirmó crear, editar sin duplicados, quitar/revertir y guardar líneas. Añadió
@constraint("fecha") en Mantenimiento para impedir fechas futuras; código revisado,
falta confirmación explícita de su rechazo en una prueba funcional.

A petición del usuario, NotebookPage ya no añade padding al contenido y
FieldOne2many anidado omite su borde exterior para conservar sólo el del Notebook.
FieldOne2many elimina el encabezado con contador; Agregar línea queda debajo de
las filas, conservando límites, permisos y bloqueo durante el guardado. Aplicado a
los componentes compartidos. TypeScript, ESLint y test:form-model (10) aprobados.

## Mantenimiento: primera creación confirmada (2026-11-15)

Usuario confirmó creación real de Mantenimiento. Dev fue reiniciado por el usuario:
el agente detuvo el proceso previo de este repo pero se rechazó permiso para el
nuevo arranque fuera del sandbox. No asumir sesión de proceso activa del agente.
Usuario confirmó reapertura/edición del hijo con «LISTO». One2many declarativo
ya está implementado en el framework: contrato Fields.One2many, columnas JSX,
servicios de padre/hijo en una transacción, permisos/reglas/revisiones y rollback.
[Guía y alcance](lineas-one2many.md). Demo local sin persistencia en
/sample#one2many-model. La integración posterior del usuario en Vehicle/VehicleForm
ya está confirmada (ver estado superior). Mantenimiento
ya existe, está sincronizado y fue probado por el usuario; aún sin menú ni permisos
no admin. La inversa vehicleId es required/Restrict. No hay que crear otro modelo.

Validación del bloque: test:orm (88), test:modules (28), test:form-model (10),
test:orm:install (19), integración PostgreSQL aislada test:one2many:integration y
regresión test:capabilities:integration aprobadas; TypeScript/ESLint aprobados.
Build aprobado con los tres avisos previos de trazado dinámico del gestor de
módulos. Revisado en navegador agregar/quitar/validar/revertir, autocomplete off,
filas adaptadas al móvil y columnas en escritorio; marcadores Column estables en
Fast Refresh. Sin SQL en el proyecto real ni datos de Flota modificados por el agente.

## Pendiente: Módulos distribuibles (2026-11-15)

Usuario pidió registrar el alcance refinado: ZIP de fuentes para descomprimir y
colocar en src/modules, comando de validación/registro y posterior despliegue
normal. No instalación dinámica en producción. Sintaxis de empaquetado sugerida
orm:build -- <modulo> --dist, aún no implementada; reconocimiento/versiones y
colisiones por diseñar. [Alcance y criterios](ideas/modulos-distribuibles.md).
Sólo documentación, comprobada con git diff --check. No ZIP, registro, cambios de
aplicación, SQL ni despliegue; continúa pendiente el inicio guiado de Mantenimiento.

## Tutoría: inicio de Mantenimiento como líneas (2026-11-15)

Usuario confirmó continuar con cabecera/líneas después de validar el flujo de
finalizar mantenimiento. Primer paso guiado: create:model -- flota Mantenimiento;
usuario ya lo creó: mantenimiento.ts con name/active/displayName e import/registro
en manifest verificados. Rama observada ahora codex/flota. Siguiente paso guiado:
vehicleId añadido con required/Restrict/tracking, destino corregido a FlotaVehicle y verificado. Siguiente: fecha DateTime
obligatoria con tracking para fecha/hora del servicio ya añadida y verificada.
Kilometraje Integer required/min 0/tracking sin default ya añadido y verificado;
label Kilomegraje requiere corrección a Kilometraje. Siguiente: personalizar name
name como Trabajo realizado required/maxLength 300/tracking ya verificado,
con displayName conservado. La errata Kilomegraje del label persiste; corregirla.
Siguiente: usuario ejecuta orm:sync -- flota y comparte SQL antes de aprobar
(nueva tabla de mantenimiento y FK, sin eliminaciones). Usuario compartió SQL 20261116032204_sync_flota (nueva tabla, índices, FK
Restrict a vehículo/autor), se revisó y usuario confirmó sincronización terminada.
Esquema y SQL verificados en archivos; sin consulta independiente de BD. Próximo:
reiniciar dev y probar crear/guardar/reabrir Mantenimiento con administrador en
/erp/flota/mantenimiento. Aún sin menú ni permisos de usuarios para este modelo.
Agente no ejecutó SQL ni modificó sus fuentes. No se crearon archivos de Flota por el agente ni se sincronizó el modelo.
La ampliación de Fields.One2many y guardado anidado ya está implementada y
verificada; queda conectarla a Vehicle durante la tutoría (ver estado superior).
Desarrollo en liteerp4_dev; no retirar Flota ni desplegar
producción todavía. La retirada del piloto se hará al final con revisión/respaldo,
y el usuario hará el merge a main después. Ningún cambio de app/SQL por esta nota.

## Separación de bases y entornos (2026-11-15, continuación vigente)

Usuario pausó tutoría para configurar producción (main) y desarrollo (staging_v1,
staging_v4, codex/flota u otras). Rama real observada staging_v1. Eligió producción
vacía. Se creó liteerp4_production con imagen postgres:18.3, volumen nuevo
liteerp4_production_data y puerto loopback 5434; DB lite_erp4_production y rol propio,
credenciales nuevas sólo en archivos ignorados. Sin migraciones, seed ni tablas.
Se preservaron postgres18, postgres_postgres_data y el volumen previo de nombre
similar lite_erp4_production_data. Desarrollo conserva liteerp4_dev_data y su BD
liteerp4_dev en 5433; el contenedor estaba desconectado de red, se reinició y se
reconectó a bridge sin recrearlo ni alterar sus datos.

.env.production.local actualizado a producción nueva; .env.development.local
conservado, .env.local alineado con desarrollo para scripts legacy y retirada la
URL ficticia de .env. Copias privadas locales en .environment-backups/ ignorado.
Compose versionado sólo para producción; no contiene contraseñas. Nuevos comandos
Prisma de conexión/status/deploy por ambiente y build/start explícitos de producción;
escrituras/despliegue producción requieren main, sin cambiar el significado de Git
ni NODE_ENV. No commit/push/merge ni despliegue de esquema de producción.
[Estrategia vigente; la guía anterior fue retirada](ideas/entornos-bases.md).

Verificación real de lectura con el constructor Prisma: desarrollo conecta a
liteerp4_dev con 10 tablas; producción a lite_erp4_production con 0. Dos pruebas
nuevas de guardas/credenciales, TypeScript y ESLint aprobados. No se ejecutaron
migraciones/SQL de negocio ni se modificaron registros. Docker estuvo fuera de PATH
en la sesión del agente; binario encontrado bajo Docker.app y usado explícitamente.
Falta únicamente integrar estos cambios mediante Git cuando el usuario lo autorice
para disponer de los nuevos comandos en main; archivos privados se configuran por
máquina/worktree. Retomar tutoría de Mantenimiento después de esta pausa.

## Pendiente acordado: compute con store:true (2026-11-15)

Usuario pidió anotarlo para cuando lleguemos a un ejemplo real; no implementarlo
ahora. Se propone persistir el resultado de compute/@depends con recomputación de
servidor, contratos no editables y diseño explícito de invalidación/migración de
registros existentes. No hay API disponible ni cambios de código/SQL por esta nota.
[Alcance y criterios](ideas/compute-persistido.md). Documentación comprobada con
git diff --check; no se repitieron pruebas de código por esta anotación.

## Compute en colecciones (2026-11-15, continuación vigente)

Ampliación solicitada e implementada: Fields compute se publican como lectura en
las colecciones modulares (list:false excluye); las vistas TSX declaran la columna
sin repetir fórmula. Lista/Card/Kanban y hojas de agrupación reutilizan @depends
para la página autorizada dentro de RepeatableRead/READ ONLY. Sin consultas extra
de dependencias por registro añadidas por el framework; métodos de cálculo del
usuario deben evitar sus propios N+1/efectos externos. No ejecuta onchange ni hooks.
Dependencias publicadas obligatorias y salida validada completa; sólo list.fields
llega al cliente. CollectionFields generado incluye compute readOnly. Sin store,
SQL nuevo, filtros/orden/búsqueda/grupos virtuales ni cambios de Flota adelantados.
[Contrato](campos-calculados.md#lista-card-y-kanban-2026-11-15).

Verificación actual: 85 pruebas ORM y 28 de módulos (113), TypeScript, ESLint de
afectados y build aprobados; tres avisos de trazado filesystem previos. Integración
test:capabilities:integration aprobada en proyecto/schema/cuentas desechables,
incluido compute real y rechazo SQL de un intento de escritura desde el cálculo;
recursos eliminados. Dos intentos previos se detuvieron por tipado de pruebas nuevas,
corregido antes de la ejecución final. No incluye ciclo de retirada/purga/respaldos.
En /sample#computed-collections se verificaron Lista/Card/Kanban con mismos valores,
cero y negativos, sin filtro del virtual. Fuentes ficticias públicas, sin BD.
No se ejecutaron operaciones sobre registros reales del ERP ni migraciones propias.

Flota: clase compute ya declarada por el usuario, y controles proximoServicioKm/
kilometrosRestantes ya presentes y verificados en VehicleForm. No se modificaron
sus archivos por esta ampliación. El usuario ya añadió
{field:"kilometrosRestantes"} a VehicleList y se verificó en fuentes. El usuario confirmó cálculo positivo/cero/negativo en formulario y lista tras
guardar. Siguiente ejercicio propuesto: finalizarMantenimiento actualiza estado
y proximoServicioKm al kilometraje actual + 10000, con intervalo fijo de práctica,
sin nuevos campos ni SQL; usuario ya modificó el return y se verificó en fuentes.
El usuario confirmó «listo, funcionó» para la prueba del botón sobre borrador con
kilometraje aumentado: guardado previo, objetivo +10000, compute 10000 y reapertura/
historial. Confirmación del usuario, sin repetición con datos reales del agente; no requiere orm:sync en este módulo por el soporte.
Exportar a Excel sigue como idea futura, sin implementación en este alcance:
[pendiente](ideas/exportar-excel.md).

## Próximo ejercicio de Flota (2026-11-15)

Tras la práctica de kilometraje/context.previous el usuario expresó conformidad
y pidió continuar. Propuesto un compute virtual: kilómetros restantes para el
próximo servicio. Primer paso guiado: declarar proximoServicioKm Integer
(required/default 20000/min 0/tracking). Campo añadido por el usuario y verificado: required/min 0/tracking correctos,
default corregido a 20000. SQL 20261116001156_sync_flota revisado (sólo añade
proximo_servicio_km INTEGER NOT NULL DEFAULT 20000) y usuario confirmó orm:sync
terminado. Fuentes/archivo SQL verificados, sin consulta a BD. El usuario declaró kilometrosRestantes compute y calcularKilometrosRestantes
con @depends(proximoServicioKm,kilometraje), resta o null; verificado en fuentes.
Siguiente: controles editable proximoServicioKm y display kilometrosRestantes en
VehicleForm, luego prueba de reacción. ModelClientConfig proyecta reglas/preview
desde la clase en runtime; sin SQL por el virtual. Sin fuentes adelantadas.
El compute sigue sin store; la ampliación vigente de colecciones está documentada arriba.
Llamadas entre clases quedan para pulir ante un caso real, según acuerdo del usuario.

## Tutoría: perfiles comprobados (2026-11-15)

El usuario dio por completadas las pruebas de Consulta, Operador y Responsable:
consulta bloqueada, edición/mantenimiento de vehículos propios y gestión de todos
con Responsable; Fabricantes/Modelos en consulta. Confirmaciones del usuario;
no se repitieron en navegador con cuentas reales desde el agente.
El usuario añadió @constraint("active", "estado") y validarDesactivacion en Vehicle;
import, condición y Err asociado a active verificados en fuentes. El usuario confirmó la prueba
funcional del rechazo conservando borrador, Revertir y posterior desactivación tras
finalizar mantenimiento. Siguiente ejercicio: kilometraje Integer (default 0,
min 0, tracking), luego sincronización/formulario y regla con context.previous
para impedir disminuciones. El usuario ya declaró kilometraje con required/default 0/min 0/tracking; verificado
en fuentes. El usuario compartió y aprobó tras revisión la migración 20261115232209_sync_flota
(sólo kilometraje INTEGER NOT NULL DEFAULT 0) y confirmó finalización de orm:sync.
SQL y campo Prisma verificados en archivos, sin consulta independiente de BD.
El usuario añadió FieldNumber name=kilometraje type=integer en Stack de
VehicleForm, con import verificado. El usuario confirmó guardado/reapertura de 15000, rechazo de negativos y Revertir.
Siguiente paso: comparar kilometraje con context.previous dentro del beforeSave
existente y rechazar disminuciones mediante Err. Comparación añadida por el usuario y verificada dentro del beforeSave existente:
guardas number, Err asociado a kilometraje, consulta de Modelo y return conservados.
Pendiente prueba funcional de disminución rechazada/valor igual o mayor permitido
y reapertura; no requiere orm:sync por esta lógica. Sin fuentes adelantadas. No cambian campos/esquema ni requiere orm:sync por esta lógica.
El agente no modificó las fuentes de Flota ni ejecutó migraciones/SQL.

## FormView sin modal de carga (2026-11-15)

Petición implementada: FormViewLoader muestra marco estático y «Cargando registro…»
en cabecera, sin alerts.loading, backdrop ni transferencia de foco. No monta Fields
editables antes de cargar datos. FormView mantiene el formulario al guardar,
bloquea controles con el mecanismo existente y añade indicador discreto en cabecera;
conserva botón Guardando y anuncio accesible del footer. No se altera guardado,
validación, permisos, revisión, dirty guard, errores/reintentos ni timeout.
Errores y confirmaciones conservan sus diálogos. Sin cambios de Flota ni SQL.

Verificación de esta tarea: 21 pruebas existentes de formulario/navegación,
TypeScript y ESLint de afectados aprobados. En navegador /sample#alerts se observó
carga integrada con cero diálogos Cargando; en /sample#form-view el campo Referencia
quedó bloqueado mientras guardaba y volvió habilitado con el valor guardado.
Las acciones de ejemplo tienen 600 ms de latencia para observar el ciclo, sin BD.
No se repitió build en esta modificación de presentación; los builds anteriores
corresponden a las tareas previas. [Contrato](../src/components/ui/form/FormView.md).

## Filtros Many2one corregidos (2026-11-15)

Diagnóstico confirmado: Modelo en Vehículos mostraba $labels pero Contiene buscaba
texto en modeloId. Fix autorizado e implementado en componentes compartidos:
ColumnFilter usa búsqueda autorizada/paginada y selección; igualdad/desigualdad
aplican el ID guardado, vacío/tiene valor conservan semántica previa. ModelCollection
conecta config.lookups a modelLookup; Lista/Card/Kanban consumen filterLookups.
Sin cambios en Flota, modelos, SQL, permisos, búsqueda general ni orden.
[Contrato](vistas-colecciones.md#filtros-many2one-por-selección-2026-11-15).

Pruebas de esta tarea: filtro 1, carga 4, módulos 27 y Kanban 4; ESLint de afectados
y TypeScript/build aprobados (tres avisos previos de trazado filesystem).
Demo /sample#relation-filter comprobada en navegador:
buscar Corolla, seleccionar Toyota / Corolla, URL con ID model-1, un vehículo
coincidente, reapertura conservando nombre/selección, desigualdad y vacío. Sólo datos ficticios;
no se accedió a registros reales. Los filtros antiguos Contiene deben quitarse y
reaplicarse por selección. Las vistas manuales pueden conectar filterLookups;
sin él mantienen compatibilidad. No exige orm:sync.

## Carga y recuperación compartida (2026-11-15, continuación vigente)

Implementada la opción 2 autorizada por el usuario: useCollectionLoad comparte
invalidación de respuestas antiguas, excepciones de conexión y reintentos entre
Lista/Card, ramas agrupadas y columnas Kanban. La cancelación es lógica; las
Server Actions enviadas pueden terminar sin publicar su respuesta si ya caducó.
Cada columna/rama conserva independencia; Kanban conserva páginas al reintentar,
deduplica y vuelve a página uno al cambiar proveedor. Sin reintentos automáticos
de escritura ni cambios de permisos, clases/datos de Flota o SQL.
[Contrato y demo](colecciones-modelos.md#carga-respuestas-antiguas-y-recuperación-2026-11-15).

Verificación de esta tarea: 43 pruebas aprobadas (carga 4, Kanban 4, módulos 27,
selección/eliminación 8), ESLint de afectados, TypeScript y build de producción.
El build conserva los tres avisos previos de trazado filesystem del gestor. En navegador se
comprobaron error/reintento en Lista y Tarjetas, fallo aislado de Por hacer con
las demás columnas disponibles y carga incremental hasta 8/8. La simulación es
ficticia en /sample#collection-core; no se tocaron registros reales.

Siguiente paso: retomar guía de Flota con un ejercicio por vez. Primero recargar
y comprobar navegación/presentaciones/capacidades con las cuentas ya configuradas.
Acciones disponibles automáticamente por estado (opción 1) siguen como propuesta,
sin implementación autorizada en este bloque. No adelantar archivos de aplicación.

## Capacidades efectivas (2026-11-14, continuación vigente)

Implementadas tras autorización del usuario: proyección por actor compartida en
ruta, menús/cajón, ModelForm y ModelCollection. Consulta bloquea campos/statebar
y oculta guardar/revertir/acciones; Nuevo, Eliminar y movimientos Kanban respetan
sus permisos independientes y grupos de acciones. Herencia y overrides se cargan
en lote por petición, sin caché privada global. Grupos vacíos desaparecen y la
entrada raíz elige el primer modelo legible. El servidor conserva autorización
transaccional y reglas por registro. [Contrato](capacidades-modelos.md).

Flota recibe el comportamiento por los componentes/rutas compartidos, sin nuevas
ediciones de sus clases, datos, usuarios ni asignaciones. No requiere orm:sync.
Permisos por campo/presentación desde Accesos y fallback de lookups siguen pendientes.

Verificación: 144 pruebas unitarias/contrato aprobadas, ESLint de afectados,
TypeScript y build; tres avisos previos de trazado filesystem. La integración
focalizada test:capabilities:integration pasó con proyecto/schema/cuentas propios,
incluyendo rechazos del servidor y limpieza. No incluye retirada/purga/respaldos
ni reemplaza la suite completa de lifecycle limitada antes por pg_dump ausente.
En /sample#model-capabilities se comprobaron consulta, acciones por perfil,
eliminación sin edición y conservación del borrador; sin datos reales.

Siguiente ejercicio: recargar Flota y contrastar Consulta/Operador/Responsable con
sus permisos reales; revisar Nuevo, guardar, acciones, movimientos y menús. No
conceder permisos a cuentas reales como parte de una comprobación automática.

## Núcleo de colecciones y multivistas (2026-11-14, continuación vigente)

Implementado por petición expresa del usuario: una colección compartida y sus
presentaciones Lista/Card/Kanban. ModelCollection conecta proyección/capacidades,
proveedores autorizados, enlaces, consulta y extensiones Kanban. Las vistas TSX
declaran columnas/widgets/renderers; ya no repiten selección de campos, loaders,
grupos ni modelMove. Los componentes base siguen disponibles y los servicios
de negocio/permisos no se modificaron. [Contrato](colecciones-modelos.md).

Manifest view elige inicial; views.list/card/kanban permite true o loader diferido.
La ruta compartida resuelve sólo vistas registradas y muestra selector con varias
alternativas. URL conserva búsqueda/filtros/orden/tamaño y reinicia página, grupos
y selección; queryColumns conserva capacidades de campos no dibujados. Lista/Card
paginan la misma consulta; Kanban conserva carga por columna, conteos y @action.
Nuevo/apertura/breadcrumb/guardado de ModelForm conservan returnTo validado para
volver a la presentación y consulta originales. Los namespaces propios se soportan
cuando CollectionViews y ModelCollection usan el mismo paramPrefix.

eject:view admite form/list/card/kanban, preflight y dry-run; registra cada clave
por separado y permite expulsar un true. No sobrescribe archivos/loaders, ni exige
SQL. Kanban requiere configuración válida antes de escribir. Pruebas de registro,
plantillas y conservación de personalizaciones con fixtures independientes.

Flota adaptada dentro del alcance autorizado: VehicleList conservado, VehicleKanban
simplificado y VehicleCard añadido con logo/matrícula/estado; tres vistas registradas,
Kanban inicial. Modelo conserva su Card personalizada inicial y añade Lista por
convención. Formularios/diseños del usuario preservados salvo retorno compartido;
sin cambiar estados, métodos, reglas de acceso ni datos de Flota. orm:sync --plan
confirmó migración vacía, sin BD/escrituras. Los cambios siguen locales sin commit.

Verificación: módulos (26), ORM (82), vistas Kanban (4), navegación (12), TypeScript,
ESLint de afectados y build de producción aprobados. Se corrigió un fixture de
lifecycle que no publicaba el Selection del Kanban según el contrato vigente; no
se relajó la validación del servicio. Build conserva tres avisos existentes de
trazado filesystem del gestor de módulos. En navegador /sample#collection-core
se comprobaron las tres presentaciones, búsqueda conservada y atrás del navegador
con fuente ficticia; sin pruebas autenticadas nuevas sobre registros reales.

La integración completa de módulos se intentó con proyecto/schema propios: pasó
instalación/sync de fixture, pero se detuvo en respaldo/purga por ausencia de
pg_dump/pg_restore en este entorno. No presentarla como aprobada; el fixture ejecuta
su limpieza finally. No se instalaron herramientas ni se omitió el gate de respaldo.

Siguiente ejercicio: recargar Flota, comprobar selector de Vehículos y Lista/Card
de Modelos, aplicar una búsqueda/filtro/orden y abrir/crear/volver conservando la
vista. Las capacidades y menús efectivos ya están implementados arriba; permisos
por campo continúan pendientes.
Guía de uso: [Colecciones](colecciones-modelos.md), demo /sample#collection-core.

Pendiente reafirmado después: gestionar desde Accesos las presentaciones disponibles
y los Fields/columnas visibles o de sólo lectura por grupo, sobre capacidades del
motor actual. Distinguirlo de lectura/escritura de datos: no enviar campos sin
lectura y no permitir que un override de UI conceda permisos. El usuario pidió
mantenerlo para diseñar después, sin implementación ni cambios de Flota ahora.
Detalle ampliado en [Permisos por campo](ideas/permisos-campos.md). Esta anotación
sólo actualiza documentación; comprobación con git diff --check.

## Cierre del 2026-11-14

Estado contrastado hoy con fuentes y Git. Rama `codex/flota`; último commit
`fdd4d5b` («Acciones del modelo», referencia de ese cierre). Después se versionaron
en 4fb1bb1/89513f6; la continuación de colecciones parte de 89513f6. Las ampliaciones
de esta continuación permanecen
sin commit, incluidos nuevos archivos, esquema/propiedad y migración de estado.
No se hicieron commit, push ni pull. Al cambiar de máquina, compartir también
los archivos nuevos; dependencias, configuración privada, datos y procesos no
se transportan mediante Git.

Avance implementado y revisado:

- Flota: búsqueda explícita por name/plate, filtros/agrupación practicados y menú
  Vehículos / Configuración → Fabricantes y Modelos.
- Consulta con lectura de los tres modelos; Operador hereda Consulta y crea/lee/
  edita vehículos propios; Responsable hereda Operador y accede a todos mediante
  regla de grupo domain:[]. Sin eliminación ni escritura de catálogos añadidas.
- Vehicle.estado: Disponible / En mantenimiento, obligatorio, default disponible
  y tracking. Migración `20261114180636_sync_flota` y esquema/propiedad presentes;
  usuario dio por completado orm:sync, sin nueva consulta independiente de BD
  para verificar la aplicación de esa migración.
- Formulario personalizado con FormContent/useWatch, statebar y botones para
  enviar/finalizar mantenimiento; métodos @action en Vehicle. Active volvió a
  mostrarse; testing permanece en la clase pero ya no tiene botón en la vista.
- Metadata de la ruta compartida usa displayName autorizado como título de la
  pestaña y se actualiza tras guardar/acción. Fallbacks seguros para creación,
  lista y lectura fallida. Lectura de metadata y loader aún separadas.
- Colores de Selection compartidos por lista/card/kanban: colors sin widget
  colorea el texto; widget badge usa daisyUI y fallback neutral. Las etiquetas
  vienen del modelo. Corregida propagación de options al filtro de ListView.
- VehicleKanban creado por el usuario y activo en views.list, conservando el
  archivo VehicleList. El arrastre/selector ejecuta los mismos métodos de
  mantenimiento a través del grafo from/to/action, con transacción, revisión,
  permisos/reglas/grupos y rollback de registro/historial si falla o no alcanza
  destino. No se añadieron más estados ni movimientos sobre datos reales.
- Layout compartido: statebar junto a botones con ancho de contenido; Kanban
  con padding exterior 8/12px y gap de columnas 8px.

Evidencia y límites: el usuario confirmó búsqueda/filtros/agrupación, ejercicios
de acceso y reglas, título, flujo de mantenimiento desde formulario e historial,
y apertura del Kanban. El asistente revisó fuentes y comprobó demos ficticias de
acciones, badges/texto y movimientos con selector/teclado, incluido rechazo.
Pasaron TypeScript, ESLint de afectados, pruebas focalizadas por alcance y
test:modules:integration completo con proyecto/esquema temporales eliminados.
La última ampliación de transiciones cubrió 30 pruebas focalizadas y, en BD
temporal, permisos, sesión, revisión/origen, grupos, historial y rollback tras
hooks/destino incorrecto. No se ejecutó build nuevo ni se repitió una prueba
autenticada de arrastre en Flota. El cierre actual sólo actualiza documentación
y verifica git diff --check; no vuelve a ejecutar esas suites.

Continuación del 2026-11-14: el usuario dio por completadas las pruebas de movimientos
en ambos sentidos con reapertura/historial y el ejercicio de rechazo con cuenta de
Consulta. Son confirmaciones del usuario, sin repetición autenticada del asistente;
no se precisó si la UI de Consulta impedía intentar mover o rechazaba al ejecutar.
Verificados ambos botones dentro del mismo div de VehicleForm y createHref en
VehicleKanban. El usuario confirmó que Nuevo abre el formulario de creación.
También hay nuevas vistas personalizadas de Fabricante/Modelo registradas por el
usuario y cambios locales sin commit; no sobrescribirlas ni asumirlas revisadas.
Esta continuación sólo verifica fuentes y actualiza documentación, sin tests ni BD.

Después, por petición expresa del usuario, ModeloList se configuró con
ModelCollection view="card", conservando name/fabricanteId/active y el registro
existente del manifest. Configuración → Modelos usa tarjetas con búsqueda, filtros,
paginación, Nuevo y enlace al formulario del proveedor compartido. Sólo presentación;
sin cambios de modelo ni SQL. Pendiente confirmación visual del usuario.
TypeScript, ESLint de ModeloList y diff documental aprobados para este ajuste.

Siguiente paso: acordar qué pendiente abordar, con multivistas como propuesta
para continuar. Registrar una idea no autoriza ejecutarla:

- [Multivistas Lista/Kanban/Tarjetas](ideas/multivistas-colecciones.md), coordinadas
  con [eject:view Kanban](ideas/eject-kanban.md).
- [Menús por permisos efectivos](ideas/menus-permisos-efectivos.md).
- [Permisos por campo y presentación por grupo](ideas/permisos-campos.md).

La propuesta de otra API render/children se retiró: renderCard ya permite
personalizar tarjetas. Oportunidades detectadas: proyectar capacidades efectivas
para abrir formularios sin escritura en consulta y evitar que un lookup denegado
oculte toda la lista; aceptación y límites en los pendientes de este documento.
Los detalles y comprobaciones por alcance se conservan debajo y en
[la tutoría](tutorial-flota.md#continuación-vigente-2026-11-14).

## Dirección y funcionalidades

- Para módulos declarativos: create:module → create:model → personalizar la clase
  → orm:sync; lista/formulario por convención y eject:view para personalizar TSX.
  Fue el flujo de la tutoría de Flota, ahora retirada: [Módulos declarativos](modulos-declarativos.md).
  El scaffold anterior conserva clientFields/create:views como alternativa;
  no mezclar ambos recorridos. [Modelo y vistas](modelos-y-vistas.md).
- Framework ERP en TypeScript, Next.js, React, Prisma 7 y PostgreSQL.
  Modelos/Fields declarativos, contratos Zod, vistas TSX editables y herramientas
  para crear aplicaciones, generar contratos, instalar esquemas y enlazar Prisma.
  Procedimiento y límites en [Flujo del framework](flujo-framework.md).
- Aplicaciones con manifest, dependencias y menús de navegación; servicios con
  autorización, validación, transacciones, concurrencia y hooks de negocio.
  Contactos y Usuarios son aplicaciones activas; las versiones anteriores de Citas
  y Flota se retiraron el 2026-11-13. Flota se recreó como módulo declarativo
  para la tutoría y volvió a retirarse el 2026-11-17. Mantienen alcances distintos;
  no asumir que todos usan el mismo adaptador o política de acceso.
- ListView con selección y eliminación por lote desde «Acciones»; dominios fijos
  de servidor combinados con filtros visibles. Los dominios filtran consultas y
  no sustituyen reglas de acceso. Ver [Dominios](dominios-listas.md).
- Auditoría de creador/fechas separada de los valores editables del formulario.
  Ver [Auditoría](auditoria-modelos.md).
- Historial de creación/cambios y notas internas por defecto en createModelService.
  Tracking explícito por Field y exclusión de sensibles; captura transaccional,
  lectura paginada autorizada y borrador independiente de RHF. Scaffold integrado;
  la aplicación Flota de esa etapa fue retirada. Contrato en [Actividad](actividad-registros.md).
- Agrupación anidada opcional de ListView, hasta tres niveles escalares autorizados,
  carga al expandir, conteos SQL, paginación y selección por rama. URL con prefijo;
  conserva dominios/filtros/permisos. Scaffold nuevo habilita Boolean, Selection y
  Many2one directos. Las aplicaciones
  existentes requieren configurar columnas y regenerar su adaptador, sin migración.
  Los grupos Many2one conservan ID y resuelven su etiqueta por proveedor autorizado.
  Contrato en [Agrupación](agrupacion-listas.md).
- Empaquetar como dependencia npm es una meta futura, conservando Next.js y Prisma.
  Primero madurar contratos y aplicaciones. Ver [Idea y alcance](ideas/aplicaciones-modulares.md).

## Tutoría anterior de Flota (histórico; retirada el 2026-11-13)

Este apartado describe la práctica anterior, posteriormente retirada; el nuevo
recorrido y su siguiente paso están en la sección siguiente. No recrearla por
anticipación.

Reiniciada por petición expresa el 2026-11-12. La aplicación anterior y sus datos
locales se retiraron; las migraciones anteriores y la de retirada se conservan.
Después el usuario ejecutó create:app -- Flota y limpió menús/rutas sobrantes.
Inspección del código: manifest admin con un enlace Flota a /erp/flota y modelo
FlotaRecord; Record.ts y orm.config.ts contienen/publican sólo name/active.
Permanecen lista principal, nuevo, [id] y layout; no están activos ni mis-registros.
El usuario creó Fabricante mediante create:model: Fabricante.ts declara name
obligatorio, maxLength 120 y tracking; active con default true y tracking.
Se verificaron su import/publicación name/active en orm.config y su registro en
manifest. El usuario ejecutó create:views para Fabricante; se verificaron la entrada
Fabricantes en manifest y el README de lista/formulario. En ese momento no había
Modelo/Vehicle; se crearon después (ver «Tutoría y pendientes de imágenes»).
El usuario compartió orm:sync exitoso (migraciones aplicadas, sin diferencias,
cliente/adaptadores y TypeScript correctos) y confirmó guardar/reabrir un fabricante.
Se verificó además la entrada flota del registro instalado. La prueba funcional
fue confirmada por el usuario; no se repitió en navegador ni se consultó la BD.

Objetivo acordado: Configuración con Fabricantes/Modelos, y menú Vehículos.
Cada modelo pertenece a un fabricante; cada vehículo referencia un modelo.

Las mejoras del framework y las demos /sample permanecen. El ejemplo histórico
FleetVehicle del generador no es la aplicación instalada. Las pruebas de related
se preparan ahora desde un fixture propio, sin depender de la nueva tutoría.

## Siguiente paso concreto

### Espacio exterior de Kanban (2026-11-14)

Reducido el padding del tablero compartido de 16/24px a 8/12px y la separación
entre columnas de 16px a 8px, por petición del usuario. Conserva ancho de columnas,
tarjetas, scroll y movimientos. ESLint del componente y git diff --check aprobados;
demo /sample#kanban-view comprobada en navegador con padding 12px y gap 8px en
escritorio. Sin nueva integración/build ni cambios de datos por este ajuste CSS.

### Kanban con transiciones mediante @action (2026-11-14)

Implementado kanban:{field,transitions:[{from,to,action}]} en módulos y servicio;
el formato string anterior y servicios con sólo field conservan sus movimientos
directos. Declaración validada y congelada: Selection obligatorio/público/publicado
<=12 estados, pares distintos/únicos y métodos publicados. Cliente recibe sólo
from/to; el servidor resuelve el método desde manifest, en la misma transacción
Serializable de movimiento y compartiendo persistAction con el formulario.
Revalida origen/revisión, permisos/reglas/grupos y estado final tras hooks; error
revierte registro e historial. Pares ausentes se rechazan sin fallback; [] bloquea
cambios. Selector, arrastre y teclado respetan el grafo como ayuda de interfaz.

Flota conserva sus dos estados y métodos: enviarMantenimiento y
finalizarMantenimiento. Manifest actualizado y VehicleKanban conecta modelMove
y config.kanbanTransitions; lista y formulario personalizados conservados. Sin
SQL ni movimientos sobre datos reales. Próximo paso del usuario: probar los dos
movimientos y comprobar historial/reapertura, con cuentas de operador/responsable.

Verificación: TypeScript, ESLint de afectados, git diff --check y 30 pruebas
focalizadas (configuración, compatibilidad, módulos, acciones y servicio) aprobados.
Demo /sample#kanban-view con grafo local
de tres estados: destinos no declarados deshabilitados, movimiento por selector,
teclado que salta destinos no permitidos y rechazo que conserva estado. La demo
es una simulación local, no una comprobación autenticada de Flota.
Fixture PostgreSQL de módulos: bloque de servicios completado con permisos,
reglas, grupos de acción, sesión/revisión, acciones falsificadas, historial único,
hooks rechazados y destino final incorrecto con rollback de revisión/historial.
test:modules:integration completo aprobado, incluidos ciclo de módulos/scaffold
y TypeScript de rutas/vistas en la copia temporal. Proyecto y schema temporales
eliminados por el fixture. No se ejecutó build ni prueba autenticada sobre Flota.
Contrato en [Módulos](modulos-declarativos.md#kanban-mediante-acciones-publicadas).

### Badges de Selection en colecciones (2026-11-14)

Ampliación posterior solicitada: colors independiente de widget; sin widget
colorea la fuente, conservando el color heredado cuando no hay asignación, con
badge mantiene su fondo y fallback neutral. Sigue limitado a Selection público
y colores/valores válidos. Demo con selector badge/texto en las tres colecciones,
verificada en navegador; no se modificó VehicleList por esta ampliación.
Pruebas focalizadas de presentación/servicio (14) y render (4) aprobadas;
TypeScript, ESLint de afectados y git diff --check aprobados, sin build ni SQL.

Implementado widget badge y colors por valor con fallback neutral en el renderizador
compartido de lista/tarjetas/kanban; modelColumns y servicio validan Selection
público, colores semánticos y claves válidas, conservando etiquetas canónicas.
VehicleList.estado conectado: disponible success, mantenimiento warning. Demo
ficticia /sample#badge-collections incluye las tres vistas y casos sin color,
valor desconocido y null. Sin migraciones ni escrituras sobre datos de Flota.
Se corrigió que ListView no pasaba options a ColumnFilter: ya ofrece operadores
y valores Selection sin tratar el estado como texto libre.
Verificación: TypeScript, 14 pruebas de presentación/servicio y 26 de renderizado,
filtros/consulta, ESLint de afectados y git diff --check aprobados. Navegador:
render en las tres vistas, filtro eq progress
con un resultado y valor original en URL, fallback y ancho de 320px sin overflow
de sección. No se comprobó Flota autenticada ni se ejecutó build.
Contrato en [Colecciones](vistas-colecciones.md#selection-como-badge).
El usuario dio por comprobados transiciones de mantenimiento desde formulario,
guardado previo, reapertura e historial; no se repitieron de forma independiente.
La conexión Kanban inicialmente de consulta fue superada por el grafo de acciones
descrito arriba. ModelCollection sólo presenta list/card actualmente; multivistas
y eject:view kanban están registrados como diseño pendiente, sin API implementada.

### Cabecera compacta con statebar (2026-11-14)

Ajuste solicitado durante la tutoría: FormHeader limita el ancho del FieldSelect
statebar para compartir fila con botones, centrados verticalmente; conserva wrap
y scroll interno cuando no caben. Espaciado de esa fila reducido a 8px. Cambios
compartidos en FormHeader/FormView y marcador de widget en FieldSelect, sin
modificar las personalizaciones de Flota ni su lógica de estado.
Demo ficticia /sample#form-actions comprobada en navegador: botones y statebar
alineados en 1280px; a 320px el estado cabe con scroll interno sin overflow de la
sección. No se ejecutaron acciones ni escrituras sobre registros reales.
TypeScript, ESLint de los tres componentes y git diff --check aprobados;
sin build nuevo ni comprobación visual de Flota autenticada.
Contrato en ui/form/FormView.md. Las acciones y botones de mantenimiento ya están
conectados; el siguiente paso vigente figura en el cierre de hoy.

### Título de pestaña del registro (2026-11-14)

Implementado generateMetadata en la ruta compartida de módulos: displayName
persistido mediante modelRead autorizado; lista con etiqueta del modelo,
creación «Nuevo registro» y fallo de lectura «Registro». Página y metadata
comparten validación de ruta. ModelForm ya refresca tras guardado/acción.
No se modificaron las personalizaciones locales de Vehicle ni datos/SQL.
Verificación: TypeScript, ESLint de la ruta y git diff --check aprobados;
sin nueva prueba visual autenticada ni build. Alcance y oportunidad de unificar
la lectura metadata/loader en [Módulos declarativos](modulos-declarativos.md#título-de-la-pestaña).
El usuario confirmó el título en su sesión. También dio por completados búsqueda
(name/plate con searchable:true verificados en fuentes), filtro Activo y
agrupación Modelo → Activo; sin repetición independiente en navegador.
Menú Vehículos y Configuración → Fabricantes/Modelos completado por el usuario y
verificado en manifest. Consulta y Operador ya declarados (lectura de los tres
modelos; Operador hereda Consulta y añade cru a Vehicle). El usuario comprobó el
rechazo de guardado sin escritura y dio por terminado el paso tras corregir la
asignación a Operador. Sin repetición independiente del guardado en navegador.
Regla vehiculos-propios de Operador ya verificada en manifest (createBy = actor.id);
usuario dio por terminado el ejercicio, sin prueba funcional independiente.
Responsable y regla vehiculos-todos (domain:[]) ya verificados en manifest;
usuario dio por completado el ejercicio, sin repetición funcional independiente.
Usuario aceptó Disponible ↔ En mantenimiento y añadió estado Selection obligatorio
con default disponible/tracking. Fuentes, esquema y migración
20261114180636_sync_flota verificados; usuario dio por completado orm:sync, sin
comprobación independiente de BD. Statebar y métodos de transición ya verificados
en fuentes; métodos requieren grupo operador y validan estado previo. Siguiente
paso de esta etapa, ya confirmado por el usuario: prueba funcional de transiciones,
guardado previo e historial. Botones y
condiciones ya verificados en fuentes, label corregido; falta agrupar ambos
botones dentro del mismo div (finalizar quedó fuera). Usuario retiró testing de
la vista y muestra active. Sin cambios de aplicación ni SQL por esta nota.
Detalle en [la tutoría](tutorial-flota.md#continuación-vigente-2026-11-14).

### Acciones del modelo y de formulario: implementadas (2026-11-14)

Base implementada en `codex/flota` y versionada en `fdd4d5b`; ampliaciones de esta
sesión aún sin commit:

- `@action` en la clase del modelo;
- `service.action` (Serializable, permisos, regla, grupos y revisión; mismo
  `persist`; historial «Acción: <label>»);
- Server Action fija `modelAction` con nombre validado;
- `FormHeader` y `FormButton` coordinados por FormView y conectados en ModelForm;
- demo `/sample#form-actions`.

Contrato en [Acciones de formulario](ideas/acciones-formulario.md#contrato-implementado-2026-11-14).

- Correcciones de paso:
  - FormLayout ahora hace `preventDefault` síncrono. Antes lo hacía tras
    `await reactions.settle()`, y un submit programático podía enviar un GET nativo
    con los valores en la URL.
  - FormView usa un candado por ref contra el doble clic.
- Migración `20261113221349_uninstall_demo`:
  - se quitaron los nombres calificados `"public".`, que rompían el replay en la
    base sombra de `migrate dev`;
  - con aprobación del usuario, se actualizó su checksum en la tabla
    `_prisma_migrations` local (LF, condicionado al valor anterior);
  - **otras bases donde ya se aplicó (otra máquina) requieren el mismo ajuste de
    checksum**, o `migrate` reportará la migración como modificada;
  - `cleanupSQL` del gestor de módulos ya genera SQL sin esquema.
- Verificación del 2026-11-14:
  - `test:modules:integration` pasó completa. Cubre en acciones: nombres no
    publicados o reservados, campos extra, regla de registro, grupos, revisión
    obsoleta, transición inválida, rollback por beforeSave, historial y
    superusuario.
  - test:orm 78/79: el fallo es EPERM al crear symlinks en Windows, ajeno al cambio.
  - form-navigation 12/12, form-model 8/8, modules 21/21, list-selection 8/8 y
    list-grouping 14/14; tsc y eslint limpios.
  - Demo verificada en el panel del navegador:
    - registro nuevo vacío: la validación bloquea la acción;
    - registro nuevo: guarda y ejecuta la acción una sola vez;
    - registro modificado: la acción recibe la revisión nueva;
    - registro limpio: sin reescritura;
    - transición inválida;
    - fallo simulado que conserva lo guardado;
    - doble clic y modo consulta.
  - No se probó con un módulo real en el navegador ni se ejecutó el build.
- Pendientes:
  - ~~el esquema de contraseña limita a 8 caracteres~~ (resuelto el 2026-11-17);
  - ~~las etiquetas Many2one no se filtran por las reglas del modelo destino~~
    (resuelto el 2026-11-17);
  - aviso dev `instant-unrendered-segment`.

  Usar acciones en Flota sólo en un ejercicio acordado; Ventas no existe.

### Acuerdo original: acciones del modelo y de formulario (2026-11-14)

Ampliación acordada el 2026-11-14: declarar las acciones de negocio como métodos
en la propia clase del modelo, con publicación explícita y un adaptador de Server
Action sin reglas duplicadas. Primero definir su contrato y ejecución compartida
autorizada/transaccional, revisión, validación, hooks e historial; la sintaxis de
decorador y tipos del ejemplo todavía no es definitiva. Después implementar
FormHeader para botones y Field de estado,
y FormButton integrado con RHF/ModelForm. Secuencia predeterminada acordada:
validar/guardar mediante el ciclo del formulario y, sólo tras éxito, ejecutar la
acción del botón con la identidad y revisión persistidas. Un bloqueo cubre ambas
fases; un error del formulario impide la acción. No duplicar hooks ni autorización.
La acción posterior puede fallar después de un guardado exitoso: conservar ese
registro/revisión, sin prometer una transacción conjunta. Estos componentes y
Ventas aún no existen. [Acuerdo, límites y aceptación](ideas/acciones-formulario.md).
Se registra para la próxima sesión; no es una implementación ni ejecución programada.
Revisión del 2026-11-14: rama codex/flota y árbol limpio antes de esta actualización;
documentación contrastada con ModelForm/FormView y fuentes actuales de Flota.
Esta ampliación sólo cambia documentación; verificación con git diff --check,
sin nuevas suites, comprobaciones de BD ni servidor local.

### Avances posteriores de Flota y Fields (2026-11-13)

La tutoría continuó en `codex/flota` después de la pausa descrita abajo. `Vehicle`
ya existe y aparece en el esquema instalado: matrícula única, relación obligatoria
con Modelo, `normalize` convierte matrícula a mayúsculas y `beforeSave` consulta
modelo/fabricante en su tx para guardar `[MATRÍCULA] Modelo / Fabricante` en name.
El usuario confirmó creación, edición, rechazo de duplicados y cambio de modelo.
También confirmó el logo related `modeloId.fabricanteId.logo`. Formulario y lista
ya se expulsaron a `views/VehicleForm.tsx` y `VehicleList.tsx`; conservar sus diseños.

Mejoras compartidas durante la tutoría: FieldText `widget="header"` muestra h1 sin
label; Stack distribuye dos columnas adaptables y fuerza dirección block. Se corrigió
la publicación de related en políticas de colección y ModelCollection, sin habilitar
capacidades SQL de campos virtuales. Los contratos están en ui/form y /sample.

`invisible` ya admite booleanos en Fields declarativos y props TSX, herencia del
modelo y override explícito false. Oculta sin desmontar/limpiar/deshabilitar RHF;
incluye campos display y ventanas auxiliares. Sólo formularios: columnas usan list.
Demo `/sample#field-invisible` y contrato `ui/form/FieldVisibility.md`. Verificados
en navegador envío de valores ocultos, edición/ocultación conservando datos y rechazo
de un obligatorio vacío oculto; sin operaciones sobre datos reales de Flota.
Pasaron test:form-model (8), test:modules (21), test:orm (75), TypeScript y ESLint
de los archivos modificados. No se ejecutó build ni SQL para estas mejoras de UI.
Continuar con ejercicios pequeños; no editar archivos de aplicación por adelantado.

Pendiente de Flota después de la prioridad: confirmar visualmente la lista tras
corregir related; practicar opciones de colección/búsqueda; organizar el menú de
Vehículos y Configuración (Fabricantes/Modelos); declarar y probar grupos/permisos
y reglas de registros. Los ejemplos de estado/statebar y botones se discutieron
como diseño futuro: Vehicle todavía no declara estado ni acciones de transición.
Conservar la maquetación actual con logo/título fuera de FormGroup y Stack para
matrícula/modelo. Detalle y siguiente ejercicio en [la tutoría](tutorial-flota.md).

### Tutoría de Flota: pausa para cambiar de máquina (2026-11-13)

Rama `codex/flota`. Fabricante instalado con name/active y logo Image opcional
(folder flota/fabricantes, tracking). Modelo instalado con name/active y
fabricanteId obligatorio a FlotaFabricante, Restrict/tracking; conservar su nombre.
Su alias fabricante permite @displayName("name", "fabricante.name") y el formato
«Modelo / Fabricante». Manifest icon car y ambos modelos registrados; vistas,
lookup y uploader por convención, sin eject ni helpers de scaffold.

El usuario confirmó guardar/reabrir fabricante, subir/guardar/reabrir su logo y,
tras instalar Modelo/reiniciar/finalizar mantenimiento, crear/reabrir Modelo con
fabricante y presentación «Corolla / Toyota». Confirmación funcional del usuario,
sin repetición visual ni consulta independiente de BD por el asistente.
Al pausar se verificaron fuentes/esquema instalado, las tres migraciones del
recorrido y ausencia de marcador de mantenimiento. Sin suites/build nuevos;
git diff --check de la documentación. Detalle en [la tutoría](tutorial-flota.md).

**Punto de pausa histórico, ya superado:** entonces faltaba crear Vehicle. Ya se
creó y personalizó en la continuación descrita arriba; no volver a generarlo.

**Cambio de máquina (nota histórica de aquella pausa):** había cambios sin commit en docs, src/modules/flota,
índice, prisma/models, propiedad y migraciones. Commit/push/pull requieren
autorización; no se ejecutaron durante este cierre. Para retomar, obtener esa
rama con sus cambios, preparar dependencias/configuración privada, generar cliente
y comprobar destino de BD/migraciones antes de aplicar SQL. No asumir que el código
compartido transporta datos, secretos, backups locales o procesos dev. Guía de
continuidad y nombres de migraciones en [la tutoría](tutorial-flota.md#continuidad-en-la-otra-máquina).

### Pendiente: desinstalación en producción (2026-11-13)

Registrado por petición del usuario. Diseñar el despliegue y mantenimiento
coordinados, las modalidades conservar/purgar, el gate de SQL destructivo,
respaldo/restauración y recuperación ante fallos. Alcance y criterios en
[el pendiente](ideas/desinstalacion-aplicaciones.md#pendiente-solicitado-desinstalación-en-producción).
El gestor sigue bloqueado en producción. Este incremento sólo modifica
documentación; sin cambios de ejecución, BD, procesos ni despliegues.
Verificación documental: `git diff --check` en los tres documentos afectados.

### Retirada de Citas odontológicas y Flota (2026-11-13)

Autorizada por el usuario; Demo y Contactos/Usuarios se conservan. Código, esquema,
propiedad/catálogo, fuente legacy de lista, pruebas y documentación retirados;
procedimiento y alcance en [Retirar aplicaciones](retirar-aplicaciones.md#retirada-de-citas-odontológicas-y-flota-2026-11-13).
Migración `20261113190000_remove_citas_flota` revisada y aprobada por el usuario,
aplicada a la base local: `migrate diff` sin diferencias; seis tablas y enum eliminados;
`record_activities` 14 → 7 (sólo Flota); users 2, partners 2, access_user_groups 1 y
Demo sin cambios. Verificación: tsc sin errores fuera de `.next`, suites unitarias
(scaffold 12/12 tras corregir `listRecords`), test:modules:integration y
test:legacy:integration y test:framework:integration completo aprobadas. El trabajo sin commit de la app Módulos (otro agente)
sigue en el árbol junto con esta retirada. Reiniciar `npm run dev` tras regenerar el
cliente Prisma: `.next/dev/types` conserva rutas retiradas hasta entonces.

### Aplicación Módulos: operaciones (2026-11-13)

Autorización posterior del usuario: conectar instalar, actualizar y desinstalar.
Implementado en la UI y el CLI compartido `module:manage`, sólo en desarrollo.
Plan persistido y recalculado con permisos/sesión vigentes, caducidad/huellas,
bloqueos de dependencias, migraciones pendientes/drift y herramientas activas.
El navegador no decide ejecutable, SQL, rutas, conexión ni actor.

Instalar/actualizar reutiliza orm:sync con SQL aditivo exacto. Keep retira código y
registro conservando esquema/propiedad/datos/accesos, reserva ID versionado y
permite reactivación desde archivo local verificado. Drop comprueba dependencias
SQL, crea/restaura un respaldo del schema en base temporal, elimina sólo alcance
propio con migración nueva y limpia actividad/accesos por identidades exactas.
Genera cliente y tipos Next antes de comprobar TS tras retirar rutas estáticas.

Mantenimiento compartido con accesos autenticados e inicio de sesión; la página de
trabajo permanece disponible al admin y permite cierre tras reinicio. Fallos antes
de preparar cambios permiten cierre verificado; después de efectos requieren
revisión manual. No hay rollback global, retirada en caliente ni coordinación
distribuida. Otros procesos/instancias deben detenerse por el operador.
Producción y aplicaciones manuales siguen fuera del ejecutor; infraestructura
protegida. Archivos remotos intactos. Contrato y recuperación:
[Gestor de Módulos](gestor-modulos.md).

Verificación vigente: gestor 20/20, módulos 20/20, scaffold 12/12, TypeScript y
ESLint de afectados aprobados. La ejecución inicial de módulos en sandbox falló
por permisos de rename/junction; repetida fuera de sandbox, 20/20 aprobadas.
test:modules:integration aprobado para ciclo declarativo completo: permisos,
planes obsoletos, SQL de JSON alterado ignorado, instalar/actualizar con registros,
keep/reactivación, bloqueo de vista SQL, falta de pg_tools recuperable y drop con
respaldo restaurado; recursos temporales eliminados. La extensión con scaffold
detectó que el retiro rechazaba sus propios archivos `.prisma`; corregido y cubierto
por regresión de artefactos gestionados/modificados y assets sin adaptador.
Se reutiliza artifactPlan para verificar propietario/hashes en lugar de duplicar
su validador. Tipos de rutas: se comprueban fuentes y `.next/types` recién generados,
omitiendo sólo raíces obsoletas de `.next/dev/types`; prueba verifica que errores
de fuentes y tipos actuales siguen fallando. Tras corregir el fallo, la corrida
focalizada `test:modules:integration -- --legacy-only` aprobó instalar, retirar y
reactivar una app scaffold nueva con su registro intacto, catálogo, repositorio,
accesos y tipos de rutas; proyecto/schema temporales eliminados. La corrida amplia
previa había completado el ciclo declarativo y se había detenido al encontrar el
archivo Prisma en el recorrido heredado; no se presenta como una corrida completa
aprobada de la versión final.
test:legacy:integration aprobado en copia/esquema temporales: build de producción,
trace sin .env/respaldos, auth, Contactos, tema y rutas admin/no admin.
No hubo operaciones del gestor sobre datos reales ni commit/push desde este chat.
Se detectó el commit concurrente `2e9ef45` con la retirada específica de Citas/Flota;
se respetó y se actualizaron las referencias documentales.

Pendientes: revisión visual de interacción; recuperación automática después de
efectos; adaptadores manuales y despliegue de producción. La reutilización de
sync/instalador evita tres motores de persistencia. Para ampliar recuperación,
exigir pruebas de interrupción y estado confirmado sin repetir SQL ni levantar
mantenimiento con versiones incompatibles.

### Catálogo inicial (comprobaciones históricas)

Por solicitud del usuario se inició la app nativa `/erp/modulos`, sólo para
administradores. Primera etapa implementada: lista con búsqueda/filtros/orden y
paginación, ficha por ID, tipos declarativo/scaffold/nativo, estados de instalación,
modelos y dependencias declaradas. Reutiliza ListView y FormViewLoader.

El inventario AST lee manifests disponibles aunque no estén registrados, sin
ejecutarlos, y contrasta esquema/propiedad con tablas/columnas del schema SQL
actual. Las consultas revalidan active/isAdmin/sessionVersion en RepeatableRead
readonly. No añade tablas ni modifica datos de negocio. TypeScript pasa a
dependencia de ejecución (misma versión) y Next incluye fuentes de catálogo en
los traces de las nuevas rutas. [Contrato y límites](gestor-modulos.md).

La primera etapa era de lectura; las operaciones actuales están descritas arriba.
Las dependencias
mostradas son `depends`, no todo el grafo de relaciones/imports. Tampoco se
certifican constraints/drift ni cambios de campos presentes sólo en clases TS.
Demo se conserva. No se hicieron commit/push/pull desde este chat.

Verificación de la etapa: test:module-manager 8/8, test:applications 10/10,
TypeScript y ESLint de afectados aprobados. Integración de módulos aprobada, incluida la corrida ampliada con módulo
disponible sin instalar, fuera del catálogo, estados y autorización contra schema
temporal; recursos eliminados. El último ajuste del parser se verificó con sus
6 pruebas puras (incluido el caso adicional de comentarios/literales); el conjunto
completo de 8 pruebas había pasado antes del ajuste. No se repitió su ejecución
con junctions después, al quedar indisponible la revisión automática de permisos. Build temporal y trace de producción aprobados;
test:legacy:integration aprobado (auth/Contactos/Citas/tema), con las rutas nuevas
permitidas al admin y denegadas al usuario ordinario. Recursos de esa corrida
eliminados. No se ejecutó SQL de instalación/retirada sobre la base del ERP.

Revisión visual pendiente: Computer Use se detuvo al no poder determinar con
confianza la URL de Edge; no se continuó la automatización. Las comprobaciones
HTTP no equivalen a verificar la presentación e interacción en navegador.

### Estrategia de desinstalación (diseño, 2026-11-13)

Solicitud posterior del usuario: planificar la retirada de aplicaciones, módulos
declarativos y aplicaciones heredadas. Diseño guardado en
[Desinstalación](ideas/desinstalacion-aplicaciones.md), inicialmente sin implementación.
Revisión inicial: rama `refactor/modulos-declarativos`, commit `beecf84`
(`Fase final terminada`) y árbol limpio; las herramientas de la tarea anterior
ya estaban versionadas. Esta tarea no hizo commit/push/pull.
Propone un planificador común con adaptadores por tipo; `keep` predeterminado
con esquema/datos/propiedad e identidad reservados, y `drop` con SQL/respaldo y
aprobación específicos. Dependientes y objetos compartidos bloquean; los modelos
Partner/User no se consideran purgables por figurar en un manifest de aplicación.
Incluye catálogos/hashes/inversas, historial/accesos exactos, recuperación por fases
y mantenimiento coordinado para cortar las acciones legacy. No promete retirada
en caliente ni rollback global; archivos remotos fuera de alcance.

En aquella etapa sólo se propuso revisar la fase 1 antes de ampliar escrituras;
el incremento autorizado e implementado después se describe arriba. El primer
paso del tutorial documentado más abajo no se ejecutó como parte de este gestor.

Verificación: lectura de código, registros y migración histórica; corrección en
la guía de retirada de la nota obsoleta que decía que el ID flota seguía libre.
`git diff --check` aprobado. Sin consultas a BD, pruebas de código nuevas,
migraciones ni modificaciones de los cambios de herramientas de la tarea anterior.

### Preparación del tutorial con módulos declarativos (2026-11-13)

Alcance autorizado: integraciones, herramientas y documentación, **sin retirar
Flota ni Demo**. No se migran sus fuentes ni se borran tablas/datos/asignaciones.
La rama es `refactor/modulos-declarativos`; las fases 3 y 4 están en los commits
`af14d66` y `5e77ef6`. El último punto de continuidad previo era `e058e69`.
La comprobación inicial encontró el árbol limpio; no se hicieron commit/push/pull.

Implementado en esta tarea:

- `create:module -- id [--dry-run]`: manifest mínimo (vacío, icono por nombre) e
  import/registro en `src/modules/index.ts` con edición AST.
- `create:model -- id Modelo [--dry-run]`: detecta módulos, crea la clase en
  `models/<clave>.ts` y añade su import/entrada al manifest. Las aplicaciones con
  `orm.config.ts` conservan su flujo anterior. No genera vistas/clientFields.
- `orm:sync`: preflight del índice; registro si falta después de esquema/cliente
  y antes de TypeScript; idempotente y visible en `--plan`, con aviso de reinicio.
  Rechaza el mismo ID con manifest de módulo y orm.config.ts a la vez.
- Módulos vacíos admitidos para el esqueleto: ocultos del cajón, ruta 404 y petición
  de crear un modelo antes de sincronizar. Permisos de módulos con modelos intactos.
- `test:legacy:integration` ejecuta las cuatro suites de autenticación, Contactos,
  Citas y tema en proyecto/esquema/servidor/cuentas temporales. El seed de auth se
  ejecuta sólo ahí; no depende del administrador real. El servidor usa build/start.
- Tutorial, README y reglas actualizados para el nuevo enfoque sin adelantar
  ejercicios. Guía técnica: [Módulos declarativos](modulos-declarativos.md).

Verificación final 2026-11-13:

- `test:modules`: 20/20; cubre AST, creación, dry-run, conservación de
  personalizaciones, colisiones, configuración doble, concurrencia y junctions.
- `test:modules:integration`: aprobado en proyecto/esquema temporales; recorrido
  CLI completo, `orm:sync --plan` sin escritura, registro faltante/idempotente,
  SQL aprobado exclusivamente por fixture, guardado/reapertura/lookup y compilación
  de las clases generadas. También repositorio/servicio, grupos/permisos/reglas y
  vistas expulsadas de ensayo. Recursos temporales eliminados.
- `test:legacy:integration`: las cuatro suites aprobadas (auth, Contactos,
  appointments-service y tema), con build/start de producción en un proyecto
  temporal. Esquema, cuentas y servidor eliminados. No usa el admin real.
- `test:scaffold`: 12/12; `test:applications`: 10/10; pruebas de sync: 3/3.
  TypeScript y ESLint de archivos afectados aprobados; `git diff --check` limpio.

Límites: sin revisión visual nueva ni build en el directorio real; el build se
comprobó en la copia temporal con las mismas fuentes, raíz Turbopack explícita y
base del scanner Tailwind acotada a src. El fixture usa localhost en ambos lados
porque Next normaliza loopback y Auth.js valida el origen del callback.
Las operaciones de BD/renombrado/junction necesitaron salir del sandbox. La primera
prueba HTTP con next dev agotó el tiempo; el resultado aprobado corresponde a
producción. Un timeout de tsc del scaffold durante compilaciones concurrentes se
resolvió al repetirlo; no se relajaron límites ni se omitieron pruebas. No se
repitieron test:orm, test:orm:install ni test:framework:integration completos.

En aquella preparación se propuso `flotaensayo` para evitar colisiones con la
aplicación entonces existente, sin crear sus modelos ni autorizar retiradas.
La situación cambió después: ver el inicio vigente en `codex/flota` y
[el primer paso actualizado](tutorial-flota.md).

Hallazgos abiertos: límite de contraseña máximo 8 frente al mensaje de UI,
aviso dev `instant-unrendered-segment`, breadcrumbs del formulario por defecto y
límites de reglas en etiquetas Many2one/displayName. No corregidos en esta tarea.

### Módulos declarativos y Control de accesos

Fases 0–4 implementadas y versionadas. El prototipo aporta ruta comodín,
despachador fijo autorizado, repositorio genérico, vistas por defecto/expulsadas,
opciones de colección en Fields y Control de accesos con grupos/CRUD/reglas.
Manifests conservan declaraciones; la BD guarda asignaciones, overrides y estados.
Las verificaciones anteriores de las fases, incluida instalación y revisión local
de Demo y Control de accesos, son históricas; no equivalen a pruebas de esta tarea.
Detalle y límites en [el plan](ideas/modulos-declarativos.md).

### Eliminación desde FormView (2026-11-12)

Implementado `deletion` opcional en el menú de FormView y conectado en los cuatro
formularios existentes de Flota y en el scaffold. CardView conserva su comportamiento
actual, sin selección añadida. Se reutiliza `deleteRecords` autorizado y su control
transaccional de revisiones/relaciones; no se añadieron migraciones ni nuevas reglas
de servidor. Confirmación única antes del efecto; cancelar o fallar conserva los
borradores. El éxito confirmado vuelve a la colección mediante returnTo validado
por rutas exactas, conservando query, o a un fallback explícito al abrir directamente.
Demo reversible RHF/Zod en `/sample#form-deletion`, sin datos reales.

Verificación de esta tarea: test:form-navigation (guard y eliminación) 12/12;
test:list-selection 8/8; test:scaffold 12/12; TypeScript y build aprobados. ESLint
de los componentes, helpers, demo y generadores modificados aprobado tras corregir
el acceso a refs en render. No se borraron registros reales ni se repitió
integración PostgreSQL; se reutiliza el servicio de borrado existente.

Verificación interactiva 2026-11-12 en `/sample#form-deletion` (dev en :3000 ya
servía el código vigente): cancelar cierra la confirmación y conserva el nombre
editado y «Tienes cambios sin guardar»; con la relación simulada aparece «No se
pudo eliminar» y el borrador se conserva; sin ella se muestra «Registro eliminado.»,
el enlace de retorno y se navega a `#form-deletion-result`. Sin errores de consola.
Datos ficticios en memoria. La prueba con un Fabricante desechable se omitió por
decisión del usuario (sin sesión en el navegador de pruebas); el retorno real a la
colección con returnTo/filtros sigue sin comprobar en navegador.
Contrato: [FormView](../src/components/ui/form/FormView.md#eliminación-opcional).

### Tutoría y pendientes de imágenes

Tutoría de imágenes 2026-11-12: Fabricante.logo Image opcional, carpeta
flota-fabricantes, ya está publicado, conectado al uploader y sincronizado en fuentes.
Revisión solicitada por el usuario: CardView consume listRecords, columnas name/logo,
recordHref, metadata canónica y helper firmado admin con carpeta fija. Se verificaron
logo en esquema instalado y select/dto/data del binding. Captura del usuario muestra
la tarjeta Volkswagen con miniatura; no se ejecutaron nuevas subidas ni consultas BD.
TypeScript y test:images 11/11 aprobados. ESLint de afectados: 0 errores y 3 avisos
por imports sin uso en FabricanteList (ListView, deleteRecords, recordFields).

Oportunidades registradas, sin implementación: CollectionImage usa object-cover y
el formulario widget avatar recorta 1:1; para logos no cuadrados conviene evaluar
contain/padding y preservar aspecto (aceptación: marcas anchas completas sin afectar
avatares). logo no tiene tracking: activar sólo si se decide auditar cambios de URL.
active existe en modelo/servicio pero no en columnas CardView: decidir badge/filtro
sin imponer dominio de negocio. Breadcrumbs ocupan basis-48 en CollectionShell y se
parten en escritorio; evaluar ancho adaptable conservando wrap móvil y acciones.
Limpiar imports sin uso y centralizar recordSearchFields, ya existente, para evitar
repetir la misma lista. Limpieza remota sigue pendiente según su guía, sin borrados.
Próximo ejercicio elegido por el usuario: related de Vehicle por name.fabricanteId.logo;
no añadirlo por anticipación. La ergonomía de conectar uploads al actualizar vistas
existentes puede mejorarse con una propuesta AST revisable, sin sobreescrituras.

La matrícula plate ya persistía según confirmación del usuario; se volvió a activar
required:true y se retiró un lock huérfano tras comprobar procesos. No se recibió
confirmación nueva del estado NOT NULL en BD; no confundirlo con la verificación
funcional de guardar/reabrir la matrícula opcional.

Tutoría: Fabricante y Modelo con vistas y relaciones completas; el usuario confirmó
sus guardados/reaperturas y validación del fabricante obligatorio. Vehicle también
se creó y sincronizó según el usuario, con captura de un registro guardado. Usa
name como Many2one obligatorio a FlotaModelo (label Modelo, Restrict/tracking),
active y clientFields name/active. No renombrar esa FK ni duplicar Fabricante.

Menú verificado: Vehículos y Configuración → Fabricantes/Modelos; /erp/flota redirige
a /erp/flota/vehicle. El cascarón FlotaRecord sigue instalado y conserva sus archivos;
no retirarlo automáticamente ni asumir que ya se sustituyeron todas sus rutas.

Convención de presentación ya unificada por petición expresa: displayName personalizado
→ name Text no sensible → ID. Servicios declarativos comparten read/save/lookup y
colecciones con metadata $displayName por página/rama. Card/Kanban usan el título
canónico por defecto y conservan titleField/renderCard explícitos; ListView permite
conservar un valor de columna con displayName:false. Scaffold crea el método
editable en modelos nuevos. Se adaptaron los formularios existentes de Flota sin
regenerarlos; Vehicle usa @displayName("nameRecord.fabricante.name",
"nameRecord.name") en vehicleLabel («Fabricante · Modelo»). No hay SQL nuevo.
Retomar con la comprobación del usuario en Flota y elegir el próximo ejercicio;
no añadir campos/reglas por anticipación. Los proveedores manuales externos al
servicio declarativo conservan sus propios contratos y se adaptan explícitamente.
[Recorrido](tutorial-flota.md).

Las verificaciones que siguen incluyen etapas históricas de la aplicación anterior,
retirada para reiniciar la tutoría; no confundirlas con los archivos nuevos.

## Último trabajo y verificaciones

- 2026-11-12: convención canónica de nombres en modelos, withDisplayName,
  read/save, lookup y colecciones declarativas. Personalizado vacío usa name Text
  público y después ID; respuestas no textuales siguen siendo error. Métodos
  reciben sólo dependencias declaradas, con fallback público cargado aparte.
  Colecciones publican $displayName separado de escalares, usando proyección por
  lotes <=100 de IDs de esta página/rama en la misma transacción autorizada.
  Sin SQL, caché global, consultas por fila ni publicación de objetos del formato.
- ListView aplica nombres a identidad textual name/id y controles accesibles;
  displayName:false conserva columna, renderCell tiene prioridad. No sustituye
  imágenes/números/fechas/Selection por defecto. Card/Kanban omiten titleField
  obligatorio y respetan titleField/renderCard explícitos. La metadata no autoriza
  búsqueda, orden, filtros o grupos SQL; IDs/revisiones/valores se conservan.
- create:app/create:model generan displayName(record: DisplayRecord<Clase,"name">)
  que devuelve record.name. Dependencia name implícita; el desarrollador modifica
  método/dependencias con los contratos existentes. No se sobreescribieron clases
  de Flota para añadir stubs. Se conectaron los formularios Fabricante/Modelo/Record
  a la metadata ya disponible, conservando sus personalizaciones y guardados.
- Verificación: 30/30 pruebas específicas de nombre/proyección/servicio/colecciones,
  24/24 de regresión de modelos/ciclo/etiquetas/grupos/kanban y scaffold 12/12.
  TypeScript, ESLint de afectados y build aprobados. En navegador, la demo pública
  /sample#image-collections mostró el mismo prefijo «Ficha · …» en tres filas de
  lista, tres tarjetas y tres tarjetas kanban, incluidos controles accesibles.
  Datos ficticios, sin sesión del ERP ni guardados reales. Integración SQL completa
  aprobada: nombres por página/rama sin consultas por fila, método generado de
  create:model y misma etiqueta en read/save/list/kanban, además de permisos,
  concurrencia, evolución, sync, force y vistas generadas. Proyecto y esquema
  temporales eliminados; sin escrituras ni SQL en datos reales para este alcance.
- Oportunidad pendiente: adaptar proveedores y vistas manuales restantes sólo con
  su contrato explícito, sin descubrimiento de clases/consultas desde el cliente
  ni regeneración de vistas personalizadas. Aceptación: mismos nombres en sus
  relaciones/encabezados/colecciones, sin mezclar metadata y valores de escritura.


- 2026-11-12: nombre de presentación conectado a formularios por petición expresa.
  read/save publica displayName separado de values, sin RHF/defaults/payload ni
  columna nueva. Proyección por ID con rutas/guardas del binding en la misma
  transacción autorizada; dependencias locales sin otra consulta. Save calcula
  después de hooks/lectura final; un fallo revierte el guardado. Callback tercero
  de FormViewLoader/onSaved compatible con consumidores anteriores. Scaffold
  mantiene el nombre guardado en el breadcrumb, sin reaccionar a borradores locales.
- Vehicle declaró @displayName("nameRecord.name") y displayRelations a Modelo
  (después ampliado a fabricante · modelo; ver arriba);
  VehicleForm consume el resultado al abrir/guardar. Se conservaron sus campos,
  tracking, rutas, permisos y decisiones del usuario. orm:generate sin cambios y
  orm:bind actualizó únicamente Vehicle mediante CLI; sin SQL ni datos reales.
- Verificaciones de esta etapa: pruebas de nombre de formulario/servicio 12/12,
  TypeScript, ESLint de archivos afectados, build y diff-check aprobados. Pruebas
  de scalar/fallback sensible, autorización antes de proyectar, binding viejo,
  ID ajeno y rollback, metadata fuera de values y rechazo de payload falsificado.
  Scaffold: 11 casos pasaron en la primera ejecución y uno agotó 90s bajo carga
  concurrente; el caso cancelado pasó al repetirse por separado (51s). Integración
  SQL completa aprobada: escenarios nuevos de abrir/guardar/reabrir y metadata
  falsificada, además de evolución, permisos/concurrencia, sync, force y vistas
  generadas. Proyecto y esquema temporales eliminados; sin escrituras en datos reales.
  No se hizo una inspección visual autenticada nueva; el navegador de pruebas
  disponible no comparte la sesión del navegador del usuario.
- Oportunidad aceptada en este alcance: reutilizar displayName en encabezados
  evita resolver etiquetas en cada vista. El siguiente límite es adaptar vistas
  personalizadas existentes sólo cuando se solicite, conservando sus fallbacks,
  borradores y navegación; no regenerarlas para adoptar la nueva metadata.

- 2026-11-12: retirada completa de la aplicación Flota por petición expresa, con
  confirmación adicional para borrar también datos/tablas locales. Copia del código
  previo en .tutorial-backups, ignorada por Git, sin configuración privada ni copia
  de datos. Retirados fuentes/rutas y artefactos apps/bindings/uploads; validada
  propiedad instalada antes de quitar su esquema/inversas/entrada. Registro del
  scaffold regenerado mediante sus helpers y manifiesto, sin hashes manuales.
  No se revirtieron las mejoras compartidas del framework ni los ejemplos.
- Migración 20261112173158_remove_flota_tutorial revisada y aplicada a la base
  local: cuatro tablas, enum y actividad sólo de sus cuatro modelos, en transacción
  y sin CASCADE/reset. Se conserva todo el historial anterior de migraciones.
  Verificados ausencia de tablas/actividad de Flota y conteos iguales del resto
  de tablas/actividad. Prisma Client regenerado y diff BD/esquema sin diferencias.
  No se eliminaron archivos remotos. [Procedimiento específico](retirar-aplicaciones.md).
- Independizadas las pruebas SQL: related-collection.fixture instala tres modelos
  propios exclusivamente en el proyecto/esquema desechables; el framework ya no
  importa Vehicle ni servicios de la aplicación de tutoría. Retirado un createHref
  obsoleto de una demo con Crear oculto. Documentación vigente y AGENTS actualizados
  para comenzar desde cero; no recrear automáticamente el ejercicio anterior.
- Verificación de la retirada: TypeScript, ESLint de archivos afectados, build de
  producción (sin rutas de Flota), applications 10/10 y scaffold 12/12 aprobados.
  create:app -- Flota --dry-run aprobado sin escribir archivos ni colisiones.
  Se regeneraron tipos de rutas tras descartar únicamente la caché dev/types
  obsoleta; no se inició ni reinició dev. Integración SQL completa aprobada, incluido
  el fixture independiente de related, evolución, permisos/concurrencia, force y
  vistas generadas con persistencia. Proyecto y esquema temporales eliminados.
  No se hizo una inspección visual autenticada nueva; el build verifica las rutas
  restantes y las pruebas SQL usan cuentas/datos desechables.
- Oportunidad de simplificación: un desinstalador revisable evitaría coordinar
  manualmente fuentes, catálogo, propiedad/inversas y migración. Aceptación:
  dry-run, dependientes bloqueantes, política explícita de conservación/borrado,
  integridad de artefactos y prueba de recreación sin afectar otras aplicaciones.
  Se documenta como pendiente; no se creó una API genérica para esta retirada.

- 2026-11-12: related Image/Text disponible en ListView, CardView y KanbanView.
  CollectionFields publica sólo persistentes y related autorizados; el servicio
  proyecta las salidas solicitadas por página y resuelve referencias únicas por
  raíz en lotes de hasta 100, en la misma transacción autorizada. Binding con
  delegates/rutas fijos; rechaza consultas SQL sobre salidas derivadas. Compute
  permanece limitado a formularios. Contrato en [Campos relacionados](campos-relacionados.md).
- Vehicle publica fabricanteAvatar en su lista y habilita agrupación por Modelo
  en vista y servicio, con etiquetas autorizadas y claves por ID. Scaffold nuevo
  publica CollectionFields y configura Many2one agrupables. Se preservaron las
  vistas personalizadas; contratos y bindings de Flota regenerados por CLI, sin
  migraciones ni cambios de datos reales.
- Verificación de esta etapa: 23/23 pruebas de servicio/related/agrupación/etiquetas
  y scaffold 12/12 aprobados; TypeScript, ESLint de archivos afectados, build de
  producción, diff-check y orm:generate --check de Flota aprobados. En navegador,
  /sample#image-collections mostró las seis imágenes relacionadas esperadas entre
  lista, tarjetas y kanban, sin errores; datos ficticios, sin sesión de Flota.
- La integración PostgreSQL alcanzó y aprobó los escenarios nuevos del fixture:
  imágenes por página, referencias compartidas, grupos Many2one con etiquetas
  iguales e IDs distintos y hojas filtradas por FK. También confirmó evolución y
  orm:sync. No se conservó el resultado final del proceso completo; no atribuir
  una aprobación nueva a sus etapas finales force/resource. Al cierre no quedó
  directorio .framework-test-* en el proyecto. La prueba usa un esquema exclusivo
  desechable; no escribe en las tablas del ERP.
- Oportunidad acotada: evaluar publicaciones explícitas de related adicionales
  cuando exista un caso real; conservar consultas por página/lote y políticas
  SQL separadas. No convertir el soporte de imágenes en permiso para agrupar
  por rutas o ejecutar compute por fila. Kanban mantiene columnas Selection.

- 2026-11-12: campos calculados virtuales Integer/Text/Image con compute en la
  clase y métodos @depends (forma corta o existente). Se infieren outputs de
  lectura y se separan de campos persistentes, defaults, tipos de captura, payload,
  auditoría y SQL. Un método de una salida devuelve el escalar; varias salidas
  exigen objeto completo. Backend valida tipos/límites y sólo recibe dependencias
  publicadas no sensibles, conservando la transacción readonly autorizada.
  Guía en [Campos calculados](campos-calculados.md).
- FieldText/FieldNumber añaden mode=display con presentación compartida y el mismo
  acceso a lectura que FieldImage, sin inputs/RHF. Scaffold genera estos controles
  para compute y related. Demo /sample#model-reactions migrada a total/resumen
  declarativos; Flota y sus reglas no se modificaron para este alcance. En una
  petición mixta, los compute activos consumen patches onchange ya validados,
  evitando resultados anteriores a la transformación sin una cascada de React.
- Verificaciones de esta etapa: 13/13 pruebas de compute/reacciones/related,
  13/13 de modelo/imagen/contratos generados/ciclo, formularios 5/5 y scaffold
  12/12 aprobados. TypeScript, ESLint de archivos cambiados, diff-check y build
  final de producción aprobados. No se repitieron suites globales con fallos
  históricos de symlinks de Windows para atribuirles una aprobación nueva.
- Navegador: total inicial 10, edición 3×20=60, resumen coherente con el patch
  uppercase y payload sólo name/quantity/unitPrice. Revertir vuelve a total 10;
  los controles display no tienen inputs. Integración PostgreSQL completa aprobada:
  incluye compute con servicio real y rechazo del valor falsificado en el contrato,
  además de evolución, permisos, concurrencia, force y scaffold existentes.
  Proyecto/esquema temporales eliminados, sin datos ni SQL de la base real.
- Límites: sólo borradores de formularios y dependencias locales persistentes,
  sin cadenas/ciclos, store/inverse ni proyección automática desde listas/read.
  La siguiente etapa es diseñar cálculos persistidos e invalidación, después de
  elegir un caso real con el usuario; no añadir cambios a Flota por anticipación.

- 2026-11-12: primer alcance de related Image/Text, declarado directamente en la
  clase y separado de persistencia/tipos de captura. Generación valida hasta tres
  saltos Many2one publicados/no sensibles del perfil; binding con delegates
  explícitos, guardas de metadata y proyección compartida por raíz. Reutiliza la
  transacción readonly autorizada de reacciones. No se reciben rutas/selects del
  navegador ni se crean columnas. Contrato en [Campos relacionados](campos-relacionados.md).
- Vehicle sustituyó el método fabricantePreview por dos Fields related. El avatar
  usa FieldImage mode=display con recordUI.readFields, sin RHF ni uploader; se
  conserva normalización, onchange de matrícula, displayName y formato local del
  usuario. Los componentes retirados siguen eliminados. Scaffold enlaza contratos
  de lectura y genera presentación de imágenes en vistas nuevas; no se regeneraron
  vistas personalizadas. orm:generate y orm:bind ejecutados por herramientas;
  generate --check sin diferencias. Esquema/SQL sin cambios, sin migraciones ni
  datos reales modificados. Prisma Client local regenerado por el build.
- Verificación: cuatro pruebas nuevas de related aprobadas (separación de tipos y
  payload, null/IDs, proyección mínima, publicación/sensibles/tipos, sesión/revisión);
  formularios 4/4, imágenes 11/11 y scaffold 12/12 aprobados. TypeScript, ESLint de
  los archivos modificados y build de producción aprobados. ORM global 59/60: el
  caso restante falla con EPERM al crear un symlink de archivo en Windows, incluso
  fuera del sandbox. Instalación 13/19: seis fixtures fallan al crear symlinks de
  directorio; no presentar esas suites como aprobadas ni omitir las protecciones.
- Integración PostgreSQL completa aprobada en proyecto/esquema temporales, con
  prueba del binding related real de Vehicle: avatar y nombre en una llamada al
  repositorio, rechazo de cuenta sin permisos/ID inexistente, null actualizado y
  ausencia de escrituras en Vehicle/actividad. También conserva las comprobaciones
  previas de persistencia, evolución, force, concurrencia y scaffold. Recursos
  temporales eliminados; la base real no se migró ni se usó para datos de prueba.
- Navegador en /sample#related-image: imagen pública cargada, payload sólo modelId,
  ningún input en el FieldImage display y reset a relación vacía con «Sin imagen».
  Se usó el dev existente. Los dos componentes dedicados de preview/estado no se
  recuperaron. Pendiente siguiente: validar Vehicle con el usuario y diseñar
  cálculos persistidos/proyecciones de colecciones sólo al retomar ese alcance.

- 2026-11-12: revertidos los componentes ModelPreviewImage y ModelReactionStatus:
  eliminado su archivo compartido y retiradas referencias en VehicleForm y la demo
  de reacciones. Se conservaron los cambios locales de formato del formulario,
  el motor/contexto de reacciones, las reglas de Vehicle y su contrato generado.
  El preview del fabricante sigue calculándose pero ya no se muestra en Vehicle.
  Guía y reglas de continuidad actualizadas. TypeScript y ESLint de ambos
  consumidores aprobados; sin nueva prueba visual, SQL ni cambios en BD.

- 2026-11-11: el instalador permite ampliar String VARCHAR(n) a un límite mayor
  conservando todos los demás atributos; las reducciones y otros cambios siguen
  bloqueados. Caso real: el usuario cambió FlotaModelo.name de 5 a 120 y orm:sync
  se detenía en la comprobación aditiva. Se corrigió el framework, sin editar el
  esquema instalado ni hashes manualmente. Plan `orm:install -- flota --update`
  comprobado sin --write: propone sólo ALTER TABLE flota_modelo ALTER COLUMN name
  SET DATA TYPE VARCHAR(120). No se ejecutó SQL, migración ni generación de cliente.
  Tres pruebas de evolución, TypeScript y ESLint aprobados; cubren ampliación
  requerida/opcional y rechazos de reducciones, cambios de nulabilidad, defaults,
  mapeos y textos que sólo contienen una apariencia de atributo Prisma.
  Próximo paso del usuario: repetir orm:sync -- flota y revisar/aprobar el SQL.

- 2026-11-11: presentación de Many2one en colecciones y encabezados agrupados.
  `resolveListLabels` reutiliza proveedores autorizados por lotes, conserva IDs
  y publica sólo nombres auxiliares. El scaffold conecta el `--lookup` también
  a listRecords/loadKanban; Modelo quedó conectado al lookup de Fabricante.
  `groupedPage` incluye groupField y los grupos admiten label independiente de
  value: no se fusionan IDs con nombres iguales. Selection muestra sus opciones
  también en tabla y grupos. ListView/vista rápida/CardView/Kanban comparten la
  presentación; no se amplió búsqueda/orden por etiquetas ni rutas agrupables.
  Contratos en [Colecciones](vistas-colecciones.md) y [Agrupación](agrupacion-listas.md).
- Verificaciones de esta corrección: 18/18 pruebas de etiquetas, agrupación y
  servicio, TypeScript, ESLint y diff-check aprobados. Comprueban grupos anidados, página de grupos,
  nombres iguales, null, referencia ausente, permisos/errores y claves intactas.
  En el trabajo inmediatamente anterior pasaron también 10/10 del scaffold,
  incluida compilación de vistas Many2one con lookup explícito en proyecto temporal;
  esta corrección sólo amplía el resolvedor compartido y el DTO/render de grupos.
  La comprobación visual anterior se detuvo porque Computer Use no pudo determinar
  la URL del navegador; no afirmar validación visual nueva. No se ejecutó SQL ni
  se modificaron datos del ERP. Siguiente paso: recargar la lista agrupada de Modelo
  y confirmar «Fabricante: Volkswagen» en el encabezado.

- 2026-11-11: `displayFields` admite rutas Many2one de hasta tres saltos, como
  `fabricante.name`, con método `displayName` síncrono. El generador verifica
  destinos del mismo perfil, publicación explícita y ausencia de sensibles en
  cada salto. Los bindings cargan proyecciones anidadas por página/lote; sólo
  ID/label sale del servicio. Relaciones vacías y copias anidadas congeladas
  soportadas. Agregar rutas exige `orm:bind` o `orm:sync`; no cambia SQL por sí
  solo. Contrato y límites en [Nombres de presentación](nombres-presentacion.md).
  La demo RHF/Zod ficticia `/sample#model-display-name` muestra fabricante y
  relación vacía; no se editó ni sincronizó la aplicación Flota durante esta mejora.
- Verificación de esta mejora: 10/10 pruebas específicas de displayName aprobadas,
  incluyendo privacidad, permisos/sesión, adaptadores anteriores, tres saltos y
  compilación de bindings con un Prisma Client real generado en un proyecto
  temporal sin conexión a BD. `test:scaffold` 10/10, `tsc --noEmit`, ESLint de los
  archivos afectados y `git diff --check` aprobados. No se comprobó esta demo
  nueva en navegador ni se ejecutaron migraciones o consultas contra el ERP.
- Suites amplias de esta sesión: `test:orm` 44/45 aprobadas antes de añadir las
  dos últimas pruebas (después aprobadas en la suite específica); queda el fallo
  histórico EPERM al crear un symlink de archivo en Windows, incluso fuera del
  sandbox. `test:orm:install` dentro del sandbox: 9/14; sus cinco fixtures fallan
  al crear symlinks de directorio. No presentar estas suites completas como aprobadas.
  Próximo paso de tutoría: declarar las dependencias en el modelo que el usuario
  elija y regenerar el binding cuando sus modelos/esquema estén sincronizados.

- 2026-11-11: aplicada la presentación compacta a CardView y al header compartido
  con KanbanView. Retirado bloque visible de icono/título/descripción/contador;
  title sigue accesible y los totales quedan en footer/columnas. Breadcrumbs
  opcionales y controles/acciones comparten barra; Fabricante los configura y
  scaffold nuevo los incluye en card/kanban. CardView usa padding exterior 8/12px
  y gap 8px; tarjeta predeterminada con padding 12px, sin detalles vacíos ni fila
  de apertura duplicada bajo el título enlazado. renderCard personalizado conserva
  su acceso adicional. Skeleton adaptado; filtros y búsqueda permanecen explícitos.
  Verificados TypeScript, ESLint de archivos afectados, build, dos pruebas existentes
  de vistas y prueba focalizada de plantillas. Navegador en /sample#image-collections:
  header de unos 49px, padding 12px y gap 8px en escritorio; búsqueda devuelve una
  tarjeta y limpiar restaura tres, filtros abren/cierran. A 375px, CardView mide
  318px sin overflow, usa una columna y Actualizar comparte fila con Filtros.
  Viewport restaurado y servidor temporal detenido. Revisión con datos ficticios
  del componente compartido; no se abrió Fabricante autenticado ni se escribieron
  registros, modelos o migraciones. Guía docs/vistas-colecciones.md actualizada.

- 2026-11-11: completadas miniaturas compartidas para ListView/vista rápida,
  CardView y KanbanView (tarjeta por defecto). widget image con sm/md/lg y
  rounded/squared, validación HTTPS, carga directa lazy sin referrer y fallback
  accesible al faltar/fallar. El servicio sólo lo admite para Image no sensible
  en columnas autorizadas; legacy no amplía whitelist. Scaffold genera esas
  columnas sin filtro/orden de URL por defecto y controles FieldImage.
  orm:generate/orm:sync generan uploaders y acciones admin bajo
  src/generated/orm/uploads con hashes y preflight; --check/--plan los incluyen.
  create:app los prepara inicialmente. Agregar Image a un modelo existente
  actualiza el helper sin tocar vistas; mapas vacíos revocan campos retirados.
  Configuración privada y defaults públicos centralizados; preset firmado
  opcional se incluye en la firma. Aplicado a Fabricante conservando avatar
  squared y personalizaciones: formulario usa imageUploads.avatar, lista añade
  miniatura squared/sm, acción anterior delega por compatibilidad. No se cambió
  su modelo ni se aplicó SQL sobre la base real; migrate status confirmó 14
  migraciones al día. La generación local de Flota pasó --check sin diferencias.
  Verificados TypeScript, ESLint de archivos afectados/generados, build producción,
  test:images (11), uploaders gestionados (2), sync (3), agrupación/servicio (12),
  vistas (2), selección (8) y scaffold completo (10). La primera ejecución de
  scaffold tuvo EBUSY al limpiar un fixture Windows; se corrigieron tiempo de
  espera del compilador y reintentos de limpieza. También se hicieron portables
  sus junctions/rutas/entrypoint TS, sin desactivar pruebas de enlaces.
  Integración PostgreSQL temporal aprobada: sync añade Image a modelo existente,
  conserva registro/formulario, genera helper y compila recurso/vistas; cubre
  persistencia, permisos, revisiones e historial. Recursos temporales eliminados.
  Navegador de producción en /sample#image-collections: nueve miniaturas, tres
  imágenes cargadas y seis fallbacks (ausencia/error), forma squared de radio 0,
  apertura/cierre de vista rápida y tarjetas; no se subieron archivos reales ni
  se probaron escrituras sobre Fabricante. Servidor temporal detenido al terminar.
  La limpieza remota no se implementa sin inventario/referencias; su contrato y
  aceptación están en [Limpieza de imágenes](ideas/limpieza-imagenes.md).

- 2026-11-11: diagnóstico de orm:sync detenido ante la retirada histórica de
  Fabricante. Se revisaron las tres migraciones y el historial/ausencia de tabla
  en transacción RepeatableRead de sólo lectura. Mejorado el error para mostrar
  SQL y nombre de la migración bloqueada sin relajar assertSyncSQL. Tres pruebas
  de sync y ESLint aprobados; TypeScript global falla por avatar ya generado en
  contrato y todavía ausente del binding, tras la sincronización incompleta del
  usuario. No se ejecutaron deploy, migraciones nuevas ni regeneración de bindings.

- 2026-11-11: implementado Fields.Image con folder explícito y metadata escalar,
  validación HTTPS compartida, defaults/null/inferencia, límite 2048 y Prisma
  String/VarChar. Generador de contratos y create:views reconocen Image: formulario
  FieldImage, uploader firmado y acción admin con modelo/publicación fijados en
  servidor. Helper de firma SHA-256 por solicitud, ID aleatorio sin sobrescritura,
  formatos jpg/png/webp y modo dynamic/asset_folder o fixed/folder. Se conservan
  uploaders unsigned/manuales de Partner; no se convirtió Fabricante ni avatarUrl.
  FieldImage añade shape rounded/squared conservando style CSS; las demos de
  imagen/avatar usan Fields.Image, RHF/Zod, firma autorizada y selector de forma.
  Contrato/configuración/límites en [Campos de imagen](ideas/campos-imagen.md).
  Verificados test:images (11), TypeScript, ESLint de archivos afectados, build
  de producción e integración PostgreSQL temporal. La integración cubre rechazo
  de URL inválida, guardar/reabrir URL, cambios auditados de imagen, modelo/vistas
  generados compilables y permisos existentes. Proyecto/esquema temporal eliminados;
  no se migró ni modificó el ERP. Transporte Cloudinary simulado: firma, carpeta
  fija/autorización por llamada, secretos fuera del resultado, progreso, fallos,
  compatibilidad unsigned y cancelación repetida/antes/durante la petición.
  Navegador de producción en /sample: image rounded (radio 4px) / squared (0),
  avatar circular / squared (0) y validación de imagen obligatoria vacía.
  Sin subida real: faltan las credenciales privadas de firma; el cloud name público
  ya existe. El servidor temporal de revisión se detuvo.
  Suites completas fuera del sandbox: test:orm 38/39 (symlink de archivo EPERM),
  test:scaffold 7/10 (dos fixtures con symlink EPERM y aserción de ruta con / en
  Windows), test:orm:install 7/12 (fixtures con symlink EPERM). No se presentan
  como suites aprobadas. La prueba CLI de recurso con Image sí compiló y pasó.
  El primer build en sandbox quedó sin progreso y se interrumpió; el build
  posterior fuera del sandbox pasó. No se desactivaron protecciones de enlaces.

- 2026-11-11: FieldText unifica variantes bajo `widget`: text por defecto,
  password, long, phone y email. Se retiran type y widget=input de la API pública;
  el componente deriva internamente el tipo HTML. Migrados login, Usuarios,
  cambio de contraseña de Perfil y muestra de password. Conservados revelado
  accesible, formato phone al blur, textarea, RHF y autocomplete off. Email usa
  type/inputMode email sin transformar contenido; nuevo ejemplo RHF/Zod en
  `/sample#field-text-email`. Contrato en
  [FieldText](../src/components/ui/form/FieldText.md). No se infieren widgets por
  nombre de campo ni se cambian modelos/scaffold: Text generado sigue usando
  la variante por defecto. Verificados TypeScript, ESLint de archivos afectados,
  pruebas phone (2), test:auth (9) y diff --check. Sin build ni revisión de navegador.

- 2026-11-11: política de contraseñas nuevas unificada en
  `src/schemas/password.schema.ts`: mínimo 4 y máximo 8 caracteres, libres de
  requisitos de símbolos/mayúsculas y sin transformar su contenido. Usuarios
  (alta/cambio) y Perfil reutilizan el esquema en cliente/servidor; contraseña
  vacía al editar conserva el hash. Login/contraseña actual aceptan credenciales
  anteriores bajo el límite existente de 72 bytes para no bloquear cuentas.
  Actualizados mensajes UI, fixtures y [Autenticación](authentication.md).
  Verificados test:auth (9), test:contacts (8), TypeScript y ESLint de archivos
  afectados. Cubiertos límites 3/4/8/9, valores sin símbolos/mayúsculas, confirmación,
  conservación al editar y compatibilidad de login anterior. No se modificaron
  credenciales reales ni se ejecutaron seed, migraciones, integración BD o navegador.

- 2026-11-11: FieldText añade `widget="phone"` para teléfonos mexicanos. Usa
  type/inputMode tel y formatea al perder foco: diez dígitos, con prefijo 52/+52
  opcional y separadores habituales, se convierten a `+52 33 2165 9874`.
  Actualiza RHF/onChange antes de onBlur; conserva texto incompleto/inválido para
  validación y respeta readOnly. Helper puro reutilizable y contrato en
  [FieldText](../src/components/ui/form/FieldText.md). Demo RHF/Zod obligatoria
  en `/sample#field-text-phone`, con normalización también al enviar.
  No se cambiaron formularios de las aplicaciones ni validaciones de Partner.
  Verificados dos tests de formato/validación (prefijos, separadores, idempotencia,
  vacíos, extensiones y entradas inválidas), ESLint de archivos afectados y
  TypeScript. El primer tsc detectó Prisma Client local sin Fabricante: se
  regeneró con db:generate y la segunda comprobación pasó. No se aplicaron
  migraciones ni se comprobó persistencia; sin nueva revisión visual o build.

- 2026-11-11: puesta en contexto en Windows leyendo AGENTS.md, README, estado,
  guías de modelos/vistas e imágenes, Git y fuentes/artefactos de Flota. Árbol
  limpio al inicio en `340be8e`. Detectado y corregido el resumen obsoleto de
  Fabricante retirado. Inspección de archivos únicamente; no se ejecutaron suites,
  generación, migraciones ni comprobaciones de servidor/base local. Las pruebas
  anteriores siguen siendo evidencia histórica de sus respectivos alcances.

- 2026-11-10: retirada de Fabricante solicitada para probar el scaffold desde cero.
  Copia de 11 archivos de la práctica y snapshots compartidos/gestionados en el
  respaldo local indicado arriba. Retirados clase, registro, UI y conectores;
  restauración coordinada de snapshots versionados y regeneración con herramientas.
  Verificada tabla con cero filas y ninguna FK entrante antes de preparar la
  migración inversa; sólo esa migración estaba pendiente y db:deploy la aplicó.
  No se borraron migraciones anteriores ni datos de vehículos. El SQL aborta si
  aparecen filas antes del DROP. Comprobaciones: Prisma Client regenerado,
  orm:generate --write sin diferencias, orm:bind --write compilado, adaptador de
  vehículos idéntico al previo, next typegen, TypeScript, ESLint de configuración,
  migrate diff sin diferencias y create:model -- flota Fabricante --dry-run aprobado.
  No se recreó Fabricante ni se repitió build/revisión visual en esta retirada.

- 2026-11-10: implementados create:model y create:views. Registro de modelos y menús
  con edición de AST sobre literales, sin reescribir personalizaciones; preflight,
  colisiones, nombres globales, symlinks, staging y lock compartido con create:app.
  Las vistas usan servicios/acciones existentes, RHF/Zod, loader, guards, historial,
  notas y mutaciones autorizadas. Selection comparte opciones desde el contrato
  cliente. Kanban necesita Selection requerido; Many2one custom requiere proveedor
  async explícito. Los comandos rechazan partial/sensitive y archivos existentes.
  No se ejecutaron create:model/create:views con escritura ni SQL sobre Flota;
  --dry-run de Fabricante confirmó rechazo de su ruta existente. Sus fuentes de
  aplicación se conservaron; sólo se añadió documentación a su README.
  Verificaciones: TypeScript, ESLint, scaffold (10 pruebas) y SQL aislado con el modelo Trabajo
  en la aplicación temporal Facil. Cubrió lista/card/kanban/modal compilables,
  creación/lectura/auditoría/borrado/movimiento autorizado, recarga de rutas, rechazo
  de no-admin, dry-run, conservación de fuentes y recuperación de sync. Recursos
  temporales eliminados. Build del proyecto actual aprobado.
  Límite: el intento de build del proyecto temporal agotó 90s después de completar
  sus comprobaciones SQL/TS; no se presenta como build aprobado de las vistas de
  prueba. La integración normal final pasó y el build del checkout actual pasó.
  No se realizó revisión visual nueva del modal en navegador.

- 2026-11-10: añadido `npm run orm:sync -- id` para reunir el flujo de desarrollo
  en una sola invocación interactiva. Detecta instalación/actualización aditiva,
  genera fuentes, revisa historial y SQL pendiente global, solicita escribir aplicar,
  prepara migraciones nuevas sólo si hay diferencias, genera cliente/bindings y
  comprueba TypeScript. --plan sólo revisa fuentes, sin escrituras ni consulta BD.
  Sin --yes/reset/push/seed; detiene pasos posteriores al error y no promete rollback
  global. Guía en [Sincronizar aplicaciones](sincronizar-aplicaciones.md), README
  raíz, README de Flota y plantilla de README actualizados sin reemplazar tutoría.
  No se ejecutó sync con escritura en Flota: allí sólo se verificó --plan.
  Verificados TypeScript, ESLint, instalación/generador (12), scaffold (5) e
  integración PostgreSQL desechable: cancelación sin aplicar SQL, continuación,
  evolución aditiva conservando registros, error de TS y repetición sin cambios.
  Recursos temporales eliminados. Reforzada la configuración explícita del schema
  temporal en los subprocesos de integración para no heredar una URL ajena.
  No se repitió build ni revisión visual para esta CLI de desarrollo.
  La siguiente tarea de Fabricante sigue siendo su configuración de lista/servicio;
  sus pasos de esquema, migración, cliente y binding ya se completaron.

- 2026-11-10: aplicadas las tres simplificaciones propuestas: normalize síncrono
  antes de Zod, ModelContext<T>.previous readonly (null al crear) y createQueryActions
  para compartir autorización por llamada y manejo de errores de consultas.
  Scaffold mantiene exports async explícitos y mutaciones/invalidation propios.
  Las clases/acciones actuales de Flota se conservaron para tutoría; ya pueden
  adoptar los contratos cuando se explique el ejercicio. No requiere migración,
  regeneración de bindings ni generar/instalar Fabricante.
  Guía y ejemplos en [Ciclo de modelos](ciclo-modelos.md).
  Verificados TypeScript, ESLint, test:orm (36), test:scaffold (5), build e integración
  PostgreSQL temporal. Cubre normalización antes de validar, snapshot en hooks,
  kanban, campos falsificados, revisión obsoleta, autorización por consulta,
  tracking/rollback y compilación del scaffold. Proyecto/esquema temporales eliminados;
  no hubo escrituras ni migraciones sobre datos del ERP ni revisión visual nueva.

- 2026-11-10: implementación de displayFields/displayName en modelos y lookup
  autorizado en el servicio, con proyección escalar y publicación sólo de ID/label.
  FieldMany2One admite load sin plantilla en la vista; sugerencias, modal e ID
  inicial usan el mismo proveedor. Scaffold añade lookupRecords; ejemplo ficticio
  RHF/Zod en `/sample#model-display-name`. Contrato, compatibilidad y propuestas de
  simplificación en [Nombres de presentación](nombres-presentacion.md).
  No se generó/instaló Fabricante ni se alteraron archivos de aplicación por esta
  mejora. El usuario ya completó clientFields y manifest antes de solicitarla.
  Se regeneró Prisma Client local porque aún no reflejaba RecordActivity; no se
  aplicaron migraciones locales.
  Verificaciones: TypeScript, ESLint, test:orm (33), test:orm:install (9),
  test:scaffold (5), integración PostgreSQL aislada y build aprobados.
  Integración ampliada con búsqueda por palabras, resolución por ID/lote, etiqueta
  compuesta y rechazo de configuración falsa/no-admin; recursos temporales eliminados.
  No se realizó revisión visual nueva en navegador. El primer build se interrumpió
  tras quedar sin progreso en sandbox; la ejecución fuera de sandbox pasó.
  Corregidos dos problemas de pruebas: conteo fijo obsoleto de acciones del scaffold
  (ahora comprueba autorización por acción) y ruta temporal no canónica en macOS
  (sin relajar protección de symlinks). Las limitaciones Windows anotadas abajo son
  históricas; esta ejecución en macOS no demuestra su resolución en Windows.

- 2026-11-10: puesta en contexto mediante AGENTS.md, README, este documento,
  guías de flujo/actividad/agrupación, historial Git y archivos de Flota.
  Árbol limpio al comenzar. Contrastados historial/notas y agrupación con código;
  detectada y documentada la fase inicial de Fabricante, ausente de este resumen.
  RecordForm contiene actualmente un solo FormGroup; las menciones de dos o tres
  grupos más abajo describen verificaciones históricas. Esta revisión sólo modifica
  documentación y verifica `git diff --check`; no ejecuta pruebas, migraciones,
  generación ni comprueba el servidor o la base de datos local.

- 2026-11-10: Fields inline usan columna de label de 7rem (112px) y gap de
  8px en field.styles.ts, sustituyendo proporción 1:2 y gap de 12px. Alineación
  izquierda/centro vertical y texto multilínea conservados; sin cambios en Fields
  block o sin label. TypeScript y ESLint aprobados. Navegador en `/sample#field-text`:
  label de 112px y gap de 8px en escritorio y a 375px, sin overflow del Field.

- 2026-11-10: FormGroup deja de expandirse automáticamente cuando es el único
  hijo (retirada only:col-span-full). Por defecto ocupa una columna; fullWidth
  sigue reservando toda la fila explícitamente. En móvil usa la única columna.
  ESLint del componente aprobado; ajuste CSS sin nueva prueba de navegador.

- 2026-11-10: retirado el límite max-w-5xl/7xl de la hoja en FormView page,
  que dejaba espacio vacío antes de la auditoría en pantallas amplias. Ahora ocupa
  todo su panel; los límites normal/wide se conservan sólo en content. Mantiene
  máximo dos columnas, gap de 8px y apilado móvil. TypeScript y ESLint aprobados.
  Navegador en `/sample#record-audit`: maxWidth none y hoja ocupando el ancho
  interior del panel, dos columnas; a 375px una columna, sin overflow horizontal.
  La demo tiene su propio ancho máximo exterior; no se midió Flota autenticada.

- 2026-11-10: separación entre FormGroup de FormView reducida de 16px a 8px
  en ambos ejes (`gap-2`). Conserva las dos columnas adaptables y el padding
  interior de los grupos. ESLint del componente aprobado; cambio de clase CSS,
  sin nueva comprobación de navegador.

- 2026-11-10: verificación del grid compartido en `/sample#form-view` con tres
  grupos: viewport de 1280px produce exactamente dos columnas de unos 491px;
  viewport de 375px produce una columna de unos 302px sin overflow horizontal.
  Flota contiene ahora tres FormGroup sin fullWidth: el tercero pasa a la segunda
  fila. No se cambió el grid. La ruta de Flota requiere sesión en este navegador;
  la medición se hizo en la demo del mismo FormView, sin acceder a datos reales.

- 2026-11-10: corregida la disposición de los dos FormGroup actuales de Flota:
  ambos declaraban fullWidth y por eso ocupaban filas completas. Se retiró esa
  opción en ambos, conservando sus campos y la grilla compartida de máximo dos
  columnas (una en anchos pequeños). Contrato de fullWidth aclarado en FormView.md.
  TypeScript y ESLint de RecordForm aprobados; sin nueva prueba de navegador.
  Los dos grupos repiten actualmente los mismos campos RHF, como en el código
  del usuario; no constituyen registros independientes.

- 2026-11-10: hoja de campos de FormView alineada a la izquierda, retirando
  mx-auto y reduciendo el padding exterior de 16/24px a 8/12px. Se conservan
  anchos normal/wide, padding interior de FormGroup y columna de auditoría.
  TypeScript y ESLint del componente aprobados; en `/sample#record-audit` el
  navegador confirmó margen cero de la hoja, separación de 12px y ausencia de
  overflow horizontal. Ajuste compartido, sin modificar formularios de aplicación.

- 2026-11-10: FormView adopta el header compacto: elimina icono, título,
  descripción y badge visibles; conserva título accesible, breadcrumbs, acciones,
  statebar y estado del footer. Props icon/description aceptadas por compatibilidad
  y excluidas del HTML. TypeScript y ESLint del componente aprobados. En
  `/sample#record-audit` se comprobó la presentación estrecha y el header a 1280px
  sin overflow horizontal; la acción adicional de la demo conserva su fila.
  Cambio visual sin modificar guardado, validación, navegación ni auditoría.

- 2026-11-10: header de ListView compactado eliminando el bloque visible de icono,
  título, contador y descripción. Breadcrumbs y controles comparten fila en escritorio;
  skeleton adaptado y title conservado para accesibilidad. Total disponible en footer,
  description/icon aceptados por compatibilidad. Navegador en `/sample`: header de
  unos 57px; a 375px, breadcrumbs/controles y agrupación se adaptan sin overflow.
  TypeScript, ESLint de los tres componentes y `git diff --check` aprobados.
  Ajuste visual; consultas, selección y acciones conservan sus contratos.

- 2026-11-10: compactadas las filas de registros de ListView, incluidas las hojas
  agrupadas: padding vertical reducido de py-4 a py-2; skeleton ajustado. Conserva
  avatares, casillas, texto multilínea y encabezados. ESLint de ambos archivos y
  `git diff --check` aprobados. Navegador en el ejemplo de auditoría: padding de
  8px por lado y filas con avatar de unos 48px. No cambian datos ni consultas.

- 2026-11-10: con actividad, FormAuditPanel elimina el resumen superior redundante
  y sitúa las notas arriba; sin actividad conserva la auditoría básica. FormActivity
  muestra PartnerAvatar junto al autor de cada evento, con fallback de iniciales.
  Verificado en `/sample#record-audit`: resumen ausente, una sola cabecera,
  publicación de nota y avatar alineado con el autor. TypeScript, ESLint de ambos
  componentes, dos pruebas existentes de avatar y `git diff --check` aprobados.
  Ajuste de presentación; no cambia consultas, permisos, datos ni refresco.

- 2026-11-10: simplificada la creación a «Registro creado» con autor/fecha, sin
  snapshot ni lista de campos iniciales. Las entradas antiguas de creación ocultan
  sus valores al consultar y renderizar; no se reescribieron datos históricos.
  Sólo las ediciones guardadas muestran diferencias anterior/nuevo. Retirado el
  sondeo de veinte segundos: se consulta al abrir, tras guardar/publicar notas o
  por acciones manuales. No se necesitan migraciones ni regenerar adaptadores.
- Verificación de este ajuste: TypeScript, ESLint de los archivos modificados y
  cinco pruebas de actividad aprobados. Navegador en `/sample#record-audit`:
  creación compacta, historial intacto al escribir y diferencias tras Guardar.
  Integración PostgreSQL temporal aprobada, incluida creación sin valores almacenados
  y comparación de ediciones después de hooks; recursos temporales eliminados.
  No se repitió build para este ajuste.

- 2026-11-10: implementada actividad compartida (creación, cambios y notas), opciones
  tracking/sensitive de Fields, acciones/servicio, FormActivity y conexión de Flota y
  scaffold. Migración `20261110213022_record_activity` creada sin aplicar, revisada
  (sólo tabla/índices/FK), aplicada a la base local; Prisma Client y artefactos de
  Flota sincronizados. No se escribieron notas ni registros reales para probarlo.
- Verificación de la implementación inicial: TypeScript, ESLint completos y build de producción aprobados; pruebas focalizadas
  de modelo/actividad/contratos/servicio (17), selección (8) y vistas (2) aprobadas.
  `test:orm` tiene 27/28 aprobadas: la restante sigue fallando por EPERM al crear
  un symlink de archivo en Windows. No se omite ni se presenta como suite aprobada.
- Integración PostgreSQL temporal aprobada: actividad después de hooks, notas sin
  cambiar revisión, idempotencia, rechazo de actor/modelo falsificados, privacidad,
  lectura por cursor, permisos, aislamiento, carrera de guardados, kanban, rollback
  incluso ante fallo posterior y rechazo del acceso tras borrar el registro.
  Proyecto/esquema temporales eliminados y scaffold completo compilado.
- Navegador en `/sample#record-audit`: nota literal (HTML escapado) sin ensuciar RHF,
  confirmación al salir con borrador, anterior/nuevo al guardar, conservación de nota
  sin publicar al guardar campos. Columna de 384px y alto igual al body; a 375px se
  apila sin overflow horizontal. Se renovó el dev del proyecto tras generar Prisma.

Comprobaciones anteriores a la actividad (históricas para esos alcances):

- 2026-11-10: ajustada la presentación compartida de FormView/FormAuditPanel a una
  columna derecha continua que cubre el alto del body, sin tarjeta flotante; scroll
  independiente en escritorio y disposición apilada en móvil. Se mantienen datos y
  comportamiento de auditoría/RHF. TypeScript, ESLint de ambos componentes y
  `git diff --check` aprobados. Navegador en `/sample#record-audit`: alto del aside
  igual al body en escritorio (295px en el ejemplo); a 375px, una columna con borde
  superior y scroll compartido. No se modificaron archivos de Flota, modelos ni
  adaptadores para este ajuste. Se usó el dev existente; no se inició otro servidor.

- 2026-11-10: implementados contrato, UI, adaptador generado, ejemplo público ficticio
  y documentación de agrupación. Filas reutilizadas entre tabla normal y agrupada;
  recarga tras borrar incluso si la rama se cierra con una petición en curso.
- TypeScript, ESLint y build de producción aprobados. `test:list-grouping` (11), `test:list-selection` (8)
  y pruebas de filtros/consulta (23) aprobados. Integración PostgreSQL del framework
  aprobada con proyecto/esquema temporales: persistencia, tres niveles SQL, valores
  opcionales, dominios, filtros, permisos y revisiones. Los recursos se eliminaron;
  no se migraron ni modificaron registros reales del ERP.
- Navegador: tres niveles Activo → Asegurado → Disponible con conteos 48 → 16 → 12,
  segunda página de la hoja con dos registros, selección de diez filas y limpieza
  al cambiar página, filtro Activo=No (48) y limpieza del filtro (96) conservando
  los tres niveles en la URL. Revisión visual realizada con datos ficticios.
- Ajustes de portabilidad necesarios para esa integración en Windows: junction de
  dependencias y ejecución de los entrypoints de Prisma/TypeScript con Node.
  Hashes gestionados toleran CRLF de Git, conservando rechazo de cambios de contenido
  e inversas duplicadas; dos pruebas específicas aprobadas. No se borraron hashes.
- `test:orm`: 24/25 aprobadas fuera del sandbox; la restante requiere crear un
  symlink de archivo y falla con EPERM de Windows. `test:scaffold`: 1/3 aprobadas;
  dos fixtures requieren symlinks de directorio y fallan con EPERM. No presentarlas
  como suites aprobadas. El flujo completo se comprobó con la integración aislada.
- Se restauró el árbol exacto de dependencias del lockfile versionado, tras detectar
  `@dnd-kit/core` ausente y un desajuste del compilador CSS durante la reparación.
  El error CSS quedó resuelto con las versiones fijadas; `/sample` respondió 200 y
  dev se reinició en localhost:3000. Los cambios previos de `package-lock.json`
  se conservaron byte por byte. No se realizaron commit/push/pull.
- El estado de los procesos es local; no asumir que dev continúa en ejecución
  al retomar el proyecto en otra sesión o máquina.
- 2026-11-10: registrada como pendiente, sin implementación, la agrupación por
  rutas Many2one/uno a uno, incluso de varios saltos, con claves de identidad y
  etiquetas autorizadas. Alcance y aceptación en [Agrupación](agrupacion-listas.md#pendiente-agrupación-por-rutas-de-relaciones).
  Esta anotación sólo cambia documentación; verificada con `git diff --check`.
  Las pruebas de código anteriores son históricas y no se repitieron para esta nota.

## Oportunidades de mejora pendientes

- ~~Auditoría en ModelCollection declarativo~~: implementada el 2026-11-18 con
  `audit: true` por modelo; ver la sección de esa fecha.


- **Lista cuando falla el lookup de una relación**: con lectura de Vehicle pero
  sin lectura de Modelo, resolveListLabels rechaza toda la lista. Aceptación:
  diseñar un fallback seguro para relación no disponible sin publicar etiquetas
  restringidas ni ocultar errores de red/configuración; conservar autorización
  de la lista y del destino. No conceder lectura automáticamente. Hallazgo
  diagnosticado mediante lectura de permisos y código, sin corrección implementada.

- **Permisos por campo y presentación por grupo**, solicitado el 2026-11-14:
  lectura/escritura e invisible/readOnly implementados por autorización posterior
  el 2026-11-21, con migración verificada en desarrollo Windows ese día.
  Visibilidad de NotebookPage y permisos por presentación completa siguen
  pendientes; Required por grupo sólo se reconsidera ante un caso real. Alcance y aceptación en
  [el contrato](ideas/permisos-campos.md); no añadirlos por anticipación.

- **Unificar escrituras de eject:view:** el comando aún tiene su propia secuencia
  de creación/edición/restauración, mientras los nuevos generadores reutilizan
  `writeResource`. Motivo: compartir preflight, lock y rechazo de cambios
  concurrentes. Aceptación: conservar vistas y comentarios personalizados,
  `--dry-run` sin escrituras, rechazo de enlaces y restauración ante fallos
  ordinarios, sin reescribir el manifest entero. Pendiente independiente,
  sin implementación en esta tarea.


- **Revisión de Fabricantes/CardView**, registrada por petición expresa el
  2026-11-12. Pendientes sin implementación; priorizar logos y decisión de auditoría:
  1. **Logos sin recortes:** evaluar contain/padding en miniaturas y proporción
     del editor, frente a object-cover y avatar 1:1. Aceptación: logos cuadrados y
     rectangulares completos, sin deformación y sin alterar los avatares existentes;
     documentar opciones y comprobar los ejemplos de formulario/colecciones.
  2. **Auditoría del logo:** decidir activar tracking:true en Fabricante.logo.
     Aceptación: cambios de URL guardados aparecen en historial, sin eventos por
     borradores/cancelaciones ni snapshot de campos en creación. No implica borrar
     archivos remotos, cuya limpieza conserva su pendiente independiente.
  3. **Fabricantes inactivos:** decidir indicador visual y/o filtro de active en
     CardView. Aceptación: distinguir activos/inactivos y consultarlos con política
     de servidor; no imponer un dominio que oculte registros sin decisión de negocio.
  4. **Breadcrumbs adaptables:** revisar basis-48 del contenedor compartido.
     Aceptación: aprovechar el ancho de escritorio para evitar saltos innecesarios,
     conservando texto completo, wrap móvil y espacio para búsqueda/acciones.
  5. **Limpieza de la vista:** retirar imports sin uso de ListView, deleteRecords
     y recordFields en FabricanteList, y reutilizar recordSearchFields existente.
     Aceptación: ESLint sin esos avisos y mismo comportamiento de CardView,
     navegación, búsqueda y permisos; no retirar acciones de servidor por estar
     ausentes de esta vista.
  Esta anotación sólo modifica documentación; no autoriza ejecutar estos cambios
  por adelantado durante la tutoría. Verificación de la nota: git diff --check.

- **Histórico: simplificar relaciones y vistas**, primer alcance implementado
  el 2026-11-11 según su guía y docs/contratos-vistas.md. El planteamiento original
  incluía:
  incluye también Fields de formulario enlazados al contrato cliente del modelo
  para heredar etiqueta, required, maxLength, opciones y lookup configurado,
  manteniendo componentes y props explícitos. Control automático FormView.Field
  sólo como alternativa posterior por evaluar.
  ampliado con columnas JSX `ListView.Field` dentro de la vista, `foo.list.ts`
  opcional y política de consultas independiente fijada en el servidor.
  Conservar `columns` y personalizaciones; los hijos JSX no conceden permisos.
  priorizar proveedores lookup por convención y etiquetas centralizadas en el
  servicio. Después evaluar presentación derivada de Fields, tipado de
  displayName y propuestas de actualización de vistas que preserven
  personalizaciones. Motivo, orden y criterios de aceptación en
  [el pendiente específico](ideas/simplificar-relaciones-y-vistas.md).
  No tratar los puntos 1–7 de esa propuesta como pendientes sin implementación.
  Las ampliaciones deben partir de los límites del contrato vigente y un caso
  real. El tipado compuesto de extensiones conserva su pendiente específico arriba.

- **Retirada segura de archivos remotos:** falta inventario de assets y referencias
  de todos los consumidores. Motivo: no se puede deducir propiedad/ausencia de uso
  de una URL al quitarla de un formulario. Alcance y aceptación en
  [Limpieza de imágenes](ideas/limpieza-imagenes.md); sin borrado automático hoy.
- Evaluar si declarar nuevas listas con dominio requiere demasiados cambios entre
  servicio, acción, variante, página y menú. Motivo: el ejercicio muestra pasos
  repetitivos. Criterio de aceptación: reducir código o pasos conservando TSX
  editable, autorización de servidor, tipado, manejo de errores y personalizaciones.
  Es una oportunidad por estudiar; no hay una API nueva decidida ni implementada.
- Implementar agrupación por rutas Many2one/uno a uno autorizadas en servidor,
  incluidos varios saltos. Motivo: agrupar por creador u otras entidades mostrando
  etiquetas legibles sin mezclar identidades con nombres iguales. Criterios y
  exclusión inicial de One2many/Many2many en [el pendiente de agrupación](agrupacion-listas.md#pendiente-agrupación-por-rutas-de-relaciones).
- Evaluar agrupaciones por periodos de fecha con un contrato de zonas horarias,
  claves y consultas autorizadas. Criterio: preservar conteos SQL, ramas paginadas
  e igualdad exacta sin descargar el dataset completo.
- Completar portabilidad de fixtures con symlinks en Windows sin desactivar pruebas
  de protección de enlaces ni requerir privilegios del sistema para pruebas comunes.

## Mantenimiento

Al cerrar una tarea, actualizar lo completado, evidencia de comprobación, pendientes
y siguiente paso; trasladar decisiones duraderas a AGENTS.md y detalles a sus guías.
Compartir estos archivos junto con el código mediante Git cuando el usuario lo
indique. No copiar secretos, datos del ERP ni identificadores de procesos locales.
