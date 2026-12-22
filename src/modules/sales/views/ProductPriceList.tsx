"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import FormGroup from "@/components/ui/form/FormGroup";
import { formatDecimal } from "@/lib/orm/decimal";
import { QuantityText } from "@/modules/product/components/FieldQuantity";
import { saleProductPrices } from "../order-actions";
import ProductPriceDialog from "./ProductPriceDialog";

type Loaded = { id: string; table: Awaited<ReturnType<typeof saleProductPrices>> };

/** Prices are saved on their own; the product's pending changes are neither saved nor lost. */
export default function ProductPriceList() {
  const [id, canSell, uomId] = useWatch({ name: ["id", "canSell", "uomId"] }) as [string | undefined, unknown, unknown];
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!id) return;
    let current = true;
    void saleProductPrices(id).catch(() => null).then(table => { if (current) setLoaded({ id, table }); });
    return () => { current = false; };
  }, [id, version]);
  const ready = loaded?.id === id;
  // Without access to the prices of Ventas there is nothing to show.
  if (id && ready && !loaded?.table) return null;
  const table = ready ? loaded?.table : null;
  return (
    <FormGroup id="salePrices" legend="Precios de venta · MXN por unidad, sin impuestos" fullWidth>
      {!id && <p className="text-sm text-base-content/70">Guarda el producto para capturar sus precios.</p>}
      {id && !ready && <p role="status" className="text-sm">Consultando…</p>}
      {table && !table.prices.length && <p className="text-sm text-base-content/70">Todavía no hay precios.</p>}
      {table && table.prices.length > 0 && (
        <table className="table table-sm max-w-2xl">
          <thead><tr><th>Precio de venta</th><th className="text-right">Cantidad mínima</th><th className="text-right">Precio fijo</th></tr></thead>
          <tbody>
            {table.prices.map(price => (
              <tr key={`${price.pricelistId}:${price.minQuantity}`}>
                <td>{price.name}{price.isDefault && <span className="text-base-content/70"> · predeterminado</span>}</td>
                <td className="text-right tabular-nums"><QuantityText value={price.minQuantity} uomId={uomId} /></td>
                <td className="text-right tabular-nums">{formatDecimal(price.price, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {id && table?.canWrite && canSell !== false && (
        <div><button type="button" className="btn btn-sm btn-soft" onClick={() => setEditing(true)}>{table.prices.length ? "Editar precios" : "Agregar precios"}</button></div>
      )}
      {editing && id && table && (
        <ProductPriceDialog productId={id} uomId={uomId} prices={table.prices} onClose={saved => { setEditing(false); if (saved) setVersion(value => value + 1); }} />
      )}
    </FormGroup>
  );
}
