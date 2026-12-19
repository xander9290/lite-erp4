# Historial del proyecto, parte 03

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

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
[Contrato de Inventario](../../src/modules/inventory/README.md).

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
Decimal de este documento y [contrato](../campos-decimales.md). Uom conserva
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
[Diseño y pendientes](../ideas/costeo-inventario.md).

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
y límites en [Productos](../../src/modules/product/README.md).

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
[dominios](../dominios-modelos.md#filtro-exclusivo-de-candidatos-many2one).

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
[búsqueda de identidad](../ideas/busqueda-identidad-modelos.md), el filtro de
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
  en [nombres](../nombres-presentacion.md) y [dominios](../dominios-modelos.md).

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
[plan de búsqueda de identidad](../ideas/busqueda-identidad-modelos.md), empezando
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
[plan de búsqueda por componentes de displayName](../ideas/busqueda-identidad-modelos.md).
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
[AGENTS.md](../../AGENTS.md#continuidad-entre-agentes-y-máquinas). Mantener tutoría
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
  Contrato en [Contexto de empresa](../contexto-empresa.md#regla-por-empresa-activa-warehouse-2026-11-29).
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
  [Instalar modelos](../instalar-modelos.md#retirada-revisada-de-un-campo-escalar-2026-11-29).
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
Contrato y límites en [Contexto de empresa](../contexto-empresa.md).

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
  [README de Company](../../src/modules/company/README.md).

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

