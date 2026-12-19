# Historial del proyecto, parte 01

Archivo histórico extraído el 2026-12-17. No es el estado vigente.
Consultar primero [el resumen actual](../estado-proyecto.md) y [el índice](README.md).
Las decisiones posteriores pueden sustituir las anotaciones de este archivo.

---

# Estado del proyecto

Última actualización: 2026-12-17.

## Punto de retoma y pendientes (2026-12-17)

Guardado de continuidad solicitado por el usuario. Este resumen describe el estado
vigente; los apartados fechados posteriores a él detallan implementación y pruebas
históricas, no implican nuevas verificaciones de base/servidor en esta fecha.

**Completado y validado por el usuario:** inventario básico operativo/AVCO,
recepción obligatoria → revisión → Enviar a ubicación con reglas de almacenamiento,
jerarquía de ubicaciones, folios por sucursal/almacén/documento, mínimos/máximos con
sugerencias y solicitudes de traspaso desde destino con sus TRF vinculados. El
usuario cerró las pruebas de recepción, reabastecimiento y solicitudes; esa
aceptación no sustituye la matriz automatizada de permisos/concurrencia/incidencias.

**Activación comprobada anteriormente en desarrollo Mac:** migraciones de
reabastecimiento y solicitudes aplicadas con autorizaciones separadas. Última
comprobación del 2026-12-16: 142 migraciones aplicadas, diff Prisma vacío y dev
reiniciado/listo. No se consultó de nuevo la base ni el proceso al guardar esta
nota el 2026-12-17; verificarlos al retomar si hace falta. No asumir activación en
Windows, otra base o producción. Ver [solicitudes](../ideas/solicitudes-traspaso.md)
y [reabastecimiento](../ideas/reabastecimiento-inventario.md).

**Apariencia existente:** Litera, Spacelab, Versa, Darkly, Superhero, Flatly y Cyborg
en Ajustes → Apariencia. Darkly/Superhero exclusivamente oscuras; las otras con
ambos modos. Selección personal en navegador, modo de cuenta conservado y stepper
horizontal compartido. Las verificaciones estáticas y aceptaciones visuales tienen
su alcance individual documentado; no declarar una revisión visual exhaustiva de
todas las plantillas. [Guía](../apariencia-litera.md).

**Siguiente mejora propuesta, todavía sin implementar ni autorizar su inicio:**
conectar sugerencias de reabastecimiento con **Crear solicitud**. Preparar un
Borrador precargado con producto, almacén receptor y cantidad sugerida; el usuario
elige sucursal abastecedora, revisa y solicita explícitamente. Antes de desarrollar,
concretar cómo revalidar la sugerencia y evitar solicitudes repetidas cuando ya
existan pendientes abiertos. No reinterpretar la propuesta como generación o envío
automático ni modificar silenciosamente la fórmula vigente del reabastecimiento.

**Otros pendientes diferidos, sin prioridad nueva por este guardado:**

- Capacidad/desbordamiento y reparto de almacenamiento entre varias ubicaciones.
- Cargas masivas y layouts de importación/exportación de Inventario, al madurar
  Productos/Inventario; [alcance](../ideas/operaciones-inventario.md#pendiente-cargas-masivas-tras-madurar-productos-e-inventario-2026-12-07).
- Valoración avanzada, deterioro/VNR, recálculos/reversiones y contabilidad según
  [diseño de costeo](../ideas/costeo-inventario.md).
- Compras/O.C. como módulo separado y su integración con recepciones, ante encargo
  explícito; el documento actual de compra de Inventario no es una orden de compra.
- Retomar los ejercicios guiados del framework después de finalizar Inventario y
  Productos, conforme a AGENTS.md.
- Estrategia por entornos pendiente de acuerdo/implementación, con Mac desarrollo
  y producción Windows separada; [diseño](../ideas/entornos-bases.md).
- Recomendar Redis sólo ante una necesidad concreta medida; sin instalación o
  automatización pendiente. Para volumen de documentos, medir primero consultas y
  autorización por línea antes de añadir caché.

**Forma de trabajo al retomar:** el agente implementa y ejecuta los comandos
necesarios; el usuario prueba en navegador. SQL, commit/push y producción conservan
su autorización separada. Git mantiene cambios locales y archivos nuevos del
trabajo acumulado; este guardado actualiza documentación, sin commit ni push.
La continuidad hacia otra máquina requerirá compartirlos por Git cuando se autorice.

**Verificación de este guardado:** contraste con código del catálogo, Git y
continuidad existente; git diff --check. Sin nuevas pruebas funcionales, navegador,
SQL ni reinicios. El siguiente paso es acordar/iniciar la conexión descrita cuando
el usuario lo solicite; no hay una implementación en curso por este mensaje.


## Solicitudes de traspaso desde destino (2026-12-16, Mac; activadas)

Implementación terminada en fuentes tras aceptar la política. Operaciones →
Solicitudes de traspaso: receptor prepara/solicita, Admin abastecedor autoriza
parcialmente o rechaza con motivo, Auxiliar/Admin abastecedor asigna cantidades
a varios TRF Borrador vinculados. Se reutilizan programación, envío, backorders,
recepción y resoluciones; no hay otro ledger, reservas ni movimientos por solicitar,
autorizar o asignar. Completada es derivada; Admin participante puede cerrar sólo
lo autorizado sin asignar, con motivo. Receptor cancela antes de autorizar.

Hasta 50 productos únicos, pasos UdM, solicitado/autorizado confirmado inmutable,
asignado/enviado/recibido derivados y auditados, cancelación de TRF libera cantidad;
backorder conserva asignación total. Recuperar una pérdida puede reabrir atención
hasta recibir lo recuperado. Capturas a la izquierda, información a la derecha,
folio header sobre grupos y líneas compactas. TRF vinculado conserva cantidades y
destino desde Borrador; se corrige cancelándolo y volviendo a asignar. Consulta y
accesos relacionados conectan solicitud y TRF. Folio receptor/almacén/SOL-.

Aislamiento para las dos sucursales hermanas participantes, sin ampliar catálogos
ni stock/documentos locales. Fecha real de solicitud del servidor distingue
publicados de borradores/cancelados sin solicitar, que siguen privados del receptor.
Tercera sucursal, incluido superusuario, no ve documentos/líneas por ID, lista,
lookup, historial, contadores ni enlaces. Se corrigió `authorizeModel`: propietario
One2many con regla no evitable también restringe a superusuarios, conservando el
bypass ordinario cuando el padre no tiene restricciones. NoRead/NoWrite y revisiones
se revalidan; escrituras Serializable y bloqueo de solicitud evitan doble asignación.

Preparada **20261216120000_inventory_transfer_requests**: enum/tabla padre/líneas,
requestId opcional en TRF, referencias/índices/checks y triggers de ámbito y límite
de asignaciones, diferidos para permitir backorders atómicos. Esquema/contratos y
Prisma Client regenerados. Migración aplicada con autorización separada del usuario
en desarrollo Mac el 2026-12-16: era la única pendiente entre 142 migraciones.
La migración no crea solicitudes ni cambia stock/AVCO; los TRF previos reciben
requestId null. Diff posterior contra Prisma vacío y dev reiniciado/listo.
No asumir activación en otra base o máquina.
Política completa: [solicitudes](../ideas/solicitudes-traspaso.md).

Verificación: Accesos 28/28 y unitarias Inventario 24/24; TypeScript y ESLint
focalizado; git diff --check. Integración completa de Inventario pasó recepción,
jerarquía, acomodo, folios, reabastecimiento y solicitudes. Focal posterior
`npm run test:inventory:requests:integration` pasó también solicitud de 50 productos,
autorizada por Administrador ordinario y asignada a un TRF de 50 líneas en unos
7,9 s del ensayo (no medición de producción). Casos: roles/inmutabilidad, parciales,
backorder/recepción, liberar cancelación, cierre/rechazo motivados, concurrencia,
rollback, NoRead, pérdidas/recuperaciones con reapertura y aislamiento de tercero.
Ensayo de migración sobre predecesor poblado conservó stock, AVCO y TRF antiguos,
vínculos previos null, ninguna solicitud creada y diff Prisma vacío. Esquemas
aleatorios desechables eliminados. Aviso pg de consultas concurrentes del harness
ya conocido, sin fallos. Se ajustó fixture de reabastecimiento para reutilizar
Recepción/Cuarentena existentes cuando corre junto a los otros contratos.

Sin navegador/build del agente, commit/push ni producción. El usuario dio por
cerrada la prueba de solicitudes el 2026-12-16 al retomar después de su activación.
Aceptación del flujo probado por el usuario; no implica comprobación manual de
todas las combinaciones de permisos, concurrencia o incidencias. Activación SQL
autorizada y aplicada sólo en desarrollo Mac. Siguiente mejora propuesta: crear
un borrador de solicitud desde una sugerencia de reabastecimiento, precargando
producto/almacén/cantidad y eligiendo sucursal abastecedora; conserva revisión y
solicitud explícitas. Conexión todavía sin implementar ni iniciar por este cierre.
Simplificación: asignaciones y avance sobre TRF existentes, una única vía de físico
/AVCO; para mayor volumen medir consultas/autorización por línea antes de añadir
cachés o procesos adicionales.

## Reabastecimiento por mínimos/máximos (2026-12-14, Mac; activado)

Política aceptada e implementación terminada en fuentes: reglas por producto
físico/almacén, únicas incluso inactivas, mínimo no negativo y máximo mayor,
validados según paso UdM. Configuración → Reabastecimiento y Consultas → Sugerencias
de reabastecimiento. Admin configura y Auxiliar consulta; no permisos automáticos
para usuarios ni grupo Consulta. Sin reservas ni documentos automáticos.

Cálculo exacto: físico disponible interno + tránsito enviado recibible para el
almacén/sucursal. Excluye Recepción, cuarentena, demanda programada sin enviar y
salidas previstas. Al alcanzar o bajar del mínimo sugiere hasta máximo. En camino
usa remanente recibible, descontando parciales, rechazos y pérdidas. Formulario
consulta la regla guardada mediante acción readonly con botón de actualización;
no necesita permiso de escritura para Auxiliar. Consulta de lista usa el mismo
motor, respeta límite de doce campos publicados y mantiene cálculos fuera de SQL
persistido. Abastecimiento Compra/Traslado; almacén abastecedor configurable de la
sucursal activa, sin abrir catálogos remotos. La conexión automática con solicitudes sigue pendiente.

Reglas por sucursal con bypassAdmin=false; dependencias y agregados reautorizados,
NoRead bloquea cálculos, ocultación parcial de stock/tránsito rechaza el total.
Sin costos ni existencias del emisor. Política completa y limitaciones:
[reabastecimiento](../ideas/reabastecimiento-inventario.md).

Preparada **20261214120000_inventory_replenishment**, enum y tabla nuevos, unicidad,
FK Restrict, checks de límites/origen y trigger de sucursal. Esquema, contratos y
Prisma Client regenerados. Migración aplicada con autorización separada del usuario
en desarrollo Mac: era la única pendiente entre 141 migraciones. No creó reglas
ni cambió stock/valoración. Diff posterior de la base frente a Prisma vacío. Dev
reiniciado y listo; no asumir activación en otras bases o máquinas.

Verificación: dos pruebas de aritmética (umbrales inclusivos, precisión por encima
de Number seguro, fracciones y pasos inválidos); integración PostgreSQL en esquemas
aleatorios desechables: Administrador ordinario configura, Auxiliar consulta sin
escritura, Consulta denegada, NoRead de stock/tránsito, aislamiento con superusuario,
duplicados inactivos/concurrentes, exclusión de cuarentena/recepción, transferencias
sin enviar y remanentes parciales con incidencias. Migración ensayada sobre
predecesor poblado conservó saldos y AVCO, sin reglas aprovisionadas y diff Prisma
vacío. TypeScript, ESLint focalizado y git diff --check. Sin navegador del agente;
El usuario dio por cerrada la prueba de mínimos/máximos el 2026-12-16, tras las
instrucciones de configuración y consulta de sugerencias. Aceptación del flujo
probado; no implica revisión manual de todas las combinaciones de permisos o
concurrencia. Comando específico:
`npm run test:inventory:replenishment:integration`. No build general, commit/push
ni producción. Las solicitudes se definieron e implementaron después y ya están
activadas en desarrollo Mac según su apartado específico; su conexión con
reabastecimiento sigue pendiente.
Simplificación: cálculo compartido
entre lista y detalle, con sugerencias virtuales; no otro ledger ni caché nueva.

## Cyborg con ambos modos (2026-12-14, Mac)

Corrección solicitada por el usuario: habilitado modo claro con paleta cyborg-light,
conservando cyborg oscuro. Catálogo permite el toggle normal y User.darkMode;
retiradas las descripciones de modo exclusivamente oscuro. Sin cambios de datos.
Verificado CSS de ambas variantes, ESLint focalizado y git diff --check. Revisión
visual pendiente del usuario; sin navegador del agente. Simplificación: se reutiliza
la capacidad de modos del catálogo, sin lógica adicional en el proveedor.

## Cyborg añadida al catálogo (2026-12-14, Mac; restricción de modo corregida arriba)

Séptima plantilla en Ajustes → Apariencia: Cyborg, inspirada en Bootswatch 5.3.8,
negro profundo, grises y azul eléctrico; colores semánticos/texto ajustados para
contraste. Exclusivamente oscura (light=null, dark=cyborg), con toggle bloqueado
y preferencia User.darkMode preservada. Reutiliza catálogo, tarjetas y persistencia.
Sin SQL, dependencias, fuentes remotas ni Bootstrap; Litera sigue predeterminada.

Comprobación: compilación directa Tailwind/DaisyUI de once variantes, ESLint
focalizado y git diff --check. Revisión visual pendiente del usuario; sin navegador
del agente ni build general. Siguiente paso: aplicar Cyborg y revisar controles y
retorno a una plantilla con ambos modos. Simplificación: una entrada y tokens,
sin duplicar componentes o lógica de preferencias.

## Flatly añadida al catálogo (2026-12-14, Mac)

Sexta plantilla en Ajustes → Apariencia: Flatly clara inspirada en Bootswatch
5.3.8 (azul pizarra, turquesa, superficies planas), y flatly-dark como adaptación
oscura del ERP. Colores semánticos ajustados para contraste. Reutiliza catálogo,
previsualización, persistencia y controles existentes; Litera sigue predeterminada.
Sin Bootstrap, fuentes remotas, SQL ni dependencias nuevas.

Comprobación: compilación directa Tailwind/DaisyUI con diez variantes, ESLint
focalizado y git diff --check. Revisión visual pendiente del usuario, sin navegador
del agente ni build general. Usuario confirmó corregido el indicador de estados
del ajuste anterior. Siguiente paso: comparar Flatly en claro/oscuro en navegador.
Simplificación: añadir paletas y una entrada al catálogo sin duplicar componentes.

## Corrección de CSS Modules del indicador de estados (2026-12-13, Mac)

Captura del usuario mostró estados verticales sin formato. La regla genérica de
Tailwind en Turbopack transformaba también `.module.css` a CSS global: el módulo
compilado de FieldSelect exportaba un mapa vacío. `next.config.ts` excluye ahora
los CSS Modules de ese loader para conservar el procesamiento nativo de Next.
No cambia estados, permisos ni temas. Verificado con GET `/sample` (200), clases
locales exportadas y selectores correspondientes en CSS generado, ESLint focalizado
y git diff --check. Sin navegador del agente; aceptación visual pendiente del usuario.


Documento de continuidad entre agentes y máquinas. Leer primero [AGENTS.md](../../AGENTS.md)
y [README](../../README.md); contrastar este resumen con Git y el código relevante.
Actualizar el estado vigente, evitando acumular una transcripción de sesiones.

## Plantilla Superhero añadida al ERP (2026-12-13, Mac)

Quinta plantilla en Ajustes → Apariencia: Superhero, inspirada en Bootswatch
Superhero 5.3.8, con azul nocturno, acentos naranja y radios rectos en tokens de
botones/controles/badges/cards. Contraste adaptado al ERP y tipografía de sistema,
sin Bootstrap o descarga de Lato. Fuente:
[variables Superhero](https://github.com/thomaspark/bootswatch/blob/v5/dist/superhero/_variables.scss).

Sólo oscuro (light=null, dark=superhero), reutilizando las capacidades del catálogo:
preview siempre oscuro, modo efectivo oscuro y toggle bloqueado, sin sobrescribir
User.darkMode. Al salir recupera la preferencia para plantillas de ambos modos.
Selección personal por usuario en navegador, sin SQL ni modificar Litera por defecto.
Texto del catálogo generalizado para indicar modos por plantilla. Stepper y
componentes heredan paleta conservando densidad, permisos y funcionamiento.

Comprobaciones: TypeScript, ESLint focalizado, git diff --check y compilación directa
de CSS con ocho variantes (tres familias claro/oscuro y dos exclusivamente oscuras).
Sin navegador del agente, build/regresión general, dependencias nuevas, migraciones,
commit/push o producción. Siguiente paso: usuario compara/aplica Superhero y revisa
retorno a plantillas con ambos modos. Simplificación: quinta plantilla mediante
catálogo/tokens, sin duplicar proveedor, persistencia o controles.

## Darkly exclusivamente oscuro (2026-12-13, Mac)

Ajuste por observación del usuario: retirada la variante darkly-light para evitar
confusión. Catálogo declara light=null; resolución de tema y vistas previas usan
darkly independientemente de la preferencia de modo. UserTheme distingue modo
efectivo de User.darkMode guardado. Darkly fija oscuro, bloquea toggle en proveedor,
cabecera y Ajustes; etiquetas/iconos indican «Sólo modo oscuro». Salir a Litera,
Spacelab o Versa recupera la preferencia anterior sin escribir a la cuenta por
seleccionar plantilla. Persistencia de plantilla en navegador conserva contrato.

CSS oscuro conservado, eliminada paleta clara. Sin SQL ni cambios de negocio,
permisos, dependencias o controles de formulario. Verificación estática: TypeScript,
ESLint focalizado, compilación CSS de siete variantes y git diff --check. Sin
navegador/build/regresiones de negocio del agente. Usuario revisa aplicación desde
claro, toggle deshabilitado y retorno a una plantilla de ambos modos.
Simplificación: capacidades de modo en catálogo, sin inventar una variante clara
para un tema originalmente oscuro ni sobrescribir la preferencia del usuario.

## Plantilla Darkly añadida al ERP (2026-12-13, Mac; variante clara retirada después)

Darkly incorporada a Ajustes → Apariencia junto a Litera, Spacelab y Versa, en una
cuadrícula de dos columnas para comparar las cuatro. Paletas darkly-light/darkly:
carbón, azul y verde turquesa inspirados en Bootswatch Darkly 5.3.8, con contraste
adaptado a nuestros controles. Variante clara propia; no se presenta como réplica
de un tema oficial claro. Fuentes:
[variables](https://github.com/thomaspark/bootswatch/blob/v5/dist/darkly/_variables.scss)
y [estilos](https://github.com/thomaspark/bootswatch/blob/v5/dist/darkly/_bootswatch.scss).

Selección/restauración salen del catálogo existente, sin alterar preferencia de
modo: para ver Darkly según su referencia oscura se usa el botón claro/oscuro.
Litera sigue predeterminada. Persistencia personal en el navegador y User.darkMode
de cuenta mantienen sus contratos; portales, formularios y stepper heredan tema,
sin remontar Fields ni modificar densidad, permisos o datos de negocio.

Comprobaciones: TypeScript, ESLint focalizado, git diff --check y compilación directa
del CSS con las ocho variantes. Sin navegador del agente, builds/regresiones de
negocio, SQL, dependencias nuevas, Bootstrap/fuentes remotas, commit/push o producción.
Revisión visual pendiente del usuario en Ajustes → Apariencia, claro y oscuro.
Simplificación: cuarta plantilla declarada mediante catálogo/tokens, sin otro
selector o sistema de persistencia.

## Plantilla Versa añadida al ERP (2026-12-13, Mac)

Versa incorporada al catálogo de Ajustes → Apariencia junto a Litera y Spacelab.
Paletas versa/versa-dark: superficies neutras, primario negro en claro y blanco
en oscuro, radios moderados y sin degradados; conserva colores semánticos legibles,
densidad y controles compartidos. Fuente consultada:
[variables de Bootswatch Versa 5.3.8](https://github.com/thomaspark/bootswatch/blob/v5/dist/versa/_variables.scss).
Adaptación al ERP con variante oscura propia, sin Bootstrap ni fuentes remotas.

La pantalla genera automáticamente la tercera tarjeta y permite tres columnas en
pantallas amplias. Normalización de preferencias derivada del catálogo, aceptando
Versa al aplicar/restaurar y manteniendo fallback Litera para valores desconocidos.
Selección sigue personal en este navegador, por usuario; Litera predeterminada,
User.darkMode intacto, sin remontar formularios ni SQL. Stepper compartido toma
los colores de Versa al elegirla; conserva comportamiento y permisos.

Comprobaciones: TypeScript, ESLint focalizado, git diff --check y compilación directa
de CSS con las seis variantes. Sin navegador del agente, build/regresión general,
nuevas dependencias, migraciones, commit/push o producción. Revisión visual por el
usuario en Ajustes → Apariencia, claro/oscuro y navegación al ERP.
Simplificación: ampliar catálogo/tokens existentes, sin duplicar formularios ni
crear un selector o persistencia distintos para cada nueva plantilla.

## Stepper horizontal de estados inspirado en Versa (2026-12-13, Mac)

FieldSelect widget=statebar sustituye segmentos/flechas por círculos numerados,
conectores neutros y etiquetas debajo; sólo el actual se resalta. Inspiración:
[Bootswatch Versa](https://bootswatch.com/versa/), sin Bootstrap. Este cambio sólo
adaptó el componente; la plantilla se añadió después según el apartado superior.
Se aplica a todos los formularios que usan el widget,
con colores del tema activo Litera/Spacelab y sus modos claro/oscuro.

Números visuales por orden publicado, sin alterar valores string/number ni cero.
No se infiere completado por posición ni se marcan pasos previos con checks:
estados como Cancelado pueden ser ramas. Se conservan RHF, reset/dirty/errores,
readonly por defecto, restricciones de opciones y permisos/transiciones de servidor.
Selección manual opt-in con radios nativos, orientación horizontal y foco visible;
modo readonly conserva aria-current=step y foco de grupo. Label visual sigue oculto,
nombre accesible intacto. Etiquetas multilínea completas, scroll horizontal interno
y composición de FormHeader sin cambios.

CSS Module de FieldSelect; demo RHF/Zod /sample#field-select-statebar actualizada
(selección numérica con cero y opción deshabilitada); la demo FormView conserva
casos de consulta y acciones sobre estados. Comprobados TypeScript, ESLint focalizado,
compilación directa del CSS y git diff --check. Sin navegador del agente, build,
SQL, dependencias nuevas, commit/push o producción. Aceptación visual por el usuario.
Siguiente paso: recargar un documento y revisar estados en escritorio/móvil con
ambos temas. Simplificación: presentación compartida sin retoques por módulo ni
convertir una selección visual en un motor nuevo de transiciones.

## Spacelab y catálogo de apariencias en Ajustes (2026-12-13, Mac)

Implementadas tarjetas comparativas Litera/Spacelab en Ajustes → Apariencia
(/erp/ajustes/apariencia), con vista previa clara/oscura, botón Aplicar, indicador
activo y enlace al ERP. Mantiene acceso administrativo de Ajustes. Litera sigue
predeterminada; Spacelab adapta azul acero, grises, radios menores y degradados
discretos, con variante oscura propia. Sin Bootstrap/fuentes remotas/dependencias.

Selección personal por usuario en localStorage del navegador, sin SQL ni cambio
de plantilla global de instalación. No sincroniza entre equipos. Almacenamiento
rechazado conserva selección en memoria e informa. Catálogo cerrado, IDs inválidos
caen a Litera; useSyncExternalStore sincroniza pestañas y mantiene borradores sin
remontar formularios. UserTheme recibe userId y aplica familia + modo a html y
contenedor, alcanzando portales. User.darkMode y su guardado de cuenta no cambian.
El HTML inicial usa Litera y restaura la preferencia al hidratar; posible destello
inicial, sin prometer render SSR de una preferencia guardada sólo en navegador.

Paletas en globals.css, tokens de radios/degradados en litera.css, catálogo/store
en src/lib/appearance y pantalla en ajustes/apariencia. Guía actualizada en
[apariencias](../apariencia-litera.md). Sin migraciones, escrituras de datos de negocio,
commit/push/pull, producción, navegador del agente o builds/regresiones generales.
Verificación: TypeScript, ESLint focalizado, git diff --check y compilación directa
de CSS con los cuatro temas y componentes comunes. Aceptación visual pendiente
del usuario: comparar, aplicar, cambiar modo, navegar, recargar y verificar que
la plantilla elegida se conserva para su usuario en este navegador.
Simplificación: comparación inmediata con preferencias locales, sin catálogo en DB
ni nuevos permisos; sincronización de plantilla entre equipos requeriría otro alcance.

## Apariencia Litera aplicada al ERP (2026-12-13, Mac)

El usuario revisó la demostración y autorizó aplicar su apariencia al ERP,
conservando DaisyUI. Paletas propias claro/oscuro en globals.css con daisyui/theme;
IDs corporate/dark preservados para UserTheme y User.darkMode, sin cambiar selector,
servicios, sesión o datos. litera.css define botones redondeados, etiquetas, tablas,
badges/pestañas y controles; tipografía sans de sistema. Portales globales heredan
ahora las paletas del ERP (filtros, modales, alertas, toasts).

Fields compartidos con borde completo, radio discreto y foco visible, error rojo
y deshabilitados atenuados; FormGroup transparente sin sombra. Conserva estructura,
densidades, tamaños explícitos, 7rem de etiqueta inline y captura/información,
RHF/validación/guardado/permisos. One2many mantiene filas de 32px, padding vertical
de 2px por lado y borde de celda oculto en reposo con variantes de hover/foco/error.
No se imponen dimensiones globales ni se carga Bootstrap o fuentes remotas.
Guía y fuentes en [Apariencia Litera](../apariencia-litera.md).

Comprobado: TypeScript, ESLint de componentes modificados, git diff --check y
compilación directa de globals.css mediante el compilador instalado de Tailwind,
resolviendo ambos temas y componentes DaisyUI. Sin build, navegador o regresión
de negocio, conforme al acuerdo de frontend. Sin SQL, dependencias nuevas,
commit/push/pull o producción. Aceptación visual global pendiente del usuario;
la aceptación previa corresponde sólo a la demostración.
Siguiente paso: recargar y revisar listas/formularios, modos claro/oscuro, errores,
líneas, filtros y modales. Simplificación: tema global y componentes compartidos,
sin reglas visuales por módulo ni cambiar de biblioteca.

## Propuesta visual Litera: lista y formulario (2026-12-13, Mac)

Demostración aislada en /sample/litera, enlazada desde /sample. Inspirada en
Bootswatch Litera 5.3.8 (paleta azul, grises claros, botones redondeados y texto
editorial serif), adaptada a densidad ERP y contraste de controles. Variante oscura
propia, no presentada como tema oficial de Bootswatch. Referencias consultadas:
[variables](https://github.com/thomaspark/bootswatch/blob/v5/dist/litera/_variables.scss)
y [estilos](https://github.com/thomaspark/bootswatch/blob/v5/dist/litera/_bootswatch.scss).

Reutiliza ListView, FormView, Fields, Notebook y líneas One2many reales con datos
ficticios en memoria, RHF/Zod y autocomplete off. Lista de ocho traslados, búsqueda,
filtros, orden y paginación; abrir/Nuevo muestra formulario con captura izquierda,
información derecha, título superior y líneas compactas. Guardar valida localmente;
revertir/restablecer disponibles y confirmación antes de descartar al volver a lista.
Cambios de claro/oscuro conservan el borrador. Sin endpoints nuevos, base de datos,
Bootstrap, fuentes remotas ni cambios de estilos en componentes compartidos/ERP.
CSS Module y variables limitados al contenedor de la demostración; los portales
compartidos fuera del contenedor (filtros/alertas/toasts) conservan el tema global.

TypeScript, ESLint focalizado y git diff --check comprobados; sin build, navegador
o pruebas visuales del agente, conforme al acuerdo. El usuario revisó la propuesta
y autorizó su adopción global; implementación y límites en el apartado anterior.
Simplificación: probar una piel visual de los componentes existentes, preservando
sus APIs de interacción/validación y evitando una migración de biblioteca prematura.

## Folios por sucursal, almacén y documento (2026-12-13, Mac)

El usuario confirmó en el navegador «funciona» el 2026-12-13. Validación funcional
del nuevo formato, sin atribuirle una revisión exhaustiva de cada tipo documental
o de los casos de concurrencia cubiertos por las pruebas automáticas.

Aplicada la nomenclatura a nuevas altas de Inventario: sucursal/almacén/tipo-
consecutivo, ejemplo SUC01/BOD01/INV-000001. Conserva INV/TRF/DEV/RES/VAL, seis
dígitos mínimos, sin reinicio, series independientes por prefijo y modelo/campo.
Todos los documentos existentes conservan su folio, incluidos borradores; no se
renumera historia. Cambios posteriores de códigos/referencias tampoco cambian el
folio ya creado. Un código nuevo usa su serie; reutilizar códigos continúa la serie
previa, evitando duplicados por volver a un prefijo anterior.

Nuevo hook sequenceScope opt-in del framework, sólo servidor, antes de asignar
secuencias y beforeSave, con env de lectura. Inventario deriva códigos autorizados
de las referencias reales; no acepta prefijo/consecutivo del cliente. TRF emisor,
RES de quien prepara (destino para rechazo, origen para pérdida/recuperación),
DEV/VAL del documento original, INV del tipo/documento local (recepciones y acomodos
del almacén receptor). Generación automática de traslados, devoluciones y acomodos
reutiliza el mismo ámbito. Otros módulos conservan secuencias globales.

Usa ModelSequence existente con clave de ámbito hasheada, sin nueva configuración
de campos, cambios Prisma, migración, reinicio de contadores viejos o SQL aplicado
al ERP. Asignación transaccional, Serializable, rollback, unicidad e inmutabilidad
vigentes. orm:generate validó y mantuvo los artefactos sin cambios de esquema.
Contrato en [folios](../folios-secuencias.md#ámbito-de-servidor-por-sucursal-y-almacén-2026-12-13)
y [uso de Inventario](../../src/modules/inventory/README.md#folios-por-sucursal-y-almacén).

Comprobado: TypeScript, ESLint focalizado, seis pruebas de secuencias y doce del
servicio compartido; integración PostgreSQL aislada de Recepción/Jerarquía/
Almacenamiento y folios. Casos: series independientes por almacén/documento,
asignaciones concurrentes, conservación de folio antiguo al editar, códigos nuevos
y reutilizados, NoRead y entrada forjada sin consumir contador, aislamiento,
VAL del almacén original y prefijos TRF/DEV/RES/INV en recepción real. Lote de
50 productos recibido y acomodado a dos destinos conservó stock/valor/AVCO.
Esquemas temporales eliminados; advertencia pg del harness ya conocida, sin fallos.
Sin navegador, commit/push/pull ni producción. Revisión visual a cargo del usuario.
Simplificación: mismo generador para documentos manuales/automáticos, sin reservar
folios en el frontend ni abrir un catálogo nuevo de series.

## Nombre automático de reglas de almacenamiento (2026-12-13, Mac)

Retirada la captura de Nombre; se conserva el título con widget header. Reacción
de servidor al cambiar almacén/producto/categoría/destino y recálculo al guardar:
«Almacén · Producto o categoría → Ubicación». Normalización permite guardar sin
nombre capturado y descarta nombres manuales. Referencias reautorizadas mediante env.
Etiqueta abreviada por componente sólo si excedería VARCHAR(120), sin perder las
referencias. Las reglas existentes se renombran al guardar, sin escritura masiva
ni cambios de snapshots de acomodos confirmados. Artefactos regenerados; esquema
Prisma sin cambios, sin SQL aplicado ni nuevas migraciones.

Comprobado: TypeScript, ESLint focalizado e integración aislada de almacenamiento,
incluido guardado con nombre vacío, nombre por producto/categoría y reacción al
cambiar destino, además de la trazabilidad del acomodo y ensayo de migración
existente. Sin navegador del agente; revisión visual a cargo del usuario.
Simplificación: eliminar un dato redundante de captura; comprobar que el título
se actualiza al elegir las referencias y se conserva al guardar.

## Reglas de almacenamiento y Enviar a ubicación (2026-12-13, Mac; activada)

El usuario dio por cerrada la prueba de recepción en navegador el 2026-12-13,
después de revisar el cierre del flujo recibir → revisar → Enviar a ubicación.
Aceptación funcional del flujo; no equivale a una revisión exhaustiva de cada
combinación de permisos, concurrencia o excepción cubierta por pruebas automáticas.

Implementación en fuentes completada con la política nueva del usuario: siempre
recibir lo real en Recepción; después Enviar a ubicación desde el INV confirmado.
Sustituye la propuesta del 2026-12-12 de recibir directamente al destino; Recepción
obligatoria y su bloqueo de disponibilidad permanecen vigentes.

Catálogo Reglas de almacenamiento en Configuración, dueño Inventario: almacén y
sucursal, producto o categoría exclusiva, ubicación interna final activa y activo.
Una regla por producto/categoría/almacén incluso inactiva; prioridad producto →
categoría más cercana → ancestros; sin regla permanece en Recepción. Administrador
configura, Auxiliar/Consulta leen. Auxiliar/Administrador ejecutan la acción según
permisos. Destinos inválidos o restricciones de acceso bloquean, sin fallback oculto.

Un INV de traslado interno por acción con destinos distintos por línea, vinculado
al INV receptor; hasta 50 líneas, confirmado e inmutable, sin Programado ni backorder.
Acceso relacionado Acomodos, detalle de pendientes y copia legible de regla/ruta
al confirmar. Aplicaciones físicas entre movimientos descuentan lo acomodado y
salidas manuales (revisión, Cuarentena, devolución a proveedor, faltantes de conteo).
Orden físico de llegada con preferencia por recepción elegida/original de devolución;
AVCO no cambia. Historia previa sin aplicaciones se atribuye en la siguiente salida
real o acomodo bajo locks, sin modificar movimientos anteriores. Consulta sólo lectura.
La operación modifica versiones físicas e invalida conteos como cualquier traslado.

Reglas, documentos y aplicaciones reautorizados; Serializable, locks de matriz/
producto y stock, NoRead/NoWrite y scopes conservados. Tipo técnico ERP-PUT protegido,
aprovisionado por servicio/permisos; no asigna grupos ni sucursales. No hay otro saldo
valorado por recepción. Reparto manual excepcional, capacidad/desbordamiento,
mínimos/máximos y reabastecimiento continúan diferidos; sin Redis ni Compras nueva.
Contrato en [operaciones](../ideas/operaciones-inventario.md#reglas-de-almacenamiento-y-enviar-a-ubicación-2026-12-13)
y [uso](../../src/modules/inventory/README.md#reglas-de-almacenamiento-y-acomodo).

Migración aditiva **20261213120000_inventory_storage_putaway**, aplicada con
aprobación separada del usuario en desarrollo Mac: dos tablas (reglas/aplicaciones),
vínculos nullable de acomodo y regla/ruta en
líneas, índices/FK, unicidad parcial y checks/triggers de destino e importes aplicados.
No crea reglas, tipos, ubicaciones ni movimientos al migrar; no cambia stock/AVCO.
Prisma Client, modelos instalados en fuentes y contratos regenerados. Prisma migrate
deploy aplicó únicamente esta migración a liteerp4_dev. Verificación posterior:
140 migraciones al día, diff Prisma vacío; triggers de destino/aplicaciones, checks
de selector/cantidad y los dos índices únicos parciales presentes mediante sólo
lectura. Sin operaciones funcionales de prueba sobre datos del ERP, commit/push/pull,
producción o navegador. No asumir activación en otras máquinas.

Verificación de implementación: TypeScript, ESLint focalizado y 22/22 unitarias;
integración PostgreSQL en esquemas desechables de Recepción + Jerarquía + Almacenamiento.
Ensayo de migración sobre predecesor poblado conservó recepción, saldos, valoración
histórica y dejó diff Prisma vacío, sin aprovisionar reglas/movimientos. Unicidad
incluidas inactivas, selector exclusivo y destino SQL comprobados. Flujo: prioridad
producto/categoría/ancestros, inactivas, sin regla y ejecución posterior, destinos
inválidos, repetición/concurrencia, salidas manuales e historia previa, aislamiento,
NoRead, documentos generados inmutables, fallo de movimiento con rollback completo
y rechazo de aplicación excesiva. Recepción entre sucursales de 50 productos:
un INV de acomodo a dos ubicaciones en unos 2,1 s de este ensayo, conservando cantidad,
valor y AVCO de matriz. No equivale a medición de producción ni prueba visual.
Advertencia pg de consultas concurrentes en el harness ya conocida; sin fallos.
Nuevo comando focalizado: npm run test:inventory:storage:integration; el runner
predeterminado incluye los tres contratos vigentes. Esquemas temporales eliminados.

Prueba de recepción cerrada por el usuario. Próximo trabajo por elegir entre los
pendientes diferidos: mínimos/máximos y reabastecimiento, solicitudes de traspaso,
reparto/capacidad, cargas masivas y valoración avanzada; no iniciarlos por este cierre.
Simplificación:
acomodo explícito desde recepción sin capturar un traslado por destino. Futuro
volumen alto: medir costo de reconstruir aplicaciones históricas antes de introducir
procesamiento incremental adicional o cualquier caché; conservar trazabilidad exacta.

## Jerarquía de ubicaciones y existencias por rama (2026-12-12, Mac; activada)

Implementación en fuentes completada: Ubicación principal opcional, padre de tipo
Agrupación del mismo almacén/sucursal, cuatro niveles máximos incluyendo raíz.
Validación de ciclos, profundidad al mover ramas, padres activos en asignaciones
nuevas, estados independientes y borrado con hijos bloqueado. Agrupación no admite
saldos ni referencias de documentos/tipos/movimientos. Hojas físicas conservan
disponibilidad por tipo. Las existentes quedan raíces, sin conversión automática.
Reparentar dentro del almacén actualiza ruta sin mover stock, physicalVersion,
valoración o historia. Formulario muestra ruta e incluye acceso a Sububicaciones.

Existencias conserva Por ubicación y añade Por agrupación: almacén/rama opcional,
filtro Producto/SKU, resumen por producto y detalle de hojas con ruta completa.
Suma físico/disponible/revisión/cuarentena con Decimal, sin duplicación de padres,
costos, previsiones o totales entre unidades. Incluye inactivas con saldos, paginación
25 filas (servidor admite 10/25/50), reautoriza campos/modelos/registros y sucursal
antes de contar/sumar. La selección de sucursal recarga la página existente.
No se introducen cachés ni Redis: consultas acotadas y sumas SQL sin evidencia
actual que justifique otra dependencia. Contrato en [operaciones](../ideas/operaciones-inventario.md#jerarquía-de-ubicaciones-y-consulta-por-rama-2026-12-12)
y [uso](../../src/modules/inventory/README.md#ubicaciones-principales-y-existencias-por-agrupación).

Aplicadas con aprobación separada del usuario en desarrollo Mac:
20261212170000_inventory_location_grouping_type
(enum separado) y 20261212170100_inventory_location_hierarchy (parentId nullable,
índice/FK y guardas SQL de jerarquía/hojas). Prisma Client, contratos y modelos
regenerados. Prisma migrate deploy aplicó únicamente estas dos migraciones a
liteerp4_dev. Comprobación posterior: 139 migraciones al día, diff Prisma vacío,
cinco triggers y tres restricciones de jerarquía presentes mediante sólo lectura.
Recepción ya constaba aplicada al retomar; no se atribuye su aplicación al agente.
No se ejecutaron escrituras funcionales de prueba sobre datos del ERP ni navegador,
commit/push/pull o producción. No asumir activación en otras máquinas.

Comprobado: TypeScript y ESLint de los archivos nuevos/modificados de esta tarea;
22/22 unitarias de Inventario; test:inventory:hierarchy:integration y el runner
test:inventory:integration (contratos actuales de Recepción + Jerarquía). Esquemas
temporales eliminados al terminar. Ensayo de las dos migraciones sobre predecesor
poblado conservó saldos, movimientos y valoración, dejó raíces anteriores y diff
Prisma vacío; rechazó ciclos, profundidad, stock/documentos en Agrupación. Servicios:
ciclos y movimientos concurrentes, padres inactivos, aislamiento, NoRead, rutas,
reparentado con historia intacta, búsqueda y paginación. Resumen verificado con
65 físicas = 50 disponibles + 10 revisión + 5 cuarentena, y detalle de ramas.
Recepción: compra, revisión, transferencias, parciales/todo, concurrencia, devolución,
rollback y recepción de 50 productos en un INV (3.830 ms en este ensayo).
Advertencia de pg sobre consultas concurrentes en el harness, sin fallos de pruebas.
No se usó navegador; aceptación visual a cargo del usuario.

Siguiente paso: revisión en navegador por el usuario y creación/asignación manual
de agrupaciones según cada almacén. Simplificación: jerarquía
acotada, sin copias de saldos en agrupaciones ni conversión/reubicación automática.

## Criterio de seguimiento: Redis (2026-12-12)

Registrada en AGENTS la petición de recomendar Redis cuando una necesidad concreta
lo justifique, con evidencia, alternativas y costo operativo. No se incorpora una
dependencia ni se programa una automatización; sin cambios de código, SQL o servicios.

## Cantidad capturable en recepción parcial (2026-12-12, Mac)

Corregido el bloqueo de Recibido en esta llegada en Registrar diferencias. Sus
filas transitorias no tienen ID persistido; FieldOne2many exige capacidad local
create para editar filas nuevas. El modelo del diálogo usa create=true y conserva
canCreate=false/canDelete=false en la tabla: editar cantidad sin añadir/eliminar
productos. Producto, UdM y remanente permanecen readonly. No cambia capacidades
del modelo persistido, permisos ni validaciones del servidor. Sin SQL o navegador;
TypeScript, ESLint de la vista y git diff --check aprobados; revisión visual
a cargo del usuario.

## Barras de estado sin etiqueta visible (2026-12-12, Mac)

FieldSelect statebar oculta visualmente su label, incluido Estado heredado del
modelo, y deja de reservar su espacio en layouts inline/block. Conserva la etiqueta
sr-only y su aria-labelledby; selects normales y controles de estados no cambian.
Ajuste compartido para todos los formularios. Revisión en navegador por el usuario;
sin navegador del agente ni cambios de datos/SQL. TypeScript, ESLint del componente
y git diff --check aprobados.

## Recepción obligatoria pendiente de revisión (2026-12-12, Mac; activada al retomar jerarquía)

Implementada la política aprobada por el usuario. Location.type incorpora receiving
(Recepción): existencia física y valorada, siempre no disponible para venta/consumo,
sin check adicional. Una por almacén incluidas inactivas, requiere almacén y creación
manual; no se crea desde Warehouse.afterSave ni al recibir. Compras y traslados desde
otro almacén/sucursal se dirigen a la Recepción del destino; falta/inactividad bloquea
con el aviso acordado. Dentro del mismo almacén se conserva el destino: revisar y
trasladar a interna habilita disponibilidad; a Cuarentena mantiene bloqueo y exige
motivo. Desde Recepción no se permite entrega comercial ni traslado a otro almacén.

Traslados: Recibir confirma explícitamente todo el remanente recibible en un INV,
hasta 50 productos; Registrar diferencias pide sólo cantidades vacías para parciales.
Sin tipo/ubicación/destino apto/cuarentena ni opciones avanzadas. Se conserva el motor
compartido de recepción; desaparece la entrada directa a Cuarentena desde el traslado.
Tipo técnico ERP-RCV se crea/reutiliza transaccionalmente mediante servicio, políticas
mínimas/almacenadas e historial, sin sustituir la creación manual de la ubicación.
Retornos rechazados ingresan a Recepción del origen. Proveedor permite devolución
antes de liberar stock, desde Recepción; cliente y recuperaciones conservan Cuarentena.
Conteos admiten Recepción y rechazan bases invalidadas por acomodar. Aperturas y
conteos conservan sus reglas específicas. Revisiones internas no duplican cantidad,
valor ni AVCO; las compras incorporan valor sólo al confirmar el ingreso físico.
Existencias incorpora Pendiente de revisión con pronóstico disponible cero.

La columna de preferencia anterior transferReceiptTypeId se conserva oculta y fuera
del flujo; se rechazan cambios de esa preferencia retirada. Su migración ya figuraba
aplicada al retomar: 135 migraciones al día antes de este cambio. No se retiró su SQL
ni se modificaron registros existentes. Los Programados antiguos con destino directo
a interna deben volver a Borrador y programarse de nuevo; no se reescriben planes,
saldos ni documentos confirmados en la migración. Cambiar el tipo de una ubicación
con historial sigue bloqueado, impidiendo convertir Recepción en disponible por catálogo.

Registro de implementación anterior (activación posterior constatada arriba):
migraciones preparadas sin aplicarlas al ERP en aquella implementación:
20261212160000_inventory_receiving_type agrega el enum fuera de la transacción de
20261212160100_inventory_receiving_policy, que agrega índice parcial único y check de
almacén obligatorio. No crean ubicaciones ni cambian balances/historia. Prisma Client,
contratos y referencias regenerados e instalados sólo en fuentes. Consulta final:
137 migraciones en archivos, 135 aplicadas y únicamente estas dos pendientes; diff
Prisma de desarrollo limitado al enum nuevo (guardas SQL revisadas aparte). Ambas
constan aplicadas en la consulta posterior al retomar jerarquía; el registro de
135 aplicadas describe solamente el cierre anterior. Sin orm:sync,
commit/push/pull, control de navegador ni producción.

Verificado durante implementación: 22/22 unitarias de Inventario, TypeScript y ESLint.
Integración focalizada de Recepción en PostgreSQL temporal aprobada: compras bloqueadas
hasta configurar Recepción, no disponibilidad, revisión a interna/Cuarentena, conteo
invalidado, entradas entre almacenes y sucursales, parciales/Recibir todo, concurrencia,
NoRead y fallo tardío con rollback, devolución de proveedor y retorno a origen.
Lote de 50 productos: un INV con 50 movimientos a Recepción, 3.936 ms, sin alterar
cantidad/valor/AVCO de matriz. Ensayo SQL sobre esquema predecesor poblado conservó
compras históricas, saldos, movimientos y valoración, no creó ubicaciones, rechazó
recepciones duplicadas incluso inactivas/sin almacén y dejó diff Prisma vacío.
Esquemas temporales eliminados. Navegador y aceptación visual reservados al usuario.

El runner de integración predeterminado valida Recepción y, desde el cambio
de jerarquía, también su contrato vigente;
los escenarios de entrada directa a disponible y compra mixta apta/cuarentena quedan
como material histórico opt-in (--historical-contract), no evidencia vigente. No se
atribuyen a esta tarea regresiones completas de políticas sustituidas. Nuevo comando:
npm run test:inventory:receiving:integration. Recepción ya consta activada en la
consulta posterior; la configuración de Recepción por almacén sigue siendo manual.
Compras/O.C. sigue sin implementar: su futura confirmación será previsión, no físico.

Simplificación aplicada: regla por tipo de ubicación y un motor Recibir/Parciales,
sin preferencias de usuario, segundo editor de documentos ni banderas de disponibilidad.

## Recepción multilínea inicial (2026-12-12, histórico; sustituida por la política anterior)

Implementada por petición del usuario: Recibir llegada abre una tabla compacta con
hasta 50 productos que tienen remanente recibible. Cantidades inicialmente vacías,
sin recepción total implícita; cero/omitido conserva el remanente. Tipo y destino
comunes: ubicación interna del almacén receptor o cuarentena con motivo. Una
confirmación crea un INV con las cantidades positivas. Admite parciales sucesivas
y conserva Recibir producto/Recibir en cuarentena individuales. Si se necesitan
destinos distintos, se confirman llegadas separadas.

Un solo motor de recepción para ambas rutas; revalida producto/UdM, paso exacto,
actividad, almacén, permisos y remanente. Orden de bloqueos estable, stock,
versiones físicas, movimientos, valoración de trazabilidad, revisión/historial y
contadores dentro de la transacción Serializable existente. No cambia cantidad,
valor ni AVCO de matriz. No añade campos persistidos ni necesita migraciones.
Referencias de acciones regeneradas con actions-only; sin SQL de aplicación,
datos reales, commit/push/pull, producción ni control del navegador.

FormButton admite requestParameters optativo para pedir argumentos mediante un
diálogo propio bajo el mismo bloqueo y ciclo de guardado/acción. Cancelar no guarda;
servidor revalida contrato y permisos. El diálogo de llegada usa RHF/Zod propio,
Modal/portal y controles existentes, sin mezclar su captura con el traslado ni
exponer JSON al usuario. Demo funcional ficticia en /sample#action-parameters;
contrato en docs/acciones-parametros.md. Sin callback conserva diálogo automático.

Verificación final: 22/22 pruebas unitarias de Inventario, 15/15 pruebas de
controles/políticas del formulario, TypeScript, ESLint de fuentes modificadas y
git diff --check aprobados. Integración completa de Inventario aprobada en esquema
PostgreSQL temporal, eliminado al terminar: operaciones, aperturas, conteos,
traslados, resoluciones, cuarentena, devoluciones y correcciones, incluidos sus
ensayos de migraciones. La nueva recepción confirmó 50 líneas en un documento
(4.324 ms), cantidad/valor/AVCO conservados, parciales, cero/omitidos, permisos,
cantidades inválidas, fallo tardío con rollback completo, concurrencia, cuarentena
y compatibilidad individual. El fixture multilínea se ejecuta tras los ensayos
de esquemas predecesores para conservar su alcance histórico.

Se restituyó además Nombre editable en Almacenes, Ubicaciones y Tipos de operación:
el ajuste anterior había dejado sólo el encabezado de texto. Título superior y
entrada comparten el valor RHF; no cambia el widget compartido ni los permisos.
Revisión visual y prueba de captura/cancelación del diálogo a cargo del usuario;
no se usó navegador ni se ejecutó build. Solicitudes iniciadas por receptor siguen
diferidas; no se implementan en este alcance.

Simplificación aplicada: motor único para individual/lote y diálogo transitorio,
sin segundo documento editable ni nuevas tablas/columnas de captura temporal.

## Composición de formularios de Inventario (2026-12-12, Mac)

Convención extendida a Operaciones (incluye aperturas, conteos, cuarentena,
bajas y recuperaciones), Traslados, Devoluciones, Resoluciones de tránsito,
Correcciones de valor, Almacenes, Ubicaciones y Tipos de operación. name aparece
como título con widget="header", encima de los grupos y a todo el ancho.
Revisión posterior: header es sólo texto; Almacenes, Ubicaciones y Tipos de
operación conservan también Nombre editable en Datos generales para permitir
crear y renombrar. El encabezado refleja ese mismo valor RHF.
Captura a la izquierda e información derivada a la derecha; la posición es
estática por función y no depende de permisos, readOnly/disabled ni estado.
Se conservan condiciones de visibilidad/edición, acciones, accesos relacionados
y líneas compactas a todo el ancho. Correcciones conserva la información de
resultado a la derecha al confirmar, sin añadir un tercer grupo a la izquierda.

Ubicaciones y Tipos de operación usan CatalogForm en lugar del layout genérico;
conservan todos sus campos y ModelExtensions. Los catálogos sin información
derivada sólo presentan captura a la izquierda, excepto Tipos de operación:
por petición del usuario reparte Datos generales (nombre, código, empresa,
almacén y activo) y cuatro campos en Configuración del flujo (clase, política,
origen y destino predeterminados). Título encima de ambos; en móvil se apilan.
Ajuste comprobado con ESLint y git diff --check, sin prueba de navegador.
Existencias, Movimientos y Costo
promedio son consultas puras sin name Text; conservan su presentación informativa,
sin añadir títulos ficticios ni columnas vacías de captura. No cambian modelos,
reglas de negocio, permisos ni base de datos. Convención duradera en AGENTS y
FormLayout; composición y alcance en README de Inventario.

Verificación de esta tarea: TypeScript sin emisión, ESLint de las vistas
y manifest modificados y git diff --check aprobados.
Revisión en navegador a cargo del usuario; no se abre navegador ni se ejecutan
pruebas visuales, build o integración para este ajuste. Sin SQL, cambios de datos,
commit/push/pull, reinicio ni producción. Siguiente paso: revisión visual del
usuario para afinar tamaños y distribución de Inventario.

## Acuerdo de trabajo frontend (2026-12-12)

Desde ahora el agente implementa los cambios de frontend y el usuario realiza
las pruebas en navegador. Sin control de navegador ni pruebas visuales del agente
salvo petición expresa; sólo verificaciones estáticas mínimas necesarias, sin
builds/regresiones por rutina para ajustes visuales. Registrar la confirmación
manual del usuario sin atribuirla al agente. Regla duradera en AGENTS; no cambia
la validación de backend/integridad/migraciones cuando corresponda.
El usuario confirmó que el agente ejecuta los comandos necesarios y gestiona
dev cuando haga falta; SQL de migraciones, commit/push y producción mantienen
sus autorizaciones separadas.
Las columnas por etapa implementadas abajo quedan pendientes de la comprobación
del usuario bajo este acuerdo; la revisión anterior del agente conserva su alcance.

## Columnas de traslados por etapa (2026-12-12, Mac)

Por aceptación del usuario se simplifica BranchTransferForm: Borrador presenta
Producto, UdM y Cantidad prevista; Programado añade A enviar; En tránsito y
Completado presentan Producto, UdM, Enviado, Recibido y Pendiente de recibir.
Cancelado conserva las tres iniciales readonly. Sólo siete declaraciones únicas
de FieldOne2many, con visibilidad por estado, sin modificar el máximo de doce.
El número y las acciones de fila siguen siendo auxiliares del componente.

Tras el envío o al cancelar, un desplegable readonly en el footer muestra por
número de línea la prevista original, tránsito total, demanda retirada, rechazos,
retornos y pérdidas/recuperaciones. Usa los valores autorizados ya cargados en
RHF, formato decimal exacto y raya si un valor no está disponible; no interpreta
ausencia como cero. No se monta un segundo editor del arreglo ni se registran
campos nuevos. Tránsito total y pendiente de recibir conservan su distinción;
los documentos originales siguen en Accesos relacionados → Resoluciones.
Edición, creación, borrado y acciones conservan condiciones/servidor anteriores.

Verificado: TypeScript, ESLint de la vista, `git diff --check`; comprobación AST
del TSX real y metadata publicada: siete declaraciones válidas y visibilidad
3/4/5/5/3 en Borrador/Programado/En tránsito/Completado/Cancelado. Navegador:
Borrador nuevo con tres columnas de datos, traslado existente en tránsito con
cinco y desplegable abierto/cantidades visibles; sin cambios pendientes. No se
crearon ni ejecutaron documentos para simular Programado/Completado/Cancelado;
estos estados se comprobaron en la declaración. Pestaña temporal cerrada, sin
alterar la pestaña del usuario. Sin SQL, datos nuevos, nuevos permisos, commit/
push/pull, reinicio ni producción. No se repitió integración PostgreSQL/build por
este cambio visual; evidencia funcional previa conserva fecha/alcance.

Simplificación: columnas para capturar/seguir y un detalle HTML de sólo lectura
para incidencias; evita duplicar controles RHF o ampliar el límite de columnas.
Siguiente paso: continuar afinación según indique el usuario.

## Líneas de Inventario compactadas (2026-12-12, Mac)

Por petición del usuario se aplica la composición de Correos adicionales de
Directorio a las únicas vistas de Inventario con líneas editables: OperationForm
y BranchTransferForm. Productos pasa de FormGroup exterior + label repetido a
Notebook/NotebookPage con FieldOne2many label vacío y aria-label Productos.
OperationForm cubre compras, entregas, traslados locales, aperturas, conteos,
cuarentena, bajas y recuperaciones. Se retiran además los labels visibles de
Producto y del renderer de Cantidad a ejecutar; se conservan nombres accesibles
y número de línea para la cantidad. No se cambia el FieldOne2many global,
sus límites de columnas, disposición adaptable, footer/vacío, RHF ni lógica de
guardado/acciones/permisos. No se crea un Field ni variante nueva.

Verificado en desarrollo Mac: TypeScript, ESLint de ambas vistas y
`git diff --check`. Navegador: sección Productos vacía y con una fila agregada
en cada formulario, sin doble marco ni label duplicado; fila simple de 36 px en
ambos (antes 62 px en Operaciones por el label del renderer). Traslados conserva
sus 12 columnas y encabezados completos multilínea. Ambas filas de prueba se
revirtieron sin Guardar/Confirmar y se cerró la pestaña temporal; el formulario
de Contactos que el usuario tenía abierto con cambios se conservó intacto.
No se comprobaron todos los estados/tamaños de pantalla ni se repitió build o
integración PostgreSQL por este cambio de composición visual. Evidencia funcional
previa conserva fecha/alcance. Sin SQL, cambios a datos del ERP, commit/push/pull,
reinicio de dev ni producción.

Simplificación: reutilizar el Notebook y el estilo de líneas existentes, evitando
padding/bordes específicos de Inventario y CSS que altere formularios ajenos.
Siguiente paso: continuar la afinación visual/operativa que indique el usuario.

## Menú de Inventario organizado (2026-12-12, Mac)

A petición del usuario se agrupan los once enlaces en Operaciones, Consultas,
Valoración y Configuración. Se renombran Documentos de inventario y Traslados
entre sucursales, y se corrige Almacenes. IDs de enlaces, rutas, pantallas y
permisos conservados; grupos nuevos usan la navegación existente de Topnav.
Inicio en Existencias mediante `defaultMenuId: "stock-list"`. Se añadió la opción
estática validada en defineModule/ApplicationManifest: acepta sólo enlace declarado,
resuelve sobre navegación ya filtrada y conserva alternativa al primer enlace
autorizado o mensaje sin menús. Omitirla mantiene el comportamiento anterior.
Contrato en [navegación](../desarrollo-aplicaciones.md#navegación-de-cada-aplicación-en-el-topnav).

Verificado: TypeScript, ESLint de los archivos modificados, aplicaciones 17/17
(incluye preferencia visible, retirada de lectura, enlace/grupo oculto, vacío e
IDs inválidos), módulos 98/98 y `git diff --check`. Navegador en desarrollo Mac:
cabecera en una fila, opciones de los cuatro grupos, navegación a Documentos de
inventario y entrada nueva/desde breadcrumb a Existencias comprobadas; consulta
final cargada. La primera navegación conservaba un destino prefetched anterior;
una carga nueva recogió el inicio actualizado y el enlace posterior funcionó.
No se guardaron documentos ni preferencias de acceso. Sin SQL, nuevos permisos,
commit/push/pull, reinicio del servidor ni producción. No se repitieron build ni
integración PostgreSQL por este cambio de navegación; evidencia anterior conserva
su fecha/alcance. Siguiente paso: afinar los formularios/flujo que el usuario elija.

Simplificación: reutilizar los dropdowns existentes y declarar el destino inicial
como metadata opt-in, sin ruta especial de Inventario ni redirecciones que omitan
autorización. Mantener ese criterio si otros módulos requieren un inicio distinto.

## Inventario básico implementado, activado y verificado (2026-12-12, Mac)

El usuario delega terminar el alcance básico presentado para después afinar el
módulo. Se conserva el alcance de tres bloques: devoluciones vinculadas,
baja/recuperación de cuarentena y correcciones sólo de valor. Las mejoras y
excepciones expresamente diferidas no se convierten en requisitos nuevos; no
commit/push, producción ni tutoría. Acuerdos vigentes en AGENTS y contrato en
[operaciones](../ideas/operaciones-inventario.md#cierre-básico-bajas-recuperaciones-y-valor-2026-12-12).

**Activación de devoluciones:** «termina todo» autoriza las dos migraciones ya
presentadas. Se aplicaron únicamente `20261212120000_inventory_return_types` y
`20261212120100_inventory_stock_returns` mediante `npm run db:deploy` sobre
`liteerp4_dev`, public, localhost:5433. Comprobaciones posteriores de sólo lectura:
132 migraciones al día y diff Prisma vacío antes de incorporar el siguiente
incremento. No se crearon operaciones de negocio ni se corrió seed en datos reales.
Las referencias inferiores a activación pendiente de devoluciones son históricas.

**Implementación nueva:** clases scrap/scrap_recovery en Operation/OperationType/
Movement, hasta 50 productos únicos, acciones exclusivas por Administrador,
motivo y presencia física comprobada para recuperar. Parciales ligadas al
movimiento de baja original, bajo el mismo lock producto/matriz; baja al AVCO
vigente y recuperación al costo original con residuo final, sin cambiar el
original ni liberar automáticamente. ValueAdjustment (VAL-) registra diferencia
monetaria total sobre el valor vigente y recalcula AVCO sin cambiar físico,
pronóstico, versiones ni movimientos. Auxiliar prepara/cancela, Administrador
confirma; Consulta no accede al documento monetario y no se publican cantidades
o valor total de matriz. Cliente/costos y aislamiento existentes se conservan.

Decisión explícita del usuario hoy: con stock agotado, documentar el importe
fuera del inventario con valor/AVCO cero, sin recalcular salidas pasadas ni asientos.
La clasificación se revalida al confirmar bajo lock; no congela el stock de un
borrador. Con stock, no se permite valor resultante negativo. El importe se captura
como diferencia total; no es un nuevo costo unitario ni un recálculo de factura.

Aplicadas tras revisión y **aprobación explícita separada del usuario**:

- `20261212130000_inventory_completion_types`: agrega scrap/scrap_recovery a los
  enums de tipos/operaciones/movimientos, confirmando valores antes de los CHECKs.
- `20261212130100_inventory_completion`: presencia física (default false), vínculo
  nullable de recuperación al movimiento original y tabla VAL con índices, FKs y
  CHECKs de estado/importe/resultados. Conserva documentos, saldos y valores previos;
  no confirma ni genera hechos automáticamente.

El estado previo confirmó 134 migraciones locales, 132 aplicadas y únicamente
esas dos pendientes. Tras aprobación se ejecutó `npm run db:deploy` sobre la
misma base de desarrollo Mac; ambas se aplicaron correctamente. Consultas
posteriores de sólo lectura: 134 al día y `prisma migrate diff` termina en 0 sin
diferencias. No asumir activación en otra máquina/base ni producción. Artefactos
y Prisma Client regenerados mediante herramientas, sin edición manual de hashes.

Verificado hoy: TypeScript y ESLint del alcance sin avisos; build Next webpack;
Inventario 20/20, módulos 98/98 y ORM 169/169. Comprobación de TSX real contra
contratos: Operaciones declara 10 columnas únicas publicadas, Traslados 12;
listados de VAL/DEV admitidos por modelCollection con sus contratos reales.
No se amplió FieldOne2many, ni el límite transaccional documental de 15 s.

Integración focal aprobada en esquema temporal: bajas/recuperaciones con permisos,
presencia, AVCO histórico/vigente, original inmutable, topes parciales y concurrencia,
rollback tardío por escritura de líneas; VAL sin físico, AVCO exacto, valor no
negativo incluso en concurrencia, privacidad por rol/sucursal incluido superusuario,
resultados no capturables, inmutabilidad y correcciones con stock agotado firmadas
fuera del inventario. Fallo SQL tardío inducido únicamente en tabla cualificada
del esquema temporal prueba rollback de valoración. Lotes completos de 50 bajas
y 50 recuperaciones aprobados. Ensayo focal de migraciones preserva datos y deja
diff vacío. Regresión completa `npm run test:inventory:integration` aprobada
(salida 0), incluidos todos los flujos previos y los ensayos de migraciones
poblados. Confirmaciones finales de 50 bajas: 4431 ms; 50 recuperaciones: 6928 ms,
medidas sólo sobre la acción, dentro de 15 s. `orm:generate -- inventory --check`
sin diferencias y `git diff --check` aprobado. El ensayo poblado se
ajustó para instalar las versiones finales de CHECKs históricos antes de copiar
resoluciones y para restaurar la FK circular INV→DEV→movimiento original sin
desactivar guardas fuera del clon temporal. Comparación JSON textual conserva
precisión de importes al verificar ese ensayo.

Comprobación de interfaz posterior: se seleccionó una sucursal ya asignada sólo
en la sesión; VAL inicialmente mostró bindings obsoletos del proceso dev anterior.
Se identificó y reinició únicamente el `next dev` de este proyecto, conservándolo
activo. Tras reiniciar, consulta de VAL y Operaciones sin error, formularios nuevos
de VAL/DEV/Operaciones cargados; clases Baja/Recuperación visibles en Tipos.
En VAL se capturó un importe negativo y se normalizó correctamente a seis
decimales; en DEV se seleccionó un movimiento autorizado y se derivaron clase,
sucursal, almacén, producto, UdM y origen. Ambos borradores se revirtieron sin
Guardar/Confirmar. Se dejó el listado operativo cargado. No se crearon documentos,
catálogos o movimientos de prueba en datos reales ni se alteraron asignaciones.
Las confirmaciones y permisos se verificaron en esquemas temporales propios,
retirados al terminar; no equivalen a un ejercicio manual del usuario en cada flujo.

Alcance básico presentado listo para afinación del módulo. Se conservan diferidos
recepción multilínea, solicitudes desde receptor, importaciones/cargas, devoluciones
de dañados entre sucursales ya recibidos, casos sin original/comprobantes externos,
valoración avanzada, contabilidad y tutoría. Sin commit/push/pull ni producción;
las comprobaciones históricas conservan su fecha/alcance.

Simplificación aplicada: mismo documento/ledger para lo físico y VAL independiente
para dinero, sin Movement ficticio de cantidad cero ni saldos duplicados.
Oportunidad: agrupar lecturas de referencias originales en recuperación de lotes
sólo si una medición real lo exige, manteniendo permisos, topes, costo exacto y
ejecución de hasta 50 productos dentro del límite sin subirlo globalmente.

## Devoluciones vinculadas implementadas, activación pendiente (2026-12-12, Mac)

Por «continúa», se implementa el siguiente bloque operativo: devoluciones de
clientes y a proveedores vinculadas a un movimiento confirmado ordinario de la
sucursal activa. Decisión explícita del usuario: cliente siempre a cuarentena,
Auxiliar prepara y Administrador confirma, con liberación posterior independiente.
La devolución a proveedor también confirma sólo por Administrador, conforme al
control de salidas de cuarentena. No se asignan grupos ni sucursales.

StockReturn (DEV-) permite una parcial por documento, limitada por el acumulado
del original. Genera INV/movimiento inmutables mediante el ledger existente,
con enlaces relacionados, fechas reales y auditoría; conserva el original.
Cliente recupera costo histórico y residuo final exacto, recalculando AVCO;
proveedor consume físico interno/cuarentena y sale al AVCO vigente, con consumo
del valor restante al agotar matriz. Borradores sin reservas ni pronóstico;
no backorders, abonos, reembolsos ni asientos. Contrato y límites en
[operaciones](../ideas/operaciones-inventario.md#devoluciones-vinculadas-implementadas-2026-12-12)
y [uso](../../src/modules/inventory/README.md#devoluciones-vinculadas).

Preparadas **sin aplicar al ERP**:

- `20261212120000_inventory_return_types`: clases customer_return/supplier_return
  en Operation/Movement, confirmadas antes de usarlas en CHECKs.
- `20261212120100_inventory_stock_returns`: tabla DEV, FK al movimiento original,
  vínculo nullable desde INV, índices y CHECKs. Sin borrar/reescribir datos
  históricos; no crea documentos ni saldos automáticamente.

Prisma Client, contratos, vistas y artefactos generados con las herramientas
del proyecto; sin hashes editados manualmente. Consulta de sólo lectura hoy:
132 migraciones locales, 130 aplicadas, únicamente estas dos pendientes en
`liteerp4_dev` Mac. El cliente/código nuevo de Operaciones y Devoluciones requiere
activarlas antes de usarse en esa base; no reinterpretar implementación como
autorización de SQL. No se modificaron datos del ERP ni se aplicaron migraciones.

Verificado: TypeScript y ESLint del alcance sin errores/avisos, build Next webpack,
Inventario 18/18, módulos 98/98 y ORM 169/169. Integración focal aprobada en
esquema PostgreSQL temporal: costo histórico tras cambiar AVCO, cuarentena,
parciales concurrentes y tope acumulado, permisos por grupo/sucursal incluso
superusuario, inmutabilidad de original/DEV/INV, proveedor desde cuarentena e
interna al AVCO actual, físico insuficiente, agotamiento de matriz y residuo
final, cancelación, rechazos de original inválido/devolución de devolución y
rollback tardío de saldo/valor/documentos por permisos de línea. Focal ampliada
aprobada con costo histórico cero y fracción mínima. Regresión completa de
Inventario aprobada (salida 0): operaciones, aperturas, conteos, traslados,
resoluciones, cuarentena y devoluciones. Ensayo de las dos migraciones sobre
predecesor poblado conserva saldos, valor, conteos, cuarentena, traslados e historial;
sin documentos DEV creados por migrar y diff final Prisma vacío. Los ensayos de
migraciones anteriores siguen aprobados con el esquema nuevo. Sólo esquemas
temporales, retirados al terminar. Permanece el aviso previo de deprecación de pg
por consultas concurrentes en pruebas existentes, sin modificar el adaptador.

Sin recorrido de interfaz sobre la base real ni nueva comprobación manual del
usuario para devoluciones. No commit/push/pull ni producción. Conservar los cambios
previos sin confirmar. Siguiente paso: aprobar/aplicar el SQL separado; después
comprobar interfaz. Siguiente bloque: baja definitiva desde
cuarentena y su recuperación errónea; luego correcciones sólo de valoración.
Casos sin original/comprobantes externos siguen como excepciones por concretar,
sin adelantar valoración avanzada, importaciones ni tutoría.

Simplificación aplicada: DEV de un original y acumulados consultados con el lock
de matriz/producto existente, sin contadores editables en el movimiento original
ni otro saldo retornable. Oportunidad: componer varias devoluciones en un documento
sólo ante necesidad real, aceptando el cambio si preserva límites por movimiento,
autorización y rollback íntegro sin duplicar costo ni físico.

## Recorrido de cuarentena confirmado por el usuario (2026-12-12, Mac)

El usuario responde «listo» al recorrido propuesto: recepción de 8 aptas + 2 en
cuarentena, disponible 8, liberación de 1 por Administrador con resultado 9 aptas
y 1 bloqueada conservando valor/AVCO, ingreso desde existencias y recepción de
traslado en cuarentena. Se registra como comprobación manual confirmada por el
usuario; el agente no observó la interfaz ni auditó registros en esta sesión.
La evidencia automatizada y la activación conservan su fecha/alcance siguientes.
Siguiente pendiente: devoluciones vinculadas; después baja definitiva desde
cuarentena y correcciones sólo de valoración. Sin implementación nueva, SQL,
pruebas funcionales, commit/push/pull ni producción en este registro. Comprobación
documental: `git diff --check`.

## Cuarentena implementada y activada (2026-12-11, Mac)

Tras aprobación explícita del usuario se ejecutó `npm run db:deploy` sobre
`liteerp4_dev`, public, localhost:5433. Sólo estaban pendientes y se aplicaron
`20261211120000_inventory_quarantine_types` y `20261211120100_inventory_quarantine`.
Comprobaciones posteriores de sólo lectura: `prisma migrate status` informa
130 migraciones al día; `prisma migrate diff --from-config-datasource --to-schema
prisma/models --exit-code` termina en 0, sin diferencias. No se ejecutaron
operaciones de negocio, seed ni pruebas sobre los registros reales, ni se cambió
el servidor. Sin commit/push/pull ni producción. Falta el recorrido visual/operativo
de la interfaz; esta activación no lo sustituye ni acredita otras bases.

El registro siguiente describe la implementación y las verificaciones previas
a esa aprobación; sus referencias a migraciones pendientes quedan resueltas
únicamente para desarrollo Mac por la activación anterior.

Por autorización de implementar el siguiente pendiente, se incorporan ingresos
desde existencias, recepción de compra y recepción entre sucursales; separación
de físico/disponible/cuarentena y liberación parcial sólo por Administrador.
Auxiliar puede ingresar; motivo obligatorio y documentos INV inmutables al
confirmar. Una ubicación de cuarentena por almacén, incluidas las inactivas,
creada al primer ingreso mediante servicio autorizado y en la misma transacción.
Si está inactiva debe reactivarse, sin crear otra. No asigna grupos/sucursales.

Ingreso/liberación conservan cantidad, valor y AVCO de la matriz; sólo cambia la
ubicación y su versión física. No se permite usar operaciones ordinarias,
aperturas ni conteos para eludir la liberación. Compras mixtas usan dos líneas
del mismo producto con clasificación apta/cuarentena; ambas cuentan como
recibidas. Traslados añaden Recibir en cuarentena, conservando recepción
individual/parcial y sus remanentes. No se adelanta la recepción multilínea.

Stock presenta nueve columnas, con físico y disponibilidad diferenciados;
las tres proyecciones nuevas son Text virtual exacto a seis decimales, sin
duplicar saldos SQL y sin filtro/orden numérico de esas proyecciones. Las
entradas planificadas a cuarentena no prometen disponibilidad ni asignan
Stock.incoming a una ubicación todavía no confirmada. Contrato y uso en
[operaciones](../ideas/operaciones-inventario.md#cuarentena-implementada-2026-12-11)
y [Inventory](../../src/modules/inventory/README.md#cuarentena).

Preparadas para revisión, **sin aplicar al ERP**:

- `20261211120000_inventory_quarantine_types`: enums de ubicación y clases de
  operación/movimiento; confirma los valores antes de usarlos en CHECKs.
- `20261211120100_inventory_quarantine`: motivo, clasificación de línea con
  default apta para las existentes, índice único parcial por almacén y CHECKs.

No eliminan ni reescriben documentos, movimientos, saldos o valoración existentes;
no crean ubicaciones automáticamente al migrar. Artefactos y Prisma Client
regenerados mediante herramientas del proyecto, sin editar hashes manualmente.
Consulta de sólo lectura de `prisma migrate status` hoy: 130 migraciones locales,
128 registradas aplicadas y únicamente estas dos pendientes en desarrollo Mac.
La autorización de implementación no sustituye la aprobación separada del SQL.

Verificado hoy: TypeScript, ESLint del alcance, `git diff --check`, contratos
generados sin diferencias; pruebas unitarias Inventario 16/16, módulos 98/98 y
ORM 169/169; build Next con webpack aprobado. Verificación de declaraciones reales:
Operaciones 9 columnas únicas publicadas, Traslados 12; StockList 9 columnas
admitidas por su contrato. No se amplió el límite de FieldOne2many.

Integración focal en esquemas PostgreSQL temporales aprobada: compra 8 aptas + 2
en cuarentena, permisos de lectura/costos/acciones, aislamiento entre sucursales,
liberaciones parciales y concurrentes sin negativo, ubicaciones inactivas, rollback
por permisos en creación y líneas, aprovisionamiento simultáneo de productos
distintos, remanentes de compra y recepción de traslado, fracciones y costo cero,
invalidación del conteo tras ida/vuelta física y lotes de 50 productos. Ensayo de
las dos migraciones conserva datos previos, incluidos actividad, conteos y
resoluciones; diff de Prisma vacío y sin cuarentenas creadas por el SQL.
Regresión completa `npm run test:inventory:integration` aprobada (salida 0):
operaciones ordinarias, aperturas, conteos, traslados, resoluciones y cuarentena,
incluidos los ensayos de migraciones anteriores con diff final vacío. En esa
ejecución, recepción de 50 productos en cuarentena: 659 ms; liberación: 4539 ms,
dentro del límite documental de 15 s. Sólo esquemas temporales, retirados al
terminar; no se aplicaron migraciones a los esquemas del ERP. Permanece el aviso
de deprecación de pg por consultas concurrentes sobre un cliente en las pruebas
existentes; no impidió la regresión ni se modificó el adaptador por este alcance.

Sin recorrido visual/operativo nuevo sobre la base real: requiere activar antes
las dos migraciones para evitar el desajuste código/esquema. No commit/push/pull,
producción ni cambios de datos del ERP. Conservar los cambios previos sin confirmar.
Siguiente paso: revisión/aprobación del SQL, aplicación en desarrollo Mac y
recorrido de interfaz; después devoluciones vinculadas, baja definitiva de
cuarentena y correcciones sólo de valoración. Valoración avanzada, cargas masivas
y tutoría permanecen diferidas.

Simplificación aplicada: reutilizar Operation/Movement, locks y ledger existentes,
sin tablas paralelas de saldo ni caché de disponible. Oportunidad posterior:
agregado por almacén sólo ante una necesidad real, con aceptación que reconcilie
físico/apto/cuarentena sin duplicar tránsito, respetando sucursal y permisos.

## Columnas de líneas de traslados corregidas (2026-12-11, Mac)

El usuario reporta que BranchTransferForm falla al abrir: FieldOne2many admite
entre 1 y 12 declaraciones sin duplicados, pero el incremento de resoluciones
había dejado 16. Se retiraron de la tabla las cuatro columnas detalladas de
pérdidas/recuperaciones, conservando las 12 operativas y los valores completos en
RHF/modelo/guardado. El detalle sigue en Accesos relacionados → Resoluciones de
tránsito y se indica bajo las líneas. Sin ampliar límites del componente, cambiar
permisos, cálculos, esquema ni datos. Los cambios previos sin confirmar se conservan.

Verificado hoy: TypeScript, ESLint de la vista y `git diff --check`; comprobación
del TSX real contra los contratos generados: Traslados declara 12 columnas únicas
y publicadas, Operaciones 8. Navegador en el formulario existente de nuevo traslado:
tabla con las 12 columnas y texto de ayuda visibles, sin el error reportado; sin
capturar/guardar ni ejecutar operaciones. No se revisaron otras pantallas ni se
repitió integración PostgreSQL/build por este ajuste de presentación. La evidencia
funcional anterior conserva su fecha/alcance. Sin migraciones, commit/push ni
cambios al servidor. Cuarentena sigue siendo el siguiente desarrollo operativo.

## Activación registrada y siguiente pendiente (2026-12-10, Mac)

Tras el «listo» del usuario, consulta nueva de sólo lectura mediante
`prisma migrate status`: 128 migraciones, sin pendientes, `Database schema is up
to date`. Las dos migraciones de resoluciones ya constan aplicadas en desarrollo
Mac; el agente no las aplicó en esta comprobación. No equivale a auditar toda la
estructura ni a confirmar el recorrido manual de pérdidas/recuperaciones/retornos
o la desaparición del error en la pantalla concreta. Sin pruebas funcionales nuevas.

Siguiente desarrollo operativo: cuarentena de mercancía propia dañada, incluyendo
ingreso desde stock o recepción, separación de disponible y liberación parcial
por Administrador. Después devoluciones vinculadas y correcciones sólo de
valoración. Recepción multilínea y solicitudes desde receptor siguen registradas
sin prioridad nueva; cargas masivas, valoración avanzada y tutoría diferidas.
Antes de dar por revisada la interfaz del incremento actual, falta su comprobación
visual/operativa tras la activación. Sólo documentación en esta comprobación,
`git diff --check`; sin commit/push/pull ni cambios de datos del ERP por el agente.

## Implementación y diagnóstico previos de resoluciones (2026-12-10, Mac)

Diagnóstico posterior del mensaje genérico reportado por el usuario: consulta
nueva de sólo lectura confirma ambas migraciones nuevas aún pendientes; en
information_schema no existen `inventory_transitresolution` ni
`inventory_operation.transit_resolution_id`. El código/Prisma Client nuevos ya
requieren esas estructuras, por lo que esta versión no puede consultar el nuevo
flujo ni las operaciones que proyectan esa columna hasta activar el esquema.
No se capturó la traza de la acción concreta del usuario; sí se comprobó este
desajuste suficiente para provocar el error de consulta. No se aplicó SQL por
reportar el fallo: sigue pendiente autorización separada de las dos migraciones.
Dev se encontró nuevamente activo durante este diagnóstico; no se inició ni se
detuvo por el agente en esta comprobación. Sin cambios de código ni
pruebas funcionales nuevas por este diagnóstico; `git diff --check`.

Autorización: implementar el siguiente pendiente operativo. Pérdidas/recuperaciones
y rechazo/retorno incorporados sin adelantar cuarentena, devoluciones posteriores
a recepción ni correcciones sólo de valoración. Uso en
[Inventory](../../src/modules/inventory/README.md#resoluciones-de-tránsito), contrato en
[operaciones](../ideas/operaciones-inventario.md#resoluciones-de-tránsito-implementadas-2026-12-10).

TransitResolution (folio RES-) registra hechos operativos vinculados al traslado,
sin costos en su proyección compartida. Borradores/cancelados sólo para la sucursal
que prepara; hechos publicados para las dos participantes, sin acceso a una tercera
ni por compartir matriz, incluido superusuario con otra sucursal activa. Accesos
relacionados conserva documentos INV/movimientos locales. No nuevas asignaciones.
Auxiliar de origen prepara baja/recuperación, su Administrador confirma. Destino
rechaza con motivo/fecha propia y origen recibe/reprograma retornos parciales.

Remanentes separados para recibible y cada rechazo. Baja al AVCO vigente y consumo
del valor restante si agota matriz. Recuperación contra cantidad/valor originales
pendientes, incluida la última fracción del residuo; recalcula AVCO, vuelve a
tránsito y no duplica valor al recibir. Recuperar puede reabrir traslado/retorno
resueltos. Rechazo no mueve físico/valor ni invalida revisión física. Regreso sólo
suma disponible al recibir; por regresar se proyecta por almacén original/fecha,
sin Stock.incoming de una ubicación aún no confirmada ni horizonte global nuevo.
Locks comunes, Serializable, rollback e historial; sin reintento de acciones.
Ledger reutilizado para todos los INV locales inmutables, sin segundo saldo físico.

Preparadas **sin aplicar al ERP**:

- `20261210120000_inventory_resolution_types`: añade loss/recovery a clases de
  Operation/Movement y return/loss/recovery a etapas del traslado; confirma enums
  antes de usarlos en CHECKs.
- `20261210120100_inventory_transit_resolutions`: tabla/relaciones/índices del nuevo
  documento, contadores de remanentes con default cero, vínculo desde INV y CHECKs
  revisados de consistencia. No borra tablas, columnas, saldos, documentos ni datos.

Esquemas, inversas, registro de propiedad y contratos generados mediante las
herramientas del proyecto, sin edición manual de hashes. Prisma Client regenerado.
Consulta nueva de sólo lectura: `prisma migrate status` encuentra 128 migraciones,
126 registradas y únicamente las dos nuevas pendientes en desarrollo Mac. Por ello
las dos de envío/recepción ya constan aplicadas allí; el agente no las aplicó y la
consulta no constituye auditoría completa de estructura/checksums. No activación
de resoluciones ni escrituras/pruebas sobre datos del ERP. Sin commit/push/pull ni
producción. Rama `dev/inventory`, cambios locales incluidos los documentos de retoma.

Verificaciones del 2026-12-10 en esta Mac:

- TypeScript y ESLint del alcance aprobados; test:inventory 15/15, test:modules,
  test:orm (169/169), test:orm:install (37/37), generación `inventory --check` y
  compilación Next con webpack aprobados. Los fallos históricos de symlinks de
  Windows no se reproducen aquí; no se declara reparada esa portabilidad.
- Integración PostgreSQL focalizada y ejecución integral final aprobadas en
  esquemas aleatorios desechables: regresión de operaciones/aperturas/conteos y
  traslados, permisos/sucursal activa, fracciones, parciales, AVCO, rollback,
  concurrencia y lotes de 50 conservados. Pérdida/recuperación sólo por Administrador
  de origen, costo original frente a compra posterior, recuperación parcial y
  agotamiento completo/residuo, cero original, reabrir traslado/retorno, rechazo y
  regresos parciales con fecha propia, remanentes independientes de dos rechazos,
  carreras recepción/baja y recuperaciones competidoras, fallo tardío de permiso
  con rollback de físico/valor/revisiones/contadores y documentos locales inmutables.
  Tercera de la misma matriz sin registros/contadores; proyección Consulta sin
  costos, original económico sólo local; vínculos/cantidades falsos y CHECKs SQL.
- Ensayo de las dos nuevas migraciones sobre estructura predecesora con envíos y
  recepciones parciales ficticios: conserva documentos, físico, pronóstico,
  valoración, revisiones físicas y movimientos previos; diff Prisma final vacío.
  Ensayo previo de migraciones de envío/recepción también pasa con estructura
  resultante actual. Todos los esquemas temporales se retiran al terminar.
- `git diff --check`. Sin nueva comprobación visual ni ejercicio manual del nuevo
  flujo en el ERP; sus migraciones requieren aprobación antes de abrirlo. Dev
  permanece detenido. El aviso de deprecación de pg por consultas concurrentes
  aparece durante la integración existente y no hace fallar sus comprobaciones;
  no se modificó el adaptador para ocultarlo.

Siguiente paso: revisar el SQL concreto de las dos migraciones nuevas y obtener
autorización separada para aplicarlas sólo en desarrollo Mac. Después verificar
esquema/contratos e interfaz del nuevo flujo. Cuarentena, devoluciones vinculadas y
correcciones de valoración siguen como siguientes casos operativos; recepción
multilínea y solicitudes desde receptor permanecen sólo documentadas, sin prioridad
nueva. Cargas masivas, valoración avanzada/contabilidad y tutoría aún diferidas.
Simplificación aplicada: un documento para rechazo/retorno y una fábrica común
de INV; oportunidad posterior de publicación común de hechos detallada en operaciones.

## Retoma en Mac (2026-12-10, revisión previa a implementar)

Revisión de AGENTS.md, README, continuidad, contratos de Inventario/Productos,
historial Git y código de modelos, acciones, manifest y columnas de Operaciones.
Rama `dev/inventory`, HEAD `23a0fe0`, árbol limpio al comenzar: los cambios que el
guardado anterior describía sin confirmar ya están incluidos en ese commit.
Sin pull/push/commit nuevos por esta revisión.

En código están operaciones ordinarias, AVCO, aperturas, conteos y envío/recepción
entre sucursales; la recepción sigue siendo por producto. La activación de tránsito
y el ejercicio 10→8+2 corresponden a la evidencia de Windows del 2026-12-09.
No se consultó la base de Mac ni se comprobó su esquema/activación. Corregidas las
menciones generales obsoletas a tránsito pendiente de activar en AGENTS/README y
guías; los apartados anteriores a la activación se conservan como antecedentes.

Siguiente alcance operativo registrado: pérdidas/recuperaciones y rechazo/retorno;
después cuarentena, devoluciones vinculadas y correcciones de valoración. Recepción
de varias líneas y solicitudes iniciadas por receptor siguen sólo documentadas,
sin prioridad nueva ni implementación. Cargas masivas, valoración avanzada,
contabilidad y tutoría del framework permanecen diferidas. Antes de operar en Mac,
comprobar su activación local; cualquier SQL requiere revisión y autorización.

Por petición expresa del usuario se detuvieron los procesos npm/Next dev de este
proyecto; comprobado el puerto 3000 sin listener al terminar. Estado local de esta
sesión, no garantía para retomas posteriores. Esta revisión sólo cambia
documentación: `git diff --check`, sin pruebas funcionales, generación, migraciones
ni consultas/escrituras a datos del ERP. Las verificaciones anteriores conservan
su fecha y máquina; no se presentan como repetidas hoy.

