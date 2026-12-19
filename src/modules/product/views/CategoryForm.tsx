"use client";

import ModelForm, { ModelChildCollections, ModelExtensions } from "@/components/modules/ModelForm";
import FieldBoolean from "@/components/ui/form/FieldBoolean";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { FormValues } from "@/lib/orm/model";
import type { Category } from "../models/category";

type Values = FormValues<typeof Category>;

export default function CategoryForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <div className="col-span-full min-w-0">
        <FieldText<Values> name="name" widget="header" placeholder="Nueva categoría" />
      </div>
      <FormGroup id="general" legend="Datos generales">
        <FieldText<Values> name="name" direction="inline" />
        <FieldMany2One<Values> name="parentId" direction="inline" />
        <FieldBoolean<Values> name="active" direction="inline" />
      </FormGroup>
      <Notebook id="categoryInfo" defaultPage="children" label="Información de la categoría">
        <NotebookPage name="children" label="Subcategorías">
          <ModelChildCollections name="childIds" frame={false} />
        </NotebookPage>
      </Notebook>
      {/* Campos que otros módulos añaden a este modelo (extensiones). */}
      <ModelExtensions />
    </ModelForm>
  );
}
