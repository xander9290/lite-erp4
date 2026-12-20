# Mínimos, máximos y sugerencias de reabastecimiento

Política aceptada el 2026-12-14. Implementación activada en desarrollo Mac con
autorización SQL separada el mismo día; no asumir otras bases o máquinas. No es un módulo de Compras. Desde el 2026-12-18 permite preparar solicitudes explícitamente y, desde el 2026-12-20, órdenes de compra, según las políticas siguientes.

## Reglas

Inventario → Configuración → Reabastecimiento administra una regla por producto
físico y almacén. La unicidad incluye reglas inactivas. Administrador configura;
Auxiliar sólo consulta; Consulta no recibe acceso a estas reglas o sugerencias.
No se asignan usuarios, grupos ni sucursales automáticamente.

Mínimo no negativo y máximo estrictamente mayor; ambos respetan el paso vigente de
la UdM del producto, con seis decimales y aritmética exacta. El máximo es objetivo,
no un límite físico que impida recibir más. Almacén/producto/UdM activos para reglas
activas. No añade mínimos por ubicación, categoría, empresa matriz o producto global.

Abastecimiento: Compra o Traslado. Compra no admite almacén abastecedor; Traslado
requiere otro almacén activo de la sucursal. El catálogo de almacenes conserva su
aislamiento actual: no se habilitan referencias generales a almacenes de otras
sucursales. La selección de sucursal abastecedora remota se prepara en las
[solicitudes de traspaso](solicitudes-traspaso.md); la conexión explícita desde estas reglas está implementada; el tránsito remoto ya enviado sí participa en el cálculo del destino.
No se comprueba disponibilidad del abastecedor ni se reservan cantidades.

## Cálculo

- Disponible: sumar físico del producto en ubicaciones internas del almacén,
  conforme a la disponibilidad vigente de Inventario; no descuenta planes de salida.
- Recepción, cuarentena, agrupaciones, tránsito y ubicaciones externas no suman
  disponible. El formulario muestra lo que sigue en Recepción como contexto.
- En camino: sumar `incomingQuantity` de líneas de traslados **ya enviados**, en
  estado En tránsito, hacia este almacén/sucursal/matriz. Es remanente recibible:
  excluye recibido, rechazado y perdido, incorporando recuperaciones recibibles.
  No se suma todo el tránsito físico ni demanda programada aún sin enviar.
- Cantidad considerada = disponible + en camino.
- Si considerada ≤ mínimo, sugerir máximo − considerada; si no, cero. Redondear
  hacia arriba al paso de UdM cuando un saldo histórico no sea múltiplo exacto.
- Productos/almacenes/UdM inactivos o pasos incompatibles muestran situación de
  revisión sin sugerir compras. Reglas inactivas no proponen reposición.

Ejemplo: mínimo 10, máximo 30, disponible 8 y en camino 12 → considerada 20,
sugerencia cero. Disponible 8 y en camino cero → sugerencia 22. Las 5 unidades
que pudieran estar en Recepción siguen excluidas hasta revisión y acomodo.
Esto puede volver a proponer mercancía mientras lo recibido permanece sin liberar;
el usuario decide y no se crean documentos automáticamente.

Compras programadas y salidas programadas no se incluyen: son pronóstico, no
mercancía enviada ni reservas. El módulo futuro de Compras deberá definir evidencia
de envío y evitar contar dos veces una misma reposición antes de ampliar la fórmula.

## Consulta y seguridad

Inventario → Consultas → Sugerencias de reabastecimiento muestra reglas activas,
disponible, en camino, cantidad sugerida, situación y abastecimiento. Cero significa
que no hay propuesta. Filtros/orden sólo sobre campos persistentes publicados;
los cálculos no tienen filtro/orden SQL. Incluye reglas sin stock (saldo cero).

El formulario separa configuración izquierda y consulta derecha. La consulta usa la
**regla guardada**, se carga al abrir y tiene Actualizar sugerencia; después de
editar se debe guardar y actualizar. Incluye UdM, Recepción y cantidad considerada.
No usa la acción de onchange para un Auxiliar sin escritura: una acción readonly
reautoriza el ID, sucursal y campos, y ejecuta el mismo cálculo en RepeatableRead.
No es un monitor automático ni una promesa de disponibilidad posterior.

El servicio y los agregados revalidan acceso a regla, stock, ubicaciones, almacén,
producto/UdM y coordinadores/líneas de tránsito. NoRead bloquea sus derivaciones.
Cuando reglas de registro ocultan parte de los saldos o del tránsito relevante,
se rechaza la consulta completa en lugar de presentar totales incompletos. La regla
de sucursal no tiene bypass de superusuario. No publica costos ni stock del emisor.
No guarda sugerencias ni genera movimientos, reservas u órdenes. Sólo la acción explícita Crear solicitud guarda un borrador de solicitud.

## Activación y verificación

Migración nueva `20261214120000_inventory_replenishment`: enum Compra/Traslado,
tabla de reglas, índice único almacén/producto, referencias Restrict, comprobaciones
de límites/origen y trigger de pertenencia de almacenes a sucursal. No modifica
existencias, valoración, folios, documentos o reglas existentes. No crea reglas.

Pruebas focalizadas: `npm run test:inventory:replenishment:integration` usa esquemas
aleatorios desechables, ensayo sobre predecesor poblado y diff Prisma. Aritmética:
`node --conditions=react-server --import tsx --test src/modules/inventory/lib/replenishment-values.test.ts`.
Evidencia de ejecución y activación en [continuidad](../estado-proyecto.md).
Aceptación visual a cargo del usuario. Capacidad/reparto y mínimos por necesidades sectoriales siguen diferidos.


## Crear solicitud y cobertura de pendientes (2026-12-18)

Desde Sugerencias de reabastecimiento, **Revisar / Crear solicitud** abre el detalle;
el formulario de la regla ofrece el mismo cálculo. Se muestran **Reposición
sugerida / Cubierto por solicitudes / Falta solicitar**. La consulta de cobertura
se hace al abrir el detalle y al actualizar, evitando una consulta adicional por
cada fila de la lista. Se usa siempre la regla guardada.

La identidad de cobertura es sucursal receptora + almacén destino + producto;
se suman todas las abastecedoras, sin duplicar por elegir otra sucursal:

- Borrador: no suma cobertura; permite continuar uno existente, incluso manual o
  con varios productos, sin modificar sus líneas. Si hay varios, se muestran todos;
  el servidor reutiliza el más antiguo al crear desde una consulta desactualizada.
- Solicitada: suma cantidad solicitada, pendiente de decisión.
- Autorizada / En atención: suma el remanente positivo de autorizado − cerrado −
  enviado. Lo asignado a TRF aún no enviado conserva cobertura en la solicitud.
- Rechazada / Cancelada / Completada: no aportan cobertura pendiente.

Lo enviado ya participa en el cálculo físico mediante su remanente recibible en
camino y no se suma otra vez a la cobertura. Las cantidades recibidas, rechazadas
o perdidas se manejan por las reglas físicas y de tránsito existentes. No se altera
el mínimo inclusivo ni el cálculo físico: falta solicitar = máximo(0, sugerido −
cubierto). Ejemplo: sugerido 22 y solicitadas abiertas 12 → falta solicitar 10.
Si el faltante es cero, no se crea otra solicitud y se ofrecen las abiertas.

**Crear solicitud** permite elegir una sucursal hermana activa y **Preparar
borrador**. Esta selección explícita no cambia el abastecimiento Compra/Traslado
local configurado en la regla ni amplía el catálogo de almacenes remotos. El
borrador precarga producto, UdM vigente, almacén receptor, referencia
Reabastecimiento y cantidad faltante. El operador lo revisa, puede ajustarlo y
usa Solicitar por separado. Las solicitudes manuales adicionales siguen permitidas;
no se impone esta sugerencia como límite global de demanda.

Al preparar, el servidor relee regla, saldos, tránsito y solicitudes en una única
transacción Serializable, con lock de la regla única por almacén/producto.
No acepta una cantidad calculada por el navegador. Si ya hay borrador lo devuelve;
si otra solicitud/entrada cubrió la necesidad, devuelve el detalle actualizado sin
crear. Los conflictos SSI permiten hasta tres intentos completos. Los permisos y
NoRead/NoWrite se revalidan y se rechazan coberturas parciales por reglas de registro.
No modifica existencias, valoración ni reservas y no envía la solicitud. Los enlaces
usan rutas fijas del registro de modelos y la navegación conserva la protección
de cambios sin guardar; si el usuario decide quedarse, puede abrir luego el borrador
ya preparado.

No hay migración nueva: se reutilizan solicitudes, líneas y auditoría existentes.
Verificación en desarrollo Mac del 2026-12-18: TypeScript y 26 pruebas unitarias
aprobados; integración focalizada en esquema temporal desechable aprobada con
cobertura entre abastecedoras, estados, exclusión de lo enviado, borradores,
concurrencia de dos actores/abastecedoras, revalidación, solicitudes manuales,
NoRead/NoWrite, aislamiento y ausencia de movimientos/cambios de existencias.
Comando: `npm run test:inventory:replenishment-requests:integration`.
El usuario confirmó el funcionamiento en navegador el 2026-12-18 (confirmación
general, sin detalle por caso). Sin SQL aplicado a tablas del ERP, commit ni push.


## Cobertura de Compras (2026-12-20)

Compras extiende la regla con métodos, sin que Inventario dependa de Compras. El detalle
suma **Cubierto por compras** (pendiente de órdenes por autorizar, confirmadas o recibidas en
parte, del mismo almacén y producto de la sucursal) y muestra **Falta cubrir** = sugerido −
solicitudes − compras. La fórmula física, el mínimo inclusivo y la lista no cambian. Sin
acceso completo a esas órdenes, el faltante no las descuenta y lo dice. Una regla de
abastecimiento Compra prepara el borrador de la orden; contrato en
[Compras](../../src/modules/purchase/README.md#desde-reabastecimiento-fase-3-2026-12-20).
