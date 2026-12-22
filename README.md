# Lite ERP 4

ERP modular con Next.js, React, TypeScript, Prisma ORM 7 y PostgreSQL.
Las aplicaciones se componen con modelos declarativos y vistas TSX editables.

El [catálogo de apariencias](docs/apariencia-litera.md) incluye Litera, Spacelab,
Versa, Darkly, Superhero, Flatly, Cyborg y Zephyr sobre DaisyUI/Tailwind, con componentes compartidos.
Se comparan y aplican desde
Ajustes → Apariencia; selección personal en este navegador. Demo en `/sample/litera`.

Inventario incorpora [reglas de mínimos/máximos y sugerencias de reabastecimiento](docs/ideas/reabastecimiento-inventario.md); activado en desarrollo Mac según continuidad.

Las [solicitudes de traspaso desde destino](docs/ideas/solicitudes-traspaso.md) están
activadas en desarrollo Mac según continuidad. Desde las sugerencias se puede preparar un borrador mediante Crear solicitud, descontando la cobertura de solicitudes abiertas y reutilizando borradores.

`Fields.Date` representa fechas sin hora con valores YYYY-MM-DD y SQL DATE;
`Fields.DateTime` conserva instantes. [Contrato y ejemplo](docs/campos-fecha.md).

Los modelos del servidor concentran negocio, métodos y cálculos; React presenta
resultados y gestiona interacción. Para imágenes y textos derivados de relaciones,
declarar `related` sin consultas manuales: [Campos relacionados](docs/campos-relacionados.md).
Para fórmulas virtuales, declarar compute y un método @depends; los Fields display
presentan el resultado del servidor. Lista, Card y Kanban también muestran esos
cálculos por página autorizada, sin duplicar fórmulas: [Campos calculados](docs/campos-calculados.md).

La presentación comparte una convención: displayName personalizado → name Text
público → ID. create:app/create:model incluyen el método displayName editable;
formularios, lookups y colecciones reutilizan el resultado del servidor.
[Contrato y overrides](docs/nombres-presentacion.md).

Para el nuevo flujo de módulos declarativos: `npm run create:module -- biblioteca`,
`npm run create:model -- biblioteca Libro`, personalizar la clase y
`npm run orm:sync -- biblioteca`. Manifest y registro del modelo se crean
automáticamente; lista y formulario se resuelven por convención. No requiere
`create:views`. [Guía y límites](docs/modulos-declarativos.md).

Las [capacidades efectivas](docs/capacidades-modelos.md) comparten permisos del
actor entre menús, formularios y colecciones: consulta, crear, eliminar, acciones
y movimientos. Incluye grupos heredados y ajustes desde Accesos; el servidor
revalida cada operación. Los [grupos por módulo](docs/ideas/access-manager.md)
se asignan desde Ajustes → Grupos, con un máximo de un grupo por usuario y módulo.
Entrada directa y consulta relacional están separadas. Los grupos y concesiones
iniciales se retiraron para declararlos desde cero; admin conserva acceso.
Las [restricciones de campos y acciones](docs/ideas/permisos-campos.md) se
administran desde Grupos; requieren su migración aditiva antes de usar esta fase.
La pestaña [Menús](docs/ideas/access-manager.md#menús-por-grupo-2026-11-21) permite
ocultar enlaces por grupo sin cambiar acceso por URL ni relaciones; requiere
`20261121233000_group_menu_visibility`. La raíz del módulo abre el primer menú
visible y autorizado; admin conserva bypass.

## Aprender desde cero

La documentación web comienza en [`/documentation`](http://localhost:3000/documentation),
con **Crear módulos** y dos ejemplos completos: Notas (un modelo) y Biblioteca
(libros/autores con Many2one). Incluye **Acciones de formulario tipadas**:
Archivar una nota con `@action`, generar referencias y conectar FormButton en TSX.
Su fuente única es [Crear módulos](docs/crear-modulos.md).

La tutoría de **Tickets** está pausada y el módulo se retiró el 2026-11-18.
Su [guía](docs/tutorial-tickets.md) conserva el recorrido histórico y se retomará
desde cero cuando el usuario lo indique. Sólo `core.user` permanece nativo:
Usuarios, Perfil, autenticación y auditoría usan los datos propios de `users`.
Contactos/core.partner fueron retirados y el usuario desinstaló el piloto
contactosextra. Directorio (`directory`) es una aplicación declarativa con Partner,
catálogos de etiquetas y actividades empresariales, formulario personalizado,
Tarjetas y Lista, y dirección completa al guardar;
avance, verificaciones y pendientes de comprobación en
[continuidad](docs/estado-proyecto.md). Ubicaciones mantiene País/Estado/Municipio/Localidad.
Empresas (`company`) administra matrices y sucursales, con código único, datos de
contacto propios, Tarjetas/Lista y grupos de consulta/edición/administración.
Su [guía y migración de identidad](src/modules/company/README.md) detallan las
reglas y el alcance actual. Company extiende Usuarios con sucursales permitidas
y aporta el selector de empresa activa del header. Las aplicaciones filtran
explícitamente mediante `d.company.id`, sin aislamiento automático.
[Contexto, migración y activación](docs/contexto-empresa.md).

Inventario (`inventory`) contiene Almacenes y Ubicaciones, con permisos y regla
por empresa activa también para superusuarios. Al crear un almacén genera su
ubicación interna de Existencias dentro de la misma transacción, incluso si el
almacén nace inactivo; ambos estados son independientes. Productos (`product`)
contiene Unidades de medida (símbolo opcional), Categorías jerárquicas (máximo
cuatro niveles) y Productos/Servicios con SKU único, imagen opcional, unidad
obligatoria y categoría opcional, compartidos entre empresas. Instalación y
comprobaciones funcionales confirmadas por el usuario en desarrollo Windows;
alcance y pendientes en [continuidad](docs/estado-proyecto.md). No asumir activación
en otras máquinas. Implementada la [búsqueda por componentes de la
identidad mostrada](docs/ideas/busqueda-identidad-modelos.md): Product consulta SKU,
nombre o código de barras desde Nombre → Contiene, búsqueda general y selector. El selector de
unidad ofrece activas y conserva las unidades inactivas previamente vinculadas.
Categoría de producto y categoría superior siguen esa política: nuevas
asignaciones sólo a activas, vínculos previos conservados y estados sin cascada.
Los nombres de categorías son únicos entre hermanos y entre raíces, incluyendo
inactivas e ignorando mayúsculas/espacios exteriores al guardar por el servicio.
Ficha y políticas de compra/venta añadidas en código el 2026-12-18, seguidas de empaques por producto, impuestos y claves SAT (activación en continuidad).
[Reglas y límites de Productos](src/modules/product/README.md).
Compras, fase 1 en código desde el 2026-12-18: orden de compra y precios por proveedor, sin
recepción todavía. [Reglas y límites de Compras](src/modules/purchase/README.md).

Ventas, fase 1 en código desde el 2026-12-21: cotización, pedido, precios y control de crédito, sin
entregas todavía. [Reglas y límites de Ventas](src/modules/sales/README.md).
Implementado el 2026-12-06 el primer flujo de inventario: operaciones con líneas
inline, programación, recepción de compra, entrega a cliente y traslado interno
entre ubicaciones/almacenes de la misma sucursal. La confirmación actualiza
existencias, movimientos inmutables y AVCO por producto/matriz en MXN dentro de
una transacción. Bloquea stock negativo, resuelve parciales según la política del
tipo y conserva trazabilidad. Borradores sin efecto; programados alimentan
por llegar/por salir y pronóstico, sin reservar mercancía.

Los formularios pueden declarar un dropdown [Accesos relacionados](docs/lineas-one2many.md#accesos-relacionados-2026-12-06)
con contadores autorizados y navegación a registros/listas filtradas. Operation
lo usa para Pendientes y Movimientos, sin desplegar esas colecciones en el cuerpo.

Auxiliar/Administrador operan y consultan costos; Consulta lee cantidades sin
costos. El AVCO compartido no concede acceso a cantidades ni operaciones de otras
sucursales. Cantidades/costo capturado con seis decimales, valoración interna con
doce y presentación monetaria exacta con dos. UdM sin conversiones y fracción
mínima validada en servidor. [Uso y alcance](src/modules/inventory/README.md),
[contrato operativo](docs/ideas/operaciones-inventario.md) y
[Decimal exacto](docs/campos-decimales.md).

Comprobado en PostgreSQL mediante un esquema desechable, además de compilación y
pruebas del framework. Migración aditiva de cinco tablas aplicada en desarrollo Mac; consultar
[activación local y verificaciones](docs/estado-proyecto.md) antes de usar la app.
Las aperturas iniciales están implementadas en código desde el 2026-12-07:
confirmación completa desde Borrador por Administrador, fecha de corte/motivo,
cantidad/costo explícitos y bloqueo de duplicados o cargas tras movimientos
ordinarios del producto en su matriz. Las dos migraciones se aplicaron con
aprobación el 2026-12-07 en desarrollo Mac; no asumir otras máquinas/producción.
[Configuración y uso](src/modules/inventory/README.md#aperturas-iniciales).

Conteos físicos implementados y sus dos migraciones aplicadas con aprobación
en desarrollo Mac el 2026-12-07. Iniciar conteo captura base/revisión física; Auxiliar
prepara y Administrador confirma sobrantes/faltantes al costo vigente. Un cambio
físico invalida el conteo; diferencias cero dejan historial sin movimiento.
[Uso y límites](src/modules/inventory/README.md#conteos-y-ajustes-físicos).

Envío/recepción entre sucursales implementados el 2026-12-09, con tránsito único,
parciales y remanentes por traslado; ambas migraciones constan aplicadas en el
historial de desarrollo Windows consultado el 2026-12-09. El usuario confirmó el
ejercicio de envío de 10 y recepciones de 8 + 2. No asumir activación en Mac u
otras bases. [Uso y límites](src/modules/inventory/README.md#traslados-entre-sucursales).
Pérdidas/recuperaciones y rechazo/retorno implementados el 2026-12-10: documentos
vinculados, confirmación según sucursal/grupo, recuperación al valor original y
retornos parciales con fecha propia. Sus dos migraciones constan aplicadas en
desarrollo Mac; no asumir otras bases. [Uso y activación](src/modules/inventory/README.md#resoluciones-de-tránsito).
Cuarentena implementada en código el 2026-12-11: ingreso desde stock o recepción,
cantidades bloqueadas separadas de disponible y liberación parcial por Administrador.
Sus dos migraciones se aplicaron con autorización en desarrollo Mac: 130 al día,
diff Prisma vacío; recorrido manual confirmado por el usuario el 2026-12-12,
sin asumir otras bases.
[Uso y límites](src/modules/inventory/README.md#cuarentena).
Devoluciones vinculadas de clientes/proveedores activadas con aprobación en
desarrollo Mac el 2026-12-12: 132 migraciones al día y diff vacío en esa comprobación.
[Uso y límites](src/modules/inventory/README.md#devoluciones-vinculadas).
Baja/recuperación desde cuarentena y correcciones sólo de valor implementadas en
código y activadas con aprobación para cerrar el alcance básico en desarrollo Mac:
134 migraciones al día, diff vacío, regresión completa aprobada y formularios
comprobados sin guardar operaciones de prueba reales. [Uso y límites](src/modules/inventory/README.md#bajas-definitivas-y-recuperación-de-cuarentena).
Deterioro/VNR y contabilidad permanecen diferidos en el
[diseño de costeo](docs/ideas/costeo-inventario.md).

La transición conserva contactos antiguos como archivo histórico y prepara una
migración que copia el perfil a users. Antes de ejecutar esta versión contra una
base existente, revisar su activación en [User autónomo](docs/user-autonomo.md)
y el estado local en [continuidad](docs/estado-proyecto.md).

Los dominios de relaciones pueden excluir el registro actual con
`d.neq("id", d.record.id)`, también en extensiones; sin ID al crear no excluyen
candidatos por esa condición. [Contrato y ejemplo](docs/dominios-modelos.md#identidad-del-registro-actual).

Las colecciones de consulta admiten `<ModelChildCollections openIn="modal" />`:
creación y edición independientes con el formulario del hijo, cierre protegido y
refresco de la lista. `eject:view -- módulo modelo modal` prepara un layout
independiente; conserva la presentación de página. [Contrato](docs/formularios-modal.md).

Para abrir creación/edición desde TSX, usar `ModelFormButton` con referencias de
`src/generated/orm/forms` (orm:sync o `orm:generate -- id --forms-only --write`).
`ModelFormTargets` compone destinos adicionales en servidor; el formulario actual
y sus hijos ya se preparan en ModelRoute. Ejemplo completo en
[/documentation#abrir-formularios-desde-un-boton-tsx](http://localhost:3000/documentation#abrir-formularios-desde-un-boton-tsx)
y [contrato](docs/formularios-modal.md#apertura-de-formularios-desde-tsx).

Los botones de negocio usan referencias tipadas: `action={ventaActions.confirmar}`.
`orm:sync` las genera; para actualizar sólo acciones sin consultar la BD, usar
`npm run orm:generate -- id --actions-only --write`.
[Contrato y migración de FormButton](docs/ideas/acciones-formulario.md#referencias-tipadas-y-generación-2026-11-22).

## Comandos del scaffold anterior, en orden

Para añadir otro modelo a una aplicación, el flujo es **modelo → negocio → vistas → sincronizar**:

```bash
npm run create:model -- flota Mantenimiento
# Personaliza campos/reglas y clientFields.
npm run create:views -- flota Mantenimiento --label Mantenimientos
npm run orm:sync -- flota
```

[Metodología, vistas opcionales y protecciones](docs/modelos-y-vistas.md).

Las vistas reutilizan metadatos del modelo y lookups autorizados por convención.
Para proponer campos faltantes en vistas existentes: `npm run update:views -- flota Modelo`;
revisa el diff y repite con `--write` para aplicar. [Contrato, ejemplos y límites](docs/contratos-vistas.md).

`Fields.Image({folder:"..."})` genera uploaders/acciones autorizadas con orm:sync
y miniaturas en las vistas nuevas. Las vistas existentes importan el helper de
`src/generated/orm/uploads` sin regenerarse. [Imágenes y configuración](docs/ideas/campos-imagen.md).

Para instalar o actualizar modelos en desarrollo, el flujo guiado reúne los pasos:

```bash
npm run orm:sync -- flota
```

Muestra el SQL y pide aprobación antes de aplicarlo; se detiene ante errores.
`--plan` revisa las fuentes sin escribir. Para restricciones de texto existentes
(unicidad, longitud o nulabilidad), usa `npm run orm:sync -- flota --force`: comprueba
datos y mantiene la aprobación del SQL. [Guía del comando](docs/sincronizar-aplicaciones.md).

Cada aplicación creada con `create:app` incluye un README con comandos concretos
para su identificador, separados por caso. Ese flujo corresponde a aplicaciones
con `orm.config.ts`; los nuevos módulos siguen create:module → create:model →
orm:sync y usan eject:view sólo para personalizar. Flota está retirada; su
[tutoría](docs/tutorial-flota.md) queda como referencia histórica.

Continuidad: [avance actual y siguiente paso](docs/estado-proyecto.md).
Implementado el 2026-11-14:
[acciones como métodos del modelo y FormHeader/FormButton](docs/ideas/acciones-formulario.md),
incluidas transiciones Kanban autorizadas. Las
[colecciones unificadas](docs/colecciones-modelos.md) comparten contrato, proveedores
y consulta entre Lista/Kanban/Tarjetas; cada TSX define la presentación. Registro
independiente de vistas, selector en URL y eject:view para form/list/card/kanban.

| Caso | Guía |
| --- | --- |
| Crear una aplicación y enlazar su persistencia | [Crear aplicaciones](docs/crear-aplicaciones.md) y [Flujo del framework](docs/flujo-framework.md). |
| Añadir campos a una aplicación instalada | [Sincronizar aplicaciones](docs/sincronizar-aplicaciones.md), con el ID de tu módulo. |
| Cambiar vistas, menús, dominios o adaptadores | Casos 4–7 del README de cada módulo. |
| Instalar, actualizar o retirar una aplicación | [Gestor de Módulos](docs/gestor-modulos.md): UI y `module:manage` en desarrollo, con plan previo. |

La [retirada de aplicaciones](docs/retirar-aplicaciones.md) conserva datos por
defecto y permite reactivación desde su archivo local verificado. La purga requiere
SQL aprobado y respaldo restaurado. Producción y aplicaciones manuales necesitan
su procedimiento específico.

`orm:generate`, `orm:install` y `orm:bind` revisan sin escribir cuando omites
`--write`; no aplican SQL. Para cambios físicos, primero se crea la migración con
`--create-only`, se revisa su `migration.sql` y después se aplica con `db:migrate`.
Los README detallan dónde intervienen `db:generate`, el enlace y el reinicio de dev.

Los modelos admiten reacciones de borrador, restricciones, presentación y cálculos
de lectura con registro explícito o decoradores. [Guía de reacciones](docs/reacciones-modelos.md).

Los módulos pueden extender modelos declarativos ajenos con `extendModel`: campos
en tabla compañera, colecciones, vista propia dentro del formulario base y reglas
sobre el modelo extendido. [Herencia y límites](docs/modulos-declarativos.md#7-extender-un-modelo-de-otro-módulo-herencia).

## Desarrollo

Desde la raíz, con las dependencias y la base local configuradas:

```bash
npm ci
npm run dev
```

La aplicación abre en [localhost:3000](http://localhost:3000). La configuración de
Prisma está en `prisma7.config.ts`; los scripts `db:*` la seleccionan explícitamente.
El inicio de dev no sustituye las migraciones ni la generación del acceso a datos.

## Comprobaciones

País, Estado, Municipio y Localidad permiten importar/exportar Excel/CSV desde Acciones de ListView, con plantilla,
revisión antes de confirmar y permisos por grupo/modelo. Requiere aplicar primero
las migraciones correspondientes: permisos, unicidad País+código de Estado y Estado+código de Municipio ya
aplicados con aprobación en desarrollo Windows; no asumirlo en otras máquinas.
Localidad requiere además `20261122000000_localidad_municipality_code_unique`;
su clave es Municipio+código y sus referencias alcanzan País en tres saltos.
Estado de aplicación actual en [continuidad](docs/estado-proyecto.md).
[Contrato, claves externas y límites](docs/importar-exportar-listas.md).
La función es compartida: los modelos nuevos pueden declarar `transfer` manualmente
en el manifest para escalares/DateTime, Many2one, Many2many con modo explícito y
One2many por filas que conserva las líneas omitidas. El generador no lo activa
automáticamente. [Configuración](docs/importar-exportar-listas.md#configurar-otro-modelo).

Carga inicial de estados de México: `npm run ubicaciones:import -- TU_LOGIN`
revisa el plan; añadir `--aplicar` permite confirmarlo desde una terminal.
[Uso, fuente y pruebas](docs/importar-estados.md). No requiere migración.

```bash
npm run test:orm
npm run test:orm:install
npm run test:scaffold
npm run test:applications
npm run test:list-selection
npm run test:list-transfer
npx tsc --noEmit
npm run lint
```

`npm run test:framework:integration` comprueba persistencia, evolución, dominios,
permisos, concurrencia y eliminación con cuentas y un esquema PostgreSQL temporales.

## Otras guías

- [Gestor de Módulos](docs/gestor-modulos.md): catálogo administrativo en `Ajustes → Módulos` (`/erp/ajustes/modulos`), planes e instalación/actualización/desinstalación en desarrollo.
- [Estado actual y continuidad entre agentes](docs/estado-proyecto.md). Leer junto con [AGENTS.md](AGENTS.md) al retomar el proyecto. El [historial por partes](docs/estado-proyecto-historial/README.md) conserva la evidencia anterior; consultarlo según la tarea.
- [Módulos declarativos](docs/modulos-declarativos.md) (prototipo: `defineModule`, opciones de Field y `eject:view`).
- [Aplicaciones y navegación](docs/desarrollo-aplicaciones.md).
- [Instalación de modelos y propiedad](docs/instalar-modelos.md).
- [Dominios de listas](docs/dominios-listas.md).
- [Nombres de presentación y Many2one declarativos](docs/nombres-presentacion.md).
- [Normalización, estado anterior y acciones de consulta](docs/ciclo-modelos.md).
- [Agrupación anidada de listas](docs/agrupacion-listas.md).
- [Auditoría de registros](docs/auditoria-modelos.md).
- [Historial de cambios y notas internas](docs/actividad-registros.md).
- [Vistas de colecciones](docs/vistas-colecciones.md).

Acciones con argumentos: [parámetros del modelo](docs/acciones-parametros.md), con `@action({ params: ... })`, validación de servidor y diálogo automático desde FormButton.

Folios automáticos: [secuencias del modelo](docs/folios-secuencias.md), con `Fields.Text({ sequence: ... })`, contador transaccional y presentación de sólo lectura.

Selección de registros compartidos: [Many2many declarativo](docs/relaciones-many2many.md), con FieldRelationTag, tabla intermedia y guardado autorizado en la transacción del dueño.

Líneas de documentos: [One2many declarativo](docs/lineas-one2many.md), con edición inline, lógica del hijo y guardado transaccional del padre. Demo local en `/sample#one2many-model`.
