"use client";
import ModelForm from "@/components/modules/ModelForm";
import type { ModelClientConfig } from "@/lib/modules/config";
/** Presentation is readonly even for superusers; model guards independently enforce immutability. */
export default function LedgerForm({ config, id }: { config: ModelClientConfig; id?: string }) {
  const readonly = { ...config, capabilities: { ...config.capabilities, read: config.capabilities?.read ?? false, create: false, write: false, unlink: false, move: false } };
  return <ModelForm config={readonly} id={id} />;
}
