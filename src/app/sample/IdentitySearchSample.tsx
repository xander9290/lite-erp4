"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import ListView from "@/components/ui/list/ListView";
import FormLayout from "@/components/ui/form/FormLayout";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import { sampleIdentityList, sampleIdentityLookup, sampleUnitCandidates } from "./identity-search.actions";

const schema = z.object({ productId: z.string().nullable().refine(Boolean, "Selecciona un producto."), uomId: z.string().nullable().refine(Boolean, "Selecciona una unidad.") });
type Values = z.infer<typeof schema>;

export default function IdentitySearchSample() {
  const methods = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { productId: "identity-drill", uomId: "unit-old" } });
  return <section id="identity-search" className="card space-y-4 border border-base-300 bg-base-100 p-5">
    <h2 className="text-xl font-semibold">Búsqueda por SKU o nombre</h2>
    <p>Datos ficticios sin persistencia. En Nombre → Contiene, busca -001 o Taladro. El buscador general y el selector encuentran por los mismos componentes.</p>
    <ListView model="IdentitySearchDemo" title="Productos de demostración" columns={[{ field: "name", label: "Nombre", type: "text", identityFilter: true, sortable: false }, { field: "sku", label: "SKU", type: "text", filterable: false, sortable: false }]} searchFields={["sku", "name"]} load={sampleIdentityList} create={false} delete={false} paramPrefix="identityDemo" />
    <FormLayout methods={methods} onSubmit={() => undefined}>
      <FieldMany2One<Values> name="productId" label="Producto por SKU o nombre" load={sampleIdentityLookup} direction="inline" required />
      <FieldMany2One<Values> name="uomId" label="Unidad conservada" load={sampleUnitCandidates} direction="inline" required />
      <p className="text-sm">La unidad inactiva conserva su etiqueta; al buscar unidades nuevas sólo aparece Pieza.</p>
      <button type="button" className="btn btn-sm" onClick={() => methods.reset({ productId: "identity-drill", uomId: "unit-old" })}>Reabrir selección por ID</button>
    </FormLayout>
  </section>;
}
