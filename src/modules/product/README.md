# Productos

Catálogo compartido entre empresas: Uom, Category y Product. Sin companyId ni
aislamiento por empresa. Reglas de negocio en los modelos; presentación por las
vistas declarativas. Avance y activación por máquina en
[estado del proyecto](../../../docs/estado-proyecto.md).

## Ficha y políticas comerciales (2026-12-18)

Confirmado por el usuario en desarrollo Mac el 2026-12-18 («listo, funciona», general).
Migración `20261218180000_product_profile_policies`. Activación en continuidad.

- **canPurchase / canSell** (Se puede comprar / vender, default sí): políticas para
  Compras y Ventas, que deberán aplicarlas al elegir productos. Inventario no las
  evalúa: registra hechos físicos y no rechaza mercancía. Descontinuar = quitar
  «Se puede comprar» y vender lo restante, sin inactivar.
- **barcode**: opcional, único global incluidos inactivos, hasta 64 caracteres. Se
  retiran espacios; conserva ceros y mayúsculas/minúsculas. No valida dígito GTIN.
  Forma parte de identitySearchFields, junto con SKU y nombre.
- **brand / manufacturerReference**: texto libre, sin catálogo de marcas.
- **description / purchaseNotes / saleNotes**: textos internos; ningún documento los copia aún.
- **Inactivar** (guarda en Inventory, catálogo compartido): se rechaza con existencias
  físicas, llegadas o salidas previstas, operaciones Programadas/En conteo, traslados
  Programados/En tránsito, retornos programados o solicitudes sin cerrar en cualquier
  sucursal. El mensaje no revela cuál. Los borradores no bloquean. Inactivar una UdM
  aplica la misma regla a todos sus productos. Antes el stock quedaba inoperable.
- Formularios propios de Producto, UdM y Categoría en densidad compacta. Pestañas de
  Producto (Descripción, Compra, Venta) ocultables por grupo.

- **Vista de tarjetas** (2026-12-19, pedida por el usuario): vista inicial de Productos; la
  lista sigue en el selector. Muestra imagen o icono por tipo, SKU, nombre, categoría, código
  de barras, UdM y si se compra o vende; distingue servicios e inactivos. `ProductCard.tsx`
  sólo presenta campos ya publicados. Sin precio ni existencias: pertenecen a otros módulos.

Pendiente: accesos a existencias/movimientos desde el producto (las extensiones no
admiten One2many) y proveedores.

## Empaques (2026-12-18)

Confirmado por el usuario en desarrollo Mac el 2026-12-18 («listo, funciona», general).
Migración `20261218190000_product_packaging`.

- Product.packagingIds: hasta 20 líneas inline de Packaging (pestaña Empaques), con
  nombre, cantidad exacta de seis decimales en la UdM del producto, código de barras
  y activo. No es conversión entre UdM: sólo equivale a una cantidad de la UdM base.
- Existencias, movimientos y AVCO permanecen en la UdM base; Inventario no usa empaques.
- Cantidad positiva y múltiplo exacto de quantityStep. Cambiar quantityStep se rechaza si
  algún empaque dejaría de ser múltiplo.
- Nombre único por producto, sin distinguir mayúsculas. Código único en común con los
  códigos de producto, incluidos inactivos; un escaneo identifica una sola cosa.
- Sólo productos físicos. Cambiar la UdM exige quitar los empaques anteriores; pueden
  capturarse nuevos en el mismo guardado. Eliminar el producto exige quitarlos antes.
- Administrador CRUD, Auxiliar sin eliminar (puede desactivar), Consulta sólo lectura.
- **Contrato para Compras/Ventas:** copiar en la línea nombre y cantidad del empaque, y
  calcular base = empaques × cantidad de forma exacta. Editar el catálogo no debe
  reinterpretar documentos. La búsqueda de productos por código de empaque se
  implementará con ese consumidor; hoy el buscador sólo usa el código del producto.

## Impuestos y claves SAT (2026-12-18)

Confirmado por el usuario en desarrollo Mac el 2026-12-18 («listo, funciona», general).
Migración `20261218200000_product_taxes`. El usuario pidió un modelo aparte y etiquetas en Product.

- Tax define nombre único (sin distinguir mayúsculas, incluidos inactivos), impuesto
  (IVA/IEPS/ISR/otro), naturaleza (traslado/retención), uso (compra/venta/ambos), factor
  (tasa/cuota/exento), valor de seis decimales, acreditable y activo. Sólo define: no
  calcula importes ni asientos. La tasa es porcentaje: 16 significa 16 %.
- Tasa 0 % y Exento son distintos. ISR sólo como retención; retenciones y cuotas > 0.
- Product.purchaseTaxIds/saleTaxIds: Many2many de hasta seis, limitadas por uso y con
  candidatos activos; máximo un IVA trasladado por lado. Son opcionales: vacío significa
  sin definir, no exento. Un impuesto inactivado se conserva en quien ya lo usa.
- Impuesto, naturaleza y uso quedan fijos mientras esté asignado; tampoco se elimina.
  El valor sí puede cambiar, por lo que los documentos deben copiarlo.
- Sólo Administrador define impuestos; Auxiliar los asigna y Consulta los ve. Catálogo
  compartido entre empresas. No se crean impuestos automáticamente.
- satCode en Product (8 dígitos) y Uom (hasta 3 alfanuméricos), opcionales. Se valida el
  formato, no la existencia en los catálogos oficiales.
- **Contrato para Compras/Ventas:** proponer los impuestos del producto y copiar en la
  línea nombre, impuesto, naturaleza, factor, valor y acreditable. El no acreditable
  integra el costo de compra. Orden y base de cálculo (IEPS dentro de la base del IVA),
  redondeo y proveedor/régimen se acordarán con ese módulo.

## Tipo de producto e inventario

Implementado en Inventory el 2026-12-06: sólo type goods genera movimientos y
existencias; service queda fuera del inventario. Se bloquean cambios de
Product.type con movimientos confirmados en cualquier matriz o planes Programados.
La integración pertenece a Inventario, conservando Product independiente de sus
tablas. No define reglas comerciales de servicios. Detalle en el
[diseño de costeo](../../../docs/ideas/costeo-inventario.md#tipo-de-producto-acordado).

## Unidades de medida

Uom declara quantityStep desde el 2026-12-03: Decimal(24,6), obligatorio,
default "1", mínimo "0.000001" y tracking. Es el incremento de cantidad permitido:
1 para enteros, 0.001 para milésimas o 0.25 para cuartos. No redondea cantidades.
Modelo, validación y plan de fuentes comprobados; sincronización confirmada por
el usuario en desarrollo Mac (20261204020424_sync_product), con esquema/ledger,
referencias y Prisma Client presentes, TypeScript y plan posterior vacío aprobados.
Sin consulta independiente del historial de BD. El usuario confirma guardado y
reapertura de Kilogramo con 0.001000, rechazo de cero y reversión del borrador:
recorrido básico confirmado, sin verificación independiente adicional del agente.
La migración asigna 1 también a las UdM existentes;
configurar las fraccionarias después. La validación de múltiplos exactos en
documentos de Inventory está implementada desde el 2026-12-06.

Implementado por extensiones de Inventory el 2026-12-06: Product.uomId no puede
cambiar con movimientos confirmados en cualquier matriz o planes Programados.
Antes de usarlo puede cambiar según permisos. El catálogo es compartido; no
reinterpretar cantidades históricas ni introducir conversiones implícitas.
quantityStep admite cualquier valor válido antes de uso; con historial o planes
Programados de cualquier producto/matriz, sólo
refinamientos donde el paso anterior sea múltiplo exacto del nuevo. Ejemplos:
1→0.1 y 0.25→0.05 sí; 0.001→0.01 y 0.25→0.1 no. Comparación/divisibilidad
exactas, conservando escala seis y mínimo 0.000001. Detalle en el
[diseño de costeo](../../../docs/ideas/costeo-inventario.md).

## Categorías

Jerarquía de cuatro niveles contando la raíz; el nombre de presentación muestra
la ruta completa. La constraint impide ciclos y mover ramas por debajo del máximo.

Desde 2026-12-01, nuevas asignaciones a Category.parentId y Product.categoryId
requieren categoría activa/disponible. Los selectores usan candidateDomain;
las constraints de servidor rechazan peticiones manipuladas. Las relaciones
previas con una categoría posteriormente inactiva permiten editar y pueden
quitarse. Estados independientes sin cascada: un hijo activo de padre inactivo
sigue siendo utilizable. [Contrato de candidatos](../../../docs/dominios-modelos.md#filtro-exclusivo-de-candidatos-many2one).

### Unicidad de nombres por padre

Política aceptada e implementada el 2026-12-01:

- Nombre único entre hijos del mismo padre y entre todas las categorías raíz.
  Un mismo nombre bajo padres distintos es válido. Las inactivas también reservan
  su nombre; reactivar no genera un conflicto nuevo.
- Comparación sin distinguir mayúsculas, según PostgreSQL. Fields.Text elimina
  espacios exteriores antes de validar/guardar y conserva la escritura del nombre.
  No se colapsan espacios interiores ni se eliminan acentos. `%`, `_` y `\`
  se comparan como caracteres literales, no como patrones.
- Category.validarNombreUnico consulta existencia con parentId exacto (null para
  raíces), nombre insensible a mayúsculas e ID propio excluido. Valida altas,
  renombrados y cambios de padre, incluido mover un hijo a raíz. El error se
  asocia a name sin publicar IDs, nombres ni rutas de otros registros.
- La consulta de integridad incluye categorías inactivas/no legibles para el actor;
  permisos y reglas de lectura/escritura del servicio siguen vigentes. No se usa
  env para esta existencia global, porque ocultaría colisiones por reglas.

La lectura y escritura se ejecutan en la misma transacción Serializable del
servicio. En dos guardados simultáneos del mismo nombre/ámbito, PostgreSQL puede
abortar uno para conservar un resultado serializable; el servicio informa el
fallo y pide recargar, sin reintentar automáticamente esta alta. La integración
fuerza ambas lecturas antes de escribir y comprueba una sola fila confirmada.
[Referencia de PostgreSQL](https://www.postgresql.org/docs/current/transaction-iso.html#XACT-SERIALIZABLE).

No hay índice único SQL nuevo: uniqueTogether actual exige campos obligatorios,
no modela comparación insensible a mayúsculas ni el ámbito raíz opcional. La
garantía corresponde a escrituras por los servicios del modelo; SQL/Prisma directos
pueden omitir las constraints. Nuevas cargas, acciones y hooks deben usar esos
servicios, normalmente mediante context.env. No se renombraron/eliminaron datos
existentes ni se auditó la base real para resolver posibles duplicados antiguos.
Si existen, deberán corregirse explícitamente al editar, sin limpieza automática.

## Comprobaciones

`npm run test:product-search:integration` genera un esquema PostgreSQL aleatorio
desechable y lo elimina al terminar; no modifica filas ni historial del ERP.
Prueba con usuario no admin: búsqueda por SKU/nombre, Uom y categorías inactivas,
ediciones históricas, ciclos/profundidad, unicidad por ámbito, altas/renombrados/
movimientos rechazados sin cambiar revisión, caracteres literales, duplicados
ocultos por reglas y escrituras simultáneas en raíces y hermanos.

Última ejecución aprobada: 2026-12-01 en Mac; TypeScript, ESLint y plan de fuentes
sin SQL aprobados. Confirmaciones funcionales del usuario y límites de las
comprobaciones anteriores se conservan en la continuidad. No asumir activación
en otra máquina por estas pruebas aisladas.

## Protección al operar inventario (2026-12-06)

Inventory extiende Product/Uom sólo con hooks, sin tabla compañera ni dependencia
inversa de Product. Con movimientos o planes Programados bloquea cambiar tipo/
UdM del producto; quantityStep sólo admite refinamientos exactos cuando hay uso.
Borradores anteriores a un cambio de unidad deben volver a seleccionar producto:
una línea con copia UdM desactualizada se rechaza. Sin conversiones automáticas.
Reglas y verificación en [Inventory](../inventory/README.md).
