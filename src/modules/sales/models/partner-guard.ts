import "server-only";
import { extendModel } from "@/lib/modules/extend";
import { Fields, type ModelContext } from "@/lib/orm";
import { Partner } from "@/modules/directory/models/partner";
import { protectSoldCustomer } from "../lib/orders";
import { protectPriceList } from "../lib/prices";

/** Ventas adds the customer's price list; Directorio does not know about it. */
export const SalesPartner = extendModel(Partner, Base => class extends Base {
  salePriceListId = Fields.Many2one("SalesPricelist", { label: "Precio de venta", onDelete: "Restrict", tracking: true, candidateDomain: d => d.eq("active", true) });

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectPriceList(result, context);
    await protectSoldCustomer(result, context); return result;
  }
});
