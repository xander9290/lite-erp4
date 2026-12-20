"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Fields } from "@/lib/orm/fields";
import FormLayout from "@/components/ui/form/FormLayout";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldDecimal from "@/components/ui/form/FieldDecimal";

const fields = {
  cantidad: Fields.Decimal({ label: "Cantidad", precision: 24, scale: 6, required: true, min: "0.000001" }),
  costo: Fields.Decimal({ label: "Costo unitario", precision: 24, scale: 6, min: "0" }),
  precio: Fields.Decimal({ label: "Precio", precision: 24, scale: 6, min: "0" }),
};
const schema = z.strictObject({ cantidad: fields.cantidad.schema, costo: fields.costo.schema, precio: fields.precio.schema });
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;
const defaults: Input = { cantidad: "18.000000", costo: "9007199254740993.123456", precio: "16.100000" };

export default function DecimalSample() {
  const methods = useForm<Input, unknown, Output>({ resolver: zodResolver(schema), defaultValues: defaults });
  const [result, setResult] = useState<Output | null>(null);
  return <section id="field-decimal" className="card min-w-0 scroll-mt-6 border border-base-300 bg-base-100 p-4 sm:p-6">
    <h2 className="text-xl font-semibold">Decimales exactos</h2>
    <p className="my-3 text-sm">Valores de texto con hasta seis decimales. Usa punto decimal; los dígitos adicionales se rechazan sin redondear. Cantidad no muestra decimales de relleno y Precio muestra dos; si escribes más cifras, se conservan a la vista. Este ejemplo valida localmente y no guarda registros.</p>
    <FormLayout methods={methods} model={{ fields }} onSubmit={values => { setResult(values); methods.reset(values); }}>
      <FormGroup><FieldDecimal<Input> name="cantidad" decimals={0} direction="inline" /><FieldDecimal<Input> name="costo" direction="inline" /><FieldDecimal<Input> name="precio" direction="inline" /></FormGroup>
      <div className="col-span-full flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary">Validar decimales</button>
        <button type="button" className="btn btn-ghost" onClick={() => { methods.reset(defaults); setResult(null); }}>Restablecer decimales</button>
      </div>
    </FormLayout>
    {result && <pre role="status" className="mt-3 overflow-x-auto rounded bg-base-200 p-3 text-sm">{JSON.stringify(result, null, 2)}</pre>}
  </section>;
}
