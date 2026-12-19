# Solicitudes de traspaso desde destino

Política aceptada e implementación activada el 2026-12-16 en desarrollo Mac, con
autorización SQL separada del usuario. No asumir activación en otras bases o máquinas.

## Participantes y visibilidad

Un documento solicita mercancía desde un almacén de la sucursal receptora hacia
una sucursal abastecedora de la misma matriz. Cualquiera puede asumir cada papel en
documentos distintos. Matriz/CEDIS operativo se representa como sucursal; no se
habilitan operaciones sobre empresas raíz. El selector remoto sólo publica ID y
nombre de sucursales activas hermanas, hasta 200; no almacenes ni saldos remotos.

Borrador y cancelado sin solicitar sólo visibles para quien solicita. La fecha
real de solicitud la establece el servidor y no es editable. Desde Solicitada lo ven las dos sucursales;
ninguna tercera, aunque comparta matriz o use cuenta superadministradora. La regla
global tiene bypassAdmin=false. Las líneas heredan las reglas del padre también
para superusuarios, incluidas URL/servicio directo, lista, búsqueda, lookup e historial.
Contadores, accesos relacionados y enlaces reautorizan padre y destino. No se
amplían las reglas de almacenes, ubicaciones, stock, valoración o documentos INV:
los documentos locales siguen perteneciendo a su sucursal.

Los traslados vinculados son visibles para ambos participantes desde Borrador,
incluidos cancelados; un traslado ordinario conserva su visibilidad anterior.
El único dato añadido a BranchTransfer es requestId opcional. Los anteriores
permanecen sin solicitud y conservan folio y comportamiento.

## Flujo y permisos

| Estado/acción | Quién y efecto |
|---|---|
| Borrador | Auxiliar/Administrador receptor elige su almacén, sucursal abastecedora, referencia, fecha requerida y hasta 50 productos físicos únicos con UdM vigente. |
| Solicitar | Receptor envía cantidades positivas y congela referencias/productos/solicitado. El almacén debe contar con Recepción activa. |
| Solicitada | Administrador abastecedor captura Autorizado por línea, entre cero y solicitado, respetando paso UdM. Lo aún no confirmado puede editarse. |
| Autorizar | Sólo Administrador abastecedor; al menos una línea positiva. Confirma la autorización y pasa a Autorizada. Una línea cero queda sin autorizar. |
| Rechazar | Sólo Administrador abastecedor, con motivo; conserva lo pedido y pone autorización en cero. Estado Rechazada. |
| Cancelar | Auxiliar/Administrador receptor, sólo Borrador/Solicitada, con motivo. No modifica movimientos ni mercancía enviada. |
| Generar traslado | Auxiliar/Administrador abastecedor elige tipo/localización propios y A asignar por línea. Crea un TRF Borrador vinculado y conserva las cantidades asignadas. Fechas del borrador se pueden completar allí antes de programar. |
| En atención | Hay al menos un traslado asociado; puede atenderse con varios parciales. Cancelar un traslado no enviado libera su asignación y permite generar otro. |
| Cerrar cantidades pendientes | Administrador de cualquiera de las dos participantes, con motivo. Cierra sólo autorizado aún sin asignar. Si está asignado a un TRF no enviado, origen debe cancelarlo primero. Nunca cancela mercancía enviada. |
| Completada | Derivada: todo lo autorizado está asignado o cerrado y todos los TRF están Completados/Cancelados. Recibir o resolver diferencias se realiza por el flujo existente. |

Consulta puede leer los documentos participantes, sin acciones ni cambios. Permisos
CRUD y acciones del servidor se revalidan; la interfaz no concede permisos. No se
asignan grupos/sucursales a usuarios automáticamente.

## Cantidades y trazabilidad

Cada línea distingue solicitado, autorizado, A asignar, asignado, enviado, recibido
y autorizado pendiente cerrado. Las tres cantidades de seguimiento se calculan de
los TRF vinculados, bajo el mismo bloqueo de solicitud:

- Asignado = suma previsto − demanda retirada de los TRF no cancelados.
- Enviado/recibido = suma de sus hechos ejecutados, sin volver a mover inventario.
- Autorizado sin asignar = autorizado − asignado − pendiente cerrado.

A asignar no es una reserva; se pone en cero al generar el documento para evitar
repetir la selección. No puede exceder el remanente. Los productos, UdM, cantidades
previstas, destino y vínculo de un TRF generado son inmutables desde Borrador.
Para corregir la asignación, cancelar ese TRF y generar otro desde la solicitud.
Tipo/localización de origen y fechas conservan su preparación normal antes de
programar; el servidor valida que pertenecen a la abastecedora.

Un envío parcial reutiliza el backorder existente. El original retira su demanda
no enviada y el backorder hereda la solicitud, conservando la misma asignación total.
Nunca se suma dos veces ese remanente. Si el envío retira la demanda sin backorder,
la asignación liberada queda disponible en la solicitud hasta atenderla o cerrarla.

Completada no significa que recibido sea igual a solicitado: puede haber autorización
parcial, cierre motivado o diferencias resueltas. Una recuperación posterior a un
cierre de tránsito puede reabrir En atención hasta recibir la mercancía recuperada.
Se conserva el historial de esos cambios y la cantidad realmente recibida.

Solicitar/autorizar/asignar no mueve físico, valor ni pronóstico. Programar el TRF
usa el pronóstico ordinario; Enviar valida existencias y produce el movimiento.
Recibir ingresa en Recepción; revisión y Enviar a ubicación siguen intactos.
La disponibilidad del abastecedor se comprueba al enviar; no se reserva por pedir.
Las sugerencias de reabastecimiento no generan solicitudes automáticamente.

## Integridad y operación

Nuevo folio: código sucursal receptora/código almacén receptor/SOL-000001, serie por
prefijo sin reinicio, seis dígitos mínimos. Usa el mismo motor del ERP. Accesos
relacionados → Traslados vinculados lleva al flujo operativo existente. Almacenes,
sucursales, tipos y ubicaciones usados como claves opacas tienen guardas de borrado
/identidad; productos/UdM con solicitudes publicadas conservan tipo/unidad y pasos
sólo refinables según la política existente.

Transacción Serializable y bloqueo de solicitud para generar, liberar o cerrar.
Cantidades derivadas y estado se sincronizan al guardar un TRF o resolver tránsito;
las revisiones y el historial se actualizan. NoRead/NoWrite aplicables o reglas que
ocultan documentos necesarios rechazan la operación completa en lugar de producir
un seguimiento incompleto. El guardado normal no permite falsificar hechos ni
invocar acciones internas desde JSON.

Migración `20261216120000_inventory_transfer_requests`: enum de estado, tablas de
solicitud/líneas, relación opcional de TRF, referencias Restrict, unicidad de producto
por solicitud, checks de cantidades/participantes y triggers de ámbito/asignación.
La comprobación diferida de asignaciones permite dividir atómicamente un envío
parcial sin exceder lo autorizado al confirmar la transacción. El trigger de enlace
impide cambiar requestId tras crear un TRF. No crea solicitudes ni modifica saldos,
valoración, folios o documentos antiguos, salvo añadirles el vínculo null.

Código del framework: se corrigió el retorno anticipado para superusuarios en
`authorizeModel` cuando existe propietario One2many; ahora heredan sus reglas
no evitables. El bypass ordinario sigue vigente cuando el padre no tiene esas reglas.
Esta corrección cierra la consulta directa de líneas ocultas por la sucursal del padre.

## Verificación y siguientes pasos

`npm run test:inventory:requests:integration` prueba en esquemas aleatorios
desechables: lote de 50 productos, roles, solicitud/autorizar parciales, inmutabilidad, envío parcial y
backorder, recepción, liberación al cancelar, cierre motivado, rechazo, cancelación
previa, generación concurrente, rollback, NoRead, pérdidas/recuperaciones y aislamiento
incluidos ID, historial, lookup, contadores y enlaces. Ensaya migración sobre
predecesor poblado y comprueba diff Prisma. Pruebas de Accesos cubren la herencia
para superusuarios. Estado de ejecución/activación por máquina en continuidad.

La conexión desde reabastecimiento se implementó el 2026-12-18: Crear solicitud
prepara por acción explícita un borrador por el faltante, sumando cobertura entre
todas las abastecedoras y reutilizando borradores existentes. Conserva revisión y
Solicitud explícita, sin reservas. Las solicitudes manuales adicionales siguen
permitidas. Política, seguridad, concurrencia y pruebas en
[Crear solicitud y cobertura](reabastecimiento-inventario.md#crear-solicitud-y-cobertura-de-pendientes-2026-12-18).
Aceptación visual de esta conexión a cargo del usuario. Compras, solicitudes entre
matrices, reservas y sugerencias de abastecedor siguen diferidas.
