"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import ModelFormButton from "@/components/modules/ModelFormButton";
import FormGroup from "@/components/ui/form/FormGroup";
import { ProductProductForm } from "@/generated/orm/forms/product/ProductProduct.form";
import { SalesSalepriceForm } from "@/generated/orm/forms/sales/SalesSaleprice.form";
import { formatDecimal } from "@/lib/orm/decimal";
import { saleProductPrices } from "../order-actions";

type Loaded = { id: string; list: Awaited<ReturnType<typeof saleProductPrices>> };

/** Each price is saved on its own; the product's pending changes are neither saved nor lost. */
export default function ProductPriceList() {
  const id = useWatch({ name: "id" }) as string | undefined, canSell = useWatch({ name: "canSell" });
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    if (!id) return;
    let current = true;
    void saleProductPrices(id).catch(() => null).then(list => { if (current) setLoaded({ id, list }); });
    return () => { current = false; };
  }, [id, version]);
  const refresh = () => setVersion(value => value + 1);
  const ready = loaded?.id === id;
  // Without access to the prices of Ventas there is nothing to show.
  if (id && ready && !loaded?.list) return null;
  const list = ready ? loaded?.list : null;
  return (
    <FormGroup id="salePrices" legend="Precios de venta · MXN sin impuestos" fullWidth>
      {!id && <p className="text-sm text-base-content/70">Guarda el producto para agregar sus precios.</p>}
      {id && !ready && <p role="status" className="text-sm">Consultando…</p>}
      {list && !list.prices.length && <p className="text-sm text-base-content/70">Todavía no hay precios.</p>}
      {list && list.prices.length > 0 && (
        <div className="overflow-x-auto">
          <table className="table table-sm">
            <thead><tr><th>Nombre</th><th>Se vende por</th><th className="text-right">Precio</th><th><span className="sr-only">Situación</span></th><th><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              {list.prices.map(price => (
                <tr key={price.id} className={price.active ? "" : "text-base-content/60"}>
                  <td>{price.name}</td>
                  <td>{price.packaging ?? "Unidad"}</td>
                  <td className="text-right tabular-nums">{formatDecimal(price.price, 2)}</td>
                  <td>
                    {price.isDefault && <span className="badge badge-sm badge-primary">Predeterminado</span>}
                    {!price.active && <span className="badge badge-sm">Inactivo</span>}
                  </td>
                  <td className="text-right">
                    <ModelFormButton form={SalesSalepriceForm} id={price.id} onSaved={refresh} aria-label={`${list.canWrite ? "Editar" : "Ver"} precio ${price.name}`}>{list.canWrite ? "Editar" : "Ver"}</ModelFormButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {id && list?.canCreate && canSell !== false && (
        <div>
          <ModelFormButton form={SalesSalepriceForm} origin={{ form: ProductProductForm, id }} onSaved={refresh}
            defaults={{ productId: id, ...(list.prices.length ? { name: "" } : {}) }}>Agregar precio</ModelFormButton>
        </div>
      )}
    </FormGroup>
  );
}
