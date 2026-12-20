"use client";

import type { ReactNode } from "react";
import { Barcode, Folder, Package, Ruler, ShoppingCart, Tag, Wrench } from "lucide-react";
import ModelCollection from "@/components/modules/ModelCollection";
import CollectionImage from "@/components/ui/collection/CollectionImage";
import ListCellValue from "@/components/ui/list/ListCellValue";
import type { ListRecord } from "@/lib/list/types";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ModelColumn } from "@/lib/modules/collection";

const columns = [
  { field: "image", widget: "image" }, { field: "name" }, { field: "sku" }, { field: "barcode" }, { field: "type" },
  { field: "categoryId" }, { field: "uomId" }, { field: "canPurchase" }, { field: "canSell" }, { field: "active" },
] as const satisfies readonly ModelColumn[];

export default function ProductCard({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="card" columns={columns} renderCard={record => <ProductSummary record={record} />} />;
}

/** CardView already makes the whole card a link; fields the user cannot read are simply absent. */
function ProductSummary({ record }: { record: ListRecord }) {
  const service = record.type === "service", inactive = record.active === false;
  const name = String(record.name ?? record.$displayName ?? "Producto");
  const Icon = service ? Wrench : Package;
  return (
    <div className="flex min-w-0 flex-1 items-stretch">
      <div className={`relative w-28 shrink-0 overflow-hidden border-r border-base-300 ${inactive ? "opacity-60 grayscale" : ""}`}>
        <div className="absolute inset-0 transition-transform duration-300 in-[article:hover]:scale-105 motion-reduce:transform-none motion-reduce:transition-none">
          <CollectionImage
            value={record.image}
            label={name}
            size="fill"
            fallback={
              <span className={`flex size-full items-center justify-center ${service ? "bg-secondary/10 text-secondary" : "bg-primary/10 text-primary"}`}>
                <Icon size={40} strokeWidth={1.25} aria-hidden="true" />
              </span>
            }
          />
        </div>
      </div>
      <div className="flex min-h-32 min-w-0 flex-1 flex-col gap-1.5 p-3">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <span className="min-w-0 font-mono text-xs leading-5 text-base-content/70 wrap-anywhere">{String(record.sku ?? "")}</span>
          {inactive
            ? <span className="badge badge-soft badge-error badge-sm shrink-0">Inactivo</span>
            : service && <span className="badge badge-soft badge-secondary badge-sm shrink-0">Servicio</span>}
        </div>
        <h3 className="text-base font-semibold leading-snug wrap-anywhere">{name}</h3>
        {record.categoryId && (
          <Detail icon={<Folder size={13} aria-hidden="true" />} label="Categoría">
            <ListCellValue record={record} column={{ field: "categoryId", label: "Categoría", widget: "many2one" }} />
          </Detail>
        )}
        {record.barcode && (
          <Detail icon={<Barcode size={13} aria-hidden="true" />} label="Código de barras">
            <span className="tabular-nums">{String(record.barcode)}</span>
          </Detail>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {record.uomId && (
            <span className="badge badge-ghost badge-sm h-auto gap-1 whitespace-normal py-0.5">
              <Ruler size={12} aria-hidden="true" />
              <span className="sr-only">Unidad: </span>
              <ListCellValue record={record} column={{ field: "uomId", label: "UdM", widget: "many2one" }} />
            </span>
          )}
          {record.canPurchase === true && <span className="badge badge-soft badge-info badge-sm gap-1"><ShoppingCart size={12} aria-hidden="true" />Compra</span>}
          {record.canSell === true && <span className="badge badge-soft badge-success badge-sm gap-1"><Tag size={12} aria-hidden="true" />Venta</span>}
        </div>
      </div>
    </div>
  );
}

function Detail({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <p className="flex min-w-0 items-start gap-1.5 text-xs leading-4 text-base-content/70">
      <span className="mt-px shrink-0">{icon}</span>
      <span className="sr-only">{label}: </span>
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  );
}
