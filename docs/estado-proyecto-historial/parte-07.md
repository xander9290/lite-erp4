# Historial del proyecto, parte 07

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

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
corresponden a las tareas previas. [Contrato](../../src/components/ui/form/FormView.md).

## Filtros Many2one corregidos (2026-11-15)

Diagnóstico confirmado: Modelo en Vehículos mostraba $labels pero Contiene buscaba
texto en modeloId. Fix autorizado e implementado en componentes compartidos:
ColumnFilter usa búsqueda autorizada/paginada y selección; igualdad/desigualdad
aplican el ID guardado, vacío/tiene valor conservan semántica previa. ModelCollection
conecta config.lookups a modelLookup; Lista/Card/Kanban consumen filterLookups.
Sin cambios en Flota, modelos, SQL, permisos, búsqueda general ni orden.
[Contrato](../vistas-colecciones.md#filtros-many2one-por-selección-2026-11-15).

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
[Contrato y demo](../colecciones-modelos.md#carga-respuestas-antiguas-y-recuperación-2026-11-15).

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
transaccional y reglas por registro. [Contrato](../capacidades-modelos.md).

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
de negocio/permisos no se modificaron. [Contrato](../colecciones-modelos.md).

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
Guía de uso: [Colecciones](../colecciones-modelos.md), demo /sample#collection-core.

Pendiente reafirmado después: gestionar desde Accesos las presentaciones disponibles
y los Fields/columnas visibles o de sólo lectura por grupo, sobre capacidades del
motor actual. Distinguirlo de lectura/escritura de datos: no enviar campos sin
lectura y no permitir que un override de UI conceda permisos. El usuario pidió
mantenerlo para diseñar después, sin implementación ni cambios de Flota ahora.
Detalle ampliado en [Permisos por campo](../ideas/permisos-campos.md). Esta anotación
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

- [Multivistas Lista/Kanban/Tarjetas](../ideas/multivistas-colecciones.md), coordinadas
  con [eject:view Kanban](../ideas/eject-kanban.md).
- [Menús por permisos efectivos](../ideas/menus-permisos-efectivos.md).
- [Permisos por campo y presentación por grupo](../ideas/permisos-campos.md).

La propuesta de otra API render/children se retiró: renderCard ya permite
personalizar tarjetas. Oportunidades detectadas: proyectar capacidades efectivas
para abrir formularios sin escritura en consulta y evitar que un lookup denegado
oculte toda la lista; aceptación y límites en los pendientes de este documento.
Los detalles y comprobaciones por alcance se conservan debajo y en
[la tutoría](../tutorial-flota.md#continuación-vigente-2026-11-14).

## Dirección y funcionalidades

- Para módulos declarativos: create:module → create:model → personalizar la clase
  → orm:sync; lista/formulario por convención y eject:view para personalizar TSX.
  Fue el flujo de la tutoría de Flota, ahora retirada: [Módulos declarativos](../modulos-declarativos.md).
  El scaffold anterior conserva clientFields/create:views como alternativa;
  no mezclar ambos recorridos. [Modelo y vistas](../modelos-y-vistas.md).
- Framework ERP en TypeScript, Next.js, React, Prisma 7 y PostgreSQL.
  Modelos/Fields declarativos, contratos Zod, vistas TSX editables y herramientas
  para crear aplicaciones, generar contratos, instalar esquemas y enlazar Prisma.
  Procedimiento y límites en [Flujo del framework](../flujo-framework.md).
- Aplicaciones con manifest, dependencias y menús de navegación; servicios con
  autorización, validación, transacciones, concurrencia y hooks de negocio.
  Contactos y Usuarios son aplicaciones activas; las versiones anteriores de Citas
  y Flota se retiraron el 2026-11-13. Flota se recreó como módulo declarativo
  para la tutoría y volvió a retirarse el 2026-11-17. Mantienen alcances distintos;
  no asumir que todos usan el mismo adaptador o política de acceso.
- ListView con selección y eliminación por lote desde «Acciones»; dominios fijos
  de servidor combinados con filtros visibles. Los dominios filtran consultas y
  no sustituyen reglas de acceso. Ver [Dominios](../dominios-listas.md).
- Auditoría de creador/fechas separada de los valores editables del formulario.
  Ver [Auditoría](../auditoria-modelos.md).
- Historial de creación/cambios y notas internas por defecto en createModelService.
  Tracking explícito por Field y exclusión de sensibles; captura transaccional,
  lectura paginada autorizada y borrador independiente de RHF. Scaffold integrado;
  la aplicación Flota de esa etapa fue retirada. Contrato en [Actividad](../actividad-registros.md).
- Agrupación anidada opcional de ListView, hasta tres niveles escalares autorizados,
  carga al expandir, conteos SQL, paginación y selección por rama. URL con prefijo;
  conserva dominios/filtros/permisos. Scaffold nuevo habilita Boolean, Selection y
  Many2one directos. Las aplicaciones
  existentes requieren configurar columnas y regenerar su adaptador, sin migración.
  Los grupos Many2one conservan ID y resuelven su etiqueta por proveedor autorizado.
  Contrato en [Agrupación](../agrupacion-listas.md).
- Empaquetar como dependencia npm es una meta futura, conservando Next.js y Prisma.
  Primero madurar contratos y aplicaciones. Ver [Idea y alcance](../ideas/aplicaciones-modulares.md).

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
Contrato en [Módulos](../modulos-declarativos.md#kanban-mediante-acciones-publicadas).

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
Contrato en [Colecciones](../vistas-colecciones.md#selection-como-badge).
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
la lectura metadata/loader en [Módulos declarativos](../modulos-declarativos.md#título-de-la-pestaña).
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
Detalle en [la tutoría](../tutorial-flota.md#continuación-vigente-2026-11-14).

### Acciones del modelo y de formulario: implementadas (2026-11-14)

Base implementada en `codex/flota` y versionada en `fdd4d5b`; ampliaciones de esta
sesión aún sin commit:

- `@action` en la clase del modelo;
- `service.action` (Serializable, permisos, regla, grupos y revisión; mismo
  `persist`; historial «Acción: <label>»);
- Server Action fija `modelAction` con nombre validado;
- `FormHeader` y `FormButton` coordinados por FormView y conectados en ModelForm;
- demo `/sample#form-actions`.

Contrato en [Acciones de formulario](../ideas/acciones-formulario.md#contrato-implementado-2026-11-14).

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
Ventas aún no existen. [Acuerdo, límites y aceptación](../ideas/acciones-formulario.md).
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
matrícula/modelo. Detalle y siguiente ejercicio en [la tutoría](../tutorial-flota.md).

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
git diff --check de la documentación. Detalle en [la tutoría](../tutorial-flota.md).

**Punto de pausa histórico, ya superado:** entonces faltaba crear Vehicle. Ya se
creó y personalizó en la continuación descrita arriba; no volver a generarlo.

**Cambio de máquina (nota histórica de aquella pausa):** había cambios sin commit en docs, src/modules/flota,
índice, prisma/models, propiedad y migraciones. Commit/push/pull requieren
autorización; no se ejecutaron durante este cierre. Para retomar, obtener esa
rama con sus cambios, preparar dependencias/configuración privada, generar cliente
y comprobar destino de BD/migraciones antes de aplicar SQL. No asumir que el código
compartido transporta datos, secretos, backups locales o procesos dev. Guía de
continuidad y nombres de migraciones en [la tutoría](../tutorial-flota.md#continuidad-en-la-otra-máquina).

### Pendiente: desinstalación en producción (2026-11-13)

Registrado por petición del usuario. Diseñar el despliegue y mantenimiento
coordinados, las modalidades conservar/purgar, el gate de SQL destructivo,
respaldo/restauración y recuperación ante fallos. Alcance y criterios en
[el pendiente](../ideas/desinstalacion-aplicaciones.md#pendiente-solicitado-desinstalación-en-producción).
El gestor sigue bloqueado en producción. Este incremento sólo modifica
documentación; sin cambios de ejecución, BD, procesos ni despliegues.
Verificación documental: `git diff --check` en los tres documentos afectados.

### Retirada de Citas odontológicas y Flota (2026-11-13)

Autorizada por el usuario; Demo y Contactos/Usuarios se conservan. Código, esquema,
propiedad/catálogo, fuente legacy de lista, pruebas y documentación retirados;
procedimiento y alcance en [Retirar aplicaciones](../retirar-aplicaciones.md#retirada-de-citas-odontológicas-y-flota-2026-11-13).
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
[Gestor de Módulos](../gestor-modulos.md).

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
los traces de las nuevas rutas. [Contrato y límites](../gestor-modulos.md).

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
[Desinstalación](../ideas/desinstalacion-aplicaciones.md), inicialmente sin implementación.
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
  ejercicios. Guía técnica: [Módulos declarativos](../modulos-declarativos.md).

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
[el primer paso actualizado](../tutorial-flota.md).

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
Detalle y límites en [el plan](../ideas/modulos-declarativos.md).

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
Contrato: [FormView](../../src/components/ui/form/FormView.md#eliminación-opcional).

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
[Recorrido](../tutorial-flota.md).

Las verificaciones que siguen incluyen etapas históricas de la aplicación anterior,
retirada para reiniciar la tutoría; no confundirlas con los archivos nuevos.

