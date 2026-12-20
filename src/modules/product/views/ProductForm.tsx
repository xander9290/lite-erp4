"use client";

import { useWatch } from "react-hook-form";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldImage from "@/components/ui/form/FieldImage";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldRelationTag from "@/components/ui/form/FieldRelationTag";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import FormMediaLayout from "@/components/ui/form/FormMediaLayout";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import Stack from "@/components/ui/form/Stack";
import FieldQuantity from "../components/FieldQuantity";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { FormValues } from "@/lib/orm/model";
import type { Product } from "../models/product";

type Values = FormValues<typeof Product>;

export default function ProductForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <ProductFields />
    </ModelForm>
  );
}

function ProductFields() {
  const canPurchase = useWatch<Values>({ name: "canPurchase" });
  const canSell = useWatch<Values>({ name: "canSell" });
  const type = useWatch<Values>({ name: "type" });
  return (
    <>
      <div className="col-span-full min-w-0">
        <FieldText<Values> name="name" widget="header" placeholder="Nuevo producto" />
      </div>
      <FormGroup id="general" legend="Datos generales">
        <FormMediaLayout
          id="productMedia"
          media={<FieldImage<Values> name="image" widget="avatar" shape="squared" label="" />}
        >
          <FieldText<Values> name="name" direction="inline" />
          <FieldText<Values> name="sku" label="SKU" direction="inline" />
          <FieldText<Values> name="barcode" direction="inline" />
        </FormMediaLayout>
      </FormGroup>
      <FormGroup id="classification" legend="Clasificación y políticas">
        <FieldSelect<Values> name="type" direction="inline" />
        <FieldMany2One<Values> name="categoryId" direction="inline" />
        <FieldMany2One<Values> name="uomId" direction="inline" />
        <Stack id="policies">
          <FieldBoolean<Values> name="canPurchase" />
          <FieldBoolean<Values> name="canSell" />
          <FieldBoolean<Values> name="active" />
        </Stack>
      </FormGroup>

      <Notebook id="productInfo" defaultPage="details" label="Información del producto">
        <NotebookPage name="details" label="Descripción" className="p-1">
          <FormGroup id="productDescription" legend="Descripción">
            <FieldText<Values> name="description" widget="long" label="" aria-label="Descripción" />
          </FormGroup>
          <FormGroup id="manufacturer" legend="Fabricante">
            <FieldText<Values> name="brand" direction="inline" />
            <FieldText<Values> name="manufacturerReference" label="Referencia" direction="inline" />
          </FormGroup>
          <FormGroup id="fiscal" legend="Datos fiscales">
            <FieldText<Values> name="satCode" direction="inline" inputMode="numeric" placeholder="8 dígitos" />
          </FormGroup>
        </NotebookPage>
        <NotebookPage name="purchase" label="Compra" className="p-1">
          <FormGroup id="purchaseTaxes" legend="Impuestos de compra">
            {canPurchase === false && (
              <p className="text-sm text-base-content/70">Este producto está marcado como no comprable.</p>
            )}
            <FieldRelationTag<Values> name="purchaseTaxIds" label="" aria-label="Impuestos de compra" />
          </FormGroup>
          <FormGroup id="purchaseInfo" legend="Notas para compra">
            <FieldText<Values> name="purchaseNotes" widget="long" label="" aria-label="Notas para compra" />
          </FormGroup>
        </NotebookPage>
        <NotebookPage name="sale" label="Venta" className="p-1">
          <FormGroup id="saleTaxes" legend="Impuestos de venta">
            {canSell === false && (
              <p className="text-sm text-base-content/70">Este producto está marcado como no vendible.</p>
            )}
            <FieldRelationTag<Values> name="saleTaxIds" label="" aria-label="Impuestos de venta" />
          </FormGroup>
          <FormGroup id="saleInfo" legend="Notas para venta">
            <FieldText<Values> name="saleNotes" widget="long" label="" aria-label="Notas para venta" />
          </FormGroup>
        </NotebookPage>
        <NotebookPage name="packagings" label="Empaques">
          <FieldOne2many
            name="packagingIds"
            label=""
            aria-label="Empaques"
            addLabel="Agregar empaque"
            emptyText={type === "service" ? "Los servicios no llevan empaques." : "Todavía no hay empaques."}
            canCreate={type !== "service"}
            footer={
              <p className="text-sm text-base-content/70">
                Indica cuántas unidades del producto contiene cada empaque; por ejemplo, Caja con 12. Las existencias se
                conservan siempre en la UdM del producto.
              </p>
            }
          >
            <FieldOne2many.Column name="name" />
            <FieldOne2many.Column name="quantity" align="right" render={({ cellProps }) => <FieldQuantity {...cellProps} unit="uomId" />} />
            <FieldOne2many.Column name="barcode" />
            <FieldOne2many.Column name="active" />
          </FieldOne2many>
        </NotebookPage>
      </Notebook>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </>
  );
}
