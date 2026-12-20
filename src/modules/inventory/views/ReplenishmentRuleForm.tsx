"use client";
import { useFormContext, useWatch } from "react-hook-form";
import ModelForm from "@/components/modules/ModelForm";
import FormGroup from "@/components/ui/form/FormGroup";
import ReplenishmentSnapshot from "./ReplenishmentSnapshot";
import FieldQuantity from "@/modules/product/components/FieldQuantity";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldSelect from "@/components/ui/form/FieldSelect";
import type { ModelClientConfig } from "@/lib/modules/config";
function RuleFields({ id }: { id?: string }) {
  const { control } = useFormContext();
  const method = useWatch({ control, name: "supplyMethod" }), productId = useWatch({ control, name: "productId" });
  return <>
    <div className="col-span-full"><h2 className="text-2xl font-semibold">Regla de reabastecimiento</h2></div>
    <FormGroup legend="Configuración">
      <FieldMany2One name="companyId" direction="inline" />
      <FieldMany2One name="warehouseId" direction="inline" />
      <FieldMany2One name="productId" direction="inline" />
      <FieldQuantity name="minimumQuantity" product="productId" direction="inline" />
      <FieldQuantity name="maximumQuantity" product="productId" direction="inline" />
      <FieldSelect name="supplyMethod" direction="inline" />
      {method === "transfer" && <FieldMany2One name="sourceWarehouseId" direction="inline" />}
      <FieldBoolean name="active" direction="inline" />
    </FormGroup>
    <FormGroup legend="Sugerencia actual">
      <ReplenishmentSnapshot id={id} productId={productId} />
    </FormGroup>
    <p className="col-span-full text-sm text-base-content/70">Disponible + traslados enviados pendientes de recibir. Recepción y cuarentena no cuentan como disponibles. Al alcanzar el mínimo se sugiere reponer hasta el máximo. No reserva ni crea documentos. Los abastecedores configurables pertenecen a la sucursal activa.</p>
  </>;
}
export default function ReplenishmentRuleForm({ config, id }: { config: ModelClientConfig; id?: string }) { return <ModelForm config={config} id={id}><RuleFields id={id} /></ModelForm>; }
