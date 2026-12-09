# Inventario

Primer flujo ordinario implementado el 2026-12-06: compras proveedor→interna,
entregas interna→cliente y traslados entre internas de la misma sucursal, incluso
entre almacenes. AVCO compartido por producto y matriz en MXN. Activación por
máquina y pruebas en [continuidad](../../../docs/estado-proyecto.md); contrato
completo en [operaciones](../../../docs/ideas/operaciones-inventario.md).

## Traslados entre sucursales

Implementados el 2026-12-09. La consulta posterior del historial de desarrollo
Windows confirma ambas migraciones aplicadas. El usuario completó y confirmó
el ejercicio de envío de 10 piezas y recepciones de 8 + 2, conservando AVCO;
evidencia manual y límites en [continuidad](../../../docs/estado-proyecto.md).

1. En origen, abrir **Entre sucursales** y crear el traslado. Elegir un tipo local
   de clase Traslado, una ubicación interna de su almacén y un almacén receptor
   activo de otra sucursal de la misma matriz. Seleccionar productos/UdM, cantidades
   previstas y fechas de envío/llegada; guardar y Programar. Sin movimientos ni
   reservas; se publica previsión al receptor y salida prevista de origen.
2. Capturar **A enviar** y ejecutar Enviar. Parcial: Preguntar usa la decisión del
   diálogo, Siempre crea un pendiente y Nunca exige cancelar demanda no enviada.
   El pendiente tiene otro folio; la mercancía enviada nunca se cancela por esa
   decisión. Se genera un documento INV confirmado y tránsito físico de origen.
3. En la sucursal receptora, abrir el mismo traslado y **Recibir producto**.
   Indicar producto, cantidad efectiva, ubicación interna del almacén receptor
   y tipo de traslado local activo de ese almacén. Cada recepción crea un documento
   INV confirmado; pueden recibirse fracciones y completarse después. El servidor
   impide consumir remanentes de otros traslados o recibir antes del envío.
4. **Documentos de esta sucursal** muestra únicamente envíos/recepciones propios.
   Sus movimientos guardan ambas ubicaciones reales; el documento receptor muestra
   la contraparte mediante un nombre guardado, sin abrir su catálogo externo.

El tránsito se crea mediante env con los permisos vigentes al primer envío:
uno por emisora incluso si está inactivo. Si existe inactivo hay que reactivarlo;
no se duplica. Origen/destino, tipos, almacenes y productos se revalidan al ejecutar.
Envío/recepción conservan cantidad, valor y AVCO de matriz, usando el promedio vigente
de doce decimales como trazabilidad. Cambios físicos invalidan conteos afectados.
Las acciones corren en Serializable, sin reintento automático, con rollback completo.

Por llegar y pendiente en tránsito son cálculos guardados del servidor, por
producto/traslado y almacén receptor; no son otro saldo físico. Antes de recibir
no existe ubicación receptora confirmada, por lo que esa previsión **no se suma
a Stock.incoming por ubicación**. La lista de traslados y sus líneas son la consulta
de esas previsiones. Máximo 50 productos únicos por traslado; la recepción actual
captura un producto por acción. Selectores de ruta limitados a 200 opciones,
con error explícito al exceder. No hay recepción masiva en este incremento.

Pendiente de pulido registrado por el usuario: recibir varias líneas del traslado
en una sola confirmación, con un documento por llegada y parciales conservados.
Todavía sin implementar; [alcance y criterios](../../../docs/ideas/operaciones-inventario.md#pendiente-recepción-de-varias-líneas-por-documento-2026-12-09).

Auxiliar/Administrador ejecutan su etapa con sólo su sucursal asignada. Consulta
lee la proyección sin costos; los costos del documento/movimiento local mantienen
sus permisos. Borradores y demandas canceladas no se publican en destino. Las reglas
generales de catálogos/saldos permanecen por sucursal incluso para superusuarios.
Las claves de enrutamiento usan validación/guardas de borrado en servidor, sin
convertirse en relaciones de catálogo abiertas entre sucursales. Las aplicaciones
físicas sí tienen FK al coordinador/línea y documentos inmutables.

Pérdidas/recuperaciones, rechazo/retorno y los demás casos operativos conservan su
pendiente; este flujo no los implementa implícitamente.

## Configuración

1. Asignar sucursales al usuario y grupos de Company, Product e Inventory según
   su trabajo. Dependencias y grupos no asignan acceso automáticamente. Seleccionar
   sucursal activa en el header, también como superadministrador.
2. Crear UdM con fracción mínima, producto físico y su unidad. No hay conversiones.
3. Crear almacén: genera Existencias en la misma transacción incluso si nace
   inactivo; los estados son independientes. Internas requieren almacén y misma
   sucursal. Crear además ubicaciones externas Proveedor/Cliente para operar.
4. Crear tipos de operación con código único por almacén, clase, política de
   pendientes y ubicaciones predeterminadas opcionales. Activar referencias
   necesarias antes de programar/confirmar.

Tipo de operación (`operationtype`): name requerido, code de hasta 12 caracteres
normalizado a mayúsculas, único con warehouseId; empresa/almacén requeridos,
active independiente. Políticas Preguntar/Siempre/Nunca. Los predeterminados
permiten recepción desde proveedor/cliente a interna del almacén, entrega desde
interna del almacén a cliente/proveedor y traslado interno dentro de sucursal.
Las orientaciones de devolución son configuración futura: la ejecución ordinaria
las rechaza hasta incorporar referencias y costo de devoluciones.
La clase Apertura agrega saldos iniciales sin origen; su destino predeterminado
debe ser interno y pertenecer al almacén. La política de pendientes no se utiliza
en esta clase. Requiere activar las migraciones indicadas abajo.
Con documentos existentes no se puede cambiar empresa/almacén del tipo. Cambiar
clase/política no reescribe las copias de documentos ya creados.

## Operar

Crear una Operación y elegir tipo; servidor completa empresa, almacén, clase,
política y predeterminados. Folio automático INV-000001, global y sin reinicio.
Capturar ubicaciones, fecha prevista y líneas inline (máximo 50). Al elegir
producto se obtiene su UdM mediante reacción de servidor. Día del documento es
opcional y no altera la fecha real de ejecución.

Guardar Borrador no mueve ni reserva mercancía. Programar exige referencias
activas, fecha y cantidades previstas positivas, múltiplos de la fracción mínima.
Aporta por llegar/por salir y pronóstico, aunque el físico actual sea insuficiente.
En Programado se captura cantidad a ejecutar entre cero y prevista; recepción
requiere costo unitario MXN explícito, no negativo, y motivo si es cero. Modificar
plan, producto o ubicaciones exige Volver a Borrador (limpia cantidad preparada).
Reprogramar sólo cambia fecha prevista; los atrasados no se cancelan solos.

Confirmar exige alguna cantidad positiva y stock físico suficiente en origen;
no usa stock futuro ni el de otra ubicación. Según política, una parcial ofrece
crear pendiente/cancelar remanente, lo crea siempre, o exige confirmar la
cancelación del resto. El pendiente nace Programado, enlazado al original y con
fecha/política heredadas. Sólo afecta el documento de inventario, sin cancelar
pedidos comerciales. Cancelar es posible antes de ejecutar. Documento confirmado
o cancelado conserva sus datos operativos inmutables.

En operaciones guardadas, «Accesos relacionados» en la cabecera reemplaza las
listas de Pendientes y Movimientos. Cada opción muestra su contador: uno abre
formulario, varios una lista filtrada, cero queda deshabilitado. Permisos y empresa
se revalidan en servidor; navegar protege cambios sin guardar. Las líneas de
productos se siguen editando inline. [Uso del componente](../../../docs/lineas-one2many.md#accesos-relacionados-2026-12-06).

## Existencias y costo

- Existencias (`stock`): producto/ubicación, físico, por llegar, por salir y
  pronóstico = físico + entradas − salidas. Sin reservas. Pronóstico agrega todos
  los Programados; consulta hasta fecha pendiente.
- Movimientos (`movement`): una fila por línea positiva ejecutada, con origen,
  destino, cantidad, operación, costo aplicado y fecha real. No se editan/borran.
  En aperturas el origen es vacío: no representa una compra ni una salida de otra
  ubicación. Las operaciones ordinarias siguen exigiendo origen.
- AVCO (`valuation`): un saldo por producto/matriz. Recepciones suman cantidad/
  valor y recalculan promedio; entregas salen al promedio vigente; traslados
  internos conservan total/promedio. Al agotar matriz se consume todo el valor
  restante. Captura a seis decimales, valor/promedio internos a doce y moneda
  mostrada a dos; cálculos exactos BigInt, mitades alejándose de cero.

Confirmación, saldos, costo y backorder son atómicos en Serializable. Consumos de
líneas repetidas se agregan antes de validar disponibilidad; se bloquean filas
en orden estable. Conflictos requieren recargar/revisar antes de reintentar.
No se permiten escrituras directas a saldos o movimientos ni con superusuario.

## Aperturas iniciales

Código y activación en desarrollo Mac el 2026-12-07, con aprobación del usuario.
No asumir activación en otras máquinas/producción.
Se reutiliza Operaciones, con una clase propia Apertura y el mismo folio INV-.

1. Crear un tipo de operación de clase Apertura en el almacén de la sucursal
   activa. Dejar origen vacío y seleccionar una ubicación interna como destino.
2. Crear la operación, indicar Fecha de corte (día documental), motivo de apertura
   y líneas con cantidad inicial y costo unitario MXN explícitos. Cada producto
   aparece una sola vez; cantidad positiva y múltiplo exacto de su fracción UdM.
   Un costo cero requiere además su motivo de costo cero. Se admiten hasta 50 líneas.
3. Auxiliar o Administrador preparan el Borrador. Sólo Administrador puede ejecutar
   Confirmar apertura; la autorización se revalida en servidor. Consulta conserva
   lectura de cantidades sin costos ni motivos de costo gratuito.
4. Se ejecutan todas las cantidades iniciales juntas. No se captura ejecución
   manual, no hay parciales/backorders ni estado Programado, y el Borrador no aporta
   pronóstico. La confirmación crea movimientos, actualiza físico/pronóstico y
   suma cantidad/valor al AVCO en una transacción Serializable.

Una sola apertura confirmada por producto/ubicación. Antes del primer movimiento
ordinario del producto en su matriz se pueden confirmar aperturas en varias
ubicaciones y sucursales, siempre actuando desde la propia sucursal. Después de
ese primer movimiento, incluso si se agotó el stock, se rechazan nuevas aperturas
del producto en toda la matriz. Una operación normal Programada no cierra por sí
sola esa frontera; la cierra su ejecución confirmada. Cada matriz es independiente.

El control usa el mismo bloqueo de valoración que compras/entregas/traslados;
el índice SQL parcial refuerza la unicidad por producto/ubicación. Las consultas
de integridad entre sucursales no publican sus datos. Un rechazo tardío revierte
movimientos, saldos, ejecución y valoración; el borrador permanece disponible.

Fecha de corte es referencia del saldo cargado: no cambia la fecha real del
servidor, no recalcula ni reordena historial. Cancelar es posible en Borrador;
una apertura confirmada no se edita, elimina ni vuelve a Borrador. Sus correcciones
requerirán los ajustes trazables del alcance posterior; no están habilitadas aquí.

## Conteos y ajustes físicos

Código y dos migraciones activados con aprobación en desarrollo Mac el
2026-12-07; no asumir otras máquinas/producción. Se reutiliza Operaciones y folio INV-, con clase Conteo físico.

1. Configurar una ubicación de tipo Ajuste en la sucursal, y un tipo de operación
   Conteo físico: origen interno del almacén como ubicación a contar y destino
   de tipo Ajuste de la misma sucursal como contraparte. No crea stock físico en
   la contraparte ni concede acceso a otra sucursal. No se crean catálogos solos.
2. Crear el Borrador y agregar los productos físicos a contar (únicos, hasta 50).
   Cada documento cuenta una ubicación; los productos omitidos quedan intactos.
   Borrador no cambia existencias. No se capturan cantidades contadas todavía.
3. Pulsar Iniciar conteo: captura por producto la existencia actual y su revisión
   física, con fecha/hora del servidor; pasa a En conteo. Si no existe saldo, crea
   una fila interna de saldo cero para capturar su revisión, sin movimiento ni
   valoración. Productos/ubicaciones/base quedan protegidos mientras se cuenta.
4. Capturar Cantidad contada, fecha del conteo y motivo. Vacío significa pendiente;
   hay que escribir cero cuando no se encontró mercancía. Se muestra Diferencia
   = contada − existencia al iniciar, sin redondear el valor capturado. Se exige
   fracción mínima UdM y no se admiten cantidades negativas.
5. Administrador pulsa Confirmar conteo. Auxiliar puede preparar/iniciar/capturar/
   volver a Borrador/cancelar, pero no confirmar. La acción valida revisión,
   cantidades, permisos, referencias activas, fecha/motivo y disponibilidad de
   costo y aplica todas las diferencias juntas en Serializable.

Los guardados y acciones del documento de inventario tienen un límite
transaccional de 15 segundos para permitir el lote de 50 líneas/productos;
no amplía el tiempo de otros modelos ni introduce reintentos automáticos.
Un error sigue revirtiendo toda la acción.

Un sobrante genera movimiento Ajuste→Interna; un faltante, Interna→Ajuste. El
documento conserva base/contado y los movimientos son positivos con su dirección
explícita. Saldos físicos y pronóstico se ajustan por la diferencia, conservando
entradas/salidas Programadas existentes. Conteos no tienen Programado, reservas,
parciales/backorders ni aportación previa a pronóstico. Un conteo sin diferencias
se confirma con historial, sin movimientos ficticios ni cambio de valoración.

Faltantes al AVCO vigente, consumiendo el valor restante al agotar la matriz.
Sobrantes al promedio vigente completo de doce decimales, que se conserva; no
se reduce a seis para calcularlos. Si la matriz no tiene existencias, se exige
costo explícito (seis decimales), no negativo y con motivo si es cero. Un promedio
cero con existencia es válido y no necesita costo de reemplazo. El costo opcional
de la línea sólo se usa cuando no hay existencias en la matriz; con promedio
disponible no lo sobreescribe. Consulta sigue leyendo cantidades sin costos.

Entradas, salidas, traslados o ajustes de ese producto en esa ubicación después
del inicio invalidan su base, incluso si el saldo terminó otra vez en el mismo
número. No se aplica una diferencia calculada con un conteo viejo. Volver a
Borrador pide confirmación y borra base/revisión/contados; Iniciar conteo vuelve
a capturarlos y hay que contar físicamente de nuevo. Se conservan producto y
motivo para preparar el documento, sin recuperar silenciosamente contados previos.

Cambios de pronóstico y movimientos en otras ubicaciones no invalidan esa base;
se usa el costo vigente al confirmar. No se congela el almacén durante el conteo.
Un conflicto concurrente exige recargar y revisar, sin reintento automático. Si
la confirmación falla, los saldos/movimientos/valoración del intento se revierten;
la captura guardada antes de ejecutar la acción conserva su estado En conteo.
Cancelar antes de confirmar no mueve stock. Confirmados/cancelados son inmutables.
Las guardas de producto/UdM/ubicación/empresa también conservan el historial de
conteos confirmados sin diferencias. Ajustar sólo el costo sin cambio físico
sigue siendo un caso posterior de corrección de valoración.

**Migraciones aplicadas con aprobación en desarrollo Mac (2026-12-07):**
`20261207130000_inventory_count_types` añade count y counting a los enums;
`20261207130100_inventory_counts` añade motivo/inicio del conteo, base/revisión/
cantidad contada en líneas, physical_version en Stock y CHECKs de consistencia.
Son dos pasos para confirmar los enums antes de usarlos en CHECKs. No eliminan
tablas, columnas, filas ni saldos existentes; la revisión física inicial es cero.
124 migraciones; orm:sync aplicó sólo esas dos y verificó diff vacío, regeneración
y TypeScript. Servidor reiniciado; opción Conteo físico visible, sin guardar datos
de ensayo. Falta configurar ubicación Ajuste/tipo y revisar el formulario específico.
Ver [continuidad](../../../docs/estado-proyecto.md) para evidencia y límites.

## Acceso e historial

Consulta lee operaciones/cantidades sin costos ni motivos de costo gratuito.
Auxiliar y Administrador crean/preparan/confirman operaciones ordinarias y ven
sus costos y AVCO de su matriz. No se publica cantidad ni valor total de matriz,
ni movimientos de otras sucursales. Regla global de sucursal y regla de matriz
para AVCO usan bypassAdmin:false. Líneas heredan alcance y revisión del padre.
Mínimos fieldPolicies impiden que una configuración opcional exponga costos a
Consulta. Superusuario conserva el bypass habitual de políticas de campo, pero
no de alcance ni guardas de negocio.

Con movimientos o planes Programados se protegen tipo/UdM del producto, matriz
de sucursal e identidad empresa/tipo/almacén de ubicaciones y empresa del almacén.
UdM con uso sólo admite refinar el paso si el anterior es múltiplo del nuevo.
Nombre y activo conservan administración independiente. Estas guardas pertenecen
a extensiones de Inventory sobre Product/Uom/Company, sin dependencias inversas.

## Activación, pruebas y alcance posterior

Migración aditiva `20261206120000_inventory_operations` aplicada en desarrollo Mac
el 2026-12-06: cinco tablas,
cuatro enums, índices, claves y CHECKs; aplicación mediante el flujo habitual
`npm run orm:sync -- inventory`, con revisión de SQL. Consultar continuidad antes
de ejecutar o asumir que otra máquina ya la aplicó. Las integraciones automáticas
no cargan datos de prueba en el ERP.

`npm run test:inventory` comprueba aritmética/guardas. `npm run test:inventory:integration`
crea y retira sólo un esquema PostgreSQL aleatorio: valida AVCO, estados, parciales,
permisos, aislamiento, rollback, 50 líneas y concurrencia sin sobreconsumo. Las
comprobaciones históricas del catálogo realizadas por el usuario y la activación
actual se registran en continuidad. El 2026-12-06 se revisaron listas y un alta
sin guardar con copia del tipo y UdM automática en navegador; no se cargaron
operaciones ficticias en el ERP.

Envío/recepción entre sucursales implementados, pendientes de activar según el
apartado inicial. Pendientes operativos posteriores: pérdidas/recuperaciones,
rechazo/retorno, cuarentena, devoluciones vinculadas/excepcionales y correcciones
de valoración. Deterioro/VNR, reversiones/recálculos/grupos y contabilidad siguen
diferidos. Reglas aceptadas conservadas en [costeo](../../../docs/ideas/costeo-inventario.md).

**Aperturas, activadas en desarrollo Mac con aprobación (2026-12-07):**
`20261207120000_inventory_opening_types` añade opening a tres enums;
`20261207120100_inventory_openings` añade opening_reason, permite origen nulo en
Movement y agrega CHECKs e índice único parcial. Son dos migraciones porque los
valores de enum deben confirmarse antes de usarlos en restricciones/índices.
No eliminan tablas, filas ni columnas. Esquema/ledger instalados mediante el
instalador con force revisado; contratos y Prisma Client regenerados, sin SQL
en el ERP durante la preparación. Aplicadas después mediante orm:sync -- inventory
--force con las dos migraciones revisadas y aprobación explícita; sin diferencias
BD/esquema, cliente/contratos regenerados y TypeScript aprobado. No se cargaron
operaciones de prueba. Interfaz revisada con sesión autenticada: catálogo/lista,
alta y reversión sin guardar. Presentación de Apertura comprobada mediante una
vista temporal del formulario real, retirada al finalizar; no se creó un tipo
de operación de prueba para inspeccionarla. Confirmación/permisos de los grupos
comprobados en integración aislada. Para operar, configurar el tipo Apertura real.
Después, el usuario realizó y confirmó el ejercicio operativo en desarrollo Mac:
guardado sin efecto, apertura de 10 piezas a MXN 25, movimiento de MXN 250,
existencias/AVCO esperados y rechazo de una apertura duplicada. Es confirmación
manual reportada por el usuario, separada de la revisión del agente y de las
integraciones aisladas; esos documentos de ensayo no se eliminan automáticamente.
No asumir activación en otra máquina. Verificaciones y siguiente paso en
[continuidad](../../../docs/estado-proyecto.md).
