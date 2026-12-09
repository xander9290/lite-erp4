# Empresa activa de la sesión

Implementado en fuentes el 2026-11-28. Company extiende `core.user` con
`companyIds` (Many2many, máximo 100), almacenado en su propia tabla compañera.
La asignación se edita desde Usuarios, con su guardado, permisos administrativos,
revisión y transacción habituales. El dominio del campo y su revalidación en
servidor rechazan matrices: sólo se asignan sucursales (`parentId != null`).
No se asignan usuarios automáticamente ni se conceden permisos de aplicaciones.

## Selección y sesión

Company aporta el selector del header y el proveedor de contexto mediante
loaders del manifest (`header` y `companyContext`). El framework compone los
headers de los módulos registrados y admite un único proveedor de empresa;
sin proveedor devuelve contexto vacío. No importa modelos de Company en core.

El proveedor consulta únicamente las sucursales asignadas al usuario y activas.
Una sola se selecciona automáticamente, varias requieren selección explícita,
ninguna deja el contexto vacío. La matriz puede estar inactiva: el estado activo
de una sucursal sigue siendo independiente. Admin también necesita asignaciones.
La sesión expone `session.user.company: { id, name, parentId } | null` y
`session.user.companyChoices` para el selector. La lista se obtiene al construir
la respuesta de sesión; no se guarda en la cookie JWT. Los nombres proceden de BD.

La acción de cambio acepta sólo el ID, exige sesión activa y ausencia de
mantenimiento y revalida la asignación antes de actualizar el JWT. Su callback
revalida también las peticiones directas de actualización de sesión; nombres,
listas y campos de usuario enviados por el cliente no conceden acceso.
Cada lectura de sesión vuelve a resolver asignaciones, estados y nombres.
Una selección revocada desaparece; si queda una sola sucursal válida se elige
esa automáticamente. La selección pertenece a la sesión del navegador, compartida
por sus pestañas; no se guarda como preferencia global del usuario.

Cambiar desde el selector pasa por FormNavigationProvider. Cancelar no escribe;
un fallo conserva el borrador. Tras éxito se invalida el layout ERP y se recarga
la página para retirar formularios, búsquedas y cachés del contexto anterior.
Otras pestañas no reciben una recarga automática.

## Dominios y métodos

Cada aplicación decide qué consultas limita por sucursal:

```ts
domain: d => d.eq("companyId", d.company.id)
```

Disponible en dominios de colecciones/pantallas (Lista, Tarjetas y Kanban),
acciones de listas, relaciones Many2one/Many2many, consultas `context.env` y
callbacks de reglas de registro (desde 2026-11-29).
`d.company.id` es una referencia serializable, admite eq/neq y se resuelve
en servidor, desde la empresa revalidada dentro de la transacción. No se admite
un contexto de empresa enviado en el borrador o la identidad del lookup.
Sin empresa, usar esa referencia produce «Selecciona una empresa», incluso bajo
OR/NOT o con otra dependencia de borrador vacía; nunca se elimina el filtro.
Sin referencia a empresa, las consultas conservan su comportamiento anterior.

Los métodos de modelo reciben `context.company` en guardado, constraints,
acciones, reacciones, cálculos de colección y beforeRemove; puede ser null.
Los servicios declarativos lo resuelven en su transacción. Proveedores manuales
de createModelService deben aportar el resolver `company` si necesitan la misma
revalidación; el actor de operaciones web procede siempre de requireUser.

El selector no crea aislamiento automático. Los dominios de vistas no impiden
abrir un ID directamente ni autorizan escrituras. Cuando un modelo operativo lo
necesite, debe declarar sus dominios, reglas de registro y comprobaciones de
pertenencia en servidor.

## Regla por empresa activa: Warehouse (2026-11-29)

Inventario declara una regla global sobre warehouse y location:

```ts
rules: [{
  id: "warehouse-company",
  label: "Almacenes de la empresa activa",
  models: ["warehouse", "location"],
  bypassAdmin: false,
  domain: d => d.eq("companyId", d.company.id),
}],
```

Los callbacks de rules admiten el constructor de dominios junto a actor/tx; las
firmas anteriores que devuelven arrays se conservan. La referencia simbólica se
resuelve con actorCompany dentro de la transacción autorizada, revalidando
asignación, sucursal y estado. El actor sólo aporta la selección candidata; no se
acepta una empresa desde values ni se confía en los demás datos de su snapshot.
Sin empresa resuelta se exige selección, también dentro de OR/NOT. No se admiten
referencias a borradores o al registro actual en rules. Las reglas sin referencia
a empresa no consultan el proveedor de Company por esta ampliación.

La regla global se combina con AND fuera de las alternativas por grupo. El
servicio aplica el alcance a listas, búsquedas, lectura por ID, actividad,
creación, edición, acciones y borrado; valida el resultado final del guardado y
revierte la transacción si sale del alcance. Un ID fuera de alcance no se publica.
El dominio de companyId exige además sucursal e igualdad con la empresa activa,
para rechazar la pertenencia incompatible antes de persistir. El campo sigue
obligatorio y de selección manual; no se añade un default dinámico.

Por elección del usuario, Warehouse y Location restringen también a superusuarios mediante
`bypassAdmin: false`. Es opt-in, sólo para reglas globales sin groups: el bypass
habitual de otras reglas/modelos y los permisos de cada grupo no cambian. Los
estados de activación de reglas conservan su administración explícita existente;
no desactivar esta regla si se quiere mantener el alcance acordado.
No hay aislamiento automático por declarar un campo companyId.

Este cambio no requiere SQL ni nuevas asignaciones. La prueba
`npm run test:inventory-company:integration` crea dos sucursales, usuarios y
almacenes en un esquema aleatorio propio; prueba IDs, lista sin dominio de
pantalla, lookup/actividad, CRUD, rollback de lote mixto, cambios de contexto,
falta de selección, revocación/inactivación y superusuario. El esquema se elimina
al terminar, sin alterar datos ni migraciones del ERP. La revisión en navegador
autenticado conserva su pendiente independiente.

### Ubicación por defecto del almacén

Warehouse.afterSave crea mediante context.env.InventoryLocation.create una
ubicación interna `Existencias · <código>`, asociada al ID persistido y a la misma
empresa, sólo cuando operation=create. También se crea si el almacén nace
inactivo, por decisión del usuario. Por ello Location.warehouseId filtra por
empresa activa sin imponer active:true al almacén; admite configurar sus
ubicaciones estando inactivo. La constraint de pertenencia, los dominios de
empresa y las reglas siguen revalidándose en servidor.

La ubicación nace active:true conforme al hook actual: su estado es independiente
y no hay cascada al activar/desactivar el almacén. Editar Warehouse no duplica
la ubicación ni actualiza automáticamente su nombre. Permisos, constraints y
actividad del hijo se ejecutan en la misma transacción; un fallo revierte también
el alta del almacén. La integración temporal comprueba altas activas e inactivas,
edición sin duplicados, configuración del hijo en un almacén inactivo y rollback
cuando el actor no puede crear Location. No requiere SQL nuevo.

## Activación y comprobaciones

`20261128180000_company_user_assignments` añade dos tablas, índices y FK.
No modifica asignaciones ni filas de users/company_company. Debe revisarse y
aprobarse antes de aplicarla en desarrollo. Esta versión consulta esas tablas
al resolver sesión: **aplicar la migración antes de usar el servidor actualizado**.
Preparar fuentes/Prisma Client no acredita que la BD ya esté lista.

`npm run test:company-session:integration` crea un esquema PostgreSQL aleatorio,
comprueba guardado nativo, dominio de asignación, selección, revocación,
Restrict y rollback, y elimina sólo ese esquema. No aplica migraciones ni
modifica registros del ERP. Las pruebas unitarias cubren contexto vacío,
asignaciones múltiples, matrices/inactivos y dominios sin selección.
Evidencia local y limitaciones vigentes en [continuidad](estado-proyecto.md).

## Referencia a matriz (2026-12-06)

Los dominios admiten `d.company.parentId`, resuelto a partir de la sucursal activa
revalidada dentro de la transacción; no se confía en parentId proporcionado por
el cliente/actor. No amplía permisos ni selecciona una matriz como empresa activa.
Inventory lo usa sólo para AVCO compartido; cantidades y operaciones siguen
limitadas por d.company.id. Sin matriz válida, la resolución falla cerrada.
