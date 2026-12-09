# Empresas y sucursales

Company administra empresas propias, sucursales, su asignación a Usuarios y la
empresa activa de la sesión. No implementa aislamiento automático de registros.
Guarda sus datos de contacto directamente y depende sólo de Ubicaciones. No crea
ni sincroniza contactos en Directorio.

La extensión de core.user permite asignar sucursales desde Usuarios. Con una
sucursal activa se selecciona automáticamente; con varias se elige desde el
header. Cada aplicación usa `domain: d => d.eq("companyId", d.company.id)` cuando
necesita filtrar por el contexto. Sin selección, ese dominio exige elegir empresa.
Requiere la migración aditiva `20261128180000_company_user_assignments` antes de
usar esta versión. [Contrato y activación](../../../docs/contexto-empresa.md).

## Identidad y jerarquía

- Código obligatorio y único global, máximo cinco caracteres. Nombre obligatorio,
  repetible, máximo 120. Ambos se recortan y convierten a mayúsculas al guardar.
- Una matriz tiene parentId vacío. Una sucursal apunta a una matriz sin padre.
  La constraint impide autorreferencias y convertir una matriz con sucursales en
  sucursal. El dominio de selección se revalida también en servidor.
- Empresas y Sucursales son pantallas filtradas del mismo modelo. Las sucursales
  se crean desde la pestaña Sucursales de la matriz, que propone parentId. El botón
  Nuevo se omite en las vistas de Sucursales; su ruta de alta muestra instrucciones.
  Son decisiones de navegación: la pantalla no cambia los permisos ni el modelo.
- Activo se administra por registro. Desactivar una matriz no modifica sus
  sucursales; los inactivos siguen consultables y filtrables. No se bloquea una
  relación existente por ese estado.
- Eliminar una matriz con sucursales conserva Restrict. La colección de hijos
  sigue siendo de consulta, con formularios independientes y paginación.

## Acceso y presentación

Integración de inventario acordada el 2026-12-03, aún sin implementar: una sucursal
con movimientos de inventario confirmados no podrá cambiar ni quitar parentId,
incluso con saldo cero. Antes de operar podrá cambiar según permisos/jerarquía.
Preservar costo/historial por matriz; la integración deberá pertenecer a Inventario
sin añadir una dependencia inversa de Company. Alcance en el
[diseño de costeo](../../../docs/ideas/costeo-inventario.md).

Grupos declarados: Administrador (crud), Auxiliar (cru) y Consulta (r), sólo sobre
company.company. Se asignan desde Ajustes → Grupos; declarar los perfiles no asigna
usuarios ni modifica sus overrides. Admin conserva bypass. No se concede entrada
directa a Ubicaciones: las referencias usan el acceso relacional del framework.

Ambas pantallas ofrecen Tarjetas y Lista. Nombre y código participan en búsqueda;
Activo está disponible como filtro y las tarjetas identifican los inactivos.
Notebook companyInfo publica generalInfo y branches para ocultación por grupo.
Las sucursales no habilitan su propia pestaña de sucursales.

El formulario usa densidad compacta y widgets existentes email/phone. El correo
se valida en servidor. Si el país seleccionado tiene código MX, CP exige cinco
dígitos y RFC una estructura de 12/13 caracteres con fecha posible. Estos valores
siguen opcionales; otros países no reciben reglas mexicanas. Es una comprobación
de formato, sin consulta fiscal. El widget phone conserva su formato mexicano
habitual y los números extranjeros que no reconoce.

## Migración de identidad (2026-11-27)

Preparada: `prisma/migrations/20261128032519_company_identity/migration.sql`.
Retira sólo company_company_name_key y company_company_code_name_key; conserva
company_company_code_key, tablas, columnas y datos. Incluye transacción, lock y
guardas de código. Esquema y ledger se actualizaron mediante el instalador,
sin editar hashes a mano. La base conserva las restricciones anteriores hasta
aplicar esta migración, por lo que todavía rechaza nombres duplicados.

Revisar el SQL y el historial pendiente antes de aprobar su aplicación manual
en desarrollo (`npm run db:deploy`). El retiro de índices compuestos continúa
fuera del SQL automático de orm:sync. No ejecutar deploy sólo para omitir una
advertencia: ver el [contrato de sincronización](../../../docs/sincronizar-aplicaciones.md).
No asumir su aplicación en otra máquina ni producción.

## Comprobación

El usuario confirmó el cierre funcional del alcance acordado el 2026-11-28 en
Windows: sesión/selector, asignaciones y revocación, protección de borradores,
perfiles y consumo del contexto en dominios. Las 108 migraciones locales se
comprobaron al día. No extrapolar esa confirmación a otras máquinas o producción.

`npm run test:modules` incluye los casos de Company: normalización, validación por
país, fechas imposibles, jerarquía, publicación de consultas y concesiones por grupo.
Las pruebas del instalador comprueban la preparación de ambos retiros de índice
y la conservación de propiedad/ledger en un proyecto temporal sin base de datos.
La evidencia de ejecución y las limitaciones están en
[continuidad](../../../docs/estado-proyecto.md).

## Matriz con actividad de inventario (2026-12-06)

Inventory aporta una extensión sólo de métodos que impide cambiar/quitar matriz
a una sucursal con movimientos confirmados o planes Programados, incluso con
saldo cero. Company sigue sin depender de Inventory; la extensión mantiene el
hook base mediante super. El AVCO se comparte por matriz, conservando el alcance
por sucursal de cantidades/operaciones. [Contrato](../inventory/README.md).
