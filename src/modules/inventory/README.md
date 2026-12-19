# Inventario

## Reabastecimiento → Crear solicitud (2026-12-18)

Consultas → Sugerencias de reabastecimiento → Revisar / Crear solicitud muestra
sugerido, cubierto por solicitudes y faltante. Elige abastecedora y prepara un
borrador precargado para revisar y solicitar por separado. Reutiliza borradores
por almacén/producto; suma cobertura de todas las abastecedoras y excluye enviado
para no duplicar el tránsito. Revalida en Serializable con lock y reintento acotado.
Solicitudes manuales adicionales permitidas, sin reservas ni movimientos por crear.
Sin migración nueva. Prueba aislada: `npm run test:inventory:replenishment-requests:integration`.
Política y límites en [reabastecimiento](../../../docs/ideas/reabastecimiento-inventario.md).
La revisión visual de esta conexión queda a cargo del usuario.

## Solicitudes de traspaso (2026-12-16; activadas en desarrollo Mac)

Operaciones → Solicitudes de traspaso permite al receptor pedir mercancía a una
sucursal hermana de su matriz. Borrador → Solicitada → Autorizada → En atención →
Completada, con rechazo/cancelación motivados. Admin abastecedor autoriza; sus
operadores generan TRF vinculados con las cantidades A asignar. Se reciben por el
flujo existente y conservan parciales, pendientes, incidencias y trazabilidad.

Sólo ven las solicitudes sus dos participantes; borradores/cancelados sin solicitar
son privados del receptor. No añade reservas ni documentos automáticos desde
reabastecimiento. Folio sucursal receptora/almacén/SOL-. Migración
`20261216120000_inventory_transfer_requests` aplicada con autorización en desarrollo
Mac; no asumir otras bases.
[Política completa](../../../docs/ideas/solicitudes-traspaso.md) y activación en continuidad.


## Reabastecimiento (2026-12-14; activado en desarrollo Mac)

Configuración → Reabastecimiento: mínimos/máximos por producto y almacén, únicos
incluyendo inactivos. Administrador configura; Auxiliar consulta sugerencias.
Disponible interno + tránsito enviado recibible al destino, sin sumar Recepción,
cuarentena ni planes sin enviar. Al alcanzar el mínimo propone completar máximo;
no genera compras, reservas ni traslados. Crear solicitud prepara un borrador sólo por acción explícita. Sugerencias en Consultas;
el formulario permite actualizar la consulta de la regla guardada.
Abastecedores configurables de la sucursal activa; la acción Crear solicitud permite elegir una sucursal hermana sin ampliar el catálogo de almacenes.
Política, pasos UdM, permisos y límites en
[reabastecimiento](../../../docs/ideas/reabastecimiento-inventario.md).
Migración `20261214120000_inventory_replenishment` aplicada con aprobación en
desarrollo Mac; no asumir otras bases. Estado por máquina en continuidad.


Primer flujo ordinario implementado el 2026-12-06: compras proveedor→interna,
entregas interna→cliente y traslados entre internas de la misma sucursal, incluso
entre almacenes. AVCO compartido por producto y matriz en MXN. Activación por
máquina y pruebas en [continuidad](../../../docs/estado-proyecto.md); contrato
completo en [operaciones](../../../docs/ideas/operaciones-inventario.md).

## Folios por sucursal y almacén

Desde el 2026-12-13, los documentos nuevos usan
**código de sucursal/código de almacén/tipo-consecutivo**:
`SUC01/BOD01/INV-000001`. Se conservan los tipos INV (operaciones, incluidos acomodos
y documentos locales automáticos), TRF (entre sucursales), DEV (devoluciones),
RES (resoluciones) y VAL (correcciones de valor). Seis dígitos mínimos, sin reinicio;
contador independiente por sucursal/almacén/tipo, empezando en uno.

INV usa el almacén del documento/tipo; una recepción local entre sucursales y su
acomodo usan el almacén receptor. TRF usa el emisor; RES usa el de quien prepara
(destino para rechazo, origen para pérdida/recuperación). DEV y VAL usan el almacén
del documento del movimiento original. Todos los códigos se consultan/reautorizan
en servidor, sin capturar prefijos ni consecutivos manualmente.

Se asignan al crear y conservan su valor aunque después se editen referencias o
códigos. Los documentos existentes conservan el folio anterior. Cambiar códigos
inicia la serie del nuevo prefijo; reutilizar el mismo prefijo continúa la serie
previa. Los códigos no admiten barras, llaves o controles para formar un folio.
No requiere migración ni renombrado masivo; detalles en
[folios](../../../docs/folios-secuencias.md#ámbito-de-servidor-por-sucursal-y-almacén-2026-12-13).

## Recepción y disponibilidad (política vigente)

Todo ingreso ordinario al almacén entra en una ubicación de tipo **Recepción**:
cuenta como físico y valorado, pero no disponible para vender/consumir. Crea una
ubicación de ese tipo, activa y vinculada a cada almacén que reciba mercancía.
Sólo una por almacén, incluidas inactivas; reactiva la existente en lugar de duplicar.
No hay check para habilitar disponibilidad ni creación automática de Recepción.
Si falta al validar una entrada, el ERP bloquea con el aviso correspondiente.

Después de revisar, **Enviar a ubicación** desde el INV de recepción confirmado
aplica las reglas de almacenamiento y habilita las unidades que mueve a Interno.
Sin regla permanecen en Recepción; también se conserva el traslado manual dentro
del mismo almacén. Lo observado va a Cuarentena con
motivo; liberarla sigue siendo sólo Administrador. Acomodar no cambia el valor ni
AVCO. No se admiten entregas comerciales ni envíos a otro almacén desde Recepción.
Compras y traslados entre almacenes/sucursales ingresan a Recepción del destino;
retornos de traslados, a la del origen. Aperturas/conteos conservan su flujo especial;
devoluciones de cliente y recuperaciones de bajas conservan Cuarentena. Proveedor
admite devolución desde Recepción antes de habilitar mercancía.

Requiere **20261212160000_inventory_receiving_type** y
**20261212160100_inventory_receiving_policy** (preparadas/probadas, autorización y
activación local en [continuidad](../../../docs/estado-proyecto.md)). No reubican
stock ni actualizan historia. Programados antiguos a interna: volver a Borrador y
programar para actualizar el destino. Compras/O.C. futura confirmada sólo será
previsión; el ingreso físico lo confirma Inventario. No implementa Compras todavía.

## Reglas de almacenamiento y acomodo

En **Configuración → Reglas de almacenamiento**, Administrador indica empresa,
almacén, producto o categoría (sólo uno), ubicación interna final y activo.
El nombre se genera como «Almacén · Producto o categoría → Ubicación»; se actualiza
al cambiar referencias y se recalcula al guardar, sin captura manual. Nombres largos
se abrevian para conservar el límite existente de 120 caracteres; las referencias
completas se conservan en sus campos. Las reglas existentes se actualizan al guardar,
sin renombrado masivo ni alteración de las copias de reglas en acomodos anteriores.
Cada producto/categoría tiene una sola regla por almacén, incluidas inactivas.
La coincidencia se busca por producto y después por categoría más cercana y sus
ancestros. Reglas inactivas se ignoran; un destino inválido bloquea el acomodo.
Sólo se permiten ubicaciones internas activas del mismo almacén/sucursal.

Recibe y confirma primero las cantidades reales, siempre en Recepción. Abre ese
documento INV y revisa **Pendiente de acomodo**, que muestra cantidades y destinos,
o cuáles no tienen regla. **Enviar a ubicación** pide confirmar la revisión y
el acomodo físico; Auxiliar/Administrador pueden ejecutarlo según permisos.
Mueve todo el pendiente con regla y genera un INV confirmado con destinos por
línea, consultable desde **Accesos relacionados → Acomodos**. Un INV puede contener
hasta 50 líneas con distintos destinos. La regla aplicada queda copiada en cada
línea; la consulta no modifica datos.

Lo que no tenga regla queda en Recepción. Después de configurarla puedes volver
a ejecutar la acción: sólo procesa lo pendiente. Un clic repetido no duplica
stock; sin cantidades aplicables no crea documentos vacíos. Cada llegada parcial
tiene su propio INV y acomodo. Salidas manuales/devoluciones/ajustes desde Recepción
también descuentan el pendiente; no hay reservas ni otra valoración por recepción.
El acomodo conserva cantidad/valor/AVCO de matriz y cambia versión física en las
ubicaciones, invalidando conteos anteriores como cualquier traslado ordinario.

La acción está en el INV receptor de cada sucursal, no en el coordinador compartido
del traslado. Compras conserva sus documentos de recepción actuales; el módulo de
Compras/O.C. no se crea aquí. Cuarentena, devoluciones de cliente y recuperaciones
conservan sus flujos autorizados. Reparto por capacidad sigue pendiente.
Mínimos/máximos y sugerencias se prepararon el 2026-12-14 según el apartado inicial.

Requiere **20261213120000_inventory_storage_putaway**; ensayada y aplicada con
aprobación separada en desarrollo Mac el 2026-12-13. No asumir otras máquinas.
Estado y verificaciones en [continuidad](../../../docs/estado-proyecto.md).

## Ubicaciones principales y existencias por agrupación

Una ubicación puede indicar **Ubicación principal**: debe ser una **Agrupación**
del mismo almacén y sucursal. Ejemplo: Existencias (Agrupación) / Pasillo A
(Agrupación) / Estante 1 (Interno). Máximo cuatro niveles incluida la raíz,
sin ciclos. Las agrupaciones organizan, sin stock ni documentos propios; las
ubicaciones operativas son hojas. Recepción sigue sin disponibilidad aunque
se coloque bajo una agrupación llamada Existencias.

Las ubicaciones existentes quedan como raíces: no se convierten ni trasladan
automáticamente. Crea agrupaciones nuevas y asigna las hojas que corresponda.
Reubicar una hoja o rama dentro del mismo almacén actualiza su ruta sin mover
mercancía, AVCO o historial. No se puede eliminar una agrupación con hijos ni
cambiar su almacén mientras tenga una rama. Nuevos padres deben estar activos;
desactivar un padre no cambia sus hijos ni impide usar hijos activos.

En **Existencias → Por agrupación**, elige almacén y, opcionalmente, una rama.
Sin rama se incluye todo el almacén. Resumen por producto muestra Físico,
Disponible, En revisión y Cuarentena; Detalle de ubicaciones muestra las hojas
con ruta completa. Incluye ubicaciones inactivas con saldos, respeta permisos y
no duplica saldos ni mezcla unidades. No incluye previsiones ni costos; la
vista original **Por ubicación** conserva sus columnas y filtros.

Requiere las migraciones **20261212170000_inventory_location_grouping_type** y
**20261212170100_inventory_location_hierarchy**, ensayadas en esquemas temporales
y aplicadas con aprobación separada en desarrollo Mac el 2026-12-12. No asumir
otras máquinas; comprobaciones en [continuidad](../../../docs/estado-proyecto.md).

## Navegación

- **Operaciones:** Documentos de inventario, Traslados entre sucursales,
  Devoluciones y Resoluciones de tránsito.
- **Consultas:** Existencias y Movimientos.
- **Valoración:** Costo promedio y Correcciones de valor.
- **Configuración:** Almacenes, Ubicaciones y Tipos de operación.

Al entrar en Inventario se abre Existencias si el enlace es visible y autorizado;
en otro caso, el primer enlace permitido. Los grupos vacíos se ocultan y los
identificadores de los enlaces conservan sus preferencias de visibilidad.

## Composición de formularios

Los documentos (Operaciones, Traslados, Devoluciones, Resoluciones y Correcciones)
y los catálogos (Almacenes, Ubicaciones y Tipos de operación) colocan name
como título, con widget="header", por encima de los grupos y a todo el ancho.
Los nombres capturables conservan además su entrada en Datos generales: header
es sólo presentación. Los folios automáticos no repiten una entrada.
Captura a la izquierda e información derivada a la derecha, con ubicación fija
por función aunque cambien permisos o estado; se conservan las condiciones de
visibilidad. En móvil se apila captura antes de información. Los catálogos,
que sólo tienen captura, conservan un grupo izquierdo sin información artificial.
Ubicaciones muestra su ruta y explicación a la derecha. Tipos de operación:
Datos generales a la izquierda (nombre, código, empresa,
almacén y activo) y Configuración del flujo a la derecha (clase, política,
origen y destino predeterminados), por petición del usuario para reducir altura.
Existencias, Movimientos y Costo promedio son consultas puras sin name Text:
conservan su presentación informativa, sin inventar encabezados ni captura.
Las líneas compactas permanecen debajo a todo el ancho.

## Líneas de captura

Las líneas de captura de Operaciones y Traslados usan una página Productos,
con la misma composición compacta que Correos adicionales de Directorio:
Notebook/NotebookPage, sin FormGroup exterior ni título duplicado y sin etiquetas
visibles dentro de las celdas personalizadas. Conservan los controles, permisos,
ayudas y adaptación a pantallas estrechas del FieldOne2many compartido.

## Traslados entre sucursales

La cabecera del formulario separa **Información del traslado** (derecha:
origen, destino, ubicación y política; folio encima de ambos grupos) de **Preparación del traslado**
(izquierda: selectores de ruta, fechas y referencia). La posición obedece a la
función del campo y se conserva cuando sus permisos lo vuelven readonly; no se
reubica según permisos o estado. Se mantienen las condiciones de visibilidad de
la ruta y las líneas permanecen debajo a todo el ancho.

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
3. En destino, abrir el traslado y **Recibir** para confirmar todo lo pendiente,
   o **Registrar diferencias** para capturar cantidades parciales. Se genera un
   INV confirmado a Recepción del almacén, sin disponibilidad hasta revisión.
   No consume remanentes de otros traslados ni permite recibir antes del envío.
4. **Documentos de esta sucursal** muestra únicamente envíos/recepciones propios.
   Sus movimientos guardan ambas ubicaciones reales; el documento receptor muestra
   la contraparte mediante un nombre guardado, sin abrir su catálogo externo.

### Recepción del traslado

**Recibir** confirma que llegaron todos los productos pendientes recibibles y
crea un INV con esas cantidades en Recepción. **Registrar diferencias** abre la
tabla con cantidades vacías: sólo lo positivo se recibe y el resto queda en tránsito.
No se elige tipo ni ubicación ni se recibe directamente a Cuarentena; la revisión
es posterior. El ERP administra el tipo técnico ERP-RCV mediante sus servicios y
permisos. Si se inactiva, se requiere reactivarlo. La preferencia anterior por
almacén se conserva oculta por compatibilidad, sin uso ni nuevas asignaciones.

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
de esas previsiones. Máximo 50 productos únicos por traslado y por llegada.
Selectores de ruta limitados a 200 opciones, con error explícito al exceder.
La recepción por llegada comparte motor, permisos y atomicidad con la individual;
[alcance y criterios](../../../docs/ideas/operaciones-inventario.md#recepción-de-varias-líneas-por-documento-2026-12-12).
No incluye importación masiva de archivos.

Auxiliar/Administrador ejecutan su etapa con sólo su sucursal asignada. Consulta
lee la proyección sin costos; los costos del documento/movimiento local mantienen
sus permisos. Borradores y demandas canceladas no se publican en destino. Las reglas
generales de catálogos/saldos permanecen por sucursal incluso para superusuarios.
Las claves de enrutamiento usan validación/guardas de borrado en servidor, sin
convertirse en relaciones de catálogo abiertas entre sucursales. Las aplicaciones
físicas sí tienen FK al coordinador/línea y documentos inmutables.

Pérdidas/recuperaciones y rechazo/retorno se incorporan mediante el flujo siguiente.

## Resoluciones de tránsito

Implementadas el 2026-12-10. `20261210120000_inventory_resolution_types` y
`20261210120100_inventory_transit_resolutions` constan aplicadas en desarrollo Mac
según consulta de sólo lectura posterior al «listo» del usuario: 128 migraciones
sin pendientes. El agente no las aplicó en esa comprobación; el registro no
sustituye auditar todo el esquema ni comprobar visualmente el flujo. No asumir
activación en otras bases ni aplicar SQL por ejecutar las pruebas aisladas.

En **Resoluciones de tránsito**, seleccionar clase, traslado enviado y producto
de sus líneas. Cantidad en su UdM, fracción mínima vigente y motivo obligatorio
al confirmar. Folio RES-; Borrador no mueve ni reserva mercancía. Borradores y
cancelados sólo visibles para la sucursal que prepara; hechos publicados para las
dos participantes. Una tercera no obtiene registros, búsquedas ni contadores,
incluso compartiendo matriz o siendo superusuario con otra sucursal activa.

- **Pérdida:** Auxiliar/Administrador de origen reporta el borrador. Sólo su
  Administrador ejecuta Confirmar pérdida, eligiendo una contraparte activa de
  tipo Ajuste de origen. Elegir mercancía pendiente de recibir en destino o un
  retorno rechazado concreto. Consume sólo ese remanente y el físico de tránsito;
  descuenta valoración al AVCO vigente y el valor restante al agotar matriz.
- **Recuperación:** origen prepara una nueva resolución vinculada a una baja
  confirmada. Seleccionar la baja completa traslado/producto/UdM y destino de la
  mercancía. Su Administrador confirma, sin superar cantidad ni valor originales
  pendientes. Parciales al costo original de doce decimales; la última consume el
  residuo exacto. Recalcula AVCO al reincorporar a tránsito; recibir después sólo
  cambia ubicación. Costo original cero sigue siendo cero.
- **Rechazo y retorno:** Auxiliar/Administrador de destino indica cantidad todavía
  recibible, motivo y estimación propia de regreso. Rechazar programa el retorno
  en el mismo documento, sin modificar físico, valor ni AVCO. Retira por llegar a
  destino y muestra por regresar al almacén original. Origen puede Reprogramar
  retorno con historial o Recibir retorno en parciales, indicando cantidad real,
  ubicación interna activa del almacén original y tipo local de clase Traslado.
  Sólo recibir suma disponible. El atraso se avisa sin mover fechas ni cancelar.
  La lista permite filtrar por regreso previsto; no se añade un horizonte global
  de pronóstico ni una ubicación receptora antes de confirmarla.

Recibible y rechazado son remanentes distintos; cada rechazo conserva su propio
retorno aun compartiendo producto/tránsito. Una baja de retorno reduce sólo su
por regresar; su recuperación lo restituye al mismo retorno. Resolver todo puede
completar el traslado; recuperar después lo reabre, junto al retorno si corresponde.
Los hechos originales y motivos no se reescriben; nuevas ejecuciones autorizadas
actualizan proyecciones/revisiones.

Accesos relacionados enlaza resoluciones y documentos INV de la sucursal activa.
La tabla de productos muestra sólo lo necesario por etapa: Producto/UdM/Cantidad
prevista en Borrador; añade A enviar en Programado; tras enviar muestra
Producto/UdM/Enviado/Recibido/Pendiente de recibir. Cancelado conserva las tres
iniciales como consulta. Número y acciones de línea acompañan cuando corresponda.
El desplegable **Seguimiento e incidencias** permite consultar por línea la
prevista original, tránsito total, demanda retirada, rechazos, retornos y
pérdidas/recuperaciones. Tránsito total y pendiente de recibir no son equivalentes:
el primero incluye lo rechazado que todavía debe regresar. Los documentos de
resolución siguen en Accesos relacionados; se conservan todos los valores RHF.
Baja, recuperación y cada regreso físico generan documento/movimiento local
inmutables mediante el ledger existente. Los costos permanecen en movimientos
locales; Consulta ve hechos operativos sin costos. La recuperación obtiene su
valor original internamente en origen. No se amplían reglas de catálogos, saldos,
movimientos ni asignaciones de sucursales.

Cada etapa revalida referencias, remanentes, permisos y revisiones en Serializable
con locks de matriz/producto, coordinador y saldos. Un fallo tardío revierte físico,
valor, versiones, documentos e historial; no se reintentan acciones automáticamente.
Recepción multilínea implementada con la política vigente; solicitudes desde
receptor preparadas el 2026-12-16 según el apartado inicial.
Cuarentena se incorpora con el alcance siguiente. Devoluciones después de recibir
y correcciones de valoración permanecen pendientes. Evidencia y límites en
[continuidad](../../../docs/estado-proyecto.md).

## Bajas definitivas y recuperación de cuarentena

Implementadas y activadas con aprobación en el cierre básico del 2026-12-12 en
desarrollo Mac: 134 migraciones al día, diff vacío y formularios revisados.
No asumir otras bases. Usan **Operaciones**, folio INV y hasta 50
productos únicos. Crear tipos de operación locales de clase Baja de cuarentena
(cuarentena→Ajuste) y Recuperación de baja (Ajuste→misma cuarentena). Seleccionar
almacén/sucursal coherentes; no usar una interna para eludir el bloqueo.

Auxiliar prepara/cancela y Administrador confirma desde Borrador, con cantidad
prevista y motivo. No se programan ni crean backorders. Baja consume físico
y valor al AVCO vigente; agotar matriz consume el valor restante. Para corregir
una baja errónea, seleccionar por línea el movimiento de baja original del mismo
producto/UdM/cuarentena/contraparte y comprobar la presencia física. Nunca supera
la cantidad de esa baja aún no recuperada, incluso con confirmaciones concurrentes.
Recupera el costo histórico, con residuo exacto en la última parcial, y recalcula
AVCO sin cambiar el original. No repone mercancía realmente destruida ni restaura
deterioro antiguo. Todo reingreso queda bloqueado hasta su liberación posterior.

## Correcciones sólo de valor

**Correcciones de valor** registra VAL- vinculado a un movimiento de compra o
apertura de la sucursal activa. Capturar una diferencia total en MXN (seis
decimales): positiva suma valor y negativa lo reduce. Es una corrección del valor
vigente del producto en su matriz; no cambia el costo del original ni calcula
por sí sola cuánto corresponde corregir. Motivo/soporte obligatorios al confirmar;
Auxiliar prepara y Administrador confirma. No admite valor negativo resultante.

Se aplica en Serializable bajo el lock del producto/matriz, recalcula AVCO a doce
decimales y conserva cantidades, versiones físicas, pronóstico y movimientos.
Si ya no hay existencias, registra el importe fuera del inventario con valor y
AVCO cero, según decisión del usuario. El documento muestra importe aplicado/fuera
del inventario y AVCO anterior/resultante; no expone cantidades ni valor total de
la matriz. Consulta no tiene acceso a estos documentos monetarios. Confirmados
inmutables; corregirlos requiere un nuevo documento con motivo. Sin recálculo de
salidas pasadas, asientos, abonos, deterioro/VNR ni gastos prorrateados automáticos.
Accesos relacionados del movimiento original permite consultar estas correcciones.

## Devoluciones vinculadas

Implementadas y activadas con autorización en desarrollo Mac el 2026-12-12,
mediante sus dos migraciones: 132 al día y diff vacío antes del cierre posterior.
No asumir otras bases. Las migraciones del cierre posterior también quedaron
aplicadas con aprobación: 134 al día y diff vacío. Estado y pruebas por máquina en
[continuidad](../../../docs/estado-proyecto.md).

En **Devoluciones**, seleccionar un movimiento confirmado de compra o entrega
ordinaria de la sucursal activa. El buscador muestra folio INV, cantidad y ruta;
Buscar más permite consultar el producto del movimiento. Sucursal, almacén,
producto, UdM y clase se toman del original. Capturar cantidad y motivo. Cada
DEV- corresponde a un movimiento original y una confirmación; para otra parcial,
crear otro documento. Borradores no reservan ni aportan pronóstico. Auxiliar
prepara/cancela y Administrador confirma ambas clases; Consulta sólo lee.

- **De cliente:** siempre a la cuarentena del almacén original, creada/reutilizada
  mediante el mismo servicio autorizado. Valor al costo de la entrega original,
  obtenido en servidor; no se captura ni toma el AVCO actual. La última parcial
  recupera el residuo exacto del valor original. Recalcula AVCO al reincorporar.
  Liberar lo apto requiere el documento posterior de liberación por Administrador.
- **A proveedor:** elegir una ubicación interna o cuarentena activa del almacén
  original. Consume físico disponible y sale al AVCO vigente; si agota matriz,
  consume todo el valor restante. La recepción original sólo limita cantidad,
  sin recostear existencias ni definir el importe comercial a reintegrar.

Confirmar revalida cantidades acumuladas, UdM, permisos, sucursal, almacén y
contraparte original. Dos confirmaciones no pueden exceder la cantidad original;
un fallo revierte documento INV, movimientos, saldos, valor e historial. El INV
usa clases Devolución de cliente/A proveedor, conserva el tipo del documento
original como referencia y no se edita por Operaciones. Accesos relacionados
en DEV abre el INV; en el movimiento original muestra sus devoluciones. Los
costos siguen sólo en movimientos locales según permisos.

No se admiten originales de apertura, conteo, cuarentena, traslado ni otra
devolución. Tampoco movimientos de otra sucursal, aunque comparta matriz. No
implementa retorno comercial entre sucursales, casos sin original/comprobante
externo, abonos, reposiciones, bajas definitivas ni correcciones de valoración.

## Cuarentena

Implementada y activada con autorización en desarrollo Mac el 2026-12-11 mediante
`20261211120000_inventory_quarantine_types` y `20261211120100_inventory_quarantine`.
Estado posterior: 130 migraciones al día y diff Prisma vacío. No asumir otras
bases. Recorrido manual de interfaz confirmado por el usuario el 2026-12-12;
alcance y distinción de evidencia en continuidad.

Una ubicación Cuarentena por almacén, conservada también inactiva. Se crea al
primer ingreso confirmado mediante servicio, con permiso de crear Ubicaciones y
rollback del documento completo. Guardar/programar no la crea. Si existe inactiva,
reactivarla explícitamente; no se duplica. No se puede crear manualmente, cambiar
su identidad ni convertirla a interna para liberar mercancía. Warehouse conserva
su alta automática de Existencias, sin crear cuarentena por adelantado.

- **Daño dentro del almacén:** configurar un tipo de clase Ingreso a cuarentena,
  con almacén y origen interno de ese almacén. Crear Operación en Borrador,
  capturar productos/cantidades previstas y motivo; Auxiliar/Administrador ejecuta
  Ingresar a cuarentena. Destino se resuelve automáticamente al confirmar. No hay
  Programado, reservas ni pendientes; se ejecuta completa la cantidad capturada.
- **Liberación parcial:** configurar tipo Liberación de cuarentena, con destino
  interno del mismo almacén. Preparar sólo las cantidades que se revisaron como
  aptas y un motivo. Administrador confirma Liberar cuarentena; origen se resuelve
  automáticamente. No supera el físico bloqueado. Para liberar otras unidades,
  preparar otro documento; el resto conserva su bloqueo.
- **Compra y traslados entrantes:** todo llega a Recepción, sin disponibilidad.
  La revisión posterior envía lo apto a interna y lo observado a Cuarentena con
  motivo. No se clasifica apto/cuarentena al confirmar la llegada ni se duplica
  el valor al acomodar. Lo no recibido conserva su pendiente.

Ingreso desde stock y liberación conservan cantidad/valor/AVCO de matriz. Compra
incorpora las cantidades/costos recibidos una sola vez, incluyendo lo bloqueado;
recibir un traslado sólo cambia ubicación. Daño no impone pérdida, costo cero ni
deterioro automático. Movimientos INV inmutables con ubicaciones reales e historial.
Una ida/vuelta física invalida un conteo aunque el saldo vuelva al mismo número.

Existencias muestra físico por ubicación, disponible para entregas, cuarentena,
pronóstico físico y pronóstico disponible. Recepción, tránsito y cuarentena aportan cero a
disponible/pronóstico entregable. Estas proyecciones se calculan en
servidor con decimales exactos y se presentan como texto de lectura: no se guardan
ni admiten filtro/orden/grupo numéricos. El saldo físico sigue siendo Stock.quantity.
Las líneas de compra planificadas para cuarentena se consultan en su documento;
no suman llegada a la ubicación apta ni se asigna Stock.incoming de cuarentena
antes de recibir. No hay liberación automática ni promesa de disponibilidad por
fecha; una liberación sólo produce disponible al confirmarse físicamente.

Servidor bloquea entregas/traslados ordinarios, aperturas y conteos que usen
cuarentena para eludir la autorización; sólo los flujos descritos ingresan/liberan.
Sucursales y permisos actuales, incluido superusuario, se conservan sin ampliar
catálogos ni asignaciones. Locks matriz/producto → coordinador si hay traslado →
almacén para unicidad → saldos, bajo Serializable. Un error de permiso, concurrencia
o línea revierte creación de ubicación, físico, valor, versiones y documentos.
Devoluciones vinculadas, baja definitiva de cuarentena y correcciones sólo de
valoración siguen pendientes; deterioro/VNR y contabilidad continúan diferidos.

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
permiten recepción de compra desde proveedor a Recepción del almacén, entrega desde
interna del almacén a cliente/proveedor y traslado interno dentro de sucursal.
Las devoluciones usan el flujo vinculado y su costo correspondiente; no se ejecutan
como una compra/entrega ordinaria invertida.
La clase Apertura agrega saldos iniciales sin origen; su destino predeterminado
debe ser interno y pertenecer al almacén. La política de pendientes no se utiliza
en esta clase. Requiere activar las migraciones indicadas abajo.
Con documentos existentes no se puede cambiar empresa/almacén del tipo. Cambiar
clase/política no reescribe las copias de documentos ya creados.

## Operar

Crear una Operación y elegir tipo; servidor completa empresa, almacén, clase,
política y predeterminados. Folio automático sucursal/almacén/INV-000001, sin reinicio
y con serie independiente por sucursal/almacén; los folios anteriores se conservan.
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

Envío/recepción entre sucursales implementados y activados en desarrollo Windows
según el apartado inicial; activación en otras bases no comprobada. Pendientes
operativos posteriores: devoluciones vinculadas/excepcionales, baja definitiva de cuarentena y correcciones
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
