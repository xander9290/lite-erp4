"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Box, Check, Moon, RotateCcw, Sun, Truck } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import ListView from "@/components/ui/list/ListView";
import FormView from "@/components/ui/form/FormView";
import FormGroup from "@/components/ui/form/FormGroup";
import FieldText from "@/components/ui/form/FieldText";
import FieldSelect from "@/components/ui/form/FieldSelect";
import FieldDate from "@/components/ui/form/FieldDate";
import FieldNumber from "@/components/ui/form/FieldNumber";
import FieldOne2many, { type One2manyColumn } from "@/components/ui/form/FieldOne2many";
import Notebook from "@/components/ui/form/Notebook";
import NotebookPage from "@/components/ui/form/NotebookPage";
import type { ListRecord, ListState } from "@/lib/list/types";
import { createDemoRecords, demoPage } from "../collection-demo";
import styles from "./litera.module.css";
import { useAlerts } from "@/components/ui/alerts/AlertProvider";

const products = [{ value: "cable", label: "[ELEC-001] Cable THW calibre 12", unit: "Metro" }, { value: "contact", label: "[ELEC-014] Contacto doble polarizado", unit: "Pieza" }, { value: "switch", label: "[ELEC-025] Interruptor termomagnético", unit: "Pieza" }];
const states = [{ value: "todo", label: "Borrador" }, { value: "progress", label: "En tránsito" }, { value: "done", label: "Recibido" }];
const schema = z.strictObject({
  folio: z.string().min(1), origin: z.string().min(1, "Selecciona el origen."), destination: z.string().min(1, "Selecciona el destino."),
  scheduled: z.string().nullable().refine(value => Boolean(value), "Indica la fecha prevista."), reference: z.string().trim().min(3, "Referencia: mínimo 3 caracteres.").max(120),
  company: z.string(), receiving: z.string(), state: z.enum(["todo", "progress", "done"]), notes: z.string().max(500),
  lines: z.array(z.strictObject({ productId: z.string().nullable().refine(value => products.some(p => p.value === value), "Selecciona un producto."), quantity: z.number().nullable().refine(value => value !== null && Number.isInteger(value) && value > 0, "Indica una cantidad entera mayor que cero.") })).min(1, "Agrega al menos una línea.").max(12),
}).refine(values => values.origin !== values.destination, { path: ["destination"], message: "El destino debe ser distinto del origen." });
type Values = z.infer<typeof schema>;
const initial = (folio = "MTY/B01/TRF-000041"): Values => ({ folio, origin: "central", destination: "norte", scheduled: "2026-12-14", reference: "Reposición de material eléctrico", company: "Sucursal Monterrey", receiving: "Recepción · Bodega Norte", state: "todo", notes: "Revisar el material al recibir. Acomodar lo apto según sus reglas de almacenamiento.", lines: [{ productId: "cable", quantity: 120 }, { productId: "contact", quantity: 24 }, { productId: "switch", quantity: 8 }] });
const documents = createDemoRecords().slice(0, 8).map((row, index) => ({ ...row, name: `MTY/B01/TRF-${String(41 + index).padStart(6, "0")}`, client: index % 2 ? "Bodega Central → Bodega Sur" : "Bodega Central → Bodega Norte", amount: [3, 5, 2, 8, 4, 3, 6, 2][index], deadline: `2026-12-${String(14 + index).padStart(2, "0")}T18:00:00.000Z`, status: index < 3 ? "todo" : index < 6 ? "progress" : "done" }));

function PreviewForm({ record, onBack, leaveGuardRef }: { record: ListRecord | null; onBack: () => void; leaveGuardRef: RefObject<() => Promise<boolean>> }) {
  const defaults = { ...initial(record ? String(record.name) : "Nuevo traslado"), ...(record ? { state: record.status as Values["state"], destination: String(record.client).includes("Sur") ? "south" : "norte" } : {}) };
  const methods = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults });
  const alerts = useAlerts();
  const dirty = methods.formState.isDirty;
  useEffect(() => {
    leaveGuardRef.current = async () => !dirty || alerts.confirm({ title: "Cambios en el ejemplo", message: "Tienes cambios sin guardar. ¿Descartarlos para continuar?", confirmLabel: "Descartar", cancelLabel: "Seguir editando" });
    return () => { leaveGuardRef.current = async () => true; };
  }, [dirty, alerts, leaveGuardRef]);
  const [message, setMessage] = useState("");
  const columns = useMemo<One2manyColumn<Values, "lines">[]>(() => [
    { key: "product", label: "Producto", width: "55%", render: ({ fieldName, index }) => <FieldSelect name={fieldName("productId")} label="" aria-label={`Producto de la línea ${index + 1}`} options={products} /> },
    { key: "unit", label: "UdM", render: ({ row }) => <span>{products.find(product => product.value === row.productId)?.unit ?? "—"}</span> },
    { key: "quantity", label: "Cantidad prevista", align: "right", render: ({ fieldName, index }) => <FieldNumber name={fieldName("quantity")} label="" aria-label={`Cantidad de la línea ${index + 1}`} type="integer" /> },
  ], []);
  return <FormView title="Traslado de demostración" width="wide" methods={methods} density="compact" mode="edit" saveLabel="Guardar ejemplo"
    breadcrumbs={[{ label: "Inventario" }, { label: "Traslados", href: "/sample/litera" }, { label: record ? String(record.name) : "Nuevo" }]}
    headerActions={<button type="button" className="btn btn-ghost btn-sm" onClick={onBack}><ArrowLeft size={15} />Lista</button>}
    statebar={<FieldSelect name="state" widget="statebar" options={states} readOnly />}
    onSubmit={values => { setMessage("Ejemplo guardado en esta pantalla. No se modificaron datos del ERP."); return { ok: true, values }; }}
    onRevert={() => setMessage("")}
    footer={<div role="status" className="text-sm text-base-content/70">{message || "Datos ficticios · Puedes editar, agregar líneas, guardar y revertir."}</div>}>
    <div className="col-span-full"><FieldText name="folio" label="Traslado" widget="header" /><span className="text-sm text-base-content/60">Traslado entre sucursales</span></div>
    <FormGroup legend="Preparación del traslado">
      <FieldSelect name="origin" label="Origen" direction="inline" options={[{ value: "central", label: "Bodega Central" }, { value: "norte", label: "Bodega Norte" }, { value: "south", label: "Bodega Sur" }]} />
      <FieldSelect name="destination" label="Destino" direction="inline" options={[{ value: "central", label: "Bodega Central" }, { value: "norte", label: "Bodega Norte" }, { value: "south", label: "Bodega Sur" }]} />
      <FieldDate name="scheduled" label="Envío previsto" direction="inline" />
      <FieldText name="reference" label="Referencia" direction="inline" />
    </FormGroup>
    <FormGroup legend="Información del documento">
      <FieldText name="company" label="Sucursal" direction="inline" readOnly />
      <FieldText name="receiving" label="Recepción" direction="inline" readOnly />
      <div className="rounded-lg border border-info/20 bg-info/5 p-3 text-sm leading-relaxed"><span className="font-semibold text-info">Recepción y acomodo</span><p className="mt-1">El material recibido permanece pendiente de revisión hasta enviarlo a su ubicación final.</p></div>
    </FormGroup>
    <Notebook defaultPage="products" label="Detalle del traslado">
      <NotebookPage name="products" label="Productos" icon={<Box size={15} />}>
        <FieldOne2many<Values, "lines"> name="lines" label="" aria-label="Productos del traslado" columns={columns} createRow={() => ({ productId: null, quantity: 1 })} maxRows={12} />
      </NotebookPage>
      <NotebookPage name="notes" label="Notas"><FieldText name="notes" label="Notas internas" widget="long" rows={3} /></NotebookPage>
    </Notebook>
  </FormView>;
}

export default function LiteraPreview() {
  const [dark, setDark] = useState(false);
  const [screen, setScreen] = useState<"list" | "form">("list");
  const [selected, setSelected] = useState<ListRecord | null>(documents[0]);
  const [formVersion, setFormVersion] = useState(0);
  const leaveGuardRef = useRef<() => Promise<boolean>>(async () => true);
  const load = useCallback(async (state: ListState) => demoPage(documents, state), []);
  const open = (record: ListRecord | null) => { setSelected(record); setFormVersion(value => value + 1); setScreen("form"); };
  const backToList = async () => { if (await leaveGuardRef.current()) setScreen("list"); };
  return <main className={`${styles.shell} min-h-0 flex-1 overflow-y-auto`} data-preview-theme={dark ? "dark" : "light"}>
    <div className={styles.masthead}><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
      <Link href="/sample" className="flex items-center gap-2 text-sm font-semibold"><span className="rounded-lg bg-primary/10 p-2 text-primary"><Box size={20} /></span>Lite ERP <span className="font-normal text-base-content/45">/</span> <span className="font-normal">Estudio visual</span></Link>
      <div className="flex items-center gap-2"><span className="badge badge-soft badge-primary">Litera</span><button type="button" className="btn btn-ghost btn-sm" aria-label={dark ? "Usar modo claro" : "Usar modo oscuro"} aria-pressed={dark} onClick={() => setDark(value => !value)}>{dark ? <Sun size={17} /> : <Moon size={17} />}{dark ? "Claro" : "Oscuro"}</button></div>
    </div></div>
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8 sm:py-9">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-semibold uppercase tracking-[.16em] text-primary">Propuesta de apariencia</span><h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Lo cotidiano, más claro.</h1><p className={`${styles.intro} mt-3 max-w-2xl text-base text-base-content/70`}>Una adaptación de Litera al ritmo del ERP: azul sereno, superficies limpias y espacio para lo que importa.</p></div>
        <a href="https://bootswatch.com/litera/" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">Ver referencia <ArrowRight size={14} /></a>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-base-300 pb-3">
        <div className="flex gap-2" role="group" aria-label="Vista de demostración"><button className={`btn btn-sm ${screen === "list" ? "btn-primary" : "btn-ghost"}`} aria-pressed={screen === "list"} onClick={() => void backToList()}><Truck size={16} />Lista</button><button className={`btn btn-sm ${screen === "form" ? "btn-primary" : "btn-ghost"}`} aria-pressed={screen === "form"} onClick={() => setScreen("form")}>Formulario</button></div>
        <span className="flex items-center gap-1.5 text-xs text-base-content/60"><Check size={14} className="text-success" />Demostración sin datos reales</span>
      </div>
      <section className={styles.canvas} aria-label={screen === "list" ? "Lista con apariencia Litera" : "Formulario con apariencia Litera"}>
        {screen === "list" ? <ListView model="LiteraTransferDemo" title="Traslados entre sucursales" load={load} delete={false} pageSize={5} paramPrefix="litera" searchFields={["name", "client"]} onOpen={record => open(record)} onCreate={() => open(null)}
          breadcrumbs={[{ label: "Inventario" }, { label: "Operaciones" }, { label: "Traslados entre sucursales" }]}
          columns={[{ field: "name", label: "Folio", type: "text", sortable: true }, { field: "client", label: "Ruta", type: "text", sortable: true }, { field: "amount", label: "Productos", type: "number", sortable: true, format: "number", decimals: 0 }, { field: "deadline", label: "Envío previsto", type: "datetime", sortable: true }, { field: "status", label: "Estado", type: "text", options: states, sortable: true }]}
          renderCell={(record, column) => column.field === "status" ? <span className={`badge badge-sm badge-soft ${record.status === "done" ? "badge-success" : record.status === "progress" ? "badge-info" : "badge-neutral"}`}>{states.find(state => state.value === record.status)?.label}</span> : undefined}
          footer={<span>Selecciona un folio para abrir su formulario. Búsqueda, filtros y orden funcionan sobre ocho documentos ficticios.</span>}
          className="min-h-[26rem]" /> : <PreviewForm key={formVersion} record={selected} onBack={() => void backToList()} leaveGuardRef={leaveGuardRef} />}
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-3 pb-4 text-xs text-base-content/60"><span>Inspirado en Bootswatch Litera · DaisyUI + Tailwind · Variante oscura propia</span><button className="btn btn-ghost btn-xs" onClick={async () => { if (!await leaveGuardRef.current()) return; setSelected(documents[0]); setFormVersion(value => value + 1); setScreen("list"); }}><RotateCcw size={13} />Restablecer formulario</button></footer>
    </div>
  </main>;
}
