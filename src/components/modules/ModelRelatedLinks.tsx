"use client";

import { Children, Fragment, isValidElement, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFormContext, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { ModelUIContext, ChildCollectionRefreshContext } from "./ModelForm";
import { FormActionsContext } from "@/components/ui/form/formActions";
import FormRelatedMenu from "@/components/ui/form/FormRelatedMenu";
import { useFormNavigation } from "@/components/ui/form/FormNavigationProvider";
import { useAlerts } from "@/components/ui/alerts/AlertProvider";
import { modelRelatedLinks } from "@/lib/modules/actions";
import type { RelatedLinksResult } from "@/lib/modules/related-links";

type LinkProps = { name: string; label?: string };

/** Declaration consumed by ModelRelatedLinks; the relation supplies target, inverse and access. */
export function ModelRelationLink(props: LinkProps) { void props; return null; }

function declarations(children: ReactNode): LinkProps[] {
  const result: LinkProps[] = [];
  Children.forEach(children, child => {
    if (child == null || typeof child === "boolean") return;
    if (!isValidElement<LinkProps & { children?: ReactNode }>(child)) throw new Error("ModelRelatedLinks sólo admite ModelRelationLink.");
    if (child.type === Fragment) result.push(...declarations(child.props.children));
    else if (child.type === ModelRelationLink) result.push(child.props);
    else throw new Error("ModelRelatedLinks sólo admite ModelRelationLink.");
  });
  if (result.length > 16 || new Set(result.map(item => item.name)).size !== result.length) throw new Error("Declara hasta 16 relaciones distintas en ModelRelatedLinks.");
  return result;
}

export default function ModelRelatedLinks({ children }: { children: ReactNode }) {
  const ui = useContext(ModelUIContext), form = useContext(FormActionsContext);
  const version = useContext(ChildCollectionRefreshContext)?.version;
  const id = useWatch({ name: "id" }) as string | undefined;
  const methods = useFormContext(), router = useRouter(), navigation = useFormNavigation(), alerts = useAlerts();
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const declared = declarations(children);
  if (!ui || !form) throw new Error("ModelRelatedLinks se usa dentro de ModelForm.");
  for (const link of declared) if (!Object.hasOwn(ui.config.collections ?? {}, link.name)) throw new Error(`${link.name} no es una colección readonly del modelo.`);
  const names = declared.filter(link => {
    const field = ui.config.fieldAccess?.[link.name], collection = ui.config.collections![link.name];
    return !field?.noRead && !field?.invisible && !collection.invisible && collection.config.capabilities?.read;
  }).map(link => link.name);
  const signature = JSON.stringify(names), model = ui.config.id;
  const [snapshot, setSnapshot] = useState<{ key: string; result: RelatedLinksResult } | null>(null), [opening, setOpening] = useState(false), [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([model, id, signature, version, attempt]);
  const result = snapshot?.key === key ? snapshot.result : null;
  useEffect(() => {
    const fields = JSON.parse(signature) as string[];
    if (!id || !fields.length) return;
    let current = true;
    void modelRelatedLinks(model, id, fields).then(value => { if (current) setSnapshot({ key, result: value }); })
      .catch(() => { if (current) setSnapshot({ key, result: { ok: false, error: "No se pudieron consultar los accesos relacionados." } }); });
    return () => { current = false; };
  }, [model, id, signature, key]);
  if (!id || !names.length || !form.relatedHeader || (result?.ok && !result.links.length)) return null;
  const items = result?.ok ? result.links.map(link => ({ name: link.name, count: link.count, label: declared.find(item => item.name === link.name)?.label ?? ui.config.collections![link.name].label })) : [];
  const open = async (name: string) => {
    if (opening || form.locked) return;
    setOpening(true);
    try {
      // Re-resolve unique/multiple and access at click time; the destination checks again.
      const latest = await modelRelatedLinks(model, id, [name]);
      if (!mounted.current || methods.getValues("id") !== id) return;
      if (!latest.ok) { await alerts.error({ title: "No se pudo abrir la relación", message: latest.error }); return; }
      const link = latest.links[0];
      if (!link?.href) { setAttempt(value => value + 1); return; }
      await navigation.run(() => router.push(link.href!));
    } catch { if (mounted.current) await alerts.error({ title: "No se pudo abrir la relación", message: "Reintenta. Tus cambios siguen en el formulario." }); }
    finally { if (mounted.current) setOpening(false); }
  };
  return createPortal(<FormRelatedMenu items={items} disabled={form.locked || opening} loading={!result}
    error={result?.ok === false ? result.error : undefined} onSelect={name => { void open(name); }} onRetry={() => setAttempt(value => value + 1)} />, form.relatedHeader);
}
