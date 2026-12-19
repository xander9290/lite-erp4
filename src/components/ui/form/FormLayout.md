# FormLayout y densidad

La apariencia compartida usa la adaptación Litera desde 2026-12-13: controles con
borde completo y grupos transparentes sin sombra, conservando medidas y densidades.
Contrato en [Apariencia Litera](../../../../docs/apariencia-litera.md).

FormLayout aporta un formulario y su contexto RHF, validadores de Fields,
reacciones y revelado de errores en Notebook. Conserva `autoComplete="off"`.
FormView y ModelForm lo reutilizan.

## Distribución de información y captura

Convención de composición (2026-12-12): en formularios que separen consulta y
captura, declarar los campos de captura a la izquierda y la información a la
derecha. La clasificación expresa la función prevista del campo; no se calcula
con permisos ni con su readOnly/disabled efectivo. Un campo de captura bloqueado
por permisos conserva la posición, al igual que los que dejan de editarse al
cambiar de estado. Las condiciones de visibilidad del negocio se conservan.
Las colecciones de líneas permanecen debajo a todo el ancho. En una sola columna
se mantiene el orden de composición. No introduce una prop ni un clasificador
automático: se aplica en la vista de cada formulario. Inventario lo aplica en
sus documentos de captura y catálogos; si sólo hay captura, conserva un grupo
a la izquierda, sin fabricar información para llenar la otra columna. Por
petición del usuario, Tipos de operación reparte captura por función en dos
grupos (Datos generales y Configuración del flujo) para reducir altura. Las
consultas puras sin name Text mantienen su presentación informativa.

El título del registro se coloca antes de los grupos, en un contenedor
`col-span-full min-w-0`, usando `FieldText name="name" widget="header"` si hay
un name Text. El widget header sólo presenta texto: para un nombre capturable
se mantiene además la entrada editable dentro del grupo de captura, reflejada
en el título; los folios automáticos sólo necesitan el encabezado. Se conservan
las restricciones originales. No crear campos ni convertir identificadores de
otro tipo sólo para obtener un encabezado.

## Densidad opcional

Los tres componentes admiten `density="normal" | "compact"`. El valor por defecto
es `normal`; los formularios existentes conservan su presentación.

```tsx
<ModelForm config={config} id={id} density="compact">
  <FormGroup legend="Contacto">
    <FieldText name="name" direction="inline" />
    <FieldText name="emails" direction="inline" />
  </FormGroup>
</ModelForm>
```

En formularios manuales se declara igual en FormView o FormLayout, junto a sus
props habituales (`methods`, `onSubmit`, etc.).

Compact modifica las medidas compartidas:

- Inputs de texto, número, fecha, Many2one y selects: 2rem (32px con raíz de 16px).
- Etiquetas y texto de controles conservan sus 14px habituales.
- FormGroup: padding de 12px y separación de 8px entre hijos.
- FormMediaLayout, Stack, páginas de Notebook y grilla predeterminada de FormLayout:
  separación de 8px. FormView ya separa sus grupos por 8px.
- Fields con label en bloque: separación de 4px. En línea mantienen label de
  7rem, gap de 8px y alineación vertical centrada.
- Radios de FieldSelect: mínimo de 32px, padding horizontal de 8px y vertical de 4px.
- FieldBoolean: fila mínima de 32px, conservando el tamaño del switch.
- FieldRelationTag: buscador/acciones de 24px dentro de un control de mínimo 32px;
  las etiquetas siguen envolviendo y el control crece cuando lo necesita.

Textareas conservan su altura multilínea, y las imágenes, botones de guardado,
statebar, menús y auditoría mantienen sus dimensiones. Las clases explícitas de
tamaño de un consumidor siguen aplicando; las celdas One2many conservan su diseño
compacto propio. El control de densidad no sustituye layouts personalizados.

La implementación usa variables CSS locales a cada `<form>`, sin contexto React
nuevo. Cada formulario inicializa o restablece sus variables: un formulario
independiente en un portal elige su propia densidad. No cambia validación,
permisos, revisión, guardado ni borradores. Cambiar density no remonta los Fields.

Demo RHF/Zod `/sample#form-density`: selector normal/compact, texto, radios,
select, número, fecha, Many2one y Many2many con datos ficticios, booleano, imagen
readonly, Stack y Notebook. Validación local sin persistencia ni subidas.
