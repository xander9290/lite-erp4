# Historial del proyecto, parte 04

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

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
contra la base real ni en navegador. Contrato en [Entorno de modelos](../entorno-modelos.md).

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
Guía actualizada en [Sincronizar aplicaciones](../sincronizar-aplicaciones.md#cambiar-restricciones-con---force).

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
[Páginas por grupo](../ideas/permisos-campos.md#implementado-2026-11-26), guía en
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

Plan y aceptación en [Páginas por grupo](../ideas/permisos-campos.md#siguiente-pendiente-ocultar-páginas-por-grupo-2026-11-25).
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
[Pantallas nombradas](../pantallas-modelos.md). Sustituye al pendiente 1 de la sección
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

Plan y criterios en [Pantallas nombradas por modelo](../ideas/pantallas-modelos.md).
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
[FormMediaLayout](../../src/components/ui/form/FormMediaLayout.md).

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
[colecciones de modelos](../colecciones-modelos.md).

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
   [contrato](../ideas/acciones-formulario.md#pendiente-acciones-de-modelo-por-selección-en-listas-2026-11-23).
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
6. Los cinco [conceptos de Django](../ideas/conceptos-django.md) son sugerencias:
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
por la retirada. Contrato/activación en [User autónomo](../user-autonomo.md).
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
[Conceptos de Django](../ideas/conceptos-django.md).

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
[Acciones por selección](../ideas/acciones-formulario.md#pendiente-acciones-de-modelo-por-selección-en-listas-2026-11-23).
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
Contrato en [Formularios en modal](../formularios-modal.md#apertura-de-formularios-desde-tsx).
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
en [AGENTS.md](../../AGENTS.md), sección Maduración continua del framework. No cambia
los pendientes ni inicia una refactorización o implementación. Actualización sólo
documental; verificada con git diff --check, sin pruebas de código ni acceso a BD.

## Revisión de pendientes vigentes (2026-11-23)

Revisión documental contrastada con Git y código, sin nuevas pruebas ni acceso
a BD. Las migraciones y la recuperación del merge ya están resueltas.

1. Verificación visual pendiente del modal real de Contactos: crear/editar
   subcontacto, relación al principal, cierre protegido y refresco sin perder
   borradores. La demo ficticia tiene evidencia previa; no acredita esta prueba.
2. Apertura explícita y tipada desde TSX: implementada el 2026-11-23, ver cierre
   superior. Contrato y ejemplos en [Formularios en modal](../formularios-modal.md#apertura-de-formularios-desde-tsx).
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
[Formularios en modal](../formularios-modal.md#vista-modal-independiente-y-eject).

**Pendientes al retomar:**

1. Comprobar visualmente el modal real de Contactos con sesión iniciada: creación/
   edición, inversa al principal, cierre protegido y refresco de la colección.
   La demo ficticia ya se comprobó; no equivale a esta revisión de la aplicación.
2. Siguiente implementación acordada: apertura explícita y tipada desde TSX,
   `ModelFormButton` como nombre provisional. Modelo/vista, ID opcional y defaults
   sólo al crear; reutilizar el modal y preservar borradores, autorización y revisión.
   [Plan y aceptación](../formularios-modal.md#apertura-de-formularios-desde-tsx).
   Continúa como propuesta; no hay API implementada ni registro windowActions.
3. Mejora posterior sin bloquear aplicaciones: tipar los campos compuestos de
   extensiones para sustituir Record<string, unknown> en sus vistas completas.
   Motivo y aceptación al final del cierre del eject.

La guía y los cambios de aplicaciones siguen al ritmo del usuario. Los pendientes
generales de entornos y distribución de módulos conservan sus documentos y no
cambian de prioridad con este guardado. Próxima sesión: contrastar Git y estos
archivos, revisar la comprobación visual pendiente y continuar con la tarea que
indique el usuario; no repetir eject sobre el archivo ya generado.

