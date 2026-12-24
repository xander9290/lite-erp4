"use client";

import { useState, useTransition } from "react";
import { useFormState, useWatch } from "react-hook-form";
import { PlugZap } from "lucide-react";
import ModelForm, { ModelExtensions } from "@/components/modules/ModelForm";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldText from "@/components/ui/form/FieldText";
import FormGroup from "@/components/ui/form/FormGroup";
import type { ModelClientConfig } from "@/lib/modules/config";
import { testStamping } from "../invoice-actions";

/** Asks the provider for the account's stamps with the saved configuration. Nothing is stamped. */
function ConnectionTest() {
  const id = useWatch({ name: "id" }) as string | undefined;
  const { isDirty } = useFormState();
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [busy, start] = useTransition();
  const run = () => start(async () => {
    setMessage(null);
    const result = await testStamping(id).catch(() => ({ ok: false as const, error: "Sin conexión. Intenta nuevamente." }));
    if (!result.ok) { setMessage({ error: true, text: result.error }); return; }
    const { stamps, unlimited } = result.data;
    setMessage({ error: false, text: `Conexión correcta. Timbres disponibles: ${unlimited ? "ilimitados" : stamps ?? "no informados"}.` });
  });
  return (
    <div className="space-y-2">
      <button type="button" className="btn btn-sm btn-soft gap-1.5" disabled={busy || !id || isDirty} onClick={run}>
        <PlugZap className="size-4" aria-hidden="true" />{busy ? "Probando…" : "Probar conexión"}
      </button>
      {(!id || isDirty) && <p className="text-xs text-base-content/70">Guarda antes de probar.</p>}
      {message && <p role={message.error ? "alert" : "status"} className={`text-sm ${message.error ? "text-error" : "text-success"}`}>{message.text}</p>}
    </div>
  );
}

export default function StampingForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  return (
    <ModelForm config={config} id={id} density="compact">
      <div className="col-span-full min-w-0">
        <FieldText name="name" widget="header" />
      </div>
      <FormGroup id="general" legend="Proveedor y emisor">
        <FieldText name="name" direction="inline" />
        <FieldSelect name="provider" direction="inline" />
        <FieldSelect name="environment" direction="inline" />
        <FieldText name="legalName" placeholder="Como aparece en la constancia del SAT" direction="inline" />
        <FieldText name="rfc" direction="inline" />
        <FieldText name="fiscalRegime" label="Régimen fiscal" placeholder="Clave SAT; por ejemplo, 601" direction="inline" />
        <FieldText name="zipCode" direction="inline" />
        <FieldSelect name="timeZone" direction="inline" />
      </FormGroup>
      <FormGroup id="connection" legend="Conexión con SW sapien">
        <ConnectionTest />
        <p className="text-sm text-base-content/70">
          El token es secreto y no se captura aquí: se guarda en la configuración del servidor. La prueba sólo consulta
          los timbres de la cuenta. Para timbrar, carga también el certificado (CSD) del emisor en tu cuenta de SW. Esta configuración la comparten las sucursales de la matriz.
        </p>
      </FormGroup>
      <ModelExtensions />
    </ModelForm>
  );
}
