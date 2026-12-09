# Campos decimales exactos

Implementado el 2026-12-03 por el caso de cantidades y costos de inventario.
`Fields.Decimal` conserva cadenas decimales en Zod, modelos, formularios,
acciones, `context.env`, respuestas e historial. Prisma usa `Decimal` y PostgreSQL
`NUMERIC(precision, scale)`. No convertir esos valores a `number`, `parseFloat`
o `Number` para calcular o comparar: se perderían dígitos antes del guardado.

```ts
cantidad = Fields.Decimal({
  label: "Cantidad",
  precision: 24,
  scale: 6,
  required: true,
  default: "1",
  min: "0.000001",
  tracking: true,
});
```

`precision` y `scale` son obligatorios: de 1 a 38 dígitos totales, y de 0 a
`precision` posiciones fraccionarias. La parte entera tiene hasta
`precision - scale` dígitos; cero no consume esa capacidad. Por ejemplo,
`Decimal(3,3)` admite `"0.999"` pero rechaza `"1"`.

`min`, `max` y los defaults son cadenas, con los mismos límites del campo.
La comparación es exacta; no se convierte a punto flotante. Defaults inválidos,
límites invertidos y configuraciones inválidas se rechazan. Los defaults literales
se normalizan también en los metadatos; las fábricas se validan al invocarlas,
pero siguen sin ser serializables por el generador de módulos.

## Entrada y salida

Se admite signo menos y punto decimal, sin separadores de miles. Se eliminan
espacios exteriores y ceros iniciales; se completa la escala con ceros:

| Entrada con escala 6 | Resultado |
| --- | --- |
| `" 001.25 "` | `"1.250000"` |
| `"-.1"` | `"-0.100000"` |
| `"-0.000000"` | `"0.000000"` |
| `"9007199254740993.123456"` | Mismos dígitos |
| `"1.2300000"` | `"1.230000"` (sólo sobran ceros) |
| `"1.1234567"` | Error, sin redondear |
| `"1e-6"`, `"1,000"`, `1.25` | Error |

Vacío o `null` producen `null` si es opcional, y error si es obligatorio.
Se limita la entrada a 160 caracteres. Los objetos Prisma Decimal se convierten
en el repositorio, nunca se aceptan como entradas HTTP ni llegan como objetos a
RHF/JSON. La lectura tampoco redondea si la base contiene una escala incompatible.

## Presentación y consultas

`ModelForm`, `eject:view`, scaffold, columnas editables One2many y parámetros de
acciones eligen `FieldDecimal`. Hereda etiqueta, obligatoriedad, precisión,
escala y restricciones de acceso. El control conserva texto mientras se escribe;
normaliza al salir sólo si el valor cabe. Zod conserva la responsabilidad de
validar el borrador completo. Contrato en
[FieldDecimal](../src/components/ui/form/FieldDecimal.md) y demo RHF/Zod en
`/sample#field-decimal`.

Las listas publican `type: "decimal"`, con igualdad, desigualdad, comparaciones,
rangos y vacío. Filtros, dominios y grupos envían cadenas a Prisma; SQL realiza
el orden y las comparaciones numéricos. La agrupación requiere el opt-in habitual
`groupable`. Las dependencias de `displayName`, incluidas rutas autorizadas,
reciben cadenas. Los adaptadores declarativos y los generados con `orm:bind`
serializan los valores de la misma manera.

La presentación de una columna Decimal conserva todos los dígitos y se alinea
a la derecha por defecto. Desde el 2026-12-06, `format: "number"|"currency"` y
`decimals` aplican formato y redondeo visual exactos con BigInt, sin convertir el
valor a Number; mitades alejándose de cero y hasta doce decimales de presentación.
Sin formato explícito se conserva la cadena original. Exportación y valor
persistido no cambian al formatear. Caso: importes MXN de Inventory a dos decimales
y AVCO mostrado a seis con cálculo interno a doce.

Decimal no admite todavía compute, related ni uniqueTogether; sí unique
individual. Declarar el campo no implementa AVCO ni conversiones UdM: el cálculo
de Inventory vive en su modelo/servicio con sus reglas y límites.

## Pendiente: formato de FieldDecimal (2026-12-06)

Solicitado por el usuario como pendiente; sin implementar. El control de formulario
todavía no ofrece formato o decimales de presentación independientes. Las opciones
format/decimals de las columnas de lista descritas arriba no son props disponibles
en FieldDecimal. Su precision/scale actual regula normalización y precisión, no
una presentación separada. No reducir scale en el modelo/BD para ocultar ceros.

Ampliación prevista: configurar presentación desde TSX, manteniendo el valor exacto
como cadena. Caso Inventory: importes MXN a dos decimales; cantidades según UdM,
como cero para piezas o tres para milésimas, sin imponer tres cuando la unidad
permita fracciones más finas. Costo unitario y AVCO admiten presentación con más
decimales. Nombre y opciones de la API aún por definir; no documentar props como
implementadas hasta incorporarlas al control.

Criterios de aceptación:

- Mostrar el formato elegido en reposo/readonly y la precisión completa al editar.
- Redondeo visual exacto, sin Number(value), conservando la cadena de RHF y el
  valor guardado; foco/blur sin edición no cambia el valor ni ensucia el formulario.
- Conservar borradores inválidos, validación de servidor, nulabilidad, errores,
  permisos y bloqueo del formulario. Cambiar presentación no altera quantityStep,
  min/max, precisión de captura, cálculos ni exportaciones.
- Mantener el comportamiento actual cuando no se configure formato. Incorporar
  ejemplo RHF/Zod en /sample y pruebas de valores con más decimales que los visibles,
  números grandes, readonly y transición entre edición/presentación sin pérdida.

No requiere una migración por sí misma ni cambia las reglas de AVCO.

## Importación y esquema

Transfer admite valores Decimal en catálogos habilitados explícitamente. Las
celdas XLSX deben ser texto: las celdas numéricas se rechazan porque Excel podría
haber perdido precisión. CSV y XLSX exportan cadenas; los negativos válidos de
columnas Decimal conservan el signo al volver a importar, manteniendo protección
de fórmulas para el resto del contenido. Al abrir un CSV con Excel, importar esas
columnas como texto; XLSX ya las exporta como texto.

Agregar un Decimal a un modelo sigue el flujo `orm:sync --plan`, revisión y
sincronización. Cambiar tipo, precisión o escala de una columna existente sigue
rechazado por el flujo aditivo; no se convirtió ningún campo previo ni se aplicó
DDL a las tablas del ERP por esta mejora.

## Verificación

`test:orm` incluye los casos de normalización, límites exactos, serialización,
generación, filtros, proyecciones y transferencia. `test:form-model` comprueba
restricciones de lectura/escritura del control y conservación de dígitos.
`npm run test:decimal:integration` genera un cliente Prisma temporal, crea un
esquema aleatorio en la base de desarrollo y lo elimina al terminar. Comprueba
NUMERIC(24,6), servicios, lectura, actualización, listas, grupos, adaptador
generado, historial, entradas rechazadas y rollback. No cambia tablas del ERP.
La ejecución es local; no acredita otra máquina o producción.
