"use client";

import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import Modal from "@/components/ui/alerts/Modal";
import { formatDecimal } from "@/lib/orm/decimal";
import { QuantityText } from "@/modules/product/components/FieldQuantity";
import { saleProductInfo } from "../order-actions";

type Request = { warehouseId: string; productId: string };
type Data = Awaited<ReturnType<typeof saleProductInfo>>;

function InfoDialog({ request, showPrices, onClose }: { request: Request; showPrices: boolean; onClose: () => void }) {
  const { warehouseId, productId } = request;
  const [loaded, setLoaded] = useState<{ data: Data } | null>(null);
  useEffect(() => {
    let current = true;
    void saleProductInfo({ warehouseId, productId }).catch(() => null).then(data => { if (current) setLoaded({ data }); });
    return () => { current = false; };
  }, [warehouseId, productId]);
  const data = loaded?.data;
  return (
    <Modal open title={data?.product ?? "Información del producto"} size="lg" onClose={onClose}
      footer={<button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Cerrar</button>}>
      {!loaded && <p role="status" className="text-sm">Consultando…</p>}
      {loaded && !data && <p role="alert" className="text-sm text-error">No se pudo consultar el producto. Cierra e intenta de nuevo.</p>}
      {data && (
        <div className="space-y-4 text-sm">
          <section>
            <h3 className="mb-1 font-semibold">Existencia en {data.warehouse}</h3>
            {!data.goods ? <p className="text-base-content/70">Es un servicio: no lleva existencias.</p>
              : data.quantity === null ? <p className="text-base-content/70">No tienes acceso a las existencias.</p> : (
                <dl className="grid max-w-sm grid-cols-2 gap-x-4 gap-y-1 tabular-nums">
                  <dt>Existencia actual</dt>
                  <dd className="text-right font-semibold"><QuantityText value={data.quantity} uomId={data.uomId} /></dd>
                  <dt>En pedidos confirmados</dt>
                  <dd className="text-right"><QuantityText value={data.committed} uomId={data.uomId} /></dd>
                </dl>
              )}
          </section>
          {showPrices && data.prices && (
            <section>
              <h3 className="mb-1 font-semibold">Precios de venta · MXN por unidad, sin impuestos</h3>
              {data.prices.length ? (
                <dl className="grid max-w-sm grid-cols-2 gap-x-4 gap-y-1 tabular-nums">
                  {data.prices.map(price => (
                    <div key={`${price.pricelistId}:${price.minQuantity}`} className="contents">
                      <dt>{price.name} <span className="text-base-content/70">desde <QuantityText value={price.minQuantity} uomId={data.uomId} /></span></dt>
                      <dd className="text-right">{formatDecimal(price.price, 2)}</dd>
                    </div>
                  ))}
                </dl>
              ) : <p className="text-base-content/70">No tiene precios capturados.</p>}
            </section>
          )}
          {data.elsewhere && (
            <section>
              <h3 className="mb-1 font-semibold">Otros almacenes de la matriz</h3>
              {data.elsewhere.length ? (
                <table className="table table-sm">
                  <thead><tr><th>Sucursal</th><th>Almacén</th><th className="text-right">Existencia</th></tr></thead>
                  <tbody>
                    {data.elsewhere.map(row => (
                      <tr key={row.id}><td>{row.branch}</td><td>{row.warehouse}</td><td className="text-right tabular-nums"><QuantityText value={row.quantity} uomId={data.uomId} /></td></tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="text-base-content/70">No hay existencia en otros almacenes.</p>}
            </section>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Stock and prices of the product of a line; needs the warehouse already chosen. */
export default function ProductInfoButton({ showPrices, ...request }: Request & { showPrices: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-ghost btn-square btn-xs" aria-label="Existencias y precios del producto" title="Existencias y precios" onClick={() => setOpen(true)}>
        <Info className="size-4" aria-hidden="true" />
      </button>
      {open && <InfoDialog request={request} showPrices={showPrices} onClose={() => setOpen(false)} />}
    </>
  );
}
