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
acciones de listas, relaciones Many2one/Many2many y consultas `context.env`.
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
pertenencia en servidor. Esta tarea no crea modelos de inventarios o ventas.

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
