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

## Decimales visibles (2026-12-19)

- `decimals`: mínimo visible; por defecto 2, o la escala si es menor. `decimals={0}` muestra
  `18.000000` como `18`. Los dígitos significativos adicionales siempre se ven: `16.1234`.
- `round`: sólo para valores calculados y readonly, como un costo promedio; redondea el texto.
- Mientras se escribe se respeta el texto; al salir vuelve la presentación. El valor del
  formulario y el guardado siguen exactos, y enfocar sin editar no lo cambia.
- Cantidades con UdM: `FieldQuantity` de Productos toma los decimales de la fracción mínima de
  la unidad (`unit="uomId"` o `product="productId"`); en líneas, `render={quantityCell}`.

No admite moneda, cálculo, separador de miles ni `mode="display"`. Ejemplo funcional RHF/Zod:
`/sample#field-decimal`. Contrato completo: [Campos decimales](../../../../docs/campos-decimales.md).
