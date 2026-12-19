# Historial del proyecto, parte 08

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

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
  No se eliminaron archivos remotos. [Procedimiento específico](../retirar-aplicaciones.md).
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
  permanece limitado a formularios. Contrato en [Campos relacionados](../campos-relacionados.md).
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
  Guía en [Campos calculados](../campos-calculados.md).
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
  navegador ni se crean columnas. Contrato en [Campos relacionados](../campos-relacionados.md).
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
  Contratos en [Colecciones](../vistas-colecciones.md) y [Agrupación](../agrupacion-listas.md).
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
  solo. Contrato y límites en [Nombres de presentación](../nombres-presentacion.md).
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
  aceptación están en [Limpieza de imágenes](../ideas/limpieza-imagenes.md).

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
  Contrato/configuración/límites en [Campos de imagen](../ideas/campos-imagen.md).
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
  [FieldText](../../src/components/ui/form/FieldText.md). No se infieren widgets por
  nombre de campo ni se cambian modelos/scaffold: Text generado sigue usando
  la variante por defecto. Verificados TypeScript, ESLint de archivos afectados,
  pruebas phone (2), test:auth (9) y diff --check. Sin build ni revisión de navegador.

- 2026-11-11: política de contraseñas nuevas unificada en
  `src/schemas/password.schema.ts`: mínimo 4 y máximo 8 caracteres, libres de
  requisitos de símbolos/mayúsculas y sin transformar su contenido. Usuarios
  (alta/cambio) y Perfil reutilizan el esquema en cliente/servidor; contraseña
  vacía al editar conserva el hash. Login/contraseña actual aceptan credenciales
  anteriores bajo el límite existente de 72 bytes para no bloquear cuentas.
  Actualizados mensajes UI, fixtures y [Autenticación](../authentication.md).
  Verificados test:auth (9), test:contacts (8), TypeScript y ESLint de archivos
  afectados. Cubiertos límites 3/4/8/9, valores sin símbolos/mayúsculas, confirmación,
  conservación al editar y compatibilidad de login anterior. No se modificaron
  credenciales reales ni se ejecutaron seed, migraciones, integración BD o navegador.

- 2026-11-11: FieldText añade `widget="phone"` para teléfonos mexicanos. Usa
  type/inputMode tel y formatea al perder foco: diez dígitos, con prefijo 52/+52
  opcional y separadores habituales, se convierten a `+52 33 2165 9874`.
  Actualiza RHF/onChange antes de onBlur; conserva texto incompleto/inválido para
  validación y respeta readOnly. Helper puro reutilizable y contrato en
  [FieldText](../../src/components/ui/form/FieldText.md). Demo RHF/Zod obligatoria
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
  global. Guía en [Sincronizar aplicaciones](../sincronizar-aplicaciones.md), README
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
  Guía y ejemplos en [Ciclo de modelos](../ciclo-modelos.md).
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
  simplificación en [Nombres de presentación](../nombres-presentacion.md).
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
  etiquetas autorizadas. Alcance y aceptación en [Agrupación](../agrupacion-listas.md#pendiente-agrupación-por-rutas-de-relaciones).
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
  [el contrato](../ideas/permisos-campos.md); no añadirlos por anticipación.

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
  [el pendiente específico](../ideas/simplificar-relaciones-y-vistas.md).
  No tratar los puntos 1–7 de esa propuesta como pendientes sin implementación.
  Las ampliaciones deben partir de los límites del contrato vigente y un caso
  real. El tipado compuesto de extensiones conserva su pendiente específico arriba.

- **Retirada segura de archivos remotos:** falta inventario de assets y referencias
  de todos los consumidores. Motivo: no se puede deducir propiedad/ausencia de uso
  de una URL al quitarla de un formulario. Alcance y aceptación en
  [Limpieza de imágenes](../ideas/limpieza-imagenes.md); sin borrado automático hoy.
- Evaluar si declarar nuevas listas con dominio requiere demasiados cambios entre
  servicio, acción, variante, página y menú. Motivo: el ejercicio muestra pasos
  repetitivos. Criterio de aceptación: reducir código o pasos conservando TSX
  editable, autorización de servidor, tipado, manejo de errores y personalizaciones.
  Es una oportunidad por estudiar; no hay una API nueva decidida ni implementada.
- Implementar agrupación por rutas Many2one/uno a uno autorizadas en servidor,
  incluidos varios saltos. Motivo: agrupar por creador u otras entidades mostrando
  etiquetas legibles sin mezclar identidades con nombres iguales. Criterios y
  exclusión inicial de One2many/Many2many en [el pendiente de agrupación](../agrupacion-listas.md#pendiente-agrupación-por-rutas-de-relaciones).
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
