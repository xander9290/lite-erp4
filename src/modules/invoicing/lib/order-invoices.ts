import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { ModelActor } from "@/lib/orm";

/** Without access to invoices the order shows nothing; access errors are left to the caller. */
export async function orderInvoices(tx: Prisma.TransactionClient, actor: ModelActor, orderId: string) {
  const { getModuleModel, modelService } = await import("@/lib/modules/registry");
  const { authorizeModel } = await import("@/lib/access/engine");
  const rows = await modelService("invoicing.supplierinvoice").environment(tx, actor).search(d => d.eq("orderId", orderId), {
    fields: ["name", "state", "supplierFolio", "invoiceDate"], limit: 50,
  }) as unknown as { id: string; name: string; state: string; supplierFolio: string; invoiceDate: string }[];
  let canCreate = true;
  try { await authorizeModel(tx, actor, "invoicing.supplierinvoice", "create"); } catch { canCreate = false; }
  const route = getModuleModel("invoicing.supplierinvoice")!.entry.route;
  return {
    invoices: rows.map(row => ({ ...row, href: `${route}/${encodeURIComponent(row.id)}` })),
    createHref: canCreate ? `${route}/nuevo?${new URLSearchParams({ default_orderId: orderId })}` : null,
  };
}
