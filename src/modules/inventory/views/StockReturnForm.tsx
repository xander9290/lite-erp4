"use client";
import { useWatch } from "react-hook-form";
import ModelForm from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import FormGroup from "@/components/ui/form/FormGroup";
import FormHeader from "@/components/ui/form/FormHeader";
import FormButton from "@/components/ui/form/FormButton";
import FieldText from "@/components/ui/form/FieldText";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldQuantity from "@/modules/product/components/FieldQuantity";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import type { ModelClientConfig } from "@/lib/modules/config";
import { InventoryStockreturnActions as actions } from "@/generated/orm/actions/inventory/InventoryStockreturn.actions";

function Fields() {
  const draft = useWatch({ name: "state" }) === "draft", customer = useWatch({ name: "type" }) === "customer";
  return <>
    <ModelRelatedLinks><ModelRelationLink name="operationIds" label="Documento de inventario" /></ModelRelatedLinks>
    <FormHeader>
      <FormButton action={actions.confirmar} invisible={!draft} confirm="¿Confirmar esta devolución? Se actualizarán existencias y valoración. El original se conserva y la devolución quedará inmutable." />
      <FormButton action={actions.cancelar} invisible={!draft} variant="secondary" />
      <FieldSelect name="state" widget="statebar" readOnly />
    </FormHeader>
    <div className="col-span-full min-w-0"><FieldText name="name" widget="header" /></div>
    <FormGroup legend="Devolución vinculada">
      <FieldMany2One name="originalMovementId" readOnly={!draft} direction="inline" />
      <FieldQuantity name="quantity" unit="uomId" readOnly={!draft} direction="inline" />
      <FieldMany2One name="locationId" invisible={customer} readOnly={!draft} direction="inline" />
      <FieldText name="reason" widget="long" readOnly={!draft} direction="inline" />
      <p className="text-sm text-base-content/70">Una devolución por movimiento original; puedes devolver una parte y crear otra después. Cliente: ingreso siempre a cuarentena al costo de su entrega original, con liberación posterior. Proveedor: salida al AVCO vigente desde Recepción, una ubicación interna o Cuarentena del almacén original. Administrador confirma; Auxiliar prepara. No genera abonos ni reembolsos comerciales.</p>
    </FormGroup>
    <FormGroup legend="Información de la devolución">
      <FieldSelect name="type" readOnly direction="inline" />
      <FieldMany2One name="companyId" readOnly direction="inline" />
      <FieldMany2One name="warehouseId" readOnly direction="inline" />
      <FieldMany2One name="productId" readOnly direction="inline" />
      <FieldMany2One name="uomId" readOnly direction="inline" />
      <FieldDate name="confirmedAt" type="datetime" readOnly direction="inline" />
    </FormGroup>
  </>;
}
export default function StockReturnForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return <ModelForm config={config} id={id}><Fields /></ModelForm>;
}
