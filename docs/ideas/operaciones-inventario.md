# Documento de operación y líneas de inventario

Estado al 2026-12-07: primer flujo ordinario implementado y probado en PostgreSQL
con un esquema desechable. Operation/Operationline, Stock, Valuation y Movement
registrados, con UI, permisos, acciones, saldos y AVCO. Migración/activación local
y alcance exacto de pruebas en [continuidad](../estado-proyecto.md).
Alcance: compra, entrega a cliente y traslado interno de la misma sucursal;
sin deterioro ni asientos. Otros casos conservan el
[diseño por fases](costeo-inventario.md#prioridad-y-fases-acordadas-2026-12-04).
La clase Apertura está implementada y verificada en esquema aislado; sus dos
migraciones se aplicaron con aprobación en desarrollo Mac el 2026-12-07.
No asumir otras máquinas/producción; alcance propio descrito abajo.
Conteos físicos implementados en código y comprobados en esquema aislado el
2026-12-07; sus dos migraciones se aplicaron con aprobación en desarrollo Mac.

## Pendiente: recepción de varias líneas por documento (2026-12-09)

El usuario solicita dejar pendiente el pulido del flujo de recepción de traslados.
Hoy Recibir producto confirma un solo producto y genera un documento local por
ejecución. Con más de 10 líneas obliga a repetir el diálogo y fragmenta los
documentos de una misma llegada; el límite actual del traslado sigue siendo 50
productos, no 10. **Sólo documentado; no implementar por este registro.**

Mejora propuesta: abrir una recepción del traslado que muestre todas las líneas
con remanente enviado, capturar cuánto llegó de cada producto y confirmar el lote
en un único documento local con varias líneas. Las líneas sin cantidad recibida
en esa llegada conservan su remanente en tránsito; permitir recepciones parciales
sucesivas. Mantener la recepción individual como alternativa para casos puntuales.
Concretar al retomarlo los datos comunes de cabecera (ubicación/tipo local), los
valores iniciales de captura y la experiencia de confirmación; no asumir que llegó
todo ni confirmar automáticamente las cantidades pendientes.

Criterios de aceptación: hasta el máximo vigente de 50 líneas, una confirmación
por llegada y un solo documento con las cantidades positivas; validar producto,
UdM y remanente de cada línea en servidor. Cantidades omitidas/cero no se convierten
en recepción total ni generan movimientos. Actualizar stock, remanentes, previsiones,
valoración de trazabilidad, revisiones e historial en una transacción Serializable:
si falla una línea, revertir toda la recepción. Conservar AVCO/cantidad/valor de
matriz, permisos exclusivos de participantes, documentos inmutables y rechazo de
doble consumo concurrente. No incluye importación masiva de archivos.

Oportunidad de simplificación: compartir validación/aplicación de remanentes entre
recepción individual y por documento, evitando dos implementaciones del ledger.
Aceptar sólo si ambas rutas conservan permisos, trazabilidad y atomicidad bajo
pruebas de parciales, cantidades inválidas, fallo tardío y concurrencia. Diseño
técnico, implementación y revisión de migraciones se harán cuando se retome.

## Pendiente: solicitudes de traspaso iniciadas por el receptor (2026-12-09)

Solicitud expresa del usuario: permitir que la sucursal/almacén receptor solicite
mercancía a otra sucursal abastecedora, incluida la función de matriz/CEDIS, y que
ésta vea y atienda la solicitud. Cualquiera de las sucursales puede asumir el papel
de solicitante en documentos distintos. Hoy el traslado se prepara desde origen;
la solicitud iniciada por destino **no está implementada**. Registrar solamente:
sin nuevos modelos, permisos, migraciones ni cambios de operación por esta nota.

Visibilidad acordada: exclusivamente las dos sucursales participantes, según
sucursal activa y permisos, tanto para solicitud como para traslado y documentos
vinculados. Una tercera sucursal no debe enterarse de lo solicitado a matriz/CEDIS
por compartir matriz. No publicar su existencia mediante listas, búsquedas,
selectores, contadores, accesos relacionados, auditoría ni URLs directas. Mantener
el aislamiento vigente de saldos y catálogos; no ampliar reglas a toda la matriz.

Flujo a concretar al retomarlo: solicitud del receptor → respuesta del emisor
(aceptar, ajustar o rechazar) → traslado vinculado → envío/recepción existentes.
Distinguir cantidades solicitadas, autorizadas, enviadas y recibidas. Precisar
estados, permisos por etapa y tratamiento de ajustes/cancelaciones antes de
implementar; solicitar por sí mismo no genera movimiento físico ni reserva.
Concretar cómo se representa operativamente matriz/CEDIS respetando la jerarquía
actual; esta nota no habilita operaciones sobre empresas raíz.

Criterios de aceptación: ambos participantes ven el avance permitido; cada uno
ejecuta sólo su etapa; una tercera sucursal no descubre los documentos por ninguna
vía, incluido superusuario con otra sucursal activa; conservar trazabilidad y
reutilizar envío/recepción, sin duplicar stock, valor ni pronóstico. Oportunidad
de simplificación: vincular solicitud y coordinador existente, en lugar de crear
otro ledger; aceptación: un solo efecto físico por ejecución y autorización de
cada enlace. Pendiente sin prioridad nueva ni autorización de implementación.

## Diseño de traslados entre sucursales (2026-12-08)

Diseño técnico preparado a petición del usuario para el siguiente caso operativo.
El primer incremento de envío/recepción se implementó el 2026-12-09; sus dos
migraciones figuran aplicadas en el historial de desarrollo Windows consultado
posteriormente; el usuario completó el ejercicio de envío de 10 y recepción de
8 + 2. No asumir activación en otras bases ni ampliar esa evidencia manual.
Estado y pruebas vigentes en [continuidad](../estado-proyecto.md), uso y límites
en [Inventory](../../src/modules/inventory/README.md#traslados-entre-sucursales).
La recepción actual registra un producto por acción. Por llegar se conserva
por almacén en el coordinador, sin asignar Stock.incoming a una ubicación antes
de que destino la confirme al recibir. Pérdidas/recuperaciones y rechazo/retorno
de este diseño siguen pendientes. Las reglas
de negocio siguen siendo las acordadas en
[costeo y tránsito](costeo-inventario.md#traslados-entre-sucursales-de-la-misma-matriz-acordados).
Se implementará gradualmente; no habilitar una etapa sin sus controles de saldo,
autorización y trazabilidad. No incluye operaciones entre matrices, cuarentena,
devoluciones posteriores a recepción ni valoración avanzada.

### Documentos y etapas

Usar un coordinador de traslado con líneas por producto, propietario en origen,
y documentos locales de ejecución vinculados para envío y recepciones. Reutilizar
Operation/OperationLine y el ledger para los hechos físicos; el coordinador
identifica participantes, planificación y remanentes, sin un segundo saldo físico.
Nombres técnicos definitivos se resolverán al declarar los modelos. Máximo 50
líneas, producto único por traslado, UdM del catálogo y aritmética exacta vigente.

El coordinador contiene sucursales/almacenes, ubicación interna de origen,
identidad de destino, fechas previstas de envío/llegada, referencia y líneas.
Origen elige la sucursal y almacén receptor mediante un selector específico;
destino confirma su ubicación interna autorizada antes de recibir. El selector
sólo publica identificación de destinos activos de la misma matriz con permiso
para este flujo; no publica sus existencias ni habilita su catálogo general.

| Etapa | Quién actúa | Efecto físico y estado |
| --- | --- | --- |
| Borrador | Auxiliar/Administrador de origen | Sin saldo ni pronóstico; oculto en destino. |
| Programar | Auxiliar/Administrador de origen | Publica previsión a destino y salida prevista de origen; no reserva ni mueve stock. |
| Enviar | Auxiliar/Administrador de origen | Interna origen → tránsito de origen, según cantidad efectivamente enviada. Documento local Confirmado. |
| Recibir | Auxiliar/Administrador de destino | Tránsito → interna destino, sólo contra remanente enviado de ese traslado. Una o varias recepciones locales Confirmadas. |
| Completar | Derivado por servidor | Sin tránsito pendiente ni demanda de envío pendiente; no botón para ocultar diferencias. |

No confundir estado del coordinador con Confirmado de cada operación ejecutada.
Mostrar previsto, enviado, recibido y pendiente por producto. Una etapa confirmada
es inmutable; no cambiar destino/productos después del primer envío. Antes de
ejecutar se puede volver a Borrador y reprogramar como en las operaciones actuales;
retirar pronóstico y visibilidad en destino en la misma transacción. Fechas en UTC
con presentación local, llegada prevista no anterior al envío previsto; reprogramar
estimaciones conserva historial y nunca modifica las fechas reales del servidor.

### Tránsito y cantidades pendientes

Location incorpora transit, companyId de origen y warehouseId vacío. Sólo una
por emisora, incluidas inactivas, mediante índice SQL parcial único sobre companyId
donde type=transit y validación del modelo. No limitar los otros tipos de Location.
Crear mediante servicio autorizado al primer envío y dentro de la transacción;
si ya existe inactiva, rechazar y pedir reactivación, sin crear otra. No cambiar
altas de Company/Warehouse ni conceder permisos de crear ubicaciones implícitos.

Stock sigue siendo la única fuente física por producto/ubicación. El tránsito
pertenece a origen y a la valoración de matriz; no sirve como origen de entregas
ordinarias, conteos internos ni traslados ordinarios. Cada recepción consume además
el remanente de su traslado: nunca basta con que exista saldo agregado en tránsito.
Mantener un registro de aplicaciones vinculado a línea/envío para cada resolución,
con revisión bloqueable del remanente y CHECKs de cantidades no negativas.

Para el flujo de envío/recepción, pendiente = enviado − recibido. Al incorporar
las resoluciones ya acordadas, calcular con aplicaciones excluyentes: pendiente
recibible = enviado − recibido − rechazado − pérdida asignada a mercancía recibible
+ recuperación asignada a mercancía recibible. Rechazado pendiente de retornar
tiene su propio remanente; pérdidas/recuperaciones de esa parte se asignan a esa
ruta, sin consumir dos veces la misma mercancía ni volverla recibible en destino.
Tránsito físico total es la suma de ambos remanentes, no otra cantidad editable.

Recepción parcial deja el resto en tránsito. Política Preguntar/Siempre/Nunca
sólo resuelve demanda de envío todavía no ejecutada mediante backorder atómico;
nunca cancela mercancía enviada. Recepciones parciales generan hechos nuevos,
sin cadenas de backorders que dupliquen la llegada pendiente. Cancelar sólo puede
retirar demanda aún no enviada; no borra envío ni cierra remanentes físicos.

### Costos y pronóstico

Enviar y recibir cambian ubicación, conservando cantidad/valor total y AVCO de
matriz. Registrar costo vigente de cada movimiento como trazabilidad; no consumir
ni volver a agregar valor a Valuation en esos traslados. Si hubo compras entre
envío y recepción, no congelar el AVCO al valor del envío ni revalorizar el envío.

Origen aporta por salir únicamente lo programado aún no enviado. Destino aporta
por llegar la demanda publicada aún no recibida/resuelta, reemplazando su parte
prevista por lo efectivamente enviado sin sumar ambas. Al enviar no crear otra
entrada prevista por las mismas unidades. Al recibir, reducir pendiente y sumar
físico en una transacción. Tránsito es físico de matriz; por llegar es previsión,
y nunca se suman como dos existencias. Conservar fecha/horizonte propio por etapa.

### Autorización entre sucursales

Mantener las reglas actuales de Location/Warehouse/Stock/Movement por sucursal,
incluido superusuario. Una proyección específica permite a destino leer sólo
traslados Programados o ejecutados dirigidos a su sucursal activa y misma matriz.
Publicar folio, origen, productos/UdM, cantidades, fechas, estado y los costos
permitidos por su grupo; ocultar borradores y datos de movimientos/saldos ajenos.

Destino no edita la operación de origen. Recibir usa una acción específica con
ID/revisión de traslado y cantidades; el servidor resuelve las referencias
cruzadas, verifica participación, grupo y remanente y crea la operación local.
No aceptar companyId, ubicaciones externas, costos ni movimientos desde JSON.
La escritura del saldo de tránsito ajeno es un efecto interno acotado de esa
acción, no un permiso CRUD general ni sudo. Revalidar también al abrir enlaces,
buscar referencias, paginar, contar y leer auditoría. No usar un OR global sobre
los catálogos para lograr que funcionen relaciones de formulario.

Referencias de origen no legibles por reglas generales se presentan mediante
la proyección autorizada de traslado, sin enlaces abiertos al catálogo ajeno.
Integrar esto antes de publicar formularios, relaciones y Movimientos en destino;
el código actual de Operation y sus domains no resuelve esa autorización.

### Atomicidad y resoluciones posteriores

Serializable en cada confirmación. Orden común de locks: valoraciones por
producto/matriz, coordinador/remanentes, saldos por producto/ubicación; todas las
etapas y resoluciones usan ese mismo orden. Incrementar physicalVersion al cambiar
físico, preservando invalidación de conteos. Actualizar movimiento, operación,
remanente, pronóstico, revisión e historial juntos. Sin reintento automático de
acciones ni stock negativo; doble envío/recepción o resultado concurrente obsoleto
rechazan sin aplicar parcialmente. Un fallo de permisos tardío revierte todo.

Pérdidas/recuperaciones y rechazo/retorno conservan los acuerdos existentes: origen
administra tránsito y su Administrador confirma bajas/recuperaciones; destino
rechaza con motivo y origen confirma el retorno. Pérdida usa AVCO vigente;
recuperación usa costo/valor remanente de su baja y recalcula AVCO al reincorporar,
sin doble valoración al recibir. Rechazo no es baja: retira llegada de destino y
programa regreso a origen con fecha propia, sin hacer disponible antes de volver.
Las aplicaciones anteriores deben soportar esas rutas sin editar hechos históricos;
su UI/acciones se incorporan después del envío/recepción, con las mismas pruebas.

### Criterios de aceptación antes de activar

- Enviar 10 y recibir 8 deja 2 en tránsito y 8 disponibles en destino; recibir
  esos 2 cierra el remanente sin alterar cantidad/valor total ni AVCO de matriz.
- Dos traslados con el mismo producto comparten saldo físico de tránsito, pero
  no pueden consumir sus remanentes entre sí; tampoco recibir antes de enviar.
- Dos recepciones concurrentes del mismo remanente sólo consumen lo permitido;
  fallos tardíos revierten stock, revisión, movimiento y previsiones completos.
- Compra entre envío/recepción, fracciones UdM, costo cero, matriz distinta,
  ubicaciones inactivas y lote de 50 productos conservan sus invariantes.
- Destino ve programación, pierde acceso al volver a Borrador y nunca obtiene
  acceso general a existencias, ubicaciones, movimientos o auditoría de origen.
- Usuarios con sólo una sucursal asignada pueden ejecutar su etapa sin asignarles
  la contraria. Consulta no escribe ni ve costos; superusuario respeta sucursal.
- Creación concurrente de tránsito deja una sola ubicación; si falla envío,
  revierte también el alta. Ubicación inactiva no se duplica ni reactiva sola.
- Pronóstico, cancelación de demanda y parciales no duplican ni borran mercancía
  enviada; conteos actuales siguen invalidándose ante cambios físicos.

Pruebas propuestas, todavía no ejecutadas para este caso: integración PostgreSQL
en esquema desechable, ensayo aditivo de migraciones con historial existente,
regresión de operaciones/aperturas/conteos y revisión de UI tras activar con
aprobación. No habilitar carga masiva ni desplegar producción por este diseño.

## Estructura aceptada

Operation es la cabecera común para recepción, entrega y traslado.
OperationLine contiene los productos/cantidades de esa operación, editados
inline por One2many. Claves previstas del manifest: operation y operationline;
ambos modelos están registrados. Los primeros casos son recepción de compra
proveedor → interna, entrega interna → cliente y traslado entre internas de
la misma sucursal. Incorporar otros casos gradualmente según las reglas guardadas.

### Operation

| Dato | Función propuesta |
| --- | --- |
| name | Folio interno automático, p. ej. INV-000001; serie global del modelo sin reinicio. |
| operationTypeId | Tipo de operación existente, obligatorio y autorizado. |
| companyId | Sucursal activa, resuelta y validada en servidor; ámbito de acceso propio. |
| warehouseId | Almacén obtenido del tipo y coherente con la sucursal. |
| type | Copia de receipt/delivery/transfer/opening/count del tipo, para conservar la clase del documento. |
| sourceLocationId | Origen de la operación; valor inicial del tipo, requerido al programar. |
| destinationLocationId | Destino; valor inicial del tipo, requerido al programar y distinto de origen. |
| state | Borrador, Programado, Confirmado o Cancelado; cambios mediante acciones autorizadas. |
| scheduledDate | Fecha/hora prevista DateTime, requerida al programar; contrato UTC y control en hora local del navegador. |
| documentDate | Día documental sin hora (Fields.Date), opcional y separado de la ejecución. |
| confirmedAt | Fecha/hora real del servidor, sólo al ejecutar e inmutable. |
| reference | Referencia externa opcional, sin implementar Compras/Ventas ni registro de comprobantes excepcionales. |
| openingReason | Motivo de apertura, obligatorio al confirmar opening; tracking e inmutabilidad del documento. |
| countReason / countStartedAt | Motivo del conteo/ajuste y fecha/hora real de captura de la base; inicio sólo por acción autorizada. |
| backorderPolicy | Copia de la política al crear; no editable manualmente. |
| backorderOfId | Vínculo opcional al documento del que procede el pendiente. |
| lineIds | One2many de OperationLine, inversa operationId; máximo inicial 50, el default vigente. |

El folio es del documento interno; se asigna por la infraestructura sequence
del proyecto al crear. No es el folio transcrito de un comprobante externo.
Verificar instalación del contador/core antes de sincronizar, sin asumir la BD
de otra máquina. [Contrato](../folios-secuencias.md).

Company/warehouse/type/política se obtienen y validan en servidor, no se confían
a datos enviados por el navegador. La copia preserva la clasificación aunque
cambie el catálogo. Cambiar operationTypeId en Borrador actualiza las copias y
revalida ubicaciones. Las ubicaciones son valores del documento, no related al
catálogo. Primera propuesta: ubicaciones comunes a todas las líneas; distribución
de una recepción a interna/cuarentena se incorporará al desarrollar ese caso,
con movimientos reales y sin duplicar cantidades recibidas.

No añadir currencyId: la moneda operativa acordada es MXN. La matriz se resuelve
desde la sucursal en servidor para costear; no ofrecer selección manual de matriz.
No usar active como sustituto de los estados de un documento.

### OperationLine

| Dato | Función propuesta |
| --- | --- |
| operationId | Many2one obligatorio al padre, Restrict; inversa de lineIds. |
| productId | Producto físico autorizado; servicios fuera de movimientos. |
| uomId | UdM del producto, copiada/validada en servidor y de lectura; sin conversiones. |
| plannedQuantity | Cantidad prevista, hasta seis decimales; positiva al programar. |
| doneQuantity | Cantidad a ejecutar antes de confirmar y ejecutada después; entre cero y la prevista. |
| inputUnitCost | Costo MXN por unidad para recepción de compra; hasta seis decimales, puede quedar pendiente en Borrador. |
| costReason | Motivo requerido si el costo de entrada es cero. |
| baseQuantity / baseStockVersion | Snapshot de físico y versión de ese producto/ubicación, sólo desde Iniciar conteo. |
| countedQuantity | Cantidad física contada; nullable pendiente, cero explícito; capturable En conteo. |

La UdM no se elige libremente por línea: debe coincidir con la del producto.
Si cambia Product.uomId antes de tener historial/planes, el borrador debe volver
a seleccionar producto para actualizar la UdM; guardar una copia anterior se rechaza. No duplicar companyId
en cada línea por anticipación: hereda alcance y validación del documento dueño.

El remanente de una confirmación es prevista menos ejecutada; no hace falta un
tercer input editable para capturarlo. Los importes/costos aplicados al confirmar
son datos del registro de movimientos/valoración posterior, calculados en servidor;
no permitir captura manual del AVCO de salida en inputUnitCost.

## Comportamiento del primer flujo

- Guardar Borrador guarda cabecera/líneas sin mover ni reservar existencias.
  Puede no tener líneas; debe satisfacer los campos estructurales requeridos.
- Programar exige tipo/empresa/almacén/ubicaciones válidos, fecha prevista y al
  menos una línea de producto físico con cantidad prevista positiva. Alimenta
  pronóstico, sin exigir stock suficiente ni ejecutar/reservar.
- En Programado se prepara doneQuantity. Cambiar plannedQuantity, producto o
  ubicaciones sigue requiriendo volver a Borrador antes de ejecución; no confundir
  captura de cantidad a ejecutar con modificación de la planificación.
- Confirmar exige alguna cantidad positiva, ninguna mayor a prevista, múltiplos
  exactos de quantityStep y referencias/permisos/revisión válidos. Sólo líneas
  ejecutadas positivas generan movimientos; se resuelven remanentes según política.
- Sumar ejecución por producto/origen antes de comprobar disponibilidad: dos
  líneas del mismo producto no pueden consumir dos veces el mismo stock. No
  imponer unicidad de producto por documento: puede haber líneas con costos distintos.
- Entradas de compra requieren costo explícito no negativo; cero con motivo.
  Entregas usan AVCO vigente; traslado interno conserva cantidad/valor total de
  matriz. Valores/AVCO internos con precisión/redondeo acordados en la guía de costeo.
- Ejecución, saldos, valoración y eventual backorder deben confirmarse en una
  transacción; lo confirmado queda inmutable. La acción Confirmar está integrada con los tres; ningún cambio manual de estado
  sustituye la ejecución.

Los primeros casos ordinarios no habilitan devoluciones especiales por elegir
una orientación del catálogo: entrada desde cliente/salida a proveedor deben
aplicar sus referencias/costo/permisos al incorporar esos flujos.

## Aperturas iniciales (2026-12-07)

Operation/OperationType/Movement admiten opening. El documento conserva folio,
líneas, auditoría, alcance y revisión, sin crear otro pipeline de documentos.
Destino interno del almacén/sucursal y origen vacío; un producto por documento,
cantidad inicial positiva y costo explícito no negativo, con motivo si es cero.
documentDate se presenta como Fecha de corte y openingReason explica la carga;
ambos obligatorios al confirmar. El día es documental: no altera la fecha real
del servidor ni permite cargar retroactivamente antes de operaciones existentes.

Auxiliar prepara/cancela el Borrador; Administrador confirma mediante la acción
tipada confirmarApertura. Se revalida grupo en servidor, incluidos endpoints
directos. La apertura pasa Borrador→Confirmado completa, copiando cantidad inicial
a ejecución desde el servidor. No admite ejecución manual, programación, forecast
previo, parciales ni backorders. La política copiada del tipo no participa en
este flujo. Sin costo/motivo/fecha/cantidad válidos, no se ejecuta ninguna línea.

Una apertura confirmada por producto/ubicación, reforzada con índice SQL parcial.
Se permiten varias ubicaciones/sucursales de la matriz hasta el primer movimiento
ordinario confirmado del producto. Ese historial bloquea nuevas aperturas en toda
la matriz incluso con stock cero; no bloquea otras matrices ni productos. La
validación global de integridad no concede lectura de operaciones/saldos ajenos.
Usa el mismo bloqueo producto/matriz que las ejecuciones ordinarias dentro de
Serializable: una carrera debe producir un orden válido o rechazar con rollback,
sin aceptar una apertura posterior al movimiento normal. No hay reintento ciego.

Movimiento opening sin origen, entrada al físico y al valor/cantidad AVCO mediante
la aritmética existente. Combinación de cantidad/costo de todas las aperturas en
la matriz produce el promedio ponderado inicial. Costo cero y redacción de
costos conservan las políticas del primer flujo. Confirmados y cancelados siguen
inmutables, con navegación a movimientos por Accesos relacionados. Correcciones
posteriores mediante nuevos ajustes trazables siguen pendientes.

Migraciones `20261207120000_inventory_opening_types` y
`20261207120100_inventory_openings` **aplicadas con aprobación en desarrollo Mac**.
Separadas para confirmar enums antes del CHECK/índice que usa opening. Contratos,
esquema/ledger y Prisma Client actualizados por sus generadores; no activar esta
versión en otra base sin las dos migraciones. Pruebas y activación vigentes
en [continuidad](../estado-proyecto.md).

## Conteos físicos y sus ajustes (2026-12-07)

Se reutilizan Operation/OperationLine y la clase count de OperationType/Movement;
no hay un modelo adicional de documentos. Una ubicación interna por documento
(sourceLocationId, del almacén/sucursal), con counterpart de tipo adjustment
(destinationLocationId) de la misma sucursal. Hasta 50 productos únicos, goods
con UdM vigente. Sólo se cuentan los incluidos, sin inferir cero para omitidos.

Flujo Borrador→En conteo→Confirmado o Cancelado. iniciarConteo para Auxiliar/
Administrador captura cantidades base/physicalVersion de Stock bajo lock, con
countStartedAt del servidor. No mueve ni reserva cantidades; puede materializar
saldo cero si no hay fila. En conteo congela identidad/líneas/ubicaciones y la
base; countedQuantity nullable permite distinguir pendiente de cero explícito.
Fecha documental y countReason son obligatorios al confirmar, sin retroactividad.
La vista muestra diferencia exacta y sólo los estados aplicables a la clase.

confirmarConteo sólo para Administrador, revalidado por el ejecutor de acciones.
Calcula diferencia contado−base en servidor. plannedQuantity/doneQuantity se
mantienen en cero durante captura y se asignan al valor absoluto de la diferencia
al confirmar; no se capturan ni se reinterpretan como planificación del conteo.
Una diferencia cero deja documento confirmado e historial sin Movement/Valuation
nuevos, y sin avanzar physicalVersion. Con cambios, cada línea genera un movimiento
positivo tipo count: faltante Interna→Ajuste; sobrante Ajuste→Interna. Se preservan
los planes existentes y se ajusta forecast sólo por la variación del físico.

physicalVersion se incrementa por el motor sólo si cambia el físico de esa
combinación. Antes de escribir se compara versión y cantidad base, bajo los
mismos locks de valoración/saldo de las operaciones ordinarias y Serializable.
Un cambio físico intermedio invalida el conteo aun si el saldo regresa al mismo
número. Cambios sólo de costo/forecast u otras ubicaciones no lo invalidan.
No se recaptura ni modifica silenciosamente la diferencia. Volver a Borrador,
con confirmación de pérdida de captura, limpia inicio/base/versión/contados;
Iniciar conteo genera otra base y exige recuento físico. No hay reservas, estado
Programado, parciales ni backorders. Conservar datos ya guardados ante rechazo.

Faltante al AVCO vigente y consumo del residuo al agotar matriz; sobrante al mismo
promedio interno de doce decimales, conservándolo. Valor = cantidad×promedio,
redondeado a doce con mitades alejándose de cero; si no hay existencia en matriz,
costo explícito a seis, cero con motivo, igual a las entradas iniciales. Promedio
existente cero es válido. El costo de reemplazo de la línea sólo se aplica en
ausencia de existencia, sin publicar cantidades/valor de otras sucursales.

Conteo, movimientos, saldos, revisión física y AVCO se confirman o revierten juntos.
Cambios tardíos de permiso y carreras no dejan ajustes parciales; sin reintentos
ciegos. Confirmados/cancelados inmutables. Guardas de catálogos cubren conteos
activos/confirmados aun sin Movement, evitando reinterpretar unidad o identidad.
physicalVersion se mantiene en el motor, sin un trigger global para escrituras
SQL externas; las cargas futuras deben reutilizar servicios y acciones.

Cambios sólo de costo, correcciones de valoración y vínculo explícito de reversión
son pendientes separados. Esta clase ajusta físico por conteo; no implementa esas
reglas ni habilita tránsito/devoluciones/valoración avanzada.

Migraciones `20261207130000_inventory_count_types` y
`20261207130100_inventory_counts` aplicadas con aprobación en desarrollo Mac
el 2026-12-07; no asumir otras máquinas/producción. Sólo enums,
columnas opcionales/default y CHECKs; el historial real, pruebas/ensayo y aprobación
se documentan en [continuidad](../estado-proyecto.md). Ejemplo de uso en
[Inventory](../../src/modules/inventory/README.md#conteos-y-ajustes-físicos).

## Integración con el framework

- Padre e hijo registrados; Inventory depende directamente de Product y Company. Dependencia no concede permisos ni asigna usuarios.
- Reutilizar [One2many](../lineas-one2many.md): edición inline y guardado del
  documento en Serializable. MinRows de colección permite Borrador vacío; mínimo
  de una línea válida se exige al programar, no por un minRows global.
- Líneas heredan acceso del padre, manteniendo CRUD propio; escrituras directas
  del hijo deben revalidar estado/revisión/reglas del padre. Distinguir quitar
  línea en Borrador de eliminar documento; no habilitar borrados por anticipación.
- Consulta lee cantidades sin costos; Auxiliar/Administrador según política
  operativa acordada. Aplicar permisos de campo en servidor también en líneas,
  historial y colecciones. No usar sensitive:true en hijos One2many ni limitarse
  a ocultar columnas. [Contrato](permisos-campos.md).
- Reutilizar acciones tipadas para programar/confirmar/cancelar/reprogramar/volver
  a Borrador. Revalidar en backend; un Field readonly o statebar no autoriza una transición.

## Navegación relacionada

Operation declara en TSX un dropdown ModelRelatedLinks con Pendientes
(backorderIds) y Movimientos (movementIds), sustituyendo esas colecciones visibles.
Contadores/destinos autorizados en servidor, cero deshabilitado, uno formulario y
varios lista filtrada; disponible tras guardar y respetando el guard de borrador.
No cambia las líneas editables ni añade campos SQL. [Contrato](../lineas-one2many.md#accesos-relacionados-2026-12-06).

## Saldos, acceso y ejecución implementados

Stock mantiene cantidades exactas por producto/ubicación: físico, por llegar,
por salir y pronóstico físico+entradas−salidas. Sólo planes Programados afectan
pendientes; confirmar/cancelar/volver a Borrador los retira. No hay reservas ni
consulta por horizonte temporal aún. Una fecha vencida se conserva hasta reprogramar.

Valuation mantiene cantidad/valor/AVCO por producto/matriz; Movement registra
cada línea positiva confirmada con costo aplicado, orden y fecha real. Ambos y
Stock rechazan escrituras/borrados directos incluso de superusuario. Lectura de
AVCO para Auxiliar/Administrador no publica cantidad, valor total ni secuencia
compartida entre sucursales. Consulta no lee costos ni motivos de costo gratuito.
Restricciones mínimas en access.fieldPolicies se aplican también a relaciones e
historial; restricciones adicionales del gestor se combinan con OR.

Confirmar bloquea filas de saldo y costo en orden estable y revalida en
Serializable. Agrega consumos por producto/origen para evitar sobreconsumo con
líneas repetidas. Se guarda cantidad real, costo aplicado, movimientos, estado y
nuevo pendiente dentro de la misma transacción; error tardío revierte todo.
No se reintentan automáticamente acciones ante conflicto de concurrencia.

Compra exige proveedor→interna y entrega interna→cliente; se bloquean las
orientaciones de devolución hasta integrar referencias/costos propios.
Traslado exige internas de la misma sucursal, sin alterar cantidad/valor total
ni AVCO de matriz. El catálogo de tipos puede conservar configuraciones futuras;
no convierte esos flujos en operaciones habilitadas.

## Verificación y pendientes

`test:inventory` comprueba aritmética exacta y guardas de documentos.
`test:inventory:integration` crea un esquema PostgreSQL aislado, carga estructura
actual y CHECKs preparados, verifica flujo, permisos, rollback y concurrencia y
lo elimina al terminar. No carga datos en el ERP. Aplicación real de migración y
revisión del navegador se registran por separado en continuidad.
Envío/recepción de tránsito implementados, pendientes de activar según continuidad.
Pérdidas/recuperaciones, rechazo/retorno, cuarentena, devoluciones y correcciones
sólo de valoración siguen pendientes, al igual que valoración avanzada y contabilidad.
Conteos/ajustes físicos y aperturas están activados en desarrollo Mac según continuidad.

## Pendiente: cargas masivas tras madurar Productos e Inventario (2026-12-07)

Acuerdo con el usuario: desarrollar las cargas masivas después de madurar los
módulos de Productos e Inventario, sobre sus flujos básicos y contratos ya
probados. Por ahora sólo se registra la necesidad; no activa transferencias,
permisos ni desarrollo. Valoración avanzada sigue en su fase diferida; no se
convierte en requisito nuevo para comenzar las cargas.

La necesidad de migración inicial comprende dos cargas coordinadas:

- Catálogo de productos: SKU, nombre, tipo, UdM y categoría opcional; resolver o
  cargar primero los catálogos necesarios y definir sus claves de referencia.
- Existencias iniciales mediante aperturas: producto, sucursal, ubicación,
  cantidad, costo/valor de origen, fecha de corte y motivo. Conservar cantidad por
  ubicación y valoración/AVCO por producto/matriz según el contrato vigente.
  Migrar saldos al corte no requiere reconstruir el historial completo anterior.

Si el origen tiene costos distintos por almacén/sucursal, definir cómo conservar
sus cantidades y valores para obtener el promedio ponderado de la matriz.
Recibir también valor total de origen cuando esté disponible: un promedio
mostrado redondeado puede perder precisión. La apertura actual captura costo a
seis decimales e internamente calcula a doce; resolver diferencias de precisión
antes de afirmar una migración fiel, sin cambiar ese contrato por esta nota.

Al diseñar, acordar plantillas y formatos, claves inequívocas (en especial de
ubicaciones), conciliación, límites, lotes, reanudación y duplicados. Preparar y
revisar antes de la confirmación autorizada, completando las aperturas del producto
en su matriz antes de iniciar operaciones ordinarias. Evaluar reutilizar los
servicios de transferencias; hoy Productos y Aperturas no lo tienen habilitado.
Ninguna carga debe escribir directamente Movement/Stock/Valuation ni conceder
lectura de costos/cantidades fuera de las políticas vigentes.

La importación/exportación de operaciones para el trabajo cotidiano se conserva
como necesidad separada en la sección siguiente, también diferida hasta madurar
ambos módulos. Al retomarlas se concretará su alcance con el usuario; no hay
layout definitivo ni decisión de confirmación masiva por este registro.

## Pendiente: layout de importación/exportación de movimientos (2026-12-07)

Solicitado por el usuario: ayudar a implementar exportación e importación de
movimientos de Inventario mediante un layout. Registrar este pendiente no inicia
su desarrollo ni habilita transfer en los modelos actuales.
El usuario acordó posponer también este trabajo hasta madurar Productos e
Inventario; distinguirlo de la carga inicial de catálogo/saldos descrita arriba.

Al retomarlo, precisar qué representa «movimientos» en el archivo: documentos
Operation con sus líneas, consulta de Movement confirmado o ambos con layouts
distintos. Definir formato (p. ej. Excel/CSV), columnas, claves de productos/
ubicaciones/tipos, cabecera y líneas, campos obligatorios y tratamiento de costos
según permisos. Acordar si la importación sólo prepara borradores o incluye una
confirmación explícita por el flujo autorizado; no hay decisión de esa mecánica
por esta nota. Evaluar reutilizar el [contrato de transferencias](../importar-exportar-listas.md)
y sus servicios, sin asumir que basta activar transfer sobre Movement.

Criterios al implementar:

- Layout documentado con plantilla y ejemplos; definir claves y política de
  duplicados/reimportación para evitar duplicar ejecuciones.
- Revisión previa a las escrituras y errores identificables por fila/documento;
  acordar límites y atomicidad del lote sin omitir validaciones del modelo.
- Exportar sólo datos legibles del alcance autorizado; respetar sucursal/matriz,
  campos sin lectura y permisos explícitos de importar/exportar.
- Importar a través de operaciones y acciones autorizadas, conservando UdM,
  disponibilidad, costo explícito, AVCO, revisión, concurrencia y trazabilidad.
  No editar/cargar directamente Movement, Stock o Valuation ni reutilizar el
  archivo para reescribir documentos confirmados.

Sin layout definitivo, código, nuevos permisos, cambios de esquema ni migraciones
por esta anotación. Este trabajo se retomará expresamente con el usuario.
