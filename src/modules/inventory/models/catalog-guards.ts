import "server-only";
import { extendModel } from "@/lib/modules/extend";
import type { ModelContext } from "@/lib/orm";
import { Product } from "@/modules/product/models/product";
import { Uom } from "@/modules/product/models/uom";
import { Company } from "@/modules/company/models/company";
import { protectProduct, protectProductDeactivation, protectUnit, protectUnitDeactivation, protectCompany, protectTransferReference } from "../lib/history";
import type { RemoveContext } from "@/lib/orm/context";

export const InventoryProduct = extendModel(Product, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectProduct(result, context); await protectProductDeactivation(result, context); return result;
  }
});
export const InventoryUom = extendModel(Uom, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectUnit(result, context); await protectUnitDeactivation(result, context); return result;
  }
});
export const InventoryCompany = extendModel(Company, Base => class extends Base {
  async beforeRemove(record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    await super.beforeRemove?.(record, context);
    await protectTransferReference("company", context);
  }
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectCompany(result, context); return result;
  }
});
