"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Fields } from "@/lib/orm/fields";
import FormLayout from "@/components/ui/form/FormLayout";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldDate from "@/components/ui/form/FieldDate";

const fields = {
  fecha: Fields.Date({ label: "Fecha del documento", required: true }),
  opcional: Fields.Date({ label: "Fecha opcional" }),
};
const schema = z.strictObject({ fecha: fields.fecha.schema, opcional: fields.opcional.schema });
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;
const defaults: Input = { fecha: "2026-12-04", opcional: null };

export default function CalendarDateSample() {
  const methods = useForm<Input, unknown, Output>({ resolver: zodResolver(schema), defaultValues: defaults });
  const [result, setResult] = useState<Output | null>(null);
  return <section id="calendar-date" className="card min-w-0 scroll-mt-6 border border-base-300 bg-base-100 p-4 sm:p-6">
    <h2 className="text-xl font-semibold">Fechas sin hora</h2>
    <p className="my-3 text-sm">El día del documento se conserva sin conversión de zona horaria. La validación es local; este ejemplo no guarda registros.</p>
    <FormLayout methods={methods} model={{ fields }} onSubmit={values => { setResult(values); methods.reset(values); }}>
      <FormGroup><FieldDate<Input> name="fecha" type="date" direction="inline" /><FieldDate<Input> name="opcional" type="date" direction="inline" /></FormGroup>
      <div className="col-span-full flex flex-wrap gap-2">
        <button type="submit" className="btn btn-primary">Validar fechas sin hora</button>
        <button type="button" className="btn btn-ghost" onClick={() => { methods.reset(defaults); setResult(null); }}>Restablecer fechas</button>
      </div>
    </FormLayout>
    {result && <pre role="status" className="mt-3 overflow-x-auto rounded bg-base-200 p-3 text-sm">{JSON.stringify(result, null, 2)}</pre>}
  </section>;
}
