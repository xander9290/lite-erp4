# Historial del proyecto, parte 06

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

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
- Fuente, uso y operación en [Importar estados](../importar-estados.md). Consultados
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

Guía general: [Catálogos de dirección](../catalogos-direccion.md). La próxima sesión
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

**Inserciones de vistas extendidas implementadas el 2026-11-19** ([contrato](../inserciones-vistas.md)).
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

**Implementado el 2026-11-19** con autorización del usuario y sus tres decisiones (fallback en producción, gana el dependiente en replace, sólo formularios). Contrato [inserciones-vistas](../inserciones-vistas.md), diseño [ideas/inserciones-vistas](../ideas/inserciones-vistas.md). Anclas en FieldVisibility (todo Field* de primer nivel), FormGroup/Stack con `id`, Notebook/NotebookPage con `id` y `group:general` en ModelFields; registro durante el render y re-registro en efecto de layout (StrictMode); manifest `insertions.form` exclusivo con `views.form`; `config.extensions` publica `depends`/`insertions`. Verificado: test:form-model 22 (incluye insertions.test.tsx: orden, replace por dependencia/conflicto, inside sobre reemplazado, publicador, ausentes/duplicados, render SSR con RHF y Notebook), test:modules 53, test:extensions:integration y test:core:integration (proyecto/esquema temporales, con build Next; fixture extension-check actualizado por `depends`), tsc y eslint (sólo los 2 avisos previos); navegador en `/sample#insertions` (orden, error en página insertada revela su pestaña con contador, envío con valores insertados, escenario de conflicto con avisos y fallback). Contactos real comprobado por el usuario tras migrar contactosextra (el agente no lo abrió: requiere sesión).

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

Siguiente pendiente urgente: diseñar y presentar [One2many anidados](../ideas/one2many-anidados.md),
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
`domain: d => ...`. [Contrato vigente](../dominios-modelos.md). Motor existente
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

**Pendiente de aquel cierre, ya implementado el 2026-11-19:** [dominios de relaciones y colecciones](../ideas/dominios-relaciones-colecciones.md).
Domain en Many2one/Many2many con dependencias del borrador, AND/OR/NOT mixtos y
reutilización del motor para fuentes de Lista/Card/Kanban. One2many exige distinguir
relaciones seleccionables de filtros visuales que no deben borrar líneas ocultas.
Declaración junto al modelo/fuente, validación y consultas en servidor, conservando
permisos y paginación. Caso inicial: Estado filtrado por País. El contrato y
autorización posteriores sustituyen la propuesta de esta pausa; ver sección actual.

**Guía actual:** [Catálogos de dirección](../catalogos-direccion.md). Tickets sigue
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
del usuario en ContactForm se conserva. Detalle en [core/Ajustes](../ideas/core-ajustes.md#vistas-personalizadas-de-usuarios-2026-11-18).

**Fase 5 iniciada por el usuario.** Contactos ya usa core.partner con ModelRoute,
ModelForm/Collection y permisos efectivos; protección cruzada de revisión con
Usuarios/Perfil implementada. El usuario eligió añadir campos propios mediante
extendModel: dirección básica elegida y street ya declarado en contactosextra.
Sigue número exterior tras confirmar las pruebas de Calle. Detalle y evidencia
actual en [fase 5](../ideas/core-ajustes.md#fase-5-en-curso-contactos-declarativo-2026-11-18).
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
- **Fase 0 hecha:** inventario y plan en [Partner/User nativos y Ajustes](../ideas/core-ajustes.md).
  Decidido por el usuario: Ajustes con Usuarios, Accesos y Módulos; Contactos después como
  app propia que extiende `core.partner`; contacto creado automáticamente al crear usuario;
  Perfil en el avatar. Enfoque A aprobado (adaptador nativo, sin DDL sobre users/partners).
  Decisiones provisionales implementadas: lectura de Partner para cuentas activas,
  User sólo admin y contacto automático en altas. Revisarlas con el caso de Contactos.
- **Fase 1 de core implementada** (rama `codex/core`, commit `dae4f6e`): módulo nativo `core`
  con `core.partner` sobre `partners`, grupo implícito «Usuario interno» con lectura,
  Many2one y `extendModel` hacia Partner desde cualquier módulo sin `depends`. Sin DDL en
  el ERP. Detalle y verificación en [core-ajustes](../ideas/core-ajustes.md#fase-1-implementada-2026-11-18-rama-codexcore).
- **Fase 2 implementada** (commit `dae4f6e`): `core.user` sobre `users` con contacto delegado
  (`inherits`), contraseña `writeOnly` hasheada, revocación de sesión, `beforeRemove` y
  Many2one a User. [Detalle](../ideas/core-ajustes.md#fase-2-implementada-2026-11-18-rama-codexcore).
- **Fase 3 implementada** (commit `dae4f6e`): app Ajustes con Usuarios (`core.user` vía
  `ModelRoute`), Accesos y Módulos; rutas antiguas redirigen; «Usuario interno» implícito.
  [Detalle](../ideas/core-ajustes.md#fase-3-implementada-2026-11-18-rama-codexcore).
- **Fase 4 implementada** (commit `dae4f6e`): `createBy` «Creado por» con etiqueta, filtro y
  agrupación por creador mediante `creatorLookup`. [Detalle](../ideas/core-ajustes.md#fase-4-implementada-2026-11-18-rama-codexcore).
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
  Contrato en [Auditoría](../auditoria-modelos.md#colecciones-de-módulos-declarativos-audit-true-2026-11-18).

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
semántica de nombres actuales en [Actividad](../actividad-registros.md).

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
en Ticket o sus vistas. Contrato actualizado en [Folios](../folios-secuencias.md).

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
Guía vigente: [Tickets desde cero](../tutorial-tickets.md).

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
manuales, uploads, arrays, virtuales ni sequence en parámetros. [Contrato](../acciones-parametros.md).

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

[Contrato, migración y límites](../folios-secuencias.md). Sin asignación diferida al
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
sobre el arreglo; ver [alcance, ejemplos y límites](../relaciones-many2many.md).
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
  por grupo; alcance y criterios en [el diseño pendiente](../ideas/permisos-campos.md).
- **Compute persistido:** store:true, recomputación y evolución de datos;
  alcance y criterios en [el diseño pendiente](../ideas/compute-persistido.md).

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
  [Módulos declarativos §7](../modulos-declarativos.md#7-extender-un-modelo-de-otro-módulo-herencia).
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
  [Tickets de servicio interno](../ideas/tickets-servicio.md).

## Pendiente urgente: distribuir módulos entre proyectos (2026-11-17)

Prioridad elevada por el usuario. Llevar un módulo a otro proyecto mediante ZIP de
fuentes, con exportar/importar y validaciones (compatibilidad, dependencias, choque
de ID, limpieza, seed opcional, extracción segura). La prueba manual del concepto
(copiar carpeta, desinstalar con eliminar datos, pegar e instalar) se razonó con el
gestor actual, sin ejecutarla. Sólo documentación; diseñar y presentar antes de
implementar. [Estrategia](../ideas/modulos-distribuibles.md).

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
  de autorización. [Estrategia y plan](../ideas/entornos-bases.md).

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
[tutorial-tickets.md](../tutorial-tickets.md) y el punto de continuación al inicio de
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
  [Diseño y criterios](../ideas/herencia-modelos.md).

## Flota: intervalo recomendado con @onchange (2026-11-17)

Ejercicio completado por el usuario: Modelo.intervaloServicioKm (migración
20261117154411_sync_flota, sólo ADD COLUMN con default 10000), FieldNumber en
ModeloForm y @onchange proponerIntervalo en Vehicle con tx de sólo lectura.
Validado por el usuario en el navegador (proponer, cambiar, ajuste manual
conservado, existente sin cambios, rechazo de 0). Agente: revisión de fuentes y
SQL, tsc y carga de reactionRules; `prisma migrate status` al día. Sin commit.
Detalle en [tutorial](../tutorial-flota.md). Se conserva la consulta explícita con tx; las rutas en reads quedan como
[sugerencia condicionada](../ideas/rutas-reads.md), no como pendiente activo.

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
conecta). Crear ese archivo privado por máquina según [estrategia de entornos vigente](../ideas/entornos-bases.md).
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
[Alcance futuro pendiente](../ideas/access-manager.md).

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
[Guía y alcance](../lineas-one2many.md). Demo local sin persistencia en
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
colisiones por diseñar. [Alcance y criterios](../ideas/modulos-distribuibles.md).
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
[Estrategia vigente; la guía anterior fue retirada](../ideas/entornos-bases.md).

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
[Alcance y criterios](../ideas/compute-persistido.md). Documentación comprobada con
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
[Contrato](../campos-calculados.md#lista-card-y-kanban-2026-11-15).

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
[pendiente](../ideas/exportar-excel.md).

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

