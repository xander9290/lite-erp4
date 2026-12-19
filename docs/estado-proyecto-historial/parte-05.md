# Historial del proyecto, parte 05

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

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
[el plan](../formularios-modal.md#apertura-de-formularios-desde-tsx).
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
[Acciones de formulario](../ideas/acciones-formulario.md#referencias-tipadas-y-generación-2026-11-22).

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
[el contrato actual](../formularios-modal.md#vista-modal-independiente-y-eject).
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
[Formularios en modal](../formularios-modal.md#vista-modal-independiente-y-eject).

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
[Apertura de formularios desde TSX](../formularios-modal.md#apertura-de-formularios-desde-tsx).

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
[Formularios en modal](../formularios-modal.md).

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
[Dominios](../dominios-modelos.md#identidad-del-registro-actual).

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
ejemplo en [Importar/exportar listas](../importar-exportar-listas.md).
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
[Grupos por módulo](../ideas/access-manager.md#menús-por-grupo-2026-11-21).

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
Contrato completo y límites en [Campos y acciones](../ideas/permisos-campos.md).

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
Ver [permisos por campo](../ideas/permisos-campos.md).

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
Contrato en [Notebook](../../src/components/ui/form/Notebook.md).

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
reglas ni aislamiento; contrato en [Grupos por módulo](../ideas/access-manager.md).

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
oportunidades y aceptación en [el pendiente](../ideas/access-manager.md), enlazado
con [permisos por campo](../ideas/permisos-campos.md). Esta prioridad sustituye los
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
Contrato en [FieldMany2One](../../src/components/ui/form/FieldMany2One.md).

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
  botones ni vistas adicionales. [Contrato y ejemplo](../importar-exportar-listas.md).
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
  [transferencias](../importar-exportar-listas.md#municipio-referencia-con-clave-compuesta-fase-3).
- orm:sync: un diff que sólo agrega índices únicos (simples o `uniqueTogether`) ya no
  se bloquea en el aviso de Prisma; se prepara desde `migrate diff --script` tras
  comprobar duplicados por grupo y se aprueba con «aplicar». Usado por el usuario
  para `20261120223001_sync_ubicaciones`. [Guía](../sincronizar-aplicaciones.md).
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
en registros del ERP. Contrato en [importar/exportar](../importar-exportar-listas.md).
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
Contrato y límites en [importar/exportar](../importar-exportar-listas.md).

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
[el contrato](../importar-exportar-listas.md).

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
   Contrato en [inserciones](../inserciones-vistas.md).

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
[Many2many](../relaciones-many2many.md#many2many-en-colecciones-etiquetas). Siguiente del usuario:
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
[Many2many](../relaciones-many2many.md#crear-desde-el-selector-create-true). Siguiente del usuario:
`create: true` en `PartnerExtra.tagIds` (no requiere orm:sync: no cambia el esquema).

## Opción `drawer` del cajón de aplicaciones (2026-11-20)

Pedido por el usuario: contactosextra apareció en el cajón al añadir su catálogo
`PartnerTags`, porque todo módulo con modelos propios se registra como aplicación.
`defineModule({ drawer: false })` (y `drawer` en `ApplicationManifest`) oculta sólo la tarjeta:
la página del cajón usa `applications.drawerFor(user)`; navegación, rutas, enlaces desde otras
aplicaciones y permisos siguen con `forUser`. Por defecto `true`, sin cambios en módulos
existentes. Verificado: `test:applications` 14 y `test:modules` 60 (pruebas nuevas), `tsc` y
ESLint (sólo el aviso previo de `erp/page.tsx`). Sin navegador. Contrato en
[módulos declarativos](../modulos-declarativos.md#1-declarar-el-módulo). Siguiente del usuario:
`drawer: false` en contactosextra (y decidir si también en Ubicaciones), enlace «Etiquetas» en
Configuración de Contactos, y renombrar/unificar carpetas antes de `orm:sync`.

## Many2many en extensiones: implementado (2026-11-20)

Autorizado por el usuario con las tres decisiones del [diseño](../ideas/many2many-extensiones.md):
vínculos colgados de la fila compañera, `core.user` fuera de la primera versión y grupo del
módulo en el formulario automático. Contrato en [Many2many](../relaciones-many2many.md#many2many-en-extensiones).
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
- Contrato y alcance actual: [Many2many](../relaciones-many2many.md). No se modifican
  modelos, migraciones ni datos con esta anotación.
- **Diseño propuesto (2026-11-20):** [many2many-extensiones](../ideas/many2many-extensiones.md): vínculos colgados de la fila compañera del módulo extensor (generador y propiedad existentes), escritura anidada en su upsert, `core.user` fuera de la primera versión. Pendiente de decisiones del usuario y de autorización.

## Stack: tres columnas adaptables (2026-11-20)

- Stack distribuye Fields en una columna por debajo de 24rem de ancho propio,
  dos desde 24rem y tres desde 42rem. Conserva dirección block, separación,
  anclas de inserción y contexto del formulario. Contrato en [Stack](../../src/components/ui/form/Stack.md)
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

