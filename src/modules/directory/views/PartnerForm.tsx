"use client";

import { useWatch } from "react-hook-form";
import ModelForm, {
  ModelExtensions,
  ModelChildCollections,
} from "@/components/modules/ModelForm";
import FormGroup from "@/components/ui/form/FormGroup";
import FormMediaLayout from "@/components/ui/form/FormMediaLayout";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldImage from "@/components/ui/form/FieldImage";
import FieldNumber from "@/components/ui/form/FieldNumber";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { FormValues } from "@/lib/orm/model";
import type { Partner } from "../models/partner";
import Stack from "@/components/ui/form/Stack";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldRelationTag from "@/components/ui/form/FieldRelationTag";
import FieldOne2many from "@/components/ui/form/FieldOne2many";

type Values = FormValues<typeof Partner>;

/**
 * Vista expulsada con eject:view: edita libremente la maquetación.
 * ModelForm aporta carga, guardado, recarga, breadcrumbs, historial y eliminación.
 */
export default function PartnerForm({
  config,
  id,
}: {
  config: ModelClientConfig;
  id?: string;
}) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <FormGroup legend="Datos personales" id="contact">
        <FormMediaLayout
          media={
            <FieldImage<Values>
              name="image"
              widget="avatar"
              shape="squared"
              label=""
            />
          }
          id="formMedia"
        >
          <FieldSelect<Values>
            name="partnerType"
            direction="inline"
            type="optional"
            label=""
          />
          <FieldText<Values> name="name" direction="inline" />
          <FieldText<Values> name="emails" direction="inline" />
          <FieldText<Values> name="phones" direction="inline" widget="phone" />
        </FormMediaLayout>
        <Stack id="fiscalData">
          <FieldText<Values> name="vat" direction="inline" />
          <FieldText<Values> name="curp" direction="inline" />
        </Stack>
        <FieldRelationTag<Values> name="activityIds" direction="inline" />
        <FieldRelationTag<Values> name="tagIds" direction="inline" />
        <Stack>
          <FieldBoolean<Values> name="isCustomer" />
          <FieldBoolean<Values> name="isSupplier" />
          <FieldBoolean<Values> name="active" />
        </Stack>
      </FormGroup>
      <FormGroup legend="Dirección" id="address">
        <FieldText<Values> name="street" direction="inline" />
        <Stack>
          <FieldText<Values>
            name="streetNumber"
            direction="inline"
            className="text-end"
          />
          <FieldText<Values>
            name="unitNumber"
            direction="inline"
            className="text-end"
          />
          <FieldText<Values>
            name="zipNumber"
            direction="inline"
            label="C.P."
            className="text-center"
          />
        </Stack>
        <FieldText<Values> name="crossStreets" direction="inline" />
        <Stack>
          <FieldMany2One<Values> name="countryId" />
          <FieldMany2One<Values> name="provinceId" />
          <FieldMany2One<Values> name="countyId" />
          <FieldMany2One<Values> name="townId" />
        </Stack>
      </FormGroup>
      <Notebook defaultPage="otherAddresses" id="additionalInfo">
        <NotebookPage label="Otras direcciones" name="otherAddresses">
          <ModelChildCollections name="childIds" openIn="modal" frame={false} />
        </NotebookPage>
        <NotebookPage name="emails" label="Correos adicionales">
          <FieldOne2many name="emailIds" label="">
            <FieldOne2many.Column name="name" widget="email" />
            <FieldOne2many.Column name="usage" />
            <FieldOne2many.Column name="sendDocuments" />
          </FieldOne2many>
        </NotebookPage>
        <NotebookPage name="phones" label="Teléfonos adicionales">
          <FieldOne2many name="phoneIds" label="">
            <FieldOne2many.Column name="name" widget="phone" />
            <FieldOne2many.Column name="type" />
            <FieldOne2many.Column name="usage" />
            <FieldOne2many.Column name="contact" />
            <FieldOne2many.Column name="extension" />
          </FieldOne2many>
        </NotebookPage>
        <NotebookPage
          label="Venta y compra"
          name="salesPurchase"
          className="p-1"
        >
          <CommercialFields config={config} />
        </NotebookPage>
        <NotebookPage name="otherInfo" label="Otra información" className="p-1">
          <FormGroup id="ohterInfoGeneral">
            <Stack>
              <FieldSelect<Values> name="type" direction="inline" />
              <FieldMany2One<Values> name="parentId" />
            </Stack>
          </FormGroup>
        </NotebookPage>
      </Notebook>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </ModelForm>
  );
}

/** Condiciones capturadas en el propio contacto; sólo se muestran las de sus perfiles. */
function CommercialFields({ config }: { config: ModelClientConfig }) {
  const [isCustomer, isSupplier, suspended] = useWatch({
    name: ["isCustomer", "isSupplier", "creditSuspended"],
  });
  // Consulta no ve condiciones; el servidor tampoco se las envía.
  const showTerms = !config.fieldAccess?.supplierDiscount?.noRead;
  const customer = showTerms && isCustomer === true;
  const supplier = showTerms && isSupplier === true;
  return (
    <>
      <FormGroup id="purchaseInfo" legend="Compras">
        <FieldMany2One<Values> name="purchaseUserId" direction="inline" />
        {supplier && (
          <>
            <FieldMany2One<Values>
              name="supplierPaymentTermId"
              label="Términos de pago"
              placeholder="Contado"
              direction="inline"
            />
            <FieldDecimal<Values>
              name="supplierCreditLimit"
              label="Límite · MXN"
              direction="inline"
            />
            <FieldDecimal<Values>
              name="supplierDiscount"
              label="Descuento habitual %"
              direction="inline"
            />
            <FieldDecimal<Values> name="minimumOrder" direction="inline" />
            <FieldNumber<Values>
              name="leadDays"
              type="integer"
              direction="inline"
            />
          </>
        )}
      </FormGroup>
      <FormGroup id="saleInfo" legend="Ventas">
        <FieldMany2One<Values> name="saleUserId" direction="inline" />
        {customer && (
          <>
            <FieldMany2One<Values>
              name="customerPaymentTermId"
              label="Términos de pago"
              placeholder="Contado"
              direction="inline"
            />
            <FieldDecimal<Values>
              name="customerCreditLimit"
              label="Límite · MXN"
              direction="inline"
            />
            <FieldDecimal<Values>
              name="customerDiscount"
              label="Descuento habitual %"
              direction="inline"
            />
            <FieldBoolean<Values> name="creditSuspended" direction="inline" />
            <FieldText<Values>
              name="suspendReason"
              label="Motivo"
              invisible={!suspended}
              direction="inline"
            />
            <p className="text-sm text-base-content/70">
              El límite y la suspensión se aplican al confirmar un pedido de
              venta a crédito.
            </p>
          </>
        )}
      </FormGroup>
      {isCustomer === true && (
        <FormGroup id="fiscalInfo" legend="Datos para facturarle">
          <FieldText<Values>
            name="fiscalName"
            placeholder="Sin capturar, se usa el nombre"
            direction="inline"
          />
          <FieldSelect<Values> name="fiscalRegime" direction="inline" />
          <FieldSelect<Values> name="cfdiUse" direction="inline" />
          <p className="text-sm text-base-content/70">
            Copia los datos de su constancia de situación fiscal. También se
            necesitan su R.F.C. y código postal.
          </p>
        </FormGroup>
      )}
      {(customer || supplier) && (
        <FormGroup id="paymentTerms" legend="Condiciones de pago" fullWidth>
          <FieldOne2many
            name="paymentIds"
            label=""
            aria-label="Condiciones de pago"
            addLabel="Agregar una línea"
            emptyText="Agrega cada forma de pago pactada: por ejemplo, pago puntual con 8 % de descuento."
          >
            <FieldOne2many.Column name="name" />
            <FieldOne2many.Column name="days" width="14%" align="right" />
            <FieldOne2many.Column name="discount" width="14%" align="right" />
            <FieldOne2many.Column
              name="profile"
              width="14%"
              invisible={!customer || !supplier}
            />
            <FieldOne2many.Column name="notes" width="26%" />
          </FieldOne2many>
        </FormGroup>
      )}
    </>
  );
}
