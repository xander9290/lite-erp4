# FieldDecimal

Control de texto decimal exacto integrado con React Hook Form y `Fields.Decimal`.
Conserva `string | null` como contrato de formulario; durante la edición puede
contener un borrador inválido para que Zod muestre el error. No usar `FieldNumber`
para valores Decimal persistentes: ese componente trabaja con números JavaScript.

```tsx
<FieldDecimal<Values> name="cantidad" direction="inline" />
```

Dentro de `FormLayout model`, hereda `label`, `required`, `precision` y `scale`
del campo publicado. Fuera del contrato, indicar precisión y escala explícitas
(fallback del control: 38 y 6). El esquema del formulario debe usar
`Fields.Decimal(...).schema` con la misma configuración.

Usa `type="text"`, `inputMode="decimal"` y `autoComplete="off"`, con estilos,
labels, foco, errores accesibles y bloqueo del formulario compartidos. Al salir,
normaliza sólo las entradas válidas; no redondea ni reemplaza el borrador inválido.
`onChange` devuelve texto. `readOnly` conserva el valor; los campos sin permiso de
lectura no se renderizan y los de escritura restringida permanecen bloqueados.

No admite tipo numérico, moneda, cálculo, `mode="display"` o formateo regional en
esta versión. Un input estrecho permite desplazar su texto al editar; no cambia
la precisión almacenada. Ejemplo funcional RHF/Zod: `/sample#field-decimal`.
Contrato completo: [Campos decimales](../../../../docs/campos-decimales.md).

Pendiente solicitado el 2026-12-06: formato visual configurable desde TSX,
independiente de precision/scale, conservando el valor exacto y mostrando toda su
precisión al editar. Todavía no hay props para esa presentación. Alcance y
criterios en [el pendiente](../../../../docs/campos-decimales.md#pendiente-formato-de-fielddecimal-2026-12-06).
