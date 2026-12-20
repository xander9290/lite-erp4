"use client";
import ModelForm from "@/components/modules/ModelForm";
import ModelRelatedLinks, { ModelRelationLink } from "@/components/modules/ModelRelatedLinks";
import type { ModelClientConfig } from "@/lib/modules/config";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldText from "@/components/ui/form/FieldText";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldQuantity from "@/modules/product/components/FieldQuantity";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldDate from "@/components/ui/form/FieldDate";
/** Presentation is readonly even for superusers; model guards independently enforce immutability. */
export default function LedgerForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  const readonly = { ...config, capabilities: { ...config.capabilities, read: config.capabilities?.read ?? false, create: false, write: false, unlink: false, move: false } };
  if (config.id === "inventory.movement") return <ModelForm config={readonly} id={id}>
    <ModelRelatedLinks><ModelRelationLink name="returnIds" label="Devoluciones vinculadas" /><ModelRelationLink name="valueAdjustmentIds" label="Correcciones de valor" /><ModelRelationLink name="recoveryIds" label="Recuperaciones de baja" /></ModelRelatedLinks>
    <FormGroup legend="Movimiento confirmado">
    <FieldMany2One name="operationId" readOnly direction="inline" />
    <FieldMany2One name="productId" readOnly direction="inline" />
    <FieldMany2One name="uomId" readOnly direction="inline" />
    <FieldSelect name="type" readOnly direction="inline" />
    <FieldText name="sourceName" readOnly direction="inline" />
    <FieldText name="destinationName" readOnly direction="inline" />
    <FieldQuantity name="quantity" unit="uomId" readOnly direction="inline" />
    <FieldDecimal name="unitCost" readOnly round direction="inline" />
    <FieldDecimal name="value" readOnly round direction="inline" />
    <FieldDate name="confirmedAt" type="datetime" readOnly direction="inline" />
  </FormGroup></ModelForm>;
  return <ModelForm config={readonly} id={id} />;
}
