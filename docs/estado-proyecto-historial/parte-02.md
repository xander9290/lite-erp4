# Historial del proyecto, parte 02

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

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
  [recepción por documento](../ideas/operaciones-inventario.md#pendiente-recepción-de-varias-líneas-por-documento-2026-12-09).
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
[solicitudes de traspaso](../ideas/operaciones-inventario.md#solicitudes-de-traspaso-iniciadas-por-el-receptor-2026-12-16).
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
[Uso y límites](../../src/modules/inventory/README.md#traslados-entre-sucursales).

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

Preparado [diseño técnico](../ideas/operaciones-inventario.md#diseño-de-traslados-entre-sucursales-2026-12-08):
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
[Inventory](../../src/modules/inventory/README.md#conteos-y-ajustes-físicos) y
[operaciones](../ideas/operaciones-inventario.md#conteos-físicos-y-sus-ajustes-2026-12-07).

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
para guardados/acciones/kanban mediante [límite por documento](../ciclo-modelos.md#límite-transaccional-de-documentos-2026-12-07),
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
[cargas masivas](../ideas/operaciones-inventario.md#pendiente-cargas-masivas-tras-madurar-productos-e-inventario-2026-12-07).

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
Contrato en [operaciones](../ideas/operaciones-inventario.md#aperturas-iniciales-2026-12-07)
y [uso](../../src/modules/inventory/README.md#aperturas-iniciales).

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

Contrato propuesto y criterios en [campos decimales](../campos-decimales.md#pendiente-formato-de-fielddecimal-2026-12-06).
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
Guía y ejemplo en [líneas y colecciones](../lineas-one2many.md#accesos-relacionados-2026-12-06).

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
vigente en [operaciones](../ideas/operaciones-inventario.md) y uso en
[Inventory](../../src/modules/inventory/README.md).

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
[diseño por fases](../ideas/costeo-inventario.md). El primer flujo no equivale a toda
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
Contrato y demo /sample#calendar-date en [fechas de calendario](../campos-fecha.md).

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
[costeo de inventario](../ideas/costeo-inventario.md). Estas confirmaciones originalmente no añadieron código. El flujo ordinario se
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
[diseño de costeo](../ideas/costeo-inventario.md#pendientes-de-definición).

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
[Decimal](../campos-decimales.md) y
[FieldDecimal](../../src/components/ui/form/FieldDecimal.md).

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

