# Apariencias del ERP

Los `.module.css` se procesan mediante CSS Modules nativos de Next. La regla de
Tailwind en `next.config.ts` los excluye: transformar su extensión a CSS global
elimina las clases exportadas y deja sin formato componentes como el stepper.

Adoptada el 2026-12-13 a petición del usuario después de revisar la demostración
de lista y formulario en `/sample/litera`. Se conserva DaisyUI 5 sobre Tailwind 4.
La referencia es Bootswatch Litera 5.3.8, adaptada al ERP; no se importa Bootstrap.
La variante oscura es propia. Referencias:
[variables](https://github.com/thomaspark/bootswatch/blob/v5/dist/litera/_variables.scss)
y [estilos](https://github.com/thomaspark/bootswatch/blob/v5/dist/litera/_bootswatch.scss).

## Catálogo y selección (2026-12-13)

**Ajustes → Apariencia**, `/erp/ajustes/apariencia`, presenta Litera, Spacelab, Versa,
Darkly, Superhero, Flatly, Cyborg y Zephyr con
vista previa simultánea de controles/tabla, referencia Bootswatch y botón Aplicar.
Conserva el acceso administrativo de Ajustes; no concede permisos nuevos.
Litera sigue predeterminada. Spacelab adapta azul acero, grises, radios menores
y degradados discretos, sin Bootstrap ni descarga de Open Sans. Referencias:
[variables Spacelab](https://github.com/thomaspark/bootswatch/blob/v5/dist/spacelab/_variables.scss)
y [estilos Spacelab](https://github.com/thomaspark/bootswatch/blob/v5/dist/spacelab/_bootswatch.scss).
Versa adapta superficies monocromáticas, primario negro en claro/blanco en oscuro,
radios moderados y ausencia de degradados. Fuente de referencia:
[variables Versa](https://github.com/thomaspark/bootswatch/blob/v5/dist/versa/_variables.scss).
Darkly sólo admite modo oscuro: carbón, azul y verde turquesa. La paleta adapta
el azul y los colores semánticos para conservar legibilidad en el ERP. Se retiró
la variante clara inicial para evitar confusión. Referencias:
[variables Darkly](https://github.com/thomaspark/bootswatch/blob/v5/dist/darkly/_variables.scss)
y [estilos Darkly](https://github.com/thomaspark/bootswatch/blob/v5/dist/darkly/_bootswatch.scss).
Todas las variantes son adaptaciones al ERP, no copias exactas de temas oficiales.
Aplicar Darkly muestra siempre oscuro, tanto en la vista previa como en el ERP.
El cambio claro/oscuro se deshabilita y anuncia «Sólo modo oscuro». La preferencia
de cuenta no se modifica: al volver a una plantilla de ambos modos se recupera.

Superhero también es exclusivamente oscuro: azul nocturno, naranja y controles
de bordes rectos, sin degradados. Paleta adaptada para contraste del ERP, sin cargar
Lato u otras fuentes remotas. Referencia:
[variables Superhero](https://github.com/thomaspark/bootswatch/blob/v5/dist/superhero/_variables.scss).
Usa las mismas capacidades de modo que Darkly: vista previa oscura, toggle bloqueado
y preferencia de cuenta preservada al entrar/salir. No tiene variante clara inventada.

Flatly (2026-12-14) adapta azul pizarra #2c3e50, turquesa, superficies claras
y radios discretos sin degradados; colores semánticos ajustados para contraste.
Referencia: [variables Flatly](https://github.com/thomaspark/bootswatch/blob/v5/dist/flatly/_variables.scss).
`flatly` es la variante clara y `flatly-dark` una adaptación oscura propia del ERP.
Conserva fuente de sistema, densidad y controles; no descarga Lato ni Bootstrap.

Cyborg (2026-12-14) usa negro profundo, grises y azul eléctrico, con verde lima,
violeta y naranja semánticos ajustados para contraste. Admite claro (`cyborg-light`)
y oscuro (`cyborg`), con el toggle y la preferencia de cuenta habituales.
Referencia: [variables Cyborg](https://github.com/thomaspark/bootswatch/blob/v5/dist/cyborg/_variables.scss).
Conserva fuente de sistema y controles compartidos del ERP; no carga Roboto remoto.

Zephyr (2026-12-18) es la plantilla de mayor impacto pedida por el usuario: además
de la paleta índigo (#3459e6) transforma la estructura visual. Temas `zephyr` y
`zephyr-dark` (adaptación oscura propia). Referencias:
[variables Zephyr](https://github.com/thomaspark/bootswatch/blob/v5/dist/zephyr/_variables.scss)
y [estilos Zephyr](https://github.com/thomaspark/bootswatch/blob/v5/dist/zephyr/_bootswatch.scss).

- Barra superior azul de borde a borde; sus menús conservan la superficie del tema.
- Fondo tintado con listas/formularios como hojas elevadas; grupos y notebooks
  elevados, con leyenda en etiqueta azul. Breadcrumbs en recuadro.
- Cajón con la cuadrícula común e iconos sólidos de seis colores por posición, sin
  significado y sin tarjeta blanca alrededor (preferencia del usuario).
- Encabezados de lista en mayúsculas, marca azul en fila seleccionada/bajo el cursor,
  pestaña activa subrayada, foco amplio y pie de diálogo tintado.

Sus reglas están en `src/app/zephyr.css`, aisladas con `@scope` desde un tema Zephyr
hasta cualquier `data-theme` de otra plantilla: no alteran otras plantillas ni sus
vistas previas. En navegadores sin `@scope` se aplica sólo la paleta. Los componentes
aportan anclas `data-slot` (app-header, app-main, app-tile, app-tile-icon, breadcrumbs,
form-group, form-group-legend, notebook, preview-bar) sin cambiar su comportamiento.
Inter se usa sólo si está instalada en el equipo; no se descarga. Se conservan alturas
de controles, densidad, padding de filas y One2many compacto (sin mayúsculas ni sombras
en celdas). Nuevas reglas estructurales de una plantilla deben seguir este aislamiento.

Litera con tratamiento propio (2026-12-19, a petición del usuario: «dale potencia»).
Conserva paleta, IDs `corporate`/`dark` y su condición de predeterminada, por lo que
el cambio alcanza a todo usuario sin otra selección y a pantallas fuera del ERP que usan
`corporate` (acceso). Dirección editorial fiel a Bootswatch Litera, distinta de Zephyr:

- Barra superior blanca con filete azul de 3px, borde inferior y sombra; marca «Lite ERP»
  en serif azul. Fondo tintado y listas/formularios como hojas con sombra suave.
- Serif de sistema (Iowan/Palatino Linotype/Georgia/Cambria, sin descargas) en marca,
  títulos h1, título del diálogo y migaja actual, que funciona como título de la vista.
- Grupos y notebooks como hojas; leyenda en mayúsculas espaciadas color primario.
- Pestañas de notebook en píldora; botón primario con sombra de color y elevación al
  pasar el cursor sólo sin «reducir movimiento».
- Cajón con iconos circulares tintados por posición (seis colores sin significado,
  oscurecidos para contraste; variante clara en oscuro) que se rellenan al pasar el cursor.
- Encabezados de lista en versalitas con filete, filas alternas, marca primaria en fila
  bajo el cursor/seleccionada; One2many (role=table) conserva su formato compacto.
- Foco con anillo suave fuera de celdas, rojo si el campo tiene error; menús y diálogos
  con radio amplio y sombra.

Reglas en `src/app/litera-theme.css`, aisladas con `@scope` igual que Zephyr: se detienen
en vistas previas de otras plantillas. `litera.css` sigue siendo la base común de todas.

Versa con tratamiento propio (2026-12-19, a petición del usuario tras aprobar Litera).
Conserva paleta e IDs `versa`/`versa-dark`. Dirección monocroma de alto contraste: la
«tinta» es el primario (negro en claro, blanco en oscuro), así que todo se invierte con
el modo; los colores semánticos (badges, errores) conservan el suyo.

- Barra superior de papel cerrada por un filete de tinta de 2px; marca en mayúsculas
  espaciadas con un cuadro de tinta. Fondo gris con hojas de marco fino, sin sombras difusas.
- Migaja actual como título en peso 800; Inter/Helvetica sólo si están instaladas.
- Leyenda de grupos como etiqueta de tinta en mayúsculas espaciadas; pestañas de notebook
  como control segmentado con la activa rellena.
- Cajón con cuadros delineados monocromos y sombra dura que se invierten al pasar el cursor.
- Botón primario sólido que pasa a contorno al pasar el cursor; menús que invierten el
  elemento bajo el cursor; menús y diálogos con marco de tinta y sombra dura desplazada.
- Encabezados de lista en mayúsculas espaciadas sobre filete de tinta; fila bajo el cursor
  o seleccionada en gris con marca de tinta. One2many (role=table) conserva su formato.
- Foco con contorno de tinta de 2px separado del campo fuera de celdas; rojo con error.

Reglas en `src/app/versa-theme.css`, aisladas con `@scope` como Litera y Zephyr. El stepper
inspirado en Versa sigue siendo compartido por todos los temas y no cambia.

Tratamiento propio del resto del catálogo (2026-12-19, a petición del usuario tras
Litera y Versa). Cada plantilla conserva paleta e IDs y tiene su hoja aislada con `@scope`;
ninguna estiliza las líneas One2many, que usan la rejilla compartida.

- **Spacelab** (`spacelab-theme.css`): metálica. Barra de acero con degradado y texto
  grabado de borde a borde; hojas biseladas con cabecera cepillada; botones y leyendas con
  brillo; pestañas clásicas unidas al contenido; cajón de squircles brillantes; tablas con
  cabecera degradada y texto en relieve.
- **Darkly** (`darkly-theme.css`, sólo oscuro): plana moderna. Barra azul acero #375a7f con
  filete turquesa; hojas sin sombra; turquesa en migaja actual, leyenda con punto, pestaña
  activa, foco, selección de menús y tablas; cajón de bloques planos con iconos blancos.
- **Superhero** (`superhero-theme.css`, sólo oscuro): angular. Radios cero en hojas, menús,
  diálogos, grupos, pestañas e iconos; filetes naranjas en barra, hojas, menús y diálogos;
  títulos, botones, badges y encabezados en mayúsculas; pestañas tipo carpeta; cajón de
  bloques con base gruesa y tinta por color.
- **Flatly** (`flatly-theme.css`): Flat UI. Barra pizarra con marca verde; sin sombras ni
  bordes en hojas; botones con base presionada; controles con borde de 2px y foco verde;
  leyenda verde; pestaña activa rellena; encabezado de lista relleno con tokens invertidos
  para iconos y casilla; diálogos con tapa pizarra.
- **Cyborg** (`cyborg-theme.css`): tecnológica. Barra negra (blanca en claro) con línea
  eléctrica brillante; marcos finos azulados; etiquetas, pestañas y encabezados en
  mayúsculas espaciadas con brillo; foco y botón primario con halo; iconos de neón
  delineados (paleta oscurecida en claro); cifras tabulares en listas.

La plantilla se guarda por ID del usuario en localStorage de este navegador,
no en la base de datos ni para toda la instalación. No se sincroniza entre equipos.
useSyncExternalStore propaga cambios en la pestaña y eventos storage de otras
pestañas, sin remontar formularios ni descartar borradores. Valores inválidos usan
Litera. Si el navegador rechaza almacenamiento, se aplica en memoria y se informa.
El primer HTML usa Litera y restaura la selección al hidratar; no garantiza ausencia
de destello inicial del tema predeterminado.

El modo preferido mantiene User.darkMode y su servicio actual. Darkly y Superhero
fijan sólo el modo efectivo de la interfaz; su toggle no escribe mientras están activas. Elegir
plantilla no escribe SQL. UserTheme actualiza
html y contenedor, incluidos portales. Temas: corporate/dark para Litera y
spacelab/spacelab-dark para Spacelab, versa/versa-dark para Versa y
darkly para Darkly, superhero para Superhero (sin variante clara); cyborg-light/cyborg para Cyborg; zephyr/zephyr-dark para Zephyr.
Radios de botón/badge y degradados son tokens,
no bifurcaciones por módulo; Zephyr añade su hoja aislada. Catálogo tipado en src/lib/appearance/catalog.ts;
persistencia de navegador en browser-store.ts. Preferencias visuales sin secretos.

## Estilo de campos (2026-12-19)

Preferencia independiente de la plantilla en Ajustes → Apariencia, con vista previa de
cada opción. Se guarda por usuario en localStorage de este navegador (`liteerp:field-style:<id>`),
sin SQL, con el mismo patrón que la plantilla (`src/lib/appearance/field-style.ts`).
UserTheme la publica como `data-field-style` en `<html>`, para alcanzar también portales.
Reglas en `src/app/form-fields.css`, con `@scope` por estilo:

- **Clásico** (predeterminado): sin reglas; cada plantilla dibuja sus controles.
- **Subrayado**: cualquier `[data-form-field]` fuera de celdas, sólo línea inferior (38% de
  contraste del texto), más oscura al pasar el cursor, primario de 2px con foco, roja con
  error y punteada si está deshabilitado. Textareas sin cambio.
- **Rejilla**: sólo dentro de `form-group`. Grupo sin padding ni gaps; cada campo es una
  fila con celda de etiqueta gris (9rem en línea, franja superior en bloque) y celda de
  valor con controles invisibles. Foco: marco primario de 2px en la celda y etiqueta
  resaltada; error: marco rojo y fondo tintado; deshabilitados y `output` con fondo de
  celda bloqueada; botones fantasma (buscar/limpiar) sólo en el campo activo.

No se eligió ocultar los controles en todo el ERP: sin rejilla que los enmarque se pierde
la distinción entre editable y de sólo lectura y el límite visible que exige WCAG 1.4.11.
Excluidos en ambos estilos: celdas One2many (rejilla propia), imagen (`role=group`),
statebar y widget header. Las hojas de plantilla no deben estilizar `data-field-style`.

## Fuentes de estilo

- `src/app/globals.css`: paletas y radios mediante `daisyui/theme`.
- `src/app/litera.css`: botones, controles, etiquetas, tablas, badges y pestañas;
  tipografía de sistema sin fuentes remotas.
- `src/app/litera-theme.css`: tratamiento de componentes exclusivo de Litera (2026-12-19).
- `src/app/versa-theme.css`: tratamiento de componentes exclusivo de Versa (2026-12-19).
- `src/app/{spacelab,darkly,superhero,flatly,cyborg}-theme.css`: tratamiento exclusivo de cada plantilla (2026-12-19).
- `src/app/o2m-grid.css`: rejilla compartida de One2many.
- `src/app/form-fields.css`: estilos de campos Subrayado/Rejilla, importada al final.
- `src/app/zephyr.css`: tratamiento de componentes exclusivo de Zephyr. En dev, si un
  cambio sólo en esta hoja no aparece, guardar también un cambio en globals.css
  (observado el 2026-12-18: la hoja importada quedó en caché).
- `src/components/ui/form/field.styles.ts`: contorno completo y estados de los
  controles compartidos, conservando variables de densidad y tamaños explícitos.
- FormGroup: fondo transparente, borde discreto, sin sombra interior y leyenda
  pequeña. Conserva padding/gaps, fullWidth y anclas de inserción.

Se conservan los IDs `corporate` y `dark` para Litera. El modo sigue siendo
`User.darkMode`; la plantilla usa almacenamiento de navegador descrito arriba.
Los portales en body (filtros, selectores, modales, alertas
y toasts) heredan el tema global.

## Contratos conservados

Los estados de formularios usan un stepper horizontal inspirado en Versa desde
2026-12-13, en todos los temas. Círculos numerados y conectores neutros; sólo actual
resaltado, sin suponer historial completado. El componente es compartido e
independiente de la selección de la plantilla Versa.
Accesibilidad, valores y readonly en [FormView](../src/components/ui/form/FormView.md#fieldselect-statebar).

Controles con borde completo y radio discreto; hover, foco visible y error mantienen
su distinción. Deshabilitados usan superficie atenuada. No se reclasifican campos
por permisos ni se modifica RHF, validación o guardado. Sans de sistema en la
operación; el serif editorial queda en la introducción de la demostración.

Las celdas de registros de ListView comparten color pleno y peso normal, sin folio en
negrita ni columnas atenuadas (2026-12-18, a petición del usuario); Selection con
`colors` y badges conservan su color.

Las reglas comunes usan capas de Tailwind y conservan variantes de componentes.
No agregan `!important`, alturas universales o padding de filas. No usar `table!`.

One2many como hoja de cálculo (2026-12-19, a petición del usuario): en ancho de tabla
(contenedor `o2m` ≥ 48rem) las líneas son una rejilla igual en todas las plantillas; sólo
los colores salen de los tokens del tema. `src/app/o2m-grid.css`, anclado en
`data-o2m-grid`, `data-o2m-cell` y `data-o2m-rownum` de FieldOne2many, con especificidad
suficiente para ganar a las hojas de plantilla, sin `!important`:

- Líneas de rejilla en todas las celdas, encabezado y columna # grises como en Excel;
  filas de 32px.
- Controles invisibles: sin borde, fondo, radio, sombra ni contorno en ningún estado; el
  control llena la celda. Iconos y botones fantasma (buscar, limpiar, calendario, flecha
  del select) sólo en la fila bajo el cursor o con foco; siguen siendo enfocables.
- Celda con foco enmarcada en el primario (2px interior) y su número de fila resaltado;
  celda con error en rojo con fondo tintado, también con foco.
- Filas con `colspan` (sublíneas y vacío) conservan su padding. En ancho angosto se
  mantiene la disposición apilada sin cambios. Las hojas de plantilla no deben estilizar
  `[data-o2m-grid]`.

Conservar medidas de imágenes, textareas, header/statebar/auditoría, etiquetas inline
de 7rem con gap de 8px, captura izquierda/información derecha y títulos encima de
grupos. La demostración sigue disponible como referencia sin datos reales.

## Verificación

TypeScript, ESLint focalizado y compilación directa de CSS con Tailwind/DaisyUI.
No equivale a revisión visual. El usuario comprueba en navegador claro/oscuro,
listas/formularios, filas, errores/foco, modales y filtros. Sin build de aplicación
o regresiones de negocio por este cambio visual. Aceptación en estado-proyecto.md.
