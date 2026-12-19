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

## Fuentes de estilo

- `src/app/globals.css`: paletas y radios mediante `daisyui/theme`.
- `src/app/litera.css`: botones, controles, etiquetas, tablas, badges y pestañas;
  tipografía de sistema sin fuentes remotas.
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
No agregan `!important`, alturas universales o padding de filas. One2many conserva
32px y 2px por lado en tabla, disposición apilada y borde de celdas transparente
en reposo, visible al hover/foco/error. No usar `table!`.

Conservar medidas de imágenes, textareas, header/statebar/auditoría, etiquetas inline
de 7rem con gap de 8px, captura izquierda/información derecha y títulos encima de
grupos. La demostración sigue disponible como referencia sin datos reales.

## Verificación

TypeScript, ESLint focalizado y compilación directa de CSS con Tailwind/DaisyUI.
No equivale a revisión visual. El usuario comprueba en navegador claro/oscuro,
listas/formularios, filas, errores/foco, modales y filtros. Sin build de aplicación
o regresiones de negocio por este cambio visual. Aceptación en estado-proyecto.md.
