<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Entornos y base de datos

- La separación por ambientes (.env.development.local/.env.production.local, comandos db:check/*:production y compose de producción) se revirtió el 2026-11-17 a petición del usuario; la estrategia nueva se acordó el 2026-11-17 y está pendiente de implementar: bases por entorno (no por rama), producción en Docker Compose sólo en la máquina Windows (carpeta aparte con `main`), Mac sólo desarrollo, `APP_ENV` y helper único de configuración, sin credenciales de producción en carpetas de trabajo. Vigente: una sola `.env.local` con la base de desarrollo, que leen Next, Prisma (prisma7.config.ts) y los scripts. No crear otros `.env.*` ni desplegar a producción hasta acordar la estrategia. Estrategia, implementación propuesta y criterios en [Estrategia de entornos](docs/ideas/entornos-bases.md). Las bases/contenedores existentes de cada máquina no se borraron; no tocarlos sin aprobación.

## Continuidad entre agentes y máquinas

- Redis (2026-12-12): el usuario pide recomendarlo proactivamente cuando una
  necesidad concreta del ERP lo justifique, por ejemplo caché con beneficio medido,
  colas de trabajos o coordinación de sesiones/límites entre varias instancias.
  Explicar el problema observado, las alternativas y el costo operativo antes de
  proponer su incorporación. No instalarlo por anticipación ni sustituir PostgreSQL
  como fuente oficial de existencias y movimientos. Es un criterio de seguimiento
  del proyecto, sin automatización periódica ni implementación solicitada ahora.

- Pruebas a cargo del usuario (2026-12-18): el agente sólo implementa; el usuario
  ejecuta todas las pruebas, automáticas y en navegador, también de backend. El
  agente no ejecuta unitarias, integraciones, TypeScript, lint ni builds salvo
  petición expresa; al terminar indica qué probar: comandos exactos, pasos en
  navegador y resultado esperado. Sigue escribiendo/adaptando pruebas cuando el
  cambio lo requiera y declara lo no verificado hasta que el usuario confirme.
  Sustituye lo relativo a verificaciones del acuerdo del 2026-12-12 siguiente;
  SQL, commit, push y producción conservan su autorización separada.

- Trabajo de frontend (2026-12-12): por decisión del usuario, el agente implementa
  los cambios y el usuario realiza las pruebas y comprobaciones en el navegador
  para reducir uso y tokens. No abrir/controlar el navegador ni repetir pruebas
  visuales salvo petición expresa. Limitar verificaciones automáticas al mínimo
  estático necesario; no ejecutar por rutina builds o regresiones completas por
  ajustes visuales. No dar por comprobado manualmente un cambio hasta que el
  usuario lo confirme. Esto no modifica las verificaciones necesarias de negocio,
  integridad o migraciones cuando el cambio también afecte al backend.
  Comandos: el agente ejecuta los necesarios. Desde el 2026-12-19 el usuario inicia y
  reinicia dev; el agente no lo hace y sólo avisa cuándo hace falta reiniciarlo. Migraciones, commit,
  push y producción conservan la autorización separada acordada. El usuario
  confirmó también esta distribución de trabajo el 2026-12-12.

- Delegación vigente (2026-12-06): el usuario encarga al agente completar los
  pendientes del inventario básico; ya no requiere ejercicios manuales campo por
  campo en este módulo. La tutoría del framework se retomará al crear un módulo
  personalizado. Implementar y verificar el alcance operativo/AVCO acordado;
  conservar valoración avanzada diferida, revisión de migraciones y autorización
  separada de commit/push/producción. Esta decisión sustituye las pausas de tutoría
  de Inventario descritas en los estados anteriores.

- Aprendizaje posterior (2026-12-06): al finalizar Inventario y Productos,
  realizar ejercicios prácticos guiados para conocer el flujo del framework,
  retomando la creación de un módulo personalizado. Recorrer modelos/relaciones,
  permisos, vistas, hooks/validaciones, acciones y sincronización; el usuario
  participa en los ejercicios. Conservar la delegación actual de implementación
  hasta completar ambos módulos; no iniciar todavía esa nueva tutoría.

- Criterio de producto (2026-11-30): desde esta fecha, pensar cada desarrollo
  como parte de un ERP básico adaptable a distintos tipos de empresa, no sólo al
  ejemplo de tutoría. Sugerir proactivamente también los detalles pequeños que
  falten: datos, reglas, permisos, experiencia de uso, integridad, trazabilidad y
  operación. Distinguir lo básico necesario, lo configurable y las necesidades
  sectoriales; explicar prioridades y consecuencias sin prometer cobertura
  universal. Revisar decisiones previas si limitan esa adaptabilidad y presentar
  alternativas. Esta instrucción amplía el análisis y las sugerencias; conservar
  el ritmo de tutoría paso a paso y no implementar modelos, cambios de negocio,
  migraciones o funcionalidades futuras por anticipación.

- Al comenzar, leer este archivo, el [README](README.md) y [el estado del proyecto](docs/estado-proyecto.md); seguir las guías relevantes y contrastar la documentación con el estado de Git y el código antes de asumir qué está implementado. Resumir brevemente lo entendido, las dudas y el siguiente paso al retomar una tarea.
- Mantener aquí las reglas y decisiones duraderas; registrar el avance actual, verificaciones, pendientes y siguiente paso en `docs/estado-proyecto.md`. Las explicaciones técnicas corresponden a sus guías en `docs/`. Enlazar en lugar de duplicar y corregir indicaciones obsoletas al detectarlas.
- Tamaño de continuidad (2026-12-17): mantener `docs/estado-proyecto.md` por debajo
  de 32 KiB, sólo con estado vigente, pendientes y punto de retoma. Conservar el
  detalle anterior en `docs/estado-proyecto-historial/`, con índice y partes de
  menos de 128 KiB. Ajustar enlaces relativos/al ancla al trasladar secciones;
  no borrar evidencia ni volver a acumular el historial completo en el resumen.
  Esta estructura evita el límite de lectura completa de 512.000 bytes de algunos
  agentes; pedir menos líneas no evita ese límite por archivo.
- Al terminar cada tarea, actualizar los documentos afectados y el estado de continuidad cuando cambie el avance. Distinguir código existente, comportamiento comprobado, comprobaciones históricas y propuestas; incluir fecha, alcance de las verificaciones y limitaciones. Registrar oportunidades de simplificación con motivo y criterio de aceptación. No convertir el estado en una transcripción del chat ni guardar secretos o datos personales.
- La continuidad entre máquinas depende de compartir código y documentación mediante Git. No asumir que procesos locales, dependencias, configuración privada, base de datos o pruebas ejecutadas en otra máquina están disponibles o vigentes en la actual. Commit, push y pull se realizan cuando el usuario los autorice; esta pauta no los ejecuta automáticamente.

## Cajón de aplicaciones

- Condiciones comerciales (2026-12-18): el usuario aprobó doce políticas de clientes y
  proveedores: perfiles en un mismo contacto, condiciones capturadas en
  el propio contacto (2026-12-19, ya no por matriz ni en registro aparte), sólo
  Administrador las cambia, documentos con copia de lo pactado, crédito de cliente que
  detiene la venta a crédito y de proveedor que sólo avisa, descuento habitual separado
  de las condiciones de pago. Éstas (2026-12-19) se capturan a mano por líneas (concepto,
  días, descuento), son opciones para el total, se calculan al confirmar la orden y se
  recalcularán con la fecha de la factura; pestaña «Condiciones de pago» en ambas. Además,
  catálogo Términos de pago (nombre y días tras la factura) elegido por proveedor y cliente. Primer bloque en
  código el 2026-12-18; activación en continuidad. [Políticas](docs/ideas/condiciones-comerciales.md).
- Compras (2026-12-18): el usuario reafirma que el ERP debe tener lo básico pero
  esencial y que Odoo es referencia, no modelo a imitar; aplicarlo al proponer
  alcance de cualquier módulo. Orden por sucursal activa: Auxiliar prepara,
  Administrador confirma; precios por proveedor compartidos por matriz; sólo MXN;
  sin recibir de más; faltantes pendientes en la orden, nunca también como
  backorder de Inventario; servicios sin Inventario; Consulta sin precios.
  Empaques e impuestos se copian en la línea y las acciones conservan lo guardado.
  Recepción (2026-12-19) desde la orden: cada llegada crea un INV confirmado hacia Recepción al
  costo de la orden; sólo Administrador cierra faltantes. Desde Reabastecimiento (2026-12-20) lo
  pedido por autorizar/recibir cubre la sugerencia y una regla de Compra prepara el borrador. Fase 4
  (2026-12-20): orden imprimible (Consulta sin precios) y escaneo de código/SKU en Borrador. Contrato en
  [Compras](src/modules/purchase/README.md); activación en continuidad.

- Ventas (2026-12-21): módulo `sales`, sin depender de Compras. Un documento Cotización →
  Confirmado por sucursal/almacén, folio PV-; Auxiliar prepara y confirma, Administrador
  autoriza crédito excedido y cancela confirmados; Consulta sin precios. Contado o crédito:
  el límite cuenta pedidos a crédito confirmados del cliente en todas las sucursales;
  suspendido sólo compra de contado, sin autorización posible desde el pedido. Precio de
  venta por producto y matriz, sólo propone. No reserva stock; cada entrega (fase 2, 2026-12-21) crea un INV
  confirmado al AVCO, desde ubicaciones internas; pendiente sólo en el pedido, sin entregar de más; Administrador
  cierra pendientes; el crédito usado es lo pedido a crédito menos lo cobrado
  más facturas de contado sin cobrar; facturas vencidas exigen autorización de Administrador (2026-12-21). Ajustes (2026-12-21): catálogo de
  precios de venta (Público, Mayoreo; en pantalla nunca «lista de precios») compartido con uno predeterminado; precio fijo por unidad, lista y cantidad mínima, capturado en
  una tabla del producto; lista por cliente en el contacto, aportada por Ventas, que propone sin obligar; vigencia hoy + días del cliente; agente copiado del
  Vendedor del cliente y atendido por quien crea; almacén de salida con tipo Entrega; el renglón consulta
  existencia de otros almacenes de la matriz (excepción aprobada: sólo sucursal, almacén y cantidad). Facturas y cobros
  de cliente (fase 3) viven en Facturación; Ventas sólo recibe totales por `recordCollections`.
  [Contrato](src/modules/sales/README.md); activación en continuidad.

- Facturación (2026-12-20): módulo `invoicing` aparte, dependiente de Compras y Ventas;
  ninguno lo conoce. Fase 1 facturas de proveedor: desde la orden por lo recibido sin
  facturar, nunca más; precio distinto no cambia el costo ya recibido; diferencia con el total
  del proveedor exige corregir o motivo; Administrador confirma (vence fecha + días de la orden)
  y cancela confirmadas; Consulta sin importes; proveedor+folio y UUID únicos entre vigentes;
  sólo MXN. Fase 2 (2026-12-20): pagos PP- aplicados a facturas confirmadas del proveedor, sin
  anticipos; aplicado = importe; Administrador confirma/cancela y el saldo (total según factura)
  sólo cambia por ellos; factura con pagos no se cancela. Fase 3 (2026-12-20): XML opcional sólo
  propone datos (sin guardar ni conservar archivo), rechaza tipo ≠ I, moneda ≠ MXN y emisor ajeno; no
  valida firma/SAT. Facturas de cliente FC- (2026-12-21): desde el pedido, sólo lo
  entregado y a los precios del pedido; Auxiliar confirma, Administrador cancela. Cobros CB- con las
  mismas reglas de los pagos, sin anticipos; Auxiliar confirma, Administrador cancela. PAC elegido por el usuario: SW sapien; configuración por
  matriz y token sólo en variables del servidor, nunca en base ni pantalla. «Timbrar» (2026-12-21) va separado de
  Confirmar; Auxiliar y Administrador; repite el mismo envío sin duplicar; timbrada sólo se cancela
  cuando el SAT lo confirma (2026-12-24): Administrador solicita, «Consultar SAT» da seguimiento, «Sustituir» para motivo 01. Contado PUE, crédito PPD; sin RFC propio espera la factura global. Complemento de pago (2026-12-24): se timbra desde el cobro confirmado, sólo facturas a crédito ya timbradas y en orden de cobro;
  timbrado sólo se cancela ante el SAT (motivo 02/03) y entonces devuelve saldos. Falta global. Sin notas de crédito ni asientos. Extensiones sólo de
  presentación admitidas. [Contrato](src/modules/invoicing/README.md); activación en continuidad.

- Reabastecimiento → Crear solicitud (2026-12-18): cobertura por sucursal
  receptora/almacén/producto, entre todas las abastecedoras. Solicitada cubre lo
  solicitado; Autorizada/En atención cubren autorizado menos cerrado menos enviado.
  Lo enviado ya participa en tránsito; no descontarlo otra vez. Borradores no
  cubren: continuar el existente sin sobrescribirlo. Rechazada/Cancelada/Completada
  no cubren. Mostrar sugerido, cubierto y faltante, conservando la fórmula física.
  Crear solicitud revalida regla guardada y cobertura en Serializable bajo lock
  de regla; prepara un único borrador por el faltante, con abastecedora elegida,
  sin solicitarlo ni reservar/mover stock. Conflictos de serialización reintentan
  hasta tres intentos completos; doble clic/usuarios concurrentes reutilizan el
  borrador. Solicitudes manuales adicionales siguen permitidas. NoRead o registros
  ocultos impiden totales incompletos; creación conserva permisos de solicitud y
  líneas. Sin SQL nuevo. Contrato y verificaciones en
  [reabastecimiento](docs/ideas/reabastecimiento-inventario.md).

- Reabastecimiento (2026-12-14): reglas por producto físico/almacén, únicas incluso
  inactivas; mínimo ≥ 0, máximo > mínimo y pasos de UdM exactos. Disponible interno
  + remanente recibible de traslados enviados hacia ese almacén; excluir Recepción,
  cuarentena, planes aún sin enviar y salidas programadas. Al llegar o bajar del
  mínimo, sugerir hasta máximo, sin reservas ni creación automática de documentos.
  Admin configura; Auxiliar consulta; aislamiento por sucursal incluso superusuario,
  NoRead y totales incompletos rechazados. Abastecimiento Compra o Traslado desde
  otro almacén de la sucursal; conexión explícita con Crear solicitud implementada el 2026-12-18,
  sin ampliar catálogo de almacenes ni generar documentos automáticamente. Consulta de formulario sobre regla guardada,
  con actualización explícita. SQL preparado requiere aprobación separada; estado
  vigente por máquina en docs/estado-proyecto.md. Política y límites en
  [reabastecimiento](docs/ideas/reabastecimiento-inventario.md).

- Folios de Inventario (2026-12-13): nuevos documentos usan código de sucursal/
  código de almacén/tipo-consecutivo, con INV/TRF/DEV/RES/VAL y SOL para solicitudes, seis dígitos mínimos,
  sin reinicio, contador independiente por prefijo y modelo/campo. Conservar todos
  los folios existentes; asignación al crear, inmutable ante cambios posteriores.
  Inventario resuelve códigos mediante env autorizado; documentos automáticos usan
  el mismo mecanismo. TRF emisor; RES de quien prepara; DEV/VAL del origen; INV del
  documento local. Nuevo hook opt-in sequenceScope del framework, sólo servidor y
  env de lectura, sin series implícitas para otros módulos. No cambia ModelSequence
  ni requiere SQL. Códigos reutilizados continúan su serie. Contrato y comprobaciones
  en docs/folios-secuencias.md, Inventario y docs/estado-proyecto.md.

- Menú de Inventario (2026-12-12): cuatro grupos, en orden Operaciones, Consultas,
  Valoración y Configuración. Documentos de inventario sustituye el rótulo plano
  Operaciones, y Traslados entre sucursales sustituye Entre sucursales. Conserva
  IDs de enlaces y permisos; Almacenes corrige el rótulo anterior. Inicio en
  Existencias mediante `defaultMenuId: "stock-list"`, sin cambiar orden visual.
  Opción general validada contra enlaces declarados; sólo se elige entre los
  visibles/autorizados y conserva fallback al primero o mensaje sin menús.
  Contrato en docs/desarrollo-aplicaciones.md; comprobación en continuidad.

- Cierre del alcance básico (2026-12-12): el usuario delega terminar el bloque
  operativo pendiente para después afinar Inventario. Incluye activar las dos
  migraciones de devoluciones ya presentadas, bajas/recuperaciones de cuarentena
  y correcciones sólo de valor. No amplía a mejoras expresamente diferidas,
  valoración avanzada, cargas masivas, tutoría, commit/push ni producción.
  Migraciones nuevas conservan revisión/aprobación separada antes de aplicar.
  Stock agotado: decisión explícita de documentar la corrección monetaria vinculada
  fuera del inventario, manteniendo valor/AVCO cero, sin recálculo retroactivo ni
  asientos. Con stock, una diferencia total explícita modifica el valor vigente
  y AVCO sin tocar físico ni movimientos originales; nunca deja valor negativo.
  Auxiliar prepara y Administrador confirma. Baja al AVCO vigente, recuperación
  ligada al movimiento de baja al costo original y residuo final, exige presencia
  física comprobada y permanece en cuarentena hasta liberación independiente.
  Código y migraciones aplicados con aprobación en desarrollo Mac: 134 al día,
  diff vacío y servidor reiniciado; formularios revisados sin guardar operaciones
  reales, regresión completa en esquemas temporales. No asumir otras bases.
  Activación/verificaciones y límites en continuidad.

- Devoluciones vinculadas (2026-12-12): cliente siempre ingresa a cuarentena;
  Auxiliar prepara y sólo Administrador confirma, según decisión explícita del
  usuario. Liberación posterior independiente. StockReturn (DEV-) vincula un
  movimiento ordinario de compra/entrega de la sucursal y genera un INV inmutable;
  una cantidad parcial por documento, acumulado limitado al original bajo lock
  de matriz/producto y Serializable. Cliente recupera costo histórico, con residuo
  del valor original en la última parcial; proveedor sale al AVCO vigente desde
  interna/cuarentena del almacén original, con disponibilidad y consumo de valor
  restante al agotar matriz. Administrador confirma ambas clases; sin abonos,
  reembolsos ni asientos. Sus dos migraciones aplicadas con autorización en Mac
  el 2026-12-12: 132 al día y diff vacío antes del incremento de cierre. No asumir
  otras bases. Casos sin original siguen pendientes; bajas/recuperaciones y
  correcciones en el bloque anterior. Contrato y verificación en continuidad.

- Cuarentena (2026-12-11): ingreso desde stock y recepción de compra/traslado,
  separación de disponible y liberación parcial por Administrador implementados
  en código; sus dos migraciones aplicadas con autorización en desarrollo Mac el
  2026-12-11: 130 al día y diff Prisma vacío; recorrido manual confirmado por el
  usuario el 2026-12-12, sin asumir otras bases. Location.quarantine única por almacén, incluidas inactivas; alta
  sólo al primer ingreso autorizado, mediante servicio/permisos y misma transacción.
  Inactiva exige reactivación explícita, identidad protegida. Operation usa clases
  quarantine/release: Borrador→Confirmado completo, sin Programado/backorder;
  Auxiliar ingresa y Administrador libera con motivo y cantidades explícitas.
  Compra clasifica cada línea como apta/cuarentena; dos líneas del mismo producto
  permiten 8+2 recibidas sin pendiente ficticio. Traslado conserva recepción por
  producto, con acción adicional Recibir en cuarentena. No se habilitan entregas,
  traslados ordinarios, aperturas ni conteos desde/hacia cuarentena para eludir
  revisión. Conserva cantidad/valor/AVCO de matriz; físico cambia versiones de
  conteos. Stock distingue físico, apto, cuarentena y pronóstico disponible;
  proyecciones virtuales exactas de servidor, sin otro saldo persistido. Llegadas
  planificadas a cuarentena no suman Stock.incoming de una ubicación no confirmada.
  Devoluciones vinculadas implementadas según el apartado anterior; baja
  definitiva y valoración avanzada siguen pendientes. Contrato y activación por
  máquina en Inventario y continuidad.

- Resoluciones de tránsito (2026-12-10): pérdidas/recuperaciones y rechazo/retorno
  implementados; ambas migraciones constan aplicadas en desarrollo Mac según
  consulta de sólo lectura posterior al «listo» del usuario: 128 sin pendientes.
  No asumir otras bases ni dar por comprobada la interfaz por ese registro.
  TransitResolution comparte sólo hechos operativos entre las dos participantes;
  borradores/cancelados sólo para quien prepara y costos sólo en documentos locales.
  Origen prepara bajas/recuperaciones, su Administrador confirma; destino rechaza
  con motivo y fecha propia, origen reprograma/recibe retornos parciales. Rechazo no
  cambia físico/valor. Remanentes recibibles y de cada retorno son excluyentes;
  pérdida al AVCO vigente y recuperación contra cantidad/valor originales, con
  consumo de residuo en la última parcial y recálculo AVCO. Recuperar reabre el
  traslado/retorno si corresponde. Por regresar se proyecta por almacén original,
  sin Stock.incoming en una ubicación no confirmada. Locks de matriz/producto,
  coordinador y saldos bajo Serializable; documentos INV locales inmutables.
  No aplicar SQL al ERP por la autorización de implementación: revisión y
  autorización separadas. Uso, pruebas y activación en docs/estado-proyecto.md y
  docs/ideas/operaciones-inventario.md. Cuarentena implementada en código el
  2026-12-11 según el apartado anterior; devoluciones posteriores a recibir y
  correcciones de valoración siguen pendientes.

- Reglas de almacenamiento (2026-12-13): el usuario sustituye la propuesta de
  entrada directa por dos pasos: todo ingreso ordinario a Recepción y luego
  Enviar a ubicación desde el INV confirmado, después de capturar lo realmente
  recibido. Reglas en Configuración de Inventario, por almacén/sucursal, producto
  o categoría exclusiva; prioridad producto → categoría más cercana.
  El nombre se genera desde almacén, producto/categoría y destino al cambiar
  referencias y guardar, sin captura manual; conserva límite de 120 caracteres,
  abreviando etiquetas largas, sin modificar snapshots históricos ni renombrar
  registros masivamente. Contrato detallado en la guía de Inventario.
  Sin regla permanece en Recepción; destino inválido bloquea, sin sustitución silenciosa.
  Destino inicial Interno activo del mismo almacén, nunca Agrupación/Cuarentena.
  Administrador configura; Auxiliar/Administrador ejecutan. Un INV de acomodo por
  acción con movimientos a varios destinos, vínculo y copia de regla, hasta 50
  líneas, sin backorders/pronóstico ni duplicar pendientes. Aplicaciones físicas
  descuentan también salidas manuales de Recepción; orden de entrada, con preferencia
  por original de devolución o recepción elegida, sin cambiar AVCO. Reconstrucción
  de aplicaciones antiguas bajo locks sin reescribir historia. Migración aplicada
  con aprobación separada en desarrollo Mac el 2026-12-13: 140 al día, diff vacío
  y guardas comprobadas; no asumir otras máquinas. Capacidad/desbordamiento,
  reparto manual, mínimos/máximos
  y reabastecimiento siguen diferidos. Contrato y alcance de activación/pruebas en
  docs/ideas/operaciones-inventario.md y docs/estado-proyecto.md.

- Jerarquía de ubicaciones (2026-12-12): parentId opcional (Ubicación principal),
  padre de tipo Agrupación, mismo almacén/sucursal y máximo cuatro niveles contando
  raíz. Sin ciclos; validar también profundidad de descendientes al mover ramas.
  Agrupación exige almacén y no admite saldos, operaciones, tipos de operación ni
  movimientos propios; internas/Recepción/Cuarentena son hojas operativas. Nuevas
  asignaciones requieren padre activo; conservar padre inactivo permite editar,
  sin cascada de estados ni bloqueo de hijos activos. Reubicar dentro del almacén
  no mueve stock ni reescribe valoración/historial; ubicaciones anteriores quedan
  raíces, sin conversión automática de Existencias. Eliminación con hijos bloqueada.
  Mostrar ruta completa; consulta por almacén/rama con resumen por producto y detalle
  de hojas, cantidades exactas sin duplicar ni sumar unidades distintas, sin costos.
  Respetar permisos de modelos/campos/registros antes de contar o sumar. Conserva
  disponibilidad según tipo, independiente de sus ancestros. Migraciones nuevas
  aplicadas con aprobación separada en desarrollo Mac el 2026-12-12: 139 al día,
  diff Prisma vacío y guardas comprobadas; no asumir otras máquinas. Activación
  y alcance en docs/estado-proyecto.md.

- Recepción obligatoria (2026-12-12): política aprobada por el usuario que
  sustituye entradas directas a Existencias y selección apto/cuarentena al recibir.
  Nuevo tipo de ubicación receiving (Recepción), físico y valorado, siempre no
  disponible para vender/consumir; sin check configurable. Una por almacén,
  incluidas inactivas, con almacén obligatorio. Se crea manualmente: el ERP no la
  crea ni convierte stock histórico. Compras y entradas de otros almacenes/
  sucursales exigen Recepción activa en destino al programar/ejecutar; si falta,
  bloquear con «El almacén destino debe tener una ubicación de recepción activa.»
  Traslados dentro del mismo almacén respetan destino: revisar de Recepción a
  interna habilita disponibilidad; a Cuarentena conserva bloqueo y exige motivo.
  Auxiliar/Administrador operan según permisos vigentes; liberar Cuarentena sigue
  siendo sólo Administrador. No permitir salida comercial/otro almacén desde
  Recepción sin revisión. Conteos de Recepción e invalidez por cambios físicos
  conservan las reglas de conteos. Aperturas/conteos no son entradas comerciales;
  devoluciones de cliente y recuperaciones de bajas conservan Cuarentena; proveedor
  puede devolver desde Recepción. Retornos de traslados ingresan a Recepción origen.
  Cantidad/valor/AVCO de matriz no cambian al acomodar; compra valora una vez al recibir.

- Recibir traslados (2026-12-12): una acción Recibir, con confirmación explícita de
  todo lo pendiente recibible (excluye rechazo/pérdida), hasta 50 productos y un INV.
  Registrar diferencias abre sólo cantidades vacías; cero/omitido conserva tránsito.
  Sin elegir tipo, ubicación ni cuarentena en recepción. El motor genera/reutiliza
  el tipo técnico local ERP-RCV bajo locks, servicios/permisos e historial; no
  confundirlo con ubicación (ésta se exige y nunca se aprovisiona automáticamente).
  El tipo reservado conserva identidad; inactivo exige reactivación explícita.
  La preferencia anterior transferReceiptTypeId ya está aplicada (135 migraciones
  verificadas en Mac) y se conserva oculta por compatibilidad, sin uso ni nuevas
  asignaciones. No retirar ni modificar su migración aplicada. Nuevas migraciones
  20261212160000_inventory_receiving_type y 20261212160100_inventory_receiving_policy
  comprobadas como aplicadas en desarrollo Mac al retomar (137 migraciones);
  no asumir activación en otras máquinas ni atribuir aceptación visual a esa consulta.
  Alcance y pruebas vigentes en continuidad y docs/ideas/operaciones-inventario.md.

- Solicitudes de traspaso (2026-12-16): implementadas y activadas en desarrollo
  Mac con autorización SQL separada del usuario; sustituyen el pendiente registrado el 2026-12-09. Receptor prepara
  Borrador y solicita; sólo Admin abastecedor autoriza cantidades o rechaza con
  motivo. Auxiliar/Admin abastecedor genera TRF vinculados parciales, sin reservas
  ni movimientos hasta el flujo ordinario de envío. Administrador participante
  cierra sólo autorizado sin asignar con motivo; receptor cancela antes de autorizar.
  Asignaciones no se duplican con backorders; cancelar TRF no enviado libera cantidad.
  Estado/computación de hechos derivados y auditados; recuperación puede reabrir
  atención hasta recibirla. Solicitado/autorizado confirmados inmutables.
  Dos sucursales hermanas participantes exclusivamente, incluidos superusuarios;
  borrador y cancelación sin solicitar privados del receptor, fecha de solicitud
  del servidor. No ampliar catálogos, stock ni documentos locales. Owner One2many
  hereda reglas no evitables también para superusuarios en todas las operaciones.
  Folio receptor/almacén/SOL-, hasta 50 productos únicos. Migración aplicada sólo en
  desarrollo Mac; no asumir otras bases. Activación por máquina en continuidad. Política y límites
  en [solicitudes](docs/ideas/solicitudes-traspaso.md).

- Conteos físicos (2026-12-07): clase count en Operation/OperationType/Movement,
  con Borrador→En conteo→Confirmado o Cancelado. Auxiliar/Administrador preparan,
  inician, reinician y cancelan; sólo Administrador confirma. Una ubicación interna
  por documento, hasta 50 productos únicos y contraparte de tipo Ajuste de la
  sucursal. Iniciar captura cantidad base, versión física y fecha real; contado
  null es pendiente y cero es explícito. Volver a Borrador borra base/contados con
  confirmación; no hay recálculo silencioso ni reservas/backorders/pronóstico de
  conteos. physicalVersion sólo cambia al variar el físico: movimientos de esa
  combinación invalidan la base incluso si el saldo vuelve al mismo número;
  cambios sólo de pronóstico/costo u otras ubicaciones no la invalidan. Confirmar
  revalida todo bajo los mismos locks de saldo/AVCO y Serializable. Faltantes al
  AVCO vigente y consumo del residuo al agotar matriz; sobrantes al mismo promedio
  de doce decimales, o costo explícito de seis si la matriz no tiene existencias,
  cero con motivo. Promedio existente cero es válido. Diferencia cero confirma
  historial sin movimiento ni cambio de valoración. Guardas de identidad incluyen
  conteos activos/confirmados sin movimientos. Dos migraciones aplicadas con
  aprobación en desarrollo Mac el 2026-12-07; pruebas aisladas aprobadas. Contrato
  y estado por máquina en docs/ideas/operaciones-inventario.md y docs/estado-proyecto.md.
  Inventory.operation usa documentTimeoutMs=15000 para guardar/ejecutar lotes de
  hasta 50 líneas; no cambia el default de otros modelos, Serializable ni rollback.
  Configuración del servidor, límites y alcance en [ciclo de modelos](docs/ciclo-modelos.md#límite-transaccional-de-documentos-2026-12-07).

- Aperturas de Inventario (2026-12-07): clase opening en Operation/OperationType/
  Movement, reutilizando líneas, folio INV-, historial y ejecución transaccional.
  Borrador→Confirmado completo mediante confirmarApertura, sólo grupo Administrador
  (Auxiliar prepara/cancela); sin Programado, pronóstico ni backorder. Sin origen,
  destino interno del almacén/sucursal, producto único por documento, cantidad
  inicial positiva por UdM y costo explícito; cero exige motivo. Fecha de corte
  documental y motivo de apertura obligatorios al confirmar; ejecución real del
  servidor, sin retroactividad. Una apertura confirmada por producto/ubicación;
  no se admiten aperturas tras cualquier movimiento ordinario del producto en su
  matriz, incluso con stock agotado. Bloqueo compartido con operaciones normales
  e índice SQL parcial único; costos/alcance conservan las políticas existentes.
  Confirmadas inmutables; correcciones sólo de valoración siguen pendientes.
  Correcciones físicas mediante conteos según el alcance anterior. Dos migraciones
  aplicadas con aprobación el 2026-12-07 sólo en
  desarrollo Mac; ver docs/estado-proyecto.md. No asumir activación en otras bases.

- Inventario (2026-12-06): primer flujo ordinario implementado: compra proveedor→
  Recepción (actualizada el 2026-12-12), entrega interna→cliente y traslado entre internas de la misma sucursal,
  incluso entre almacenes. Operation/Operationline, Stock, Valuation y Movement;
  transacción Serializable, sin reservas ni stock físico negativo. Programado
  aporta pronóstico (actual + entradas − salidas); no garantiza disponibilidad.
  Parciales Preguntar/Siempre/Nunca según copia de política, con backorder
  Programado y ejecución atómicos. Documento confirmado/cancelado, movimientos y
  saldos no se editan directamente. Folio INV-/6/none y fecha real del servidor.
  AVCO por producto+matriz en MXN: seis decimales capturados, doce internos,
  mitades alejándose de cero y consumo del valor restante al agotar existencia.
  Compra exige costo explícito no negativo; cero requiere motivo. Consulta sin
  costos; Auxiliar/Administrador operan y ven AVCO de su matriz sin cantidades/
  valor total ni acceso a otras sucursales. Regla de sucursal/matriz también para
  superusuarios. Product tipo/UdM, pasos UdM (sólo refinamientos), matriz de
  sucursal e identidad de ubicación/almacén se protegen con historial o planes
  Programados mediante extensiones de Inventory, sin dependencias inversas.
  OperationType con documentos conserva empresa/almacén; copias de clase/política
  no cambian al editar el catálogo. Warehouse sigue creando Existencias incluso
  inactivo. No asignar grupos ni sucursales automáticamente.
  Envío/recepción entre sucursales implementados el 2026-12-09:
  BranchTransfer/BranchTransferLine, tránsito único por emisora (incluidas inactivas),
  remanentes por traslado, parciales con pendiente atómico y documentos locales
  inmutables. Sólo la proyección del coordinador es compartida entre participantes;
  no ampliar reglas de catálogos/saldos ni asignar sucursales automáticamente.
  Por llegar se conserva por almacén en las líneas del coordinador, sin asignar
  Stock.incoming a una ubicación antes de recibir. Hasta 50 productos por traslado;
  recepción individual y por llegada, repetible/parcial (ampliada el 2026-12-12). Dos migraciones
  registradas como aplicadas en desarrollo Windows el 2026-12-09, con ejercicio
  manual de envío de 10 y recepciones de 8 + 2 confirmado por el usuario. Activación
  en Mac no verificada en la retoma del 2026-12-10; no aplicar ni asumir pendientes
  sin consultar el estado local y obtener aprobación del SQL que corresponda.
  Pérdidas/recuperaciones y rechazo/retorno implementados el 2026-12-10 según el
  alcance anterior; cuarentena implementada en código el 2026-12-11, con activación
  pendiente; siguen devoluciones vinculadas y correcciones de valoración.
  Conteos activados en Mac según la sección anterior; registro
  de migraciones consultado en Windows en continuidad. Diseño de envío/recepción: ver
  [operaciones](docs/ideas/operaciones-inventario.md#diseño-de-traslados-entre-sucursales-2026-12-08).
  Deterioro/VNR,
  reversiones/recálculos/grupos de evaluación y asientos son fase posterior.
  Se conservan todas sus reglas acordadas en [diseño de costeo](docs/ideas/costeo-inventario.md),
  sin reinterpretarlas como implementadas. Contrato vigente en
  [operaciones](docs/ideas/operaciones-inventario.md); comprobación y activación
  por máquina en [continuidad](docs/estado-proyecto.md).

- Framework por el caso Inventory (2026-12-06): ModelContext.action identifica
  sólo la acción autorizada por servidor y se propaga a líneas, nunca desde JSON.
  access.fieldPolicies declara restricciones mínimas por grupo/campo combinadas
  con OR con las almacenadas; Accesos muestra los mínimos bloqueados. NoRead
  implica NoWrite y conserva bypass de superusuario. d.company.parentId se
  resuelve desde la sucursal revalidada en la transacción; no concede alcance.
  Extensiones sólo de métodos admitidas sin tabla compañera: llaman super en
  hooks para preservar composición. Caso comprobado: Inventory tiene modelos
  propios; no asumir instalación de módulos sin ningún modelo propio.
  Decimal permite formato number/currency exacto con BigInt, sin Number(value).
  ModelChildCollections create=false sólo oculta creación; servidor reautoriza.

- Accesos relacionados (2026-12-06): nombre elegido por el usuario, presentado
  como un único dropdown en cabecera de ModelForm. ModelRelatedLinks contiene
  ModelRelationLink name/label sobre colecciones readonly ya publicadas, opt-in
  en TSX. Cero deshabilitado, uno formulario y varios lista con inversa fija de
  servidor; sin ID/permisos/opciones se oculta. Contadores y destinos reautorizados,
  guard de borrador y retorno al origen; readonly no impide navegar. No ampliar
  permisos ni enviar domains desde cliente. Piloto Operation reemplaza pendientes/
  movimientos visibles, conserva líneas inline y acciones FormButton. Sin SQL;
  alcance, límites y ejemplo en [colecciones](docs/lineas-one2many.md#accesos-relacionados-2026-12-06).

- Productos compartidos (2026-11-29): ID real del módulo `product`, nombre
  Productos; conservarlo aunque la guía inicial propusiera producto. Catálogo
  compartido entre empresas, sin companyId ni dominio por empresa. Primer catálogo
  Uom: nombre, código único global, símbolo y activo; código normalizado en
  mayúsculas, símbolo conserva su escritura. Orden acordado Uom → Category →
  Product; conversiones, variantes, lotes y series sólo ante necesidad posterior.
  Las existencias futuras se separan por empresa/ubicación. Instalación y siguiente
  paso vigentes en docs/estado-proyecto.md; no crear modelos siguientes de la
  tutoría por anticipación.
  Decisión del 2026-11-30: símbolo opcional; nombre y código siguen obligatorios,
  código único global. Display nombre (símbolo), con fallback nombre; tracking
  también en código/símbolo. Aplicación de nulabilidad y verificaciones vigentes
  en docs/estado-proyecto.md; no asumir migración aplicada por la decisión.
  Unidad del producto (2026-12-03): bloquear Product.uomId tras el primer
  movimiento confirmado del producto en cualquier matriz; catálogo compartido.
  Antes del uso puede cambiarse según permisos. Implementado en Inventory el
  2026-12-06, también ante planes Programados. quantityStep: antes de uso,
  cualquier valor válido; con movimientos confirmados de cualquier producto/matriz,
  sólo refinamientos donde el paso anterior sea múltiplo exacto del nuevo
  (2026-12-03). Validación exacta en servidor; sin conversiones ni reescritura histórica.
  Tipo (2026-12-03): sólo goods genera movimientos/existencias; service queda
  fuera del inventario. Bloquear Product.type tras el primer movimiento confirmado
  en cualquier matriz o planes Programados; antes permitir según permisos. Implementado el 2026-12-06;
  integración desde Inventario, sin dependencia inversa del catálogo Product.

- Categorías de Productos (2026-11-30): el usuario acepta limitar la jerarquía
  a tres saltos padre, cuatro niveles contando la raíz, para facilitar la gestión
  y ajustarse al contrato actual de displayName. Presentación acordada: ruta
  raíz / ... / categoría, conservando name local editable. Validar el máximo
  también al mover ramas con descendientes, además de impedir ciclos; nunca
  truncar silenciosamente una ruta más profunda. Implementado y confirmado por
  el usuario en desarrollo Windows; alcance en docs/estado-proyecto.md.
  Política aceptada e implementada el 2026-12-01: nuevas asignaciones de
  Product.categoryId y Category.parentId requieren categoría activa; conservar
  una relación previa con categoría inactiva permite editar. candidateDomain
  limita candidatos, constraints revalidan asignaciones nuevas en servidor.
  Estados independientes sin cascada: un hijo activo sigue siendo utilizable
  aunque su padre esté inactivo. Ciclos y máximo de niveles siguen vigentes.
  Unicidad aceptada e implementada el 2026-12-01: name único entre hermanos y
  entre raíces, incluyendo inactivas y sin distinguir mayúsculas/espacios exteriores.
  Constraint global de existencia sin publicar datos ajenos, ID propio excluido,
  dentro de Serializable; concurrencia comprobada. Sin índice SQL nuevo: escrituras
  deben pasar por servicios/context.env. No limpia duplicados antiguos automáticamente.
  Contrato y límites en [Productos](src/modules/product/README.md).

- Almacenes por empresa activa (2026-11-29): InventoryWarehouse conserva nombre,
  código único por companyId, empresa obligatoria y activo; type se retiró mediante
  migración revisada (activación local en estado-proyecto.md). Inventario declara
  regla global warehouse-company con domain: d => d.eq("companyId", d.company.id)
  y bypassAdmin:false, incluida la cuenta superadministradora por decisión del
  usuario. companyId permite sólo la sucursal activa. Rules admite ahora builder
  junto a actor/tx y revalida la empresa dentro de la transacción; sin selección
  exige elegir, sin draft/record. Bypass de otras reglas intacto; bypassAdmin:false
  sólo en reglas globales sin groups. Sin aislamiento automático ni DDL por esta
  regla. Contrato y prueba aislada en docs/contexto-empresa.md.
  Warehouse.afterSave crea una ubicación interna Existencias · código sólo al
  crear, mediante env y en la misma transacción, incluso si el almacén nace
  inactivo (decisión del usuario). Location.warehouseId limita por empresa activa,
  sin excluir almacenes inactivos. Estados independientes; editar no duplica ni
  sincroniza nombre/estado de la ubicación. Fallar su creación revierte el almacén.

- Contexto de empresa (2026-11-28): Company extiende core.user con companyIds
  Many2many (sólo sucursales), sin asignaciones automáticas. Una sucursal activa
  se selecciona sola; varias exigen selección en el header. Selector cambia sólo
  la sesión; cada app declara domain: d => d.eq("companyId", d.company.id).
  Se resuelve en servidor dentro de la transacción; sin selección exige elegir,
  sin omitir filtros. Context.company disponible en métodos. Admin también
  necesita asignaciones; sin aislamiento ni permisos implícitos. Native repository
  admite ahora Many2many de extensiones conservando sus opciones. Contrato y
  activación de la migración en docs/contexto-empresa.md y estado-proyecto.md.

- Company (2026-11-27): catálogo con datos propios, depende sólo de Ubicaciones;
  sin aislamiento automático multiempresa ni sincronización con Directorio. Código único
  global, nombre repetible; matriz→sucursal como máximo dos niveles, constraint
  impide mover una matriz con hijos debajo de otra. Altas de sucursal desde la
  matriz; activo independiente, sin cascadas ni ocultación automática de inactivos.
  Grupos admin/auxiliar/read sobre su modelo, sin asignar usuarios. Contrato y
  estado de la migración de identidad en src/modules/company/README.md y
  docs/estado-proyecto.md; no asumir aplicación local o en otra máquina.

- Menús por grupo (2026-11-21): Ajustes → Grupos → Menús oculta por aplicación+ID
  estable, con excepciones positivas en AccessMenuHidden. Sin configurar conserva
  navegación actual; contenedores vacíos desaparecen; admin conserva bypass.
  Sólo presentación: no bloquea URL, CRUD ni relaciones, ni modifica el cajón.
  Raíz de módulos elige defaultMenuId visible/autorizado si se declara, o el
  primer enlace visible/autorizado; sin enlaces muestra
  mensaje. Los menús comparten metadata sin React con el manifest.
  Migración aditiva 20261121233000_group_menu_visibility aplicada con aprobación
  en desarrollo Mac el 2026-11-21; no asumir otras máquinas/producción. Contrato
  en docs/ideas/access-manager.md.

- Transferencias generales (2026-11-20): `transfer` continúa opt-in manual en el
  manifest; create:model no lo activa. Clave Text simple: unique:true; clave
  compuesta: uniqueTogether (no obligatorio para todos los modelos). Reutilizar
  restricciones existentes. Admite DateTime (día YYYY-MM-DD como UTC o
  ISO con zona), Many2many en celda JSON por claves externas con mode add/replace
  explícito, y One2many por filas con clave del padre repetida y mode merge:
  agregar/actualizar, conservar líneas omitidas, sin borrado/reemplazo. Una cadena
  editable por nivel, máximo documento→línea→sublínea; identidad de línea única
  global o uniqueTogether con la inversa implícita, sin IDs/revisiones en archivos.
  Servicios de cada nivel, permisos, límites, concurrencia y rollback intactos.
  200 filas físicas/12 columnas al importar; 2.000 padres filtrados y 2.000 filas
  al exportar. Sin nuevos modelos habilitados ni DDL por esta ampliación.
  Contrato y límites en [Importar/exportar listas](docs/importar-exportar-listas.md).

- Importación/exportación de datos (2026-11-20): interfaz sólo en ListView estándar,
  opt-in `transfer: {key,fields}` por modelo; piloto ubicaciones.pais con codigo/name/active.
  Permisos `import`/`export` por grupo/modelo (false/omitido no concede, OR entre grupos,
  overrides y bypass admin), además de CRUD y reglas de registro en servidor. Revisar
  archivo sin confirmar escrituras y aplicar sólo tras confirmar un plan vigente;
  servicios del modelo, transacción y concurrencia intactos. Fase 1 escalares y fase 2
  Many2one por clave Text única pública: Estado identifica por [paisId,codigo] y usa
  paisId.codigo en archivos, sin IDs ni creación implícita de destinos. uniqueTogether
  declara unicidad compuesta en el modelo dueño, genera @@unique y no es Field ni
  propiedad editable/de extensión. Estado conserva escritura/revisión del País por
  acceso heredado. Fase 3 (2026-11-20): referencias con clave compuesta del
  destino y saltos anidados (máx. 3 desde 2026-11-22), Municipio habilitado por el usuario con
  estadoId.paisId.codigo + estadoId.codigo. orm:sync prepara por sí mismo los diffs
  que sólo agregan índices únicos (comprobando duplicados) porque Prisma no responde
  su aviso sin terminal. No habilitar más modelos por anticipación. Migración
  aditiva de permisos aplicada en desarrollo Windows con aprobación el 2026-11-20;
  no asumir aplicación en otras máquinas. Contrato y límites en
  [Importar/exportar listas](docs/importar-exportar-listas.md).

- Localidad habilita transfer por solicitud del usuario (2026-11-22), clave
  [municipioId,codigo] con uniqueTogether e índice único; referencias de tres
  saltos Municipio→Estado→País. Gestor y Administrador de Ubicaciones conceden
  import/export por defecto, respetando overrides. No carga datos reales ni
  implementa una carga masiva nacional; conserva 200 filas/12 columnas. Migración
  aplicada con aprobación en desarrollo Mac el 2026-11-22; no asumir otras
  máquinas/producción. Comprobaciones en docs/estado-proyecto.md.

- País.estadoIds conserva One2many editable; el usuario aumentó maxRows de 50 a
  100 y confirmó la importación (2026-11-20). No convertirlo
  en consulta paginada ni elevar el máximo por anticipación. El importador revisa
  filas y simula después el lote completo con rollback para detectar límites
  acumulados antes de confirmar, preservando acceso heredado y revisión del País.

- `drawer: false` (2026-11-20) en defineModule o ApplicationManifest oculta sólo la tarjeta del cajón (`applications.drawerFor`); rutas, navegación (`forUser`), enlaces desde otras apps, permisos y gestor no cambian. Por defecto true. Para catálogos administrados desde otra aplicación (p. ej. etiquetas de contactosextra). Contrato en docs/modulos-declarativos.md.

- Menús a catálogos de dependencias (2026-11-19): un enlace con model de una dependencia directa y href exacto /erp/<dependencia>/<clave> es válido. El registro comprueba el modelo publicado por el destino; no añadirlo a accessModels de la app consumidora ni ampliar permisos para mostrar el menú. Visibilidad por lectura efectiva y cierre sin snapshot. Abre la aplicación propietaria; no es ruta incrustada ni oculta su tarjeta. Contrato en docs/desarrollo-aplicaciones.md.

- Los nombres de AppContainer deben verse completos: permitir varias líneas con palabras largas adaptables, sin `truncate` ni recorte por cantidad de líneas. Mantener espacio uniforme bajo los iconos, separación lateral y dos columnas en pantallas de 320 px. AppGrid centra las columnas ocupadas y conserva scroll vertical.

## Preferencias de diseño de formularios

- Decimales visibles (2026-12-19): por petición del usuario, precios, costos e importes
  muestran 2 decimales y las cantidades los de la fracción mínima de su UdM (pieza 0,
  kilo 3), en formularios y listas. Usar FieldDecimal para dinero, y FieldQuantity,
  quantityCell, quantityColumns o QuantityText de Productos para cantidades. No ocultar
  cifras significativas al capturar; sólo valores calculados de consulta usan `round`.
  Es presentación: no cambia escala, cálculos ni guardado. Contrato en
  [decimales](docs/campos-decimales.md#presentación-en-formularios-2026-12-19).

- Calendario propio (2026-12-18): por petición del usuario, fechas y fecha/hora usan
  `DateInput`/`CalendarPanel` con la paleta activa, no el calendario del navegador;
  también en filtros. Conserva el input nativo para escribir y los contratos de valor.
  Usar FieldDate, o DateInput fuera de RHF. Contrato en [fechas](docs/campos-fecha.md).

- Estados como stepper (2026-12-13): aplicar a FieldSelect widget=statebar el
  estilo inspirado en Versa, horizontal, círculos numerados conectados y etiqueta
  debajo; actual resaltado, resto neutral, sin inferir pasos completados ni poner
  checks por posición (Cancelado puede ser una rama). Usa la paleta activa de
  Litera/Spacelab/Versa claro/oscuro. Mantener readonly por defecto, radios/teclado sólo
  con readOnly=false, tipos de valor/disabled, etiqueta sr-only y aria-current.
  Etiquetas completas con salto y scroll horizontal interno; composición de
  FormHeader intacta. El componente es independiente de la plantilla Versa y no
  cambia transiciones.
  Contrato en src/components/ui/form/FormView.md; demo /sample#field-select-statebar.

- Catálogo de apariencias (2026-12-13): Ajustes → Apariencia lista Litera, Spacelab,
  Versa, Darkly, Superhero, Flatly, Cyborg y Zephyr,
  con previsualización, aplicación y modo claro/oscuro. Litera predeterminada;
  selección de plantilla por usuario en localStorage del navegador, sin SQL ni
  aplicación global a otros usuarios/equipos. Almacenamiento bloqueado: aplicar en
  memoria e informar. User.darkMode mantiene persistencia de cuenta/servicio actual.
  UserTheme aplica la combinación a html y contenedor sin remontar formularios;
  catálogo cerrado, fallback Litera, sin CSS remoto. Mantener acceso admin de Ajustes.
  IDs corporate/dark, spacelab/spacelab-dark, versa/versa-dark, darkly, superhero
  y flatly/flatly-dark, cyborg-light/cyborg, zephyr/zephyr-dark;
  variantes adaptadas al ERP. Versa usa superficies monocromáticas sin degradados;
  Darkly y Superhero sólo admiten oscuro: fijan modo efectivo y deshabilitan toggle sin modificar
  User.darkMode; al salir restaura el modo preferido. Se retira darkly-light.
  Superhero usa azul nocturno/naranja y radios rectos; sin variante clara inventada.
  Zephyr (2026-12-18) transforma también cabecera, fondo, cajón, tablas y formularios
  mediante src/app/zephyr.css, aislada con @scope y anclas data-slot; no filtrar sus
  reglas a otras plantillas/vistas previas ni cambiar densidad o One2many compacto.
  Otras plantillas conservan ambos modos. Tokens de
  radios/degradados conservan densidad y controles. Guía en docs/apariencia-litera.md.

- Apariencia Litera (2026-12-13): el usuario aprueba aplicar al ERP la demostración
  /sample/litera. Conservar DaisyUI/Tailwind y usar temas propios bajo los IDs
  corporate/dark existentes, sin cambiar User.darkMode. Colores, botones, tablas,
  badges/pestañas y Fields comparten la apariencia; controles de borde completo,
  foco visible y errores, grupos transparentes sin sombra. Conserva densidades,
  tamaños explícitos y One2many compacto con borde de celda oculto en reposo.
  No aplicar serif a todas las ayudas ni importar Bootstrap/fuentes remotas.
  Paletas en globals.css, componentes comunes en litera.css y field.styles.ts.
  Contrato y revisión visual en docs/apariencia-litera.md y docs/estado-proyecto.md.

- Barras de estado (2026-12-12): FieldSelect widget="statebar" no muestra label
  visible (Estado u otros), ni reserva su espacio. Conservar nombre accesible
  mediante etiqueta sr-only y aria-labelledby; selects normales no cambian.

- Distribución información/captura (2026-12-12): convención acordada, campos
  destinados a captura a la izquierda e información de consulta a la derecha. La
  posición se declara por función del campo, no se deduce de readOnly/disabled,
  permisos efectivos ni inspección del DOM. Si un permiso vuelve readonly un
  campo de captura, conserva su posición; tampoco reclasificarlo automáticamente
  al cerrar/programar el documento. Preservar visibilidad por flujo/estado y
  permisos. Título de registro por encima de los grupos, a todo el ancho, con
  FieldText widget="header" cuando existe name Text. Este widget sólo muestra
  texto: si name es capturable, conservar también su entrada en el grupo de
  captura para permitir alta y edición; el título refleja el mismo valor RHF.
  Líneas a todo el ancho debajo. Aplicado a los formularios de
  captura de Inventario, incluidos sus catálogos; los catálogos sin información
  derivada conservan sólo captura a la izquierda. Excepción acordada: Tipos de
  operación reparte captura en Datos generales (Nombre, código, empresa, almacén
  y activo) y Configuración del flujo (clase, política, origen y destino), para
  reducir altura; no depende de permisos. Las consultas puras sin name
  Text conservan su presentación informativa. No migrar otros módulos automáticamente.

- Columnas de traslado entre sucursales (2026-12-12): Borrador muestra Producto,
  UdM y Cantidad prevista; Programado añade A enviar; En tránsito/Completado
  muestran Producto, UdM, Enviado, Recibido y Pendiente de recibir. Cancelado
  conserva las tres iniciales readonly. Prevista original, tránsito total,
  demanda retirada, rechazos, retornos y pérdidas/recuperaciones se consultan
  por línea en el desplegable readonly Seguimiento e incidencias tras el envío
  o al cancelar. No montar otro FieldOne2many sobre el mismo arreglo; conservar
  valores RHF, permisos y enlaces a documentos de resolución.

- Líneas de Inventario (2026-12-12): OperationForm y BranchTransferForm presentan
  Productos con Notebook/NotebookPage y FieldOne2many sin label visible, como
  Correos adicionales de Directorio. No envolver esa tabla en otro FormGroup ni
  repetir el título. Mantener aria-label Productos y etiquetas accesibles en
  controles renderizados a medida; Producto y Cantidad a ejecutar no llevan
  label visible dentro de la celda. Sin cambiar el componente global, columnas,
  densidad general, RHF, permisos ni reglas de captura.

- Densidad de formularios (2026-11-24): ModelForm/FormView/FormLayout admiten
  density="normal" (default) o "compact". Compact: inputs/selects 32px, fuente
  habitual 14px, gap de composición 8px, label block 4px y FormGroup padding 12px.
  Variables locales por formulario; no remonta Fields ni cambia RHF/guardado.
  Conservar tamaños explícitos, líneas One2many y medidas de imágenes, textareas,
  header/statebar/auditoría. Directorio activa compact. Contrato FormLayout.md en
  ui/form y demo /sample#form-density.

- FormMediaLayout (2026-11-24) compone media y Fields dentro del formulario
  existente: posición left/right y ancho de columna configurable; dos columnas
  desde 32rem del propio contenedor, imagen arriba en anchos menores. No impone
  dirección de Fields ni crea otro formulario/contexto RHF. Directorio lo usa;
  con id publica media:<id>: inside añade a la columna de campos y
  before/after/replace actúan sobre el layout completo.
  contrato en src/components/ui/form/FormMediaLayout.md y demo RHF/Zod en
  /sample#form-media-layout.

- Formularios modales declarativos (2026-11-22): `ModelChildCollections openIn="modal"`
  opt-in para colecciones readonly; usa `ModelFormModal`, ModelForm y vistas e
  inserciones resueltas en servidor. `views.modal` es un layout completo independiente
  (también en extensiones); fallback a views.form. `eject:view -- extensor dueño.modelo
  modal` genera el layout dentro del extensor, sin cambiar la página; conflicto entre
  overrides sin dependencia es error. insertions.modal independiente, con fallback
  por extensión a form sólo cuando no hay layout modal. Guardado/revisión del hijo independientes; sin
  navegación, eliminación ni Nuevo interno. `FormDialog`/`FormNavigationScope`
  protegen sólo el borrador modal al cerrar y todos al salir de la página;
  `FormDialogLock` comparte el bloqueo de FormView. Mantener submits de portales
  separados del principal. Extensiones admiten One2many readonly, no líneas
  editables. Contrato [docs/formularios-modal.md](docs/formularios-modal.md), demo
  ficticia /sample#form-dialog. El piloto contactosextra fue retirado.

- FieldMany2One sin lupas decorativas en el input ni en «Buscar más…» (2026-11-20).
  Usar padding izquierdo estándar; conservar búsqueda, sugerencias, teclado,
  limpieza y flecha de apertura del modal.

- FieldOne2many usa filas compactas en disposición de tabla (2026-11-19): padding vertical de 2px por lado, encabezados de 8px, inputs/selects de 32px con text-sm; conservar padding lateral y la disposición apilada. Nunca usar `table!` (vuelve !important el padding de daisyUI): `@3xl/o2m:[display:table]!`. Los inputs/selects de las celdas no muestran borde en reposo; sí al hover, foco y en rojo con error (contorno Litera desde 2026-12-13). Contrato en src/components/ui/form/FieldOne2many.md.

- ModelExtensions inserta vistas personalizadas de extensión mediante Fragment, sin FormGroup ni legend impuestos; la vista elige grupos, Stack, Notebook y demás composición. Sólo las extensiones sin vista personalizada mantienen el FormGroup automático por módulo. Compartir RHF/guardado/locks del padre; no montar otro formulario.

- FieldRelationTag presenta etiquetas y buscador en una fila flexible dentro del mismo control; saltan de línea al faltar espacio, sin un bloque fijo de etiquetas encima. Conservar nombres completos, selección accesible, teclado, autocomplete off y botones internos. Demo ficticia /sample#many2many-model.

- FormGroup ocupa una columna por defecto, incluso si es el único grupo; no expandirlo automáticamente. `fullWidth` solicita explícitamente toda la fila. En anchos pequeños los grupos ocupan la única columna disponible.

- La hoja de campos de FormView se alinea a la izquierda, con padding exterior de 8px en móvil y 12px desde sm y separación entre grupos de 8px en ambos ejes. En layout page ocupa todo el ancho disponible hasta la auditoría; los límites normal/wide sólo aplican a layout content. Conservar padding interior de FormGroup y máximo dos columnas adaptables.

- FormView usa header compacto con breadcrumbs y acciones, sin bloque visible de icono/título/descripción ni badge automático. Conservar `title` como encabezado accesible, el estado en footer y la fila de acciones adicionales/statebar. Contrato en `src/components/ui/form/FormView.md`.
- En FormHeader, el FieldSelect statebar ocupa ancho de contenido y se alinea verticalmente con los botones en la misma fila cuando caben, a la derecha; gap y padding superior de 8px. En anchos pequeños permite salto de línea y scroll interno del estado, sin desbordar. No requiere clases específicas en las vistas.

- FormView admite `deletion` explícito con acción autorizada `ListDeleteResult`, identidad/revisión guardadas y retorno seguro. «Eliminar» sólo aparece en edición con escritura; una confirmación cubre borrado y borradores de la página. Cancelar/fallar conserva cambios; sólo éxito confirmado vuelve mediante replace a returnTo con pathname permitido o returnHref. Scaffold y formularios de Flota lo conectan; no habilitar borrados en otros módulos sin su acción autorizada. Demo ficticia `/sample#form-deletion`; contrato en `src/components/ui/form/FormView.md`.

- Con `activity` en FormView, mostrar directamente historial/notas sin repetir arriba el resumen de creador y fechas. Las entradas usan PartnerAvatar junto al autor, con fallback de iniciales. El resumen básico permanece para formularios sin actividad.

- La auditoría de FormView se presenta como columna derecha continua a todo el alto del body, separada por un borde, sin tarjeta interior ni márgenes. En layout page, campos y auditoría tienen scroll independiente en escritorio; en anchos menores se apila debajo de los campos con scroll compartido. Contrato en `src/components/ui/form/FormView.md`.

- Mantener desactivado el autocompletado del navegador en todos los Fields, controles auxiliares y FormLayout con `autoComplete="off"`, incluso al crear variantes nuevas. No confundirlo con las búsquedas propias de FieldMany2One y FieldRelationTag, que deben conservarse. Los gestores de contraseñas pueden ignorar esta indicación; no prometer un bloqueo absoluto ni usar campos ocultos o readonly temporal para forzarlo.
- En todos los Fields con `direction="inline"`, el label va a la izquierda, con su texto alineado a la izquierda y centrado verticalmente respecto al control (`items-center`). Reservar 7rem (112px) para el label y gap de 8px, sin aumentar su ancho proporcionalmente al formulario; permitir texto multilínea.
- La solicitud anterior de alinear el label por la parte inferior se revirtió: el usuario se había confundido por el efecto visual de la línea negra inferior del input. Esa línea no debe usarse como referencia para alinear el label.
- Cada nuevo Field o variante debe incluir un ejemplo funcional en la ruta `/sample`, integrado con React Hook Form y validación Zod. Los componentes reutilizables permanecen en `src/components/ui/form`; los ejemplos y sus esquemas se mantienen en `src/app/sample`.
- FieldText define su variante sólo con `widget`: text (por defecto), password, long, phone o email. No usar la prop type ni widget="input". Contrato y migración en `src/components/ui/form/FieldText.md`; la validación de negocio permanece en los esquemas cliente/servidor.
- `FormLogin` y su esquema se reservan para usuario y contraseña; no usarlos como área de pruebas de Fields.
- FormViewLoader carga sin modal: marco estático de formulario e indicador discreto en cabecera; no montar campos editables antes de tener el registro. FormView mantiene campos/statebar/acciones bloqueados mientras guarda, con indicador integrado; conservar locks, errores/reintentos/timeout, respuestas vigentes y dirty guard. No volver a usar alerts.loading para abrir registros. Los errores/confirmaciones y otros flujos explícitos conservan sus diálogos. Ejemplos /sample#alerts y /sample#form-view; contrato ui/form/FormView.md.
- Las alertas globales usan `AlertProvider` / `useAlerts` en `ui/alerts`. En nuevas vistas de registros, usar `FormViewLoader` para «Cargando…», errores y reintentos. FormView muestra «Error de validación» para rechazos del servidor (`kind: "validation"` / `fieldErrors`); conservar los toasts para validaciones locales. Contratos y ejemplos en `src/components/ui/alerts/README.md` y `/sample#alerts`.
- FormView protege cambios pendientes con RHF `isDirty` y FormNavigationProvider en el layout raíz. Para acciones como cerrar sesión o cerrar un modal de edición, ejecutar el efecto dentro de `useFormNavigation().run(...)` para confirmar antes. No limpiar el bloqueo si el guardado falla. Los Links con opciones `replace`/`scroll` o callbacks propios deben usar `NavigationGuardLink` de `nextjs-nav-guard`. Contrato en `src/components/ui/form/FormView.md`.
- FormView `pager` (2026-11-25): «n / total» con anterior/siguiente por el guard de
  cambios sin guardar. ModelForm recorre sólo la página de lista/tarjetas de origen
  (IDs en sessionStorage por URL desde useListView, buscada por returnTo); no cruza
  páginas por decisión del usuario. Presentación sin consultas nuevas; no en kanban,
  agrupadas, modales ni altas. Contrato en src/components/ui/form/FormView.md.
- `FieldOne2many` edita líneas directamente en la tabla; el usuario no quiere un modal para editarlas. Reutilizar los Fields existentes en sus columnas. Ejemplo y documentación en `/sample#field-one2many` y `src/components/ui/form/FieldOne2many.md`. La demo no persiste pedidos/líneas; los modelos actuales no contienen esas entidades.

## Núcleo de usuarios y aplicaciones de contactos

- Desde 2026-11-23 sólo `core.user` es nativo. User almacena nombre, correo,
  teléfono y avatar en `users`; autenticación, Perfil, Usuarios, auditoría y
  búsquedas no dependen de Partner. `core.partner`, la app Contactos y sus
  proveedores manuales fueron retirados; contactosextra fue desinstalado por el
  usuario como piloto. No recrearlos ni asumir disponibles sus campos/vistas.
- Directorio es una aplicación declarativa de negocio separada del núcleo; su
  avance está en docs/estado-proyecto.md. Sus contactos y relación opcional con
  User pertenecen a la app. La creación automática desde
  una extensión/hook requiere definir permisos, atomicidad y duplicados con el caso
  real; no está implementada por esta retirada. Decisión del 2026-11-25: los contactos
  se crean por separado en Directorio y se vinculan opcionalmente desde Usuarios.
  La extensión core.user conserva partnerId opcional/único/Restrict; se retiraron
  la acción crearContacto y la sincronización avatarUrl → image del experimento
  a626650. Esta decisión fue sustituida el 2026-11-27: el usuario reintrodujo
  crearContacto como acción manual mediante context.env y la sincronización de
  avatar en afterSave de UserDirectory. No hay creación automática de contactos.
  Perfil aún guarda directamente y no ejecuta ese hook; adaptar su servicio sigue
  pospuesto. Estado y comprobaciones pendientes en docs/estado-proyecto.md.
- La migración `20261123220000_user_standalone_profile` copia los perfiles vinculados
  a users y retira su FK a partners, sin borrar contactos ni credenciales. La tabla
  partners se conserva como `LegacyPartner` ignorado por Prisma Client;
  `User.legacyPartnerId` conserva el ID histórico en partner_id, sin relación ni
  publicación. No usarlo para nuevas reglas ni borrar el archivo histórico sin
  una migración y autorización específicas. Aplicación local y evidencia vigentes
  en [estado del proyecto](docs/estado-proyecto.md); no asumir otras máquinas.
- User/Perfil reutilizan `userProfileShape` en src/schemas/user-profile.schema.ts;
  una sola revisión updatedAt detecta cambios entre ambas vistas. Permisos de
  administración, protección de propia/última cuenta admin, hash y revocación de
  sesiones permanecen. Perfil no permite cambiar credenciales ni permisos.
- Auditoría publica createByUser.name/avatarUrl (sin salto por Partner); conservar
  límites y autorización del servidor. Contrato y activación de esta transición
  en [User autónomo](docs/user-autonomo.md).

## Nombres de presentación de modelos

- Convención única: displayName personalizado → name Text no sensible/no vacío → ID. Métodos vacíos siguen el fallback; otros tipos son error. create:app/create:model generan displayName(record: DisplayRecord<Clase,"name">):string que devuelve record.name, con dependencia name implícita; personalizar dependencias al cambiarlo, sin sobreescribir clases existentes. read/save y lookup comparten la regla. Colecciones declarativas publican $displayName por página/rama con proyección en lotes <=100 dentro de la transacción autorizada; no es campo SQL/RHF ni capacidad de filtro/orden/agrupación. ListView lo usa para identidad textual name/id (displayName:false conserva columna); Card/Kanban lo usan si no hay titleField explícito, manteniendo renderCell/renderCard. Proveedores manuales requieren adaptación explícita de su contrato de servidor. Guía y demo en docs/nombres-presentacion.md y /sample#image-collections.

- read/save de createModelService publican displayName fuera de values/defaults/RHF. Dependencias locales usan la lectura persistida; rutas Many2one usan lookup del repositorio generado por ID, dentro de la misma transacción autorizada y sin Server Action/consulta frontend adicional. FormViewLoader y onSaved lo entregan como tercer argumento después de audit; scaffold lo conecta al breadcrumb y actualiza sólo tras guardar. En vistas existentes adaptar explícitamente, sin regenerarlas; Vehicle ya está conectado con @displayName("nameRecord.fabricante.name", "nameRecord.name") en su método vehicleLabel, que produce «Fabricante · Modelo». Nuevas rutas requieren orm:generate/orm:bind, sin SQL. Contrato en docs/nombres-presentacion.md.

- Los modelos declarativos admiten `displayFields` y método síncrono `displayName(record)` heredables. Dependencias escalares o rutas Many2one de hasta tres saltos, publicadas y no sensibles; destinos declarativos del mismo perfil. El alias de fabricanteId es fabricante; el adaptador carga la proyección por página/lote y exige orm:bind al agregar rutas. Sin tx ni consultas dentro del método; fallback Text name no sensible o ID. No mezclarlo con values/defaults/Zod/RHF ni generar otra columna. Contrato en [docs/nombres-presentacion.md](docs/nombres-presentacion.md).
- `createModelService.lookup` revalida admin/sesión en RepeatableRead, proyecta dependencias y publica sólo ID/label con record `{id}`. Búsqueda Text no sensible fijada por el servicio; no hereda dominios de otras listas ni sustituye autorización de referencias al guardar. El adaptador requiere lookup generado por orm:bind; no editar hashes o bindings a mano. El scaffold genera lookupRecords autorizado.
- FieldMany2One con `load` usa esa acción para búsqueda, modal y resolución de IDs, sin model/searchFields/displayName en la vista. Catálogos manuales user/partner y mode=display conservan compatibilidad; FieldRelationTag sigue con su proveedor anterior. Ejemplo RHF/Zod ficticio en `/sample#model-display-name`. La aplicación de tutoría anterior fue retirada; no recrear sus personalizaciones por anticipación.

## Maduración continua del framework

- Fecha documental de Inventario (2026-12-04): documentDate acordada como día
  sin hora. Fields.Date implementado con cadenas YYYY-MM-DD, validación de
  calendario y SQL DATE (@db.Date), distinto de DateTime/instantes. Reutiliza
  FieldDate type=date con valor de calendario; listas publican calendar para no
  cambiar los filtros históricos date/datetime. Transfer exige texto YYYY-MM-DD
  también en XLSX; no fechas nativas de Excel para Date. Sin convertir columnas,
  aplicar SQL ni adelantar documentDate de la tutoría. Contrato y límites en
  docs/campos-fecha.md; verificaciones locales en docs/estado-proyecto.md.

- Búsqueda de identidad implementada (2026-11-30): identitySearchFields opt-in
  fija 1–6 Text locales públicos/persistentes/consultables; Product usa sku/name.
  Nombre → Contiene, búsqueda general y lookup usan OR sobre los mismos campos,
  texto literal completo e insensible a mayúsculas; no concatenado ni palabras
  repartidas. Columna SKU y displayName:false mantienen filtros propios; URLs
  sin identity conservan su semántica anterior. Rechazar búsquedas si falta lectura
  de un componente. Sin SQL ni activación en otros modelos por anticipación.
  Contrato y evidencia en [búsqueda de identidad](docs/ideas/busqueda-identidad-modelos.md).
- Many2one candidateDomain (2026-11-30) limita sólo buscador/modal/páginas de
  candidatos; ID/lote y filtros de colección conservan históricos legibles.
  Constantes/empresa, sin draft/record; no sustituye domain ni constraints.
  Product.uomId ofrece activas; servidor rechaza asignaciones nuevas inactivas
  y permite conservar la previa. Contrato en [dominios](docs/dominios-modelos.md).

- Acciones de formulario tipadas (2026-11-22): FormButton exige ModelActionReference
  generada (`action={ModeloActions.confirmar}`), no strings. Contratos en
  src/generated/orm/actions/<módulo>/<NombreContrato>.actions.ts, generados por
  orm:sync/orm:generate; --actions-only admite plan/--write/--check sin Prisma/BD.
  Core sólo se genera por ese modo; referencias de extensión apuntan al modelo base.
  ModelForm aporta actionModel=config.name; FormView manual lo declara junto con
  actions/runAction y puede usar defineActionReferences para un conjunto finito.
  Sin modelo/snapshot, referencia ajena o acción no publicada, el botón se oculta.
  TypeScript comprueba miembros; correspondencia con el provider es runtime.
  Endpoints siguen recibiendo un nombre validado y reautorizan. Mantener decoradores
  e inserciones actuales por decisión del usuario, sin reestructurarlos por parecido
  a Odoo. [Contrato](docs/ideas/acciones-formulario.md#referencias-tipadas-y-generación-2026-11-22).

- Acciones con parámetros (2026-11-17): `@action({label,params:{nota:Fields.Text(...)}})` deriva esquema estricto y metadatos; tipo ActionParams<typeof params>. Nuevas firmas `(record,params,context)` y antiguas `(record,context)` intactas. FormButton/ModelForm abren ActionParametersDialog con RHF separado, antes de guardar; cancelar no escribe. Confirmar: guardar si nuevo/dirty y ejecutar con ID/revisión persistidos bajo un lock. Servidor revalida actor/write/reglas/grupos/revisión y parámetros/referencias antes del método; patch por el pipeline habitual. ActionParameterError/parameterErrors separados de fieldErrors; reintento conserva argumentos en memoria de la instancia, sin persistencia ni reintentos automáticos de acciones. Escalares/Many2one a destinos declarativos registrados (depends); sin User nativo, uploads, arrays, virtuales, sequence ni defaults de función. Máximo 8 parámetros/16.000 caracteres JSON; sin transiciones Kanban con params. No requiere SQL por sí mismo. [Contrato](docs/acciones-parametros.md), demo /sample#action-parameters e integración temporal test:action-parameters:integration.

- Folios (2026-11-17): Text admite `sequence:{prefix,padding,reset:"none"|"year"}`; servidor asigna al crear, obligatorio/unique, default vacío y placeholder Nuevo. Desde 2026-11-18 sequence no impone readOnly ni bloquea consultas: el folio permite búsqueda/filtro/orden; los campos con secuencia usan FieldText widget="header" en formularios, sin input editable; ModelForm y nuevos eject:view lo eligen por convención. FieldText conserva readOnly explícito para otras presentaciones. Servidor conserva el rechazo de cambios manuales. `formSchema`/fieldInputSchema admiten borrador vacío; schema persistido estricto. Contador central ModelSequence con BIGINT/clave modelo.campo+período y hash de formato, en la transacción Serializable del registro. Crear acepta sólo vacío/omitido; editar/hooks/actions conservan el folio. Hasta cinco intentos sólo de altas con secuencia abortadas con P2034; nunca red/commit desconocido ni efectos externos en hooks. Año UTC y reset anual exige {year}; no reservar desde onchange. No sequence nuevo en extensiones/bindings legacy ni asignación al confirmar o UI de reset. Desde 2026-12-13 sequenceScope permite ámbitos de servidor opt-in; Inventario lo usa por sucursal/almacén, sin aislamiento implícito ni cambios en las series globales de otros modelos. Migración core 20261117233000_add_model_sequences; la indicación antigua de pendientes de folios/Flota quedó obsoleta: en la revisión Mac del 2026-12-06 no estaban pendientes. Consultar aplicación por máquina en continuidad, sin asumir otras bases. Demo ficticia /sample#model-sequences y [contrato](docs/folios-secuencias.md).

- Many2many declarativo (2026-11-17): `Fields.Many2many("ModuloModelo", {label,minSelected,maxSelected,invisible})`, hasta 4 campos y 100 IDs únicos por campo; destino declarativo registrado (depends si externo), sin User manual. Tabla intermedia gestionada con PK compuesta, source Cascade/target Restrict. ModelForm/eject:view usan FieldRelationTag y lookup autorizado; defaults/formSchema/FormValues incluyen arrays separados de metadata escalar. Guardado, hooks/constraints/actions, vínculos, revisión e historial en una transacción; seleccionar exige lectura relacional autorizada del destino y create/write del dueño (desde 2026-11-21 no exige entrada directa al catálogo). Si un vínculo existente no es legible, apertura/edición se rechaza sin publicar IDs ni descartar vínculos. Colecciones (2026-11-20): columnas widget tags y filtros alguna/todas/sin/con (1–10 IDs legibles; some/every/none sobre vínculos, vía compañera en extensiones), IDs legibles y nombres por fila; sin orden ni grupos. `create: true` (2026-11-20, sólo Many2many, no con domain) ofrece «Crear "texto"» en FieldRelationTag vía modelQuickCreate: reutiliza nombre existente o crea sólo `name` por el servicio del destino; publicado sólo si el actor puede crear el destino. Desde 2026-11-20 sí en extensiones (tabla del extensor colgada de su fila compañera, escritura dentro de ella; core.user admitido desde 2026-11-28; ver docs/relaciones-many2many.md#many2many-en-extensiones). No en hijos One2many, ni inversa editable, filtros/columnas/domains ni onchange/compute sobre arrays; bindings legacy rechazados. Demo /sample#many2many-model, integración temporal test:many2many:integration y [contrato](docs/relaciones-many2many.md). No crear Tickets por anticipación.

- Fields.Integer/Text/Image admiten compute con nombre de método y dependencias @depends("campo", ...) o declaración de lectura explícita. Se excluyen de persistencia/defaults/ModelInput/Zod de guardado/clientFields y publican en PreviewFields/readFields. Un método de un Field devuelve el escalar; varios Fields comparten método y devuelven objeto completo. FieldText/Number/Image mode=display presentan sin RHF; scaffold genera estos controles. Sólo dependencias locales persistentes no sensibles, sin cadenas/ciclos, store ni inverse; las colecciones los proyectan por página autorizada, sin incorporarlos automáticamente a read/lookup. Contrato y demo en docs/campos-calculados.md y /sample#model-reactions. Conservar constraints definitivas y transacciones readonly; no añadir cálculos a Flota por adelantado.

- Dirección acordada: reglas de negocio, métodos, cálculos y resolución de relaciones en modelos/servicios del backend; React para presentación, interacción y validación rápida sin sustituir la del servidor. Ante una necesidad real, tomar Odoo como referencia funcional y adaptar sus ideas al ecosistema Next.js/React/TypeScript/Prisma del proyecto (criterio reafirmado el 2026-11-23 y 2026-12-02). Priorizar ergonomía propia y composición React/TSX explícita; adoptar directamente un patrón cuando encaje y sea sencillo, y simplificarlo o elegir una solución propia cuando añada verbosidad o dificultad innecesarias. No copiar su arquitectura por inercia ni refactorizar globalmente para imitarlo. Se conservan decoradores e inserciones por elección del usuario. Cada mejora debe reducir lógica repetida con un caso real; no reescribir todo ni esconder permisos/transacciones.
- Fields.Image/Text con related son virtuales de lectura y se excluyen de fields persistentes, defaults, valores/tipos RHF, SQL y clientFields. Se publican como PreviewFields/readFields y reutilizan reacciones readonly. Rutas Many2one de hasta tres saltos del mismo perfil, publicadas y no sensibles; generación/binding con delegates explícitos y proyecciones mínimas agrupadas por raíz. FieldImage mode=display los presenta sin registrar RHF ni subir archivos. No son computed almacenados; la proyección related en colecciones usa CollectionFields y relatedMany, según las reglas de colecciones. Contrato y pendientes en docs/campos-relacionados.md; demo /sample#related-image. El caso anterior de Vehicle era un ejemplo de related; no recrearlo por anticipación ni restaurar los componentes retirados.

- Metodología vigente para modelos nuevos dentro de apps: create:model -- app Modelo, personalizar clase/reglas y clientFields explícitos, create:views -- app Modelo, orm:sync -- app. create:model registra declaración/import/perfil/manifest; create:views genera TSX editable (list/form por defecto, card/kanban y form modal opcionales), servicio, acciones, reexports, rutas y menús. No SQL ni hashes gestionados desde esos create; ambos admiten --dry-run, preflight y rechazo de colisiones/symlinks/configuración ambigua. No --force ni regeneración de vistas personalizadas. Guía [docs/modelos-y-vistas.md](docs/modelos-y-vistas.md).
- create:views usa Fields existentes para los siete tipos declarativos y comparte opciones Selection desde el contrato cliente. Kanban requiere Selection obligatorio <=12; Many2one custom necesita --lookup con export async autorizado existente (User conserva su proveedor manual). Rechazar publicaciones parciales/sensitive sin autoampliarlas. Mantener servicio admin, guards, loader, auditoría/actividad, revisión y mutaciones explícitas. El modo modal confirma antes de navegar al cerrar/Escape. No adelantar los ejercicios de la nueva tutoría de Flota. Pruebas del generador y persistencia usan proyectos/esquemas desechables.
- Flujo de desarrollo guiado `npm run orm:sync -- id`: genera, instala/actualiza aditivamente, revisa historial y SQL pendiente global, solicita aprobación interactiva antes de deploy, prepara migraciones nuevas con create-only cuando hay diferencias, genera cliente/contratos/bindings y comprueba TS. --plan sólo revisa fuentes, sin BD/escrituras. No --yes/reset/push/seed; producción y cambios destructivos siguen por su flujo manual. Errores detienen pasos posteriores; no prometer rollback global ni limpieza ante interrupción. Contrato en [docs/sincronizar-aplicaciones.md](docs/sincronizar-aplicaciones.md). No ejecutar contra datos reales para probarlo; integración usa proyecto/esquema temporales con aprobación de su fixture.
- Los modelos tienen normalize(values) síncrono y puro antes de Zod; sólo campos declarados, sin identidad/contexto/DB. Servicio valida sesión/ID/revisión y rechaza campos desconocidos antes del método; Zod valida salida y vuelve a validar beforeSave. context.previous es snapshot readonly de escalares (null en creación), tipable con ModelContext<T>, compartido entre before/afterSave sin nueva consulta. Kanban usa el mismo flujo; conservar tracking después de hooks. Contrato en [docs/ciclo-modelos.md](docs/ciclo-modelos.md).
- Entorno de modelos (2026-11-27, fases 1–2): `context.env.<Modelo>` ofrece search/read/readMany/count y, en hooks/@action/beforeRemove, create/write/unlink por el pipeline del servicio destino (permisos, reglas, No leer/No escribir, normalize, Zod, hooks, constraints, historial, refresco del padre), en la misma tx y con el actor; sin sudo. @constraint/@onchange/@depends/cálculos reciben env de sólo lectura. Guardas por tx: no escribir/borrar con env el registro en curso (guardado, acción o borrado) ni sus líneas; máximo 3 escrituras env anidadas. El env de un modelo incluye los módulos que lo extienden y sus depends (métodos de extensiones corren en el servicio base). Sólo modelos propios, de `depends` y core; campos persistentes públicos, dominios d sin draft/record, filas planas congeladas, sin acceso perezoso. Inyectado por el registro (`environment` en createModelService), no en `this`. Tipos generados en src/generated/orm/actions/<módulo>/environment.ts por orm:sync/orm:generate --actions-only. sudo y escrituras Many2many/One2many pendientes de caso real y aprobación. Contrato en [docs/entorno-modelos.md](docs/entorno-modelos.md).
- createQueryActions({prisma,authorize}, queries) reduce wrappers de consulta y autoriza cada llamada, con errores genéricos salvo AccessError y resultados del servicio intactos. Conservar exports async explícitos en use-server y revalidación transaccional en servicios. Scaffold lo usa para consultas; mutaciones/invalidation siguen explícitas. No migrar acciones o reglas de Flota por adelantado durante tutoría.
- En cada proceso o ejercicio, detectar oportunidades concretas para mejorar claridad, tipado, ergonomía, seguridad, consistencia, rendimiento y facilidad de mantenimiento. Revisar también las decisiones y el código previamente implementados por el asistente; no tratarlos como definitivos.
- Prestar atención a la verbosidad al construir vistas, reglas de negocio y flujos de desarrollo. Si una tarea exige demasiado código repetitivo o pasos mecánicos, buscar una simplificación en las APIs, métodos de modelo, servicios, componentes o generadores existentes; introducir helpers o convenciones compartidas cuando el caso real lo justifique. Evaluar la reducción de código y pasos para quien desarrolla aplicaciones, manteniendo explícitas las reglas de negocio y los límites de servidor/cliente, sin ocultar permisos, transacciones ni errores. No limitarse a trasladar la misma complejidad a otra capa ni añadir abstracciones sin un beneficio concreto.
- Es válido cambiar la lógica de métodos de las clases de modelo, servicios, generadores y componentes cuando haya evidencia de una mejora. Explicar el problema, el beneficio y el impacto; aplicar correcciones acotadas al trabajo en curso con las comprobaciones apropiadas. Si cambia un contrato, actualizar sus consumidores, documentación y ejemplos, preservando permisos, transacciones, concurrencia, datos y personalizaciones.
- Mantener la tutoría a ritmo del usuario: no adelantar ediciones de sus aplicaciones. Las mejoras del framework pueden acompañar el ejercicio; los cambios amplios o independientes se documentan como pendientes con motivo y criterio de aceptación, sin convertir cada ejercicio en una reestructuración ni añadir abstracciones por anticipación.
- La distribución como paquete npm es una dirección futura, conservando Next.js y Prisma. Primero consolidar el framework mediante aplicaciones reales y contratos estables. Idea documentada en [docs/ideas/aplicaciones-modulares.md](docs/ideas/aplicaciones-modulares.md).

## Ideas pendientes

- Cargas masivas diferidas (2026-12-07): acuerdo con el usuario de implementarlas
  después de madurar Productos e Inventario; no adelantarlas durante el desarrollo
  operativo actual. Distinguir carga inicial de catálogo + existencias por
  ubicación + valoración/AVCO por producto/matriz, e importación/exportación de
  operaciones por layout como función operativa separada. Antes de desarrollar,
  concretar formatos, claves, permisos, duplicados/reanudación, estados y precisión
  de costos/valor total de origen; evaluar reutilizar transfer sin habilitar modelos
  por anticipación. Conservar inmutabilidad: cargar inventario mediante aperturas
  y acciones autorizadas, nunca escribir directamente Movement/Stock/Valuation.
  Alcance y límites en docs/ideas/operaciones-inventario.md#pendiente-cargas-masivas-tras-madurar-productos-e-inventario-2026-12-07.

- **Páginas por grupo (implementado 2026-11-26).** El modelo declara en el
  manifest `pages: { <Notebook id>: { <name>: "Etiqueta" } }` (también extensiones);
  Ajustes → Grupos → Páginas oculta por modelo+pantalla+form/modal+notebook+página
  (AccessPageHidden). Sólo presentación: sin pestaña, panel montado deshabilitado,
  valores/validación intactos, aviso genérico con errores ocultos; fieldAccess sigue
  protegiendo datos. Acumulación por implies, grupos sólo de su módulo, admin con
  bypass. Sólo Notebook con `id` dentro de ModelForm. Migración
  20261126120000_group_page_visibility aplicada con aprobación en desarrollo
  Windows el 2026-11-26; en otras máquinas, sin ella fallan las capacidades de no
  administradores y Grupos. Contrato en
  [Páginas por grupo](docs/ideas/permisos-campos.md#siguiente-pendiente-ocultar-páginas-por-grupo-2026-11-25)
  y guía en docs/backend.md.

- **Pantallas nombradas por modelo (implementadas 2026-11-25, primera versión).**
  `screens` indexado por ID (label, view, domain, defaults, views) y `defaultScreen`;
  exclusivo con view/views/domain del modelo. Sin screens hay una pantalla implícita
  `default` y los menús conservan sus IDs. Menús `{ model, screen }` → `?screen=<id>`;
  ID desconocido = 404. El navegador envía sólo el ID; el servidor aplica el dominio
  (sustituye al default, AND con filtros/permisos/reglas; nunca amplía, no restringe
  lectura individual ni guardado). Defaults literales validados al compilar;
  precedencia Field < pantalla < propuesta explícita; no en modales. Relaciones y
  modales de otros modelos usan la pantalla default. Transfer sólo en la default.
  `eject:view -- … --screen=<id>`. Directorio las usa (2026-11-25): Contactos
  default y Direcciones (delivery/invoice). Contrato en [Pantallas nombradas](docs/pantallas-modelos.md).
  Guía web en /documentation/backend (fuente única docs/backend.md; /documentation
  sigue leyendo docs/crear-modulos.md). Sin tablas Markdown: no hay remark-gfm.

- Sugerencias de Django registradas (2026-11-23), sin implementación activa:
  chequeos del proyecto, operaciones después del commit, consultas reutilizables,
  comandos por módulo y aplicaciones distribuibles (enlazadas a su pendiente
  existente). Evaluar ante casos reales, conservando Next/React/TS/Prisma y los
  servicios autorizados. Chequeos es la primera sugerencia por estudiar, sin
  cambiar prioridades acordadas. Motivos, límites y aceptación en
  [Conceptos de Django](docs/ideas/conceptos-django.md).

- **Vista modal independiente/eject implementados (2026-11-22).** Contrato en
  [Formularios en modal](docs/formularios-modal.md#vista-modal-independiente-y-eject).
  El ejemplo de contactosextra pertenece al piloto retirado. No regenerar ni
  aplicar SQL para cambiar el layout de formularios vigentes.

- **Apertura tipada desde TSX implementada (2026-11-23):** ModelFormButton usa
  referencias generadas en src/generated/orm/forms (orm:sync o
  orm:generate -- id --forms-only --write). Form/modal elige el layout dentro del
  diálogo; ID edita, defaults escalares sólo crean. origin exige ID persistido y
  lectura del origen, sin guardar el principal automáticamente. Servidor revalida
  entrada, sesión, capacidades, registro, campos y referencias; guardado conserva
  sus servicios, permisos, hooks y revisión. ModelRoute prepara su modelo e hijos;
  para otros destinos/páginas, ModelFormTargets compone los slots en servidor.
  No devolver vistas cliente nuevas desde Server Actions: Next requiere que estén
  en el árbol RSC de la página. Apertura devuelve sólo datos autorizados; ModelForm
  usa esa configuración vigente sobre la del template. onSaved y
  useModelChildCollectionsRefresh refrescan sin router.refresh ni perder borradores.
  Sin windowActions, SQL ni cambios de negocio por esta capacidad. Contrato y demo:
  [Formularios desde TSX](docs/formularios-modal.md#apertura-de-formularios-desde-tsx),
  /sample#form-dialog y ejemplo completo /documentation#abrir-formularios-desde-un-boton-tsx.

- Validación de ergonomía (2026-11-23): el usuario acepta la apertura desde TSX
  como adaptación al ecosistema del framework, con Odoo como referencia funcional.
  Evaluar ajustes cuando aparezca un caso real al desarrollar una aplicación;
  no crear una app ni adelantar otra implementación sólo para demostrar el flujo.

- Required por grupo queda fuera del alcance actual por decisión del usuario
  (2026-11-21). Sólo reconsiderarlo ante una necesidad real; required y validación
  de negocio continúan en el modelo. Visibilidad de NotebookPage es independiente.

- FormButton admite confirm opcional de tipo string (2026-11-23). Usa useAlerts
  antes de parámetros, validación/guardado y ejecución. Cancelar conserva borradores
  y no escribe; sin texto mantiene el flujo directo. Un lock cubre todo el ciclo,
  con comprobación de disponibilidad e identidad tras esperas y estado dirty vigente.
  Es presentación; no modifica @action ni reemplaza permisos/revisión del servidor.
  No necesita generación ni SQL. Ejemplo /documentation#confirmar-antes-de-ejecutar-una-accion
  y demos /sample#form-actions y #action-parameters. Contrato en
  [Confirmación en FormButton](docs/ideas/acciones-formulario.md#confirmación-en-formbutton-2026-11-23).

- Pendiente solicitado (2026-11-23): acciones de modelo sobre selección de lista.
  Propuesta: @action con list:true y selectionActions={[referenciaTipada]} en
  ModelCollection/ListView. Recorrido por registro en el servidor, parámetros
  comunes y lote atómico (hasta 50 ID/revisión), reutilizando el ejecutor interno
  en una transacción con permisos/reglas/revisiones/historial intactos. Sintaxis
  aún no implementadas; registrar no autoriza desarrollarlas. Alcance y aceptación
  en [Acciones por selección](docs/ideas/acciones-formulario.md#pendiente-acciones-de-modelo-por-selección-en-listas-2026-11-23).

- **Grupos por módulo (2026-11-21):** sustituye las propuestas anteriores de
  grupo único global y pertenencia múltiple dentro del mismo módulo. Manifests
  declaran grupos/permisos; Ajustes → Grupos refleja el registro y asigna usuarios
  mediante etiquetas. Máximo un grupo explícito por usuario/módulo, validado antes
  de escribir en transacción Serializable y al resolver permisos (conflictos
  existentes deniegan; no resolverlos eligiendo un grupo). `implies` reutiliza
  permisos, no asigna puestos ni concede entrada a otro módulo. Sin grupo explícito
  del dueño no hay entrada directa, tarjeta, menú ni endpoints completos; las
  relaciones publicadas permiten consulta mínima autorizada con reglas del destino
  y del padre, sin conceder entrada ni escritura. Se retiraron grupos/concesiones
  iniciales de core y Ubicaciones y la pertenencia implícita core.internal. Sin
  nuevos grupos de negocio: declararlos desde cero con el usuario. No se borraron
  asignaciones/overrides de BD ni se aplicó SQL. Admin conserva bypass; Ajustes y
  core.user siguen administrativos. Overrides CRUD y reglas existentes conservados;
  restricciones por campo/acciones implementadas por autorización posterior:
  No leer implica No escribir; Invisible/Sólo lectura son presentación; políticas
  positivas se acumulan con implies y admin conserva bypass. Guardado parcial
  conserva snapshot/defaults del servidor. Acciones con campos privados y
  transferencias de modelos afectados se deniegan conservadoramente. Migración
  aditiva 20261121220000_field_action_restrictions verificada aplicada en desarrollo
  Windows el 2026-11-21, tras autorización; no asumir otras máquinas/producción.
  Contrato detallado en [Campos y acciones](docs/ideas/permisos-campos.md).
  Contrato de grupos y límites en
  [Grupos por módulo](docs/ideas/access-manager.md).

- **Siguiente prioridad acordada (2026-11-19): inserciones en vistas extendidas**, antes de retomar la guía de dirección. Manifest `insertions: { form: () => import(...) }` con un archivo por extensión/formulario; componente `<Inserter target="..." position="before|after|inside|replace">`. Un bloque por destino+posición en el archivo, varios hijos permitidos; inside sólo en contenedores y replace único por destino. Varios módulos pueden extender el mismo modelo; destinos ausentes y conflictos requieren errores claros. **Implementado el 2026-11-19:** anclas `field:`/`group:`/`stack:`/`notebook:`/`page:` (contenedores sólo con `id`), orden por dependencias, replace único (gana el dependiente), fallback en `<ModelExtensions />` y avisos en desarrollo. El contenido se pinta en la posición del ancla (mismo RHF/contexto). Colecciones también (2026-11-19): `insertions.list|card|kanban` con `<Column field>` en `column:<campo>`, `columns:end` y `card:title|body|footer`; sólo campos publicados de la extensión o sus dependencias, máximo 12 columnas, lista sin `columns` no aplica. Contrato [docs/inserciones-vistas.md](docs/inserciones-vistas.md), demos /sample#insertions y #collection-insertions. Migrar PartnerExtraForm es del usuario, a su ritmo.

- **One2many anidados implementados (2026-11-19, fase B):** documento → línea → sublínea (máx. 3 niveles, sin ciclos, un dueño), `maxRows ≤ 100` por relación y 500 filas por documento. Árbol completo cargado/guardado en una transacción con el servicio de cada nivel; revisión por rama; quitar una línea quita sus sublíneas de abajo hacia arriba (borrado suelto conserva Restrict); errores con ruta completa; acceso heredado recursivo. FieldOne2many expande sublíneas inline (sin modales), cerradas siguen montadas. Rutas anidadas vía `lineAt`/`lineField`. No para catálogos grandes: para ellos usar la fase A, implementada el 2026-11-19: `Fields.One2many(target, { inverse, readonly: true })` (relación de consulta) muestra los hijos paginados/filtrables en el formulario del padre con dominio fijo del servidor, lectura del padre exigida y reglas del hijo; fuera del documento (sin RHF/guardado/límite); «Nuevo» con `?default_<inverse>=` y creación desde el formulario del hijo. Regla del usuario: hijos numerosos se crean desde su propio formulario. Colecciones sin `<form>` propios (búsqueda y filtro de columna) para poder embeberse. Contrato docs/lineas-one2many.md, diseño docs/ideas/one2many-anidados.md, prueba test:nested:integration.

- **Dominios compartidos implementados (2026-11-19):** `domain: d => d.eq(...)` en Fields.Many2one/Many2many y entrada del modelo en manifest para Lista/Card/Kanban; constructor all/any/not y compilador existente compartido. d.draft referencia un escalar público del dueño (su propia fila dentro de One2many); dependencia vacía deja todo el dominio sin candidatos. Servidor determina fuente/campos, combina autorización y valida después de hooks/acciones dentro de la transacción. Resolución ID/lote conserva etiquetas legibles incompatibles con domainValid:false; UI avisa y permite corregir sin borrar selecciones/vínculos. No filtrado de líneas One2many, limpieza automática ni dominios en parámetros/bindings legacy. Las vistas siguen sólo presentando. Contrato [docs/dominios-modelos.md](docs/dominios-modelos.md), demo ficticia /sample#domains e integración temporal test:domains:integration. Siguiente ejercicio: usuario aplica País→Estado, conservando por ahora validarPaisEstado; no adelantar sus campos de Municipio/Localidad.

- **Capacidades restantes del ORM:** compute persistido continúa pendiente; las restricciones por campo se incorporaron por autorización posterior el 2026-11-21, con migración verificada en desarrollo Windows. No adelantar mejoras independientes durante la tutoría.

- Identidad en dominios de relación (2026-11-22): `d.neq("id", d.record.id)`
  excluye el registro dueño al editar; al crear sin ID es verdadero (`eq` es
  falso), preservando AND/OR/NOT y bloqueo por draft vacío. Sólo eq/neq sobre id,
  fuera de campos/defaults/SQL; no colecciones ni d.draft("id"). Lookup verifica
  lectura/reglas del dueño y servidor usa identidad real al guardar, también
  después de hooks/altas. En líneas toma su propio ID. Activado en parentId de
  PartnerExtra con autorización expresa; constraints de ciclos permanecen.
  Sin SQL nuevo. Contrato docs/dominios-modelos.md y demo /sample#record-domain.

- **Pendiente urgente (2026-11-17): estrategia para distribuir módulos entre proyectos.** ZIP de fuentes para llevar un módulo a otro proyecto (no aplica dentro del mismo: ahí va por Git). Exportar/importar en el desarrollo del destino con validación de compatibilidad del framework, dependencias entre módulos, choque de ID/reservas, limpieza del paquete, datos iniciales opcionales y extracción segura; el destino genera su propia migración. Nunca viajan datos, asignaciones, historial, migraciones ni secretos. Diseñar y presentar antes de implementar. [Estrategia](docs/ideas/modulos-distribuibles.md).

- Siguiente guía planeada (2026-11-17): **Tickets de servicio interno**, segundo piloto para dependencias entre módulos, folios, Date, acciones con parámetros, Many2many y reglas por rol. No inicia todavía: el usuario quiere afinar antes otros módulos. No crear el módulo ni piezas del framework por anticipación; no modificar Flota. Orden, ritmo y límites en [Tickets de servicio](docs/ideas/tickets-servicio.md).

- Herencia/extensión de modelos entre módulos: **fases 1–2 implementadas el 2026-11-17** (rama `codex/herencia`; fase 2 autorizada antes de Tickets). `extendModel(Base, Base => { class X extends Base {...} return X; })` en `extends` con `depends`; clase con nombre para decoradores legacy. Campos persistentes en tabla compañera del extensor con `recordId` único/Cascade; una transacción y revisión del base. Colecciones publican campos extendidos con política servidor y consultas/orden/grupos SQL. Sin compañera, consultas/reglas/colecciones usan null; el formulario ofrece defaults que sólo persiste al guardar. `extends: { "base.modelo": { model: Extension, views: { form: () => import(...) } } }` conserva la forma corta; la ruta resuelve la vista como contenido React bajo `<ModelExtensions />`, compartiendo RHF/guardado/locks. El extensor puede declarar reglas sobre su destino explícito; no concede CRUD automáticamente. Related e Image autorizadas; unique sólo opcional sin default. Sin One2many, sensitive, líneas ni Partner/User (fase 3 pendiente). Contrato y límites en [docs/modulos-declarativos.md §7](docs/modulos-declarativos.md); historial en [Herencia de modelos](docs/ideas/herencia-modelos.md). Pruebas: test:modules y test:extensions:integration.

- Rutas relacionales en reads (2026-11-17): **sugerencia condicionada, no pendiente activo**. El flujo vigente usa consultas explícitas con tx/select en los métodos (idiomático JS/Prisma); conservarlo. Reconsiderar sólo si hay evidencia de mucha repetición o errores por consultas manuales al escalar, presentándola al usuario antes de diseñar. Nunca acceso perezoso tipo Odoo. [Sugerencia](docs/ideas/rutas-reads.md).

- Estrategia de entornos y bases: acordada el 2026-11-17 (producción en Docker sólo en Windows; desarrollo en Windows y Mac). Implementación pendiente de autorización; sin archivos, comandos ni despliegues por anticipación. [Estrategia](docs/ideas/entornos-bases.md).

- Compute persistido con store:true: pendiente solicitado el 2026-11-15 para cuando aparezca un ejemplo real. No implementarlo por anticipado; diseñar ciclo/recomputación/defaults/backfill/migraciones, contratos no editables, permisos y concurrencia antes de aplicarlo. Hoy compute sigue virtual. Alcance en docs/ideas/compute-persistido.md.

- Colecciones unificadas implementadas el 2026-11-14 a petición del usuario: ModelCollection comparte publicación, queryColumns, proveedores autorizados, navegación y carga de list/card/kanban. Manifest view elige inicial y views.list/card/kanban admite true (convención) o loader independiente. Selector en URL conserva búsqueda/filtros/orden/tamaño, reinicia página/grupos/selección y mantiene retorno seguro desde ModelForm. Kanban conserva carga por columna y transiciones @action. Vistas sólo personalizan presentación/renderCard/renderCell; no duplicar acciones ni ampliar políticas desde TSX. Flota conserva VehicleList, simplifica VehicleKanban y añade VehicleCard; Modelo mantiene Card inicial y Lista disponible. Contrato en [Colecciones de modelos](docs/colecciones-modelos.md); demo ficticia /sample#collection-core.

- eject:view admite form/modal/list/card/kanban; modal también permite destinos extendidos (contrato en docs/formularios-modal.md). Card y kanban generan sólo ModelCollection con presentación/columnas. Registra la clave propia sin sustituir otra vista; puede reemplazar true por loader, nunca un archivo/loader personalizado. Kanban requiere configuración válida; conservar dry-run, preflight/symlinks/colisiones y restauración del manifest ante fallos. Sin SQL ni regeneración de vistas de Flota para probarlo. [Contrato](docs/colecciones-modelos.md#expulsar-una-presentación).

- Capacidades efectivas por modelo implementadas el 2026-11-14: getCurrentAccessUser proyecta CRUD por petición con sesión revalidada, herencia y overrides en lote. La ruta entrega config.capabilities a ModelForm/ModelCollection; consulta bloquea campos y FormHeader, Nuevo/Eliminar/acciones/movimientos respetan permisos. Menús/cajón usan lectura efectiva y ocultan grupos vacíos; raíz elige primer modelo legible. Sin snapshot la UI compartida deniega; no cachear permisos privados en registros/servicios globales. Mantener autorización transaccional, reglas por registro, grafo vacío sin fallback y dirty guard aun al pasar a consulta. Permisos por campo siguen pendientes. Contrato y pruebas en [Capacidades](docs/capacidades-modelos.md).

- Pendiente solicitado y reafirmado el 2026-11-14: gestionar desde Accesos las vistas disponibles y campos/columnas de formularios/colecciones (invisible/readOnly/required y NotebookPage por grupo), además de permisos de lectura/escritura por campo. Proyectar capacidades del motor actual para compartirlas en menús, botones y vistas, evitando condiciones/consultas repetidas. Separar autorización de datos en servidor de presentación: overrides TSX no conceden permisos y los campos sin lectura no llegan al navegador. Diseñar contratos parciales, composición de grupos y dependencias/salidas derivadas antes de implementar. Se mantiene pendiente, sin API decidida ni implementación autorizada por la nota; no adelantar cambios en Flota. Alcance y aceptación en [Permisos por campo](docs/ideas/permisos-campos.md).

- **Acciones del modelo y de formulario**, implementadas el 2026-11-14: lógica de negocio en métodos @action de la clase; FormButton usa nombre validado por la Server Action fija modelAction, sin invocar métodos arbitrarios ni duplicar reglas por botón. El servidor aplica permisos/reglas/grupos, revisión, validación, hooks e historial en su transacción. FormHeader/FormButton se conectan a RHF y ModelForm: validar y guardar primero si corresponde; sólo en éxito ejecutar la acción con ID/revisión vigentes. Bloqueo compartido, errores y actualización del registro sin repetir coordinación en las vistas; el fallo posterior no revierte el guardado previo. Contrato y tipos en [Acciones de formulario](docs/ideas/acciones-formulario.md). Avance y pendientes de Flota en [estado del proyecto](docs/estado-proyecto.md) y [tutoría](docs/tutorial-flota.md); no crear Ventas ni adelantar archivos de Flota.

- Pendiente solicitado el 2026-11-13: desinstalación de módulos en producción con despliegue/mantenimiento coordinados entre instancias y jobs, conservación/purga explícitas, respaldo restaurado, gate de SQL destructivo y recuperación probada. Mantener el bloqueo actual; registrar este pendiente no autoriza implementación ni retiradas en producción. Alcance y aceptación en [Desinstalación en producción](docs/ideas/desinstalacion-aplicaciones.md#pendiente-solicitado-desinstalación-en-producción).

- Gestor de módulos en `Ajustes → Módulos` (`/erp/ajustes/modulos`, antes `/erp/modulos`, que redirige): catálogo admin e instalación/actualización/desinstalación sólo en desarrollo, con el worker compartido `module:manage`. Inventario AST sin ejecutar manifests; el ejecutor carga fuentes locales de confianza, revalida sesión/admin y recalcula alcance/SQL antes de aplicar. No aceptar SQL/rutas/comandos/actor del navegador. Mantener los límites del catálogo (no certifica todo el drift ni cambios sólo en TS). Contrato, mantenimiento y recuperación en [docs/gestor-modulos.md](docs/gestor-modulos.md).

- Retirada implementada para módulos declarativos y scaffold con propiedad verificable: keep conserva esquema/propiedad/datos/accesos y reserva el ID en `prisma/.app-retirements.json`; versionar ese registro con el esquema. Instalar recupera fuentes verificadas del trabajo local `.module-operations`, sin reutilizar identidad ni sobrescribir fuentes. Drop requiere alcance exacto, respaldo del schema restaurado y migración nueva. Infraestructura protegida; aplicaciones manuales y producción pendientes. Sin rollback global ni coordinación distribuida; reinicio y cierre de mantenimiento explícitos. Pruebas con aplicaciones/esquemas propios, nunca datos reales. Citas/Flota se retiraron mediante otro cambio específico autorizado; Demo se conserva. Diseño en [docs/ideas/desinstalacion-aplicaciones.md](docs/ideas/desinstalacion-aplicaciones.md).

- Plan acordado el 2026-11-12 para módulos declarativos (manifest + modelos; rutas, acciones y vistas por convención con eject a TSX) y app nativa de Control de accesos tipo Odoo aplicada en un despachador único autorizado. Avanzar por fases con aprobación del usuario entre cada una; Flota sólo se adapta en la fase final como módulo de referencia. Detalle en [docs/ideas/modulos-declarativos.md](docs/ideas/modulos-declarativos.md).
- Módulos declarativos (en curso en `refactor/modulos-declarativos`, guía [docs/modulos-declarativos.md](docs/modulos-declarativos.md)): los manifests de `src/modules` no importan React, `lucide-react` ni vistas de forma estática (icono por nombre, vistas con `() => import(...)`), porque `orm:sync` los carga desde scripts. Grupos, permisos y reglas se declaran en el manifest; la BD sólo guarda asignaciones, overrides y reglas desactivadas. Todo acceso de módulos pasa por `authorizeModel` dentro de la transacción del servicio; menús y cajón son presentación. Las pruebas de módulos usan su propio fixture `scripts/fixtures/modules-ensayo`, no `demo` ni Flota. En dominios para Prisma, nunca enviar `{}` dentro de `OR` (Prisma lo descarta): tratar un dominio vacío como «sin restricción».

- Pendiente de ergonomía de formularios: enlazar los Fields existentes a metadatos publicados del modelo para evitar repetir label, required, maxLength, opciones y lookup configurado, conservando props personalizadas, RHF/Zod y validación del servidor. Priorizar controles explícitos; FormView.Field automático sólo se evaluará después. Alcance y aceptación en [Controles enlazados al contrato](docs/ideas/simplificar-relaciones-y-vistas.md#controles-de-formulario-enlazados-al-contrato-del-modelo). Sin implementación autorizada por esta anotación.

- Añadida a la propuesta de simplificación: columnas JSX `ListView.Field` dentro de ListView, sin foo.list.ts obligatorio, conservando columns como alternativa. Separar metadatos de presentación de la proyección y políticas de consulta/búsqueda/orden/agrupación fijadas por el servicio; JSX no autoriza operaciones. Diseño pendiente, sin implementación. Detalles y aceptación en [Columnas declaradas dentro de la vista](docs/ideas/simplificar-relaciones-y-vistas.md#columnas-declaradas-dentro-de-la-vista).

- Simplificación de relaciones/vistas pendiente a petición del usuario: priorizar lookup por convención y etiquetas centralizadas en el servicio; después evaluar presentación desde Fields, tipos de displayName y actualización revisable de vistas existentes. Alcance y aceptación en [el pendiente](docs/ideas/simplificar-relaciones-y-vistas.md). Es una propuesta, no una API implementada ni autorización para adelantar cambios en Flota.

- Fields.Image({folder, ...}) ya declara URLs HTTPS sin credenciales (máximo 2048), con null opcional y Prisma String/VarChar. orm:sync y orm:generate generan uploaders/acciones admin en src/generated/orm/uploads con hashes; create:views los importa sin reescribir vistas personalizadas. El servidor fija la carpeta según el campo Image publicado. Las colecciones admiten widget image con imageSize sm/md/lg e imageShape rounded/squared sólo para Image no sensible; no ampliar legacy a rutas arbitrarias. Secretos sólo en servidor; no callbacks en metadata. CLOUDINARY_FOLDER_MODE usa dynamic/asset_folder por defecto o fixed/folder para cuentas antiguas. FieldImage mantiene upload personalizado y añade shape="rounded"|"squared", independiente del style CSS y del archivo exportado. Contrato/configuración/límites en [docs/ideas/campos-imagen.md](docs/ideas/campos-imagen.md), demos RHF/Zod en /sample. La aplicación Fabricante de la tutoría anterior fue retirada; este contrato compartido permanece. No convertir avatarUrl por adelantado; retirar una URL no elimina el archivo remoto. La limpieza requiere inventario/referencias según docs/ideas/limpieza-imagenes.md.
- Dirección del scaffold: fidelidad a JS/TS. Clases Model/Fields inspiradas en Django derivan Prisma/Zod/tipos/defaults; vistas libres TSX con los componentes existentes, sin XML ni renderizado automático. Herencia de declaraciones y tipos inferidos; Model/defineModel son server-only, importar Fields browser-safe en cliente. Sólo core.user es nativo; Partner pertenece a Directorio como modelo de negocio separado. Campos persistentes: Text, Image (URL HTTPS), Integer (Int 32 bits), Decimal exacto (cadena canónica/NUMERIC), Boolean, Selection, Date/DateTime y Many2one String. One2many declarativo está disponible en módulos defineModule (contrato docs/lineas-one2many.md); Many2many declarativo está disponible en defineModule (docs/relaciones-many2many.md); no hay Fields.Float ni defaults de funciones serializables. Fields.Decimal exige precision/scale, acepta valores y límites como cadenas y no redondea; no convertirlos a number. Contrato en docs/campos-decimales.md. Uom/fracción mínima y aritmética AVCO implementadas; alcance operativo y valoración posterior en docs/ideas/costeo-inventario.md.
- Flujo base del framework ya operativo: `create:app -- Nombre [--dry-run]` crea archivos TS/TSX editables, manifest y registro estático admin; `orm:generate -- id [--write|--check]` genera artefactos en src/generated/orm/apps/id. `orm:install -- id [--update] [--write]` incorpora modelos/inversas al esquema con propiedad/hashes en prisma/.orm-installations.json; sólo revisa sin --write. --update permite adiciones que conservan definiciones existentes, campos opcionales o con default SQL literal y valores de enum, además de ampliar VARCHAR(n) conservando todos los demás atributos; rechazar reducciones, renombrados, retiradas y otros cambios de tipo. Preservar inversas de dependientes y campos manuales. Versionar registro y esquemas juntos; no borrar hashes para forzar cambios. El instalador no ejecuta SQL ni genera Prisma Client: revisar migración, db:migrate y db:generate son pasos explícitos. `orm:bind -- id [--write]` compila y genera adaptadores con delegates Prisma explícitos en src/generated/orm/bindings/id, separados de los contratos cliente. Los ejemplos no se instalan; --example conserva el ejemplo declarativo original de Flota.
- Los cascarones nuevos contienen ListView con acción propia load(state), FormView/loader/guard/revertir/nuevo y acciones con requireAdmin. El servicio compartido revalida active/isAdmin/sessionVersion dentro de la transacción; validación estricta, ID/revisión emparejados, avance de updatedAt y Serializable para guardar. Errores de unicidad/FK/concurrencia se traducen a validación y no limpian el borrador. Antes de enlazar, el repositorio placeholder rechaza explícitamente; nunca simular guardados. La lista fija campos y repositorio del lado servidor y sólo recibe estado, sin ampliar la whitelist legacy. El adaptador inicial exige publicar todos los campos; para privacidad/contratos parciales usar servicio propio, nunca exponerlos por evitar un rechazo. Cambiar manifest.access no modifica la política admin del servicio.
- Hooks de clase opcionales beforeSave(values, context) y afterSave(record, context), con actor/tx/operation/id. El primero devuelve datos que se revalidan con Zod; ambos corren en la transacción y sus errores revierten la escritura. ModelValidationError expresa rechazos de negocio. No hacer efectos externos desde estos hooks; no son afterCommit ni se publican como métodos remotos. Las vistas escuchan eventos mediante callbacks/RHF/useWatch. No hay permisos granulares, catálogo frontend, relaciones declarativas m2m/o2m, ni migraciones destructivas automáticas en este alcance.
- Protecciones: hashes de artefactos gestionados, rechazo de personalizaciones/symlinks, locks, staging y restauración ante fallos ordinarios; no prometer atomicidad ante interrupciones. Perfiles orm.config.ts son código local de confianza y nunca se exponen en Server Actions. Propietarios instalados salen del registro; los modelos previos mantienen externalOwners explícito. Guía vigente [docs/flujo-framework.md](docs/flujo-framework.md), más crear-aplicaciones/modelos-typescript/generador-modelos/instalar-modelos. Pruebas test:orm, test:orm:install, test:scaffold y test:framework:integration. La última crea un proyecto `.framework-test-*` y un esquema PostgreSQL exclusivo framework_test_<hex>, migra y comprueba persistencia/evolución/permisos/concurrencia/relaciones/filtros/hooks con cuentas desechables; nunca usa admin real ni modifica datos del ERP. --serve mantiene puerto 3031 y se detiene con Ctrl+C de terminal o archivo .stop en su directorio; una terminación forzada puede requerir limpiar sólo esos recursos propios.

- Citas odontológicas y Flota (scaffold anterior) se retiraron el 2026-11-13 por decisión del usuario: código, esquema, propiedad, catálogo, tablas vacías e historial de Flota, mediante la migración revisada `20261113190000_remove_citas_flota`. No recrearlas por anticipación; su código queda en Git. Los proveedores legacy de ListView son `partner` y `user`.

- Las pestañas de formularios están implementadas como `Notebook` y `NotebookPage` en `ui/form`; ejemplo en `/sample#notebook`. Mantener sus páginas montadas y la integración de errores con FormLayout. Los Fields nuevos deben incluir `data-form-field={name}` en su wrapper para identificar y revelar errores dentro de notebooks.

- El desarrollo modular comenzó por fases: cada aplicación usa `manifest.ts` con `defineApplication` y se importa en `src/lib/applications/registry.ts`. Contactos es el piloto; Usuarios depende de Contactos. `ApplicationLayout` comparte el acceso declarado con la grilla, pero cada Server Action debe autorizar sus operaciones. Guía paso a paso en [docs/desarrollo-aplicaciones.md](docs/desarrollo-aplicaciones.md); alcance futuro del scaffold y catálogo en [docs/ideas/aplicaciones-modulares.md](docs/ideas/aplicaciones-modulares.md). El manifest todavía no genera código ni modifica tablas.

## Vistas de colecciones

- Compute en colecciones: defineModel publica computedFields/computedRules y ejecución server-only del mismo @depends; service.list calcula sólo la página autorizada dentro de RepeatableRead/READ ONLY, sobre DTOs ya leídos, y proyecta sólo list.fields. Dependencias locales no sensibles y publicadas obligatorias; un método multioutput se ejecuta una vez por registro y valida el resultado completo, sin onchange/hooks/guardado. CollectionFields y metadatos modulares incluyen compute readOnly (list:false excluye); no búsqueda/filtros/orden/grupos virtuales. Errores fallan la página, sin datos parciales ni SQL extra del framework por fila; consultas del propio método no se vectorizan. Demo /sample#computed-collections, test:orm/test:modules e integración temporal. No adelantar columnas de Flota personalizadas. Contrato docs/campos-calculados.md.

- Filtros Many2one con proveedor: ModelCollection conecta config.lookups a filterLookups; ColumnFilter busca/selecciona mediante lookup autorizado y aplica eq/neq por ID o vacío/tiene valor. No ofrecer Contiene sobre IDs cuando hay lookup ni buscar etiquetas paginadas sólo en cliente. Las vistas base/source custom pueden suministrar filterLookups explícitos; sin lookup conservan compatibilidad. Etiquetas activas se resuelven por ID, URL guarda sólo ID; búsqueda general/orden y autorización del servidor siguen vigentes. Contrato docs/vistas-colecciones.md; demo ficticia /sample#relation-filter y test:relation-filter.

- Ciclo de consulta compartido en ui/collection/useCollectionLoad para Lista/Card, ramas agrupadas y columnas Kanban: invalidar respuestas obsoletas al cambiar consulta/proveedor o desmontar; cancelación lógica, sin prometer interrupción de Server Actions/SQL. Excepciones de conexión genéricas, conservar mensajes del servidor y reintento local manual; no reintentar mutaciones. Kanban conserva páginas de la misma consulta/proveedor durante carga/reintento, deduplica IDs y reinicia a página uno al cambiar fuente. Columnas independientes; conservar recarga confirmada tras movimiento. Contrato docs/colecciones-modelos.md y demo /sample#collection-core; test:collection-load.

- Kanban declarativo admite kanban:{field,transitions:[{from,to,action}]} con métodos @action publicados. Validar Selection obligatorio/público/publicado <=12 estados, pares únicos/distintos y acciones existentes. config.kanban sigue siendo string; kanbanTransitions cliente publica sólo from/to. modelMove resuelve el método del manifest en una sola transacción Serializable, comparte ejecución con botones, revalida permisos/reglas/grupos/revisión/origen y comprueba destino final tras hooks; fallo revierte registro e historial. No hay fallback para pares ausentes; [] impide cambios. Sin transitions se conserva movimiento directo anterior. UI usa transitions para selector/arrastre/teclado; el servidor autoriza independientemente. No crea permisos por campo. Contrato docs/modulos-declarativos.md y demo /sample#kanban-view.

- Selection admite colors por valor (primary/secondary/accent/info/success/warning/error/neutral) independiente del widget: con badge colorea el badge (fallback neutral); sin widget colorea la fuente (sin asignación conserva color heredado). Compartido por ListView/CardView/KanbanView. modelColumns/ModelCollection toman etiquetas del modelo; rechazar otros tipos/sensitive, colores inválidos y claves no declaradas o combinación con otros widgets. Mantener valores y capacidades de consulta/permisos; no ampliar whitelist legacy. Demo /sample#badge-collections y contrato docs/vistas-colecciones.md. Flota lo usa en estado.

- Related Image/Text se publican con CollectionFields (persistentes + related con readOnly), separados de Fields editables. ListView.Field/modelColumns consumen ese contrato y list.fields del servicio autoriza las salidas; relatedMany generado resuelve IDs únicos por página/rama y raíz en lotes de hasta 100 dentro de la transacción de lista. No admitir sort/filtros/grupos de valores virtuales; compute se proyecta por página según docs/campos-calculados.md. Many2one directo se agrupa por ID si vista y list.groupable lo habilitan; conservar lookup de etiquetas e identidades separadas. Scaffold genera estos enlaces y habilita Many2one agrupable. Vehicle muestra avatar related y agrupa por Modelo. Guía docs/campos-relacionados.md; demo /sample#image-collections.

- Las columnas `widget: "many2one"` usan `resolveListLabels` en sus acciones con proveedores autorizados fijos del servidor; el scaffold reutiliza `--lookup` del formulario en lista/kanban. Conservar el ID y publicar sólo etiquetas auxiliares, sin objetos del lookup. `groupedPage` incluye groupField para resolver etiquetas del nivel actual; ListGroup conserva value como clave y label como presentación, sin fusionar identidades por nombre. Selection usa options en celdas y grupos. Contrato en [Colecciones](docs/vistas-colecciones.md); esto no habilita rutas de agrupación ni orden/búsqueda por etiquetas.

- El header de ListView es una barra compacta de breadcrumbs y controles, sin bloque visible de icono/título/contador/descripción. Mantener title para accesibilidad y el total en el footer; adaptar controles en móvil y conservar skeleton coherente. description/icon se aceptan por compatibilidad, sin renderizar ese resumen.

- Las filas de registros de ListView usan padding vertical compacto py-2, también en hojas agrupadas; conservar tamaño de avatares/casillas y texto multilínea. Los encabezados mantienen su separación.

- ListView admite agrupación opcional por hasta tres escalares con `groupable: true` y proveedor propio `load`. `createModelService` valida campos y rutas, combina dominio/filtros/búsqueda con AND y consulta grupos/conteos en SQL dentro de RepeatableRead tras revalidar la sesión. Cada rama pagina y selecciona registros independientemente; no hay selección de grupos completos. Adaptadores anteriores necesitan `orm:bind`, sin migración. El scaffold nuevo habilita active; no modificar Flota por adelantado. Ejemplo ficticio de servidor en `/sample#list-grouping`. Relaciones por rutas y fechas/periodos quedan fuera del contrato inicial; proveedores legacy sin load rechazan agrupación. Contrato y límites en [docs/agrupacion-listas.md](docs/agrupacion-listas.md).

- ListView incorpora selección por página con casilla maestra indeterminada; cambios de consulta/respuesta/loader limpian la selección. `create={false}` oculta Crear y `delete={false}` oculta Eliminar sin ocultar casillas. Eliminar va dentro del dropdown «Acciones» con engrane, visible sólo con selección; se cierra con Escape, foco/clic fuera o al ejecutar la acción. Para fuentes propias, conectar `onDelete` con una Server Action: selección de 1–50 `{id,revision}` únicos y `ListDeleteResult`. No simular borrados. El servicio `remove` revalida admin/sesión y todas las revisiones en Serializable; errores de FK/concurrencia revierten todo el lote. Cancelar conserva selección; tras intento real se recarga, incluso si el commit de red es desconocido. Registro legacy de borrado usa delegates explícitos, guarda Partner al borrar User, impide autoeliminarse y conserva autorización clínica. Scaffold enlaza onDelete; adaptadores anteriores necesitan orm:bind para añadir remove, sin migración. Demo local /sample#list-selection; catálogos con datos reales usan delete=false. Contrato en ui/list/ListView.md; pruebas test:list-selection y test:framework:integration.
- Las acciones de lista con dominio se declaran en servidor con `recordService.defineListAction({ domain })`; el dominio es estático o callback `({ actor, tx })`, se valida por metadatos y se combina con filtros/búsqueda mediante AND antes de contar/paginar en RepeatableRead, tras revalidar la sesión. No recibir dominios/actores/where desde el cliente. No equivalen a reglas de acceso: read/save/move conservan la política admin actual. El scaffold nuevo genera models/record.lists.ts, acciones y rutas de Registros/Mis registros/Activos con una misma ListView; no actualizar Flota por adelantado ni regenerar sus archivos personalizados. Contrato, operadores, constantes vacías y límites en docs/dominios-listas.md. Las condiciones falsas se compilan como `id in []`: Prisma puede omitir OR vacío bajo AND. `useListView` comprueba identidad del loader para no mostrar resultados de otra acción.
- CardView en ui/card y KanbanView en ui/kanban comparten controles de ui/collection y estado URL con ListView. Filtros por tipo, búsqueda explícita con Enter/Buscar, chips, orden y paramPrefix. Mantener autocomplete off. Ejemplos locales en /sample#card-view y /sample#kanban-view, datos ficticios en memoria que no persisten; no confundirlos con el proveedor de servidor real. Guía docs/vistas-colecciones.md.
- CardView/KanbanView usan header compacto de breadcrumbs/controles/acciones, sin bloque visible de icono/título/descripción/contador; conservar title accesible y conteos en footer/columnas. CardView usa padding exterior 8/12px y gap 8px, tarjeta predeterminada con padding 12px y sin detalles vacíos ni fila «Abrir registro»: desde 2026-11-25 toda la tarjeta de CardView es un enlace real estirado (título en la tarjeta por defecto; enlace invisible bajo el contenido de renderCard, cuyos controles siguen activos). Kanban conserva la fila «Abrir registro» en renderCard. Conservar adaptación móvil, scroll, filtros y skeleton coherente; contrato en docs/vistas-colecciones.md.
- CardView consume load(ListState)->ListResult y pagina en servidor. KanbanView consume load({group,state})->ListResult por columna, carga incremental y cuenta independiente; refresca desde página uno tras mover/filtrar. groups son estados declarados, groupField coincide con el proveedor; onMove ausente implica consulta. Cada tarjeta movible requiere revision ISO. @dnd-kit/core permite asa de arrastre con puntero/tacto/teclado; selector nativo como alternativa accesible. No añadir orden manual dentro de columna sin un contrato de persistencia de posición.
- createModelService acepta kanban:{field} para Selection obligatorio (máximo 12 opciones) y expone kanban/move. Reutiliza la validación y hooks del guardado en la misma transacción; verifica permisos y revisión/origen/estados, no aceptar campos arbitrarios ni updates directos que omitan negocio. El scaffold nuevo genera acciones loadKanban/moveRecord con requireAdmin; no se habilita un tablero hasta configurar el campo. La UI espera confirmación, bloquea movimientos repetidos y recarga tras éxito/error, incluidos errores de red con commit desconocido. No presentar un movimiento optimista como guardado.

## Tutoría de desarrollo

- Importación inicial de estados INEGI terminada (2026-11-19) por petición del usuario de completar el código: `ubicaciones:import -- LOGIN` sólo plan, `--aplicar` exige TTY y confirmación aplicar. Admin activo/versión/País MX/plan revalidados; lote Serializable por servicios transaction.persist/snapshot, preserva hooks, auditoría y propietario; sin reintentos, borrado ni reset de activo. No ejecutar carga real por el agente como efecto de revisar contexto. Prueba test:ubicaciones:import con esquema exclusivo eliminado y cuentas/datos ficticios; uso y evidencia en docs/importar-estados.md. Usuario ya ejecutó y confirmó la carga real; pausa solicitada. Siguiente: confirmar revisión sin --aplicar (32 sinCambios, 0 altas/cambios/conflictos si nada cambió), después importadores de municipios/localidades, todavía pendientes. No repetir aplicación al ponerse en contexto.

- Tickets **se pausó y retiró el 2026-11-18** por decisión del usuario («Eliminar datos», migración `20261118165807_uninstall_tickets`, commit `71d3358`; avance en Git en `68a31d5`). Antecedente histórico, sustituido el 2026-11-23 por User autónomo: Partner/User como módulo declarativo nativo `core` (sin icono en el cajón) y app «Ajustes» con Usuarios como menú; enfoque A (adaptador nativo, sin DDL) aprobado; fase 1 implementada en `codex/core`: `src/lib/core` con `core.partner`, `installed.ts` como lista única, `native`/dependencia implícita, grupo implícito `core.internal` (lectura de contactos) y destino `Partner` nativo en el generador. Fase 2: `core.user` con `inherits` (contacto delegado), `Fields.Text({ writeOnly: true })` (nunca leído; el repositorio exige transformación), hook `beforeRemove` y opciones nativas `writeOnly`/`readOnly`/`beforeUpdate`; `Partner`/`User` son destinos Many2one nativos. Fases siguientes con aprobación entre cada una: [docs/ideas/core-ajustes.md](docs/ideas/core-ajustes.md). Prueba: test:core:integration. No reinstalar Tickets ni restaurar sus datos sin petición expresa. Estado en [docs/estado-proyecto.md](docs/estado-proyecto.md).
- Tickets permanece pausado y retirado; no restaurarlo sin petición expresa. Guía de dirección: catálogos y relaciones/domains encadenados completos, Contactos usa inserciones form/list, lectura de catálogos para core.internal y Configuración con enlaces a Ubicaciones ya probados por el usuario. Estados INEGI importados según confirmación del usuario; falta comprobar repetición sin flag. Guía pausada por petición del usuario; después siguen importadores de Municipios/Localidades. Punto vigente en docs/estado-proyecto.md y docs/catalogos-direccion.md. El usuario ejecuta sus ejercicios salvo delegación expresa; no adelantar el siguiente importador.

- Flota (módulo declarativo de la tutoría) **se retiró el 2026-11-17** por decisión del usuario: desinstalación con «Eliminar datos» (migración `20261117190856_uninstall_flota`, commit `e11bfd8`, en `main` y `codex/flota`). `src/modules` quedó sin módulos y el ID `flota` está libre. El código completo sigue en Git en `882a2c8`; respaldo de la base previa en `.module-operations/backup-66282816…/database.dump` (sólo en la máquina Windows, ignorado por Git). Las menciones a Flota en este archivo y en la documentación son históricas o de diseño. No reinstalarla ni restaurar sus datos sin petición expresa. En otra máquina, `migrate deploy` de esa migración borra sus datos de Flota.
- Reinicio autorizado el 2026-11-12: la aplicación Flota anterior fue retirada, incluidos fuentes, artefactos de aplicación, catálogo, propiedad/inversas y tablas/datos locales. Las migraciones aplicadas se conservan; una migración nueva registra la retirada. Después, durante la nueva tutoría, el usuario recreó Fabricante, Modelo y Vehicle con sus vistas; «Mis vehículos» no existe. Contrastar siempre con el código actual en lugar de asumir lo que existe.
- Tutoría de Flota: el usuario conoce TS/React y ejecuta los ejercicios. El recorrido usa módulos declarativos: create:module → create:model → personalizar clase → instalar/actualizar desde Módulos u orm:sync; vistas por defecto y eject:view cuando se personalizan. La Flota anterior se retiró; al iniciar en codex/flota se verificó el ID flota disponible y se adoptó para la tutoría. No recrear modelos por anticipación. Explicar y verificar un paso cada vez. Objetivo: Configuración → Fabricantes/Modelos y Vehículos, con relaciones vehículo → modelo → fabricante; conservar decisiones y personalizaciones. Estado y siguiente paso en [estado del proyecto](docs/estado-proyecto.md); recorrido en [Tutorial de Flota](docs/tutorial-flota.md).
- Las pruebas del framework deben ser independientes de las aplicaciones de tutoría. Las relaciones/related usan `scripts/fixtures/related-collection.fixture`, instalado sólo en el proyecto/esquema temporal. El ejemplo histórico `src/lib/orm/examples/fleet-vehicle.ts` y `src/generated/orm/flota` son material del generador, no una aplicación instalada.

## Auditoría implícita del ORM

- Historial Many2one (2026-11-18): almacena IDs y en módulos declarativos resuelve displayName actual al leer, por destino/lotes <=100 dentro de la misma transacción y con permisos/reglas del destino. Eventos antiguos también se resuelven sin reescritura; renombrados usan nombre actual. Destino eliminado/restringido/no registrado: «Registro no disponible», sin ID ni etiquetas históricas. Nulos: «Sin valor». Fallos de sesión/consulta no se ocultan. Servicios manuales requieren activityLabels autorizado explícito; sin consultas React ni caché global. Contrato en docs/actividad-registros.md.

- En actividad, crear muestra sólo «Registro creado», con autor y fecha, sin snapshot inicial de campos. Las diferencias anterior/nuevo se presentan sólo en ediciones guardadas. No usar sondeo periódico: consultar al abrir, tras guardar/publicar una nota o por actualización/paginación manual. Los cambios locales sin guardar no se añaden al historial. Contrato en `docs/actividad-registros.md`.

- Los servicios `createModelService` capturan creación y exponen historial/notas por defecto mediante la tabla común RecordActivity, con modelo fijado en servidor y acceso admin revalidado en transacción. El seguimiento de valores es explícito por Field con `tracking: true`; `sensitive: true` es incompatible y los campos sin tracking no se capturan. Se compara el resultado persistido después de hooks y se escribe en la misma transacción; kanban reutiliza ese flujo. Las notas son texto plano, tienen reintentos idempotentes y no avanzan la revisión del registro. FormView recibe `activity={{recordId,load,addNote}}`; el borrador de nota tiene guard propio fuera de RHF. Scaffold nuevo lo conecta. Modelos manuales y escrituras Prisma directas no se auditan automáticamente. Contratos, privacidad, migración y límites en [docs/actividad-registros.md](docs/actividad-registros.md). No confundir este historial con el opt-in de presentación `audit: true` de creador/fechas.


- Los modelos declarativos generan `createBy String? @map("create_by")`, relación `createByUser` con User, índice e inversa gestionada `<modelo>CreatedRecords`. User es infraestructura (`@core`), sin dependencia de negocio obligatoria a Usuarios. `createBy` y `createByUser` están reservados; no incluirlos como editables en clientFields, defaults ni values del formulario; la publicación de lectura se habilita con audit: true. El servicio pasa el usuario autenticado/revalidado a `repository.create(tx, values, actorId)`; el adaptador escribe ese ID sólo al crear. Ediciones y kanban conservan el creador. Las escrituras directas/custom deben gestionar su auditoría; no hay trigger de inmutabilidad.
- Los registros anteriores conservan autor null, incluso tras editarlos. FK con borrado Restrict de User; desactivar la cuenta conserva el historial. Los modelos manuales anteriores no reciben auditoría automáticamente. Guía [docs/auditoria-modelos.md](docs/auditoria-modelos.md).

- Presentación de auditoría implementada: `createModelService(..., { audit: true })` devuelve `audit?: RecordAudit` separado de `values` en read/save; sin opt-in no lo publica. Repositorios generados implementan `audit(tx,id)` y list con select de usuario/contacto limitado, sin credenciales/permisos. `recordAuditColumns` habilita columnas de fechas y login/avatar; rutas permitidas createdAt/updatedAt/createBy/createByUser.login/createByUser.partner.name, filtros/orden y búsqueda textual de las dos últimas. No ampliar a campos arbitrarios de User. El proveedor custom debe implementar su auditoría autorizada.
- Colecciones declarativas (2026-11-18): `{ model, audit: true }` en el manifest publica `createBy` «Creado por» (Many2one de lectura: etiqueta = nombre del contacto, filtro por creador y agrupación; sin orden/búsqueda), `createdAt` y `updatedAt` (orden/filtro); 9+3 de 12 sin list.fields; `createByUser.partner.name` opcional para avatar/orden por nombre. Etiquetas y selector vía `creatorLookup`/`modelCreators`: sólo creadores de registros legibles, ID y nombre. Descriptores fijos en `auditCollectionColumns`; vistas sólo cambian label/ancho/orden. Sin la opción no se publica. Contrato en docs/auditoria-modelos.md.
- `FieldMany2One mode="display" value={{id,label,avatarUrl}} | null` muestra relaciones ya resueltas sin RHF, inputs, búsqueda ni modal; funciona fuera del provider. El readOnly anterior sigue siendo un campo RHF. FormViewLoader entrega `(values,audit)` y FormView `onSaved(values,audit)`, sin mezclar auditoría en reset/defaults/Zod ni afectar isDirty. Ejemplo local `/sample#record-audit`, autor nulo y payload Zod comprobados en navegador. Guía docs/auditoria-modelos.md.

## Contratos de vistas (2026-11-11)

- create:views resuelve lookups canónicos autorizados por convención; --lookup conserva overrides. La configuración recordUI agrupa Fields publicados, loaders y uploaders browser-safe. FormView/FormLayout model={recordUI} permite heredar metadatos en los Fields existentes; props explícitas prevalecen. No pasar clases Model server-only al cliente. Ejemplo RHF/Zod /sample#model-fields.
- Servicios nuevos usan política list (fields/searchFields/sortable/filterable/groupable), sin importar vistas. Las columnas JSX ListView.Field sólo configuran UI y se resuelven a columnas planas antes del límite cliente. columns sigue disponible, modelColumns infiere nombres para configuraciones compartidas. relations centraliza etiquetas para lista/domain/grupos/kanban por lotes sin caché global; los lookups autorizados tienen transacciones separadas del snapshot base.
- withDisplayName infiere registros/proyección/nulabilidad desde dependencias tipadas, hasta tres relaciones declaradas; mantiene las comprobaciones de privacidad del generador y los métodos de clase anteriores. update:views propone diffs por defecto y sólo escribe con --write, mediante edición acotada: estructuras ambiguas/personalizadas se rechazan. Guía vigente docs/contratos-vistas.md.

## Actualización revisada de restricciones

- Retirada escalar revisada (2026-11-29): `orm:install -- id --update
  --remove-field Modelo.campo [--write]` prepara sólo un escalar sin índices ni
  relaciones y su enum sin uso; rechaza campos de infraestructura y cualquier
  otro cambio simultáneo. Actualiza propiedad/hashes mediante el instalador,
  sin SQL; no combinar con force ni extender el bypass a orm:sync. La migración
  nueva, sus datos afectados y su aplicación siguen por revisión manual con
  aprobación. Caso inicial Warehouse.type; contrato en docs/instalar-modelos.md.

- orm:sync -- id --force admite añadir unique y cambiar longitud/nulabilidad de String existentes, conservando identidad/tipo base/default/mapeos y el resto del contrato. El modo normal sigue siendo aditivo. --plan --force no consulta ni escribe BD. No habilita --yes/reset/push ni eliminación/renombrado/cambios arbitrarios de tipo. Desde 2026-11-27 admite retirar unique simple (sólo DROP INDEX de `<tabla>_<columna>_key` derivado de las declaraciones) para pasar a uniqueTogether, con chequeo de combinaciones duplicadas. La preparación/instalación de fuentes con force admite retirar un uniqueTogether redundante cubierto por un unique simple conservado (sólo índice de nombre estándar del esquema instalado); su SQL requiere revisión y aplicación manual. Otros retiros compuestos siguen fuera.
- Force exige coincidencia de BD con esquema instalado, historial íntegro y comprobaciones de longitudes/duplicados/nulos. Prepara SQL desde el diff Prisma validado, mantiene aprobación interactiva y escribe migración versionada con BEGIN/COMMIT, locks y guardas de datos. No autoarreglar/truncar valores ni auto-resolver migraciones fallidas. Conservar hashes/registro mediante instalador, nunca editarlos como bypass. Detalles y límites en docs/sincronizar-aplicaciones.md. Las pruebas force usan únicamente proyecto/esquema temporales; no aplicar los cambios de Vehicle a la base real como parte de una prueba.

## Onchange y decoradores: dirección acordada

- Construir primero un registro/motor explícito de onchange y evaluar función/rendimiento; sólo después considerar @onchange como sintaxis del mismo mecanismo. Primer alcance ya implementado; contrato vigente docs/reacciones-modelos.md. Los eventos viajan desde RHF mediante una acción fija autorizada; nunca invocar métodos arbitrarios enviados por el cliente. Borradores parciales y patches requieren schemas/whitelists propios, respuestas vigentes y prevención de bucles. beforeSave/save conservan las reglas definitivas.
- Análisis de candidatos y criterios en docs/ideas/decoradores-modelos.md: priorizar onchange, restricciones de negocio y presentación; cálculos y comandos después de definir contratos. Mantener Fields, permisos/transacciones y hooks simples sin decoradores redundantes. Compatibilidad usa experimentalDecorators:true por el transform legacy de Next; TS/tsx/generadores/build verificados; no afirmar mejoras de rendimiento sin medir ni exponer clases server-only al navegador.

## Motor de reacciones vigente

- @onchange({fields,reads?,writes?,preview?}), @depends({fields,reads?,preview}), @constraint(...fields) y @displayName(...paths) registran métodos originales sin exposición remota arbitraria. Registro explícito también soportado. Model.preview contiene Fields virtuales de lectura, separados de metadata persistente/Zod/RHF/Prisma. No hay cálculos persistidos. Contrato docs/reacciones-modelos.md.
- @action({label,groups?}) publica métodos de negocio. FormButton envía sólo el nombre a la Server Action fija modelAction, y el servidor lo valida contra la lista publicada; nunca referencias ni campos libres. service.action: Serializable; write, regla de registro y grupos; revisión; patch de campos declarados por el mismo persist del guardado; historial «Acción: label». FormView guarda primero si el registro es nuevo o modificado y bloquea con ref; un fallo posterior conserva lo guardado. FormLayout previene el submit nativo de forma síncrona. Contrato docs/ideas/acciones-formulario.md; demo /sample#form-actions. No añadir acciones a Flota ni crear Ventas por anticipación.
- createModelService.react valida actor/revisión, entrada parcial/salidas y usa RepeatableRead con SET TRANSACTION READ ONLY. Métodos sólo consultan y devuelven datos; no hacer efectos externos ni usar otro Client desde ellos. Constraints corren después de beforeSave revalidado, antes de escribir; guardado y kanban conservan sus garantías. Decoradores legacy son compatibilidad consciente con el Next instalado; sin reflect-metadata, no declarar soporte estándar hasta volver a verificarlo.
- FormLayout/FormView enlazan recordUI.reactions con reglas cliente generadas y acción propia. Debounce/versiones/dependencias/epoch de reset; ignorar stale y no sobrescribir destinos editados; no encadenar patches. Preview no ensucia el formulario. Conservar errores por grupo de reacción y esperar reacciones vigentes antes de enviar. La presentación de preview/estado queda a cargo de cada vista mediante FormModelContext; los componentes dedicados se retiraron a petición del usuario. Sample público ficticio sin BD en /sample#model-reactions; datos reales usan servicio autorizado.

- One2many declarativo: `Fields.One2many(target, {inverse,minRows?,maxRows?})` y `FieldOne2many.Column` reutilizan Fields inline. Mismo módulo, hasta 3 niveles (ver One2many anidados), inversa Many2one required/no única/Restrict, sin sensitive, un propietario por hijo; máximo 4 relaciones/100 filas cada una. La colección completa autorizada es obligatoria, nunca una página; si alguna regla oculta filas se rechaza el documento. Guardado Serializable con servicios/hook/constraints/auditoría hijos y constraint agregada padre tras releer valores canónicos. Borrado sin cascada. Escrituras independientes del hijo autorizan/validan/avanzan revisión padre; no reparent. Context.previous congelado profundo; no efectos externos desde hooks. No compute/related/onchange automáticos dentro de filas ni orden manual persistido. UI manual columns/createRow conservada. Guía docs/lineas-one2many.md; demo RHF/Zod sin BD /sample#one2many-model; prueba aislada test:one2many:integration. Framework implementado; el usuario ya conectó mantenimientos a Vehicle y sus Column en Notebook de VehicleForm, y confirmó las validaciones y perfiles de acceso.

- Preferencia visual de líneas (2026-11-16): NotebookPage sin padding de contenido y sin borde exterior de FieldOne2many anidado (sólo contorno del Notebook); FieldOne2many sin encabezado/contador de líneas, con Agregar línea debajo de las filas. Conservar permisos, límites y bloqueo de guardado.

- Acceso heredado One2many (2026-11-16): el motor limita al hijo por el alcance de lectura vigente del padre vía filtro relacional server-only, combinado con AND fuera de los OR de grupo del hijo; no enumerar IDs ni copiar domains del padre. Listas/lookups/read y escrituras mantienen permisos y reglas adicionales del hijo; modificar líneas sigue exigiendo write del padre. Sin read del modelo padre, capabilities y servidor deniegan el hijo; superusuario conserva bypass. Flota ya integrada y usuario confirmó validaciones y los tres perfiles; ahora probar aislamiento entre vehículos de distintos propietarios.

- Accesos ampliado pendiente (2026-11-16): el usuario pidió revertir catálogo de modelos/Fields y ocultación de menús por grupo. Mantener grupos/miembros/CRUD/reglas básicos, Flota, ORM y acceso heredado de One2many. No reactivar estas ampliaciones por anticipación; revisar alcance/metodología antes de retomarlas. Fuentes anteriores en Git; propuesta docs/ideas/access-manager.md. Mantener migración aplicada 20261116221339_add_menu_visibility y usar la posterior 20261117013335_revert_menu_visibility para retirar su tabla con respaldo, sin modificar usuarios/asignaciones/permisos previos.
