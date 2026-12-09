import "server-only";
import { extendModel } from "@/lib/modules/extend";
import type { ModelContext } from "@/lib/orm";
import { Product } from "@/modules/product/models/product";
import { Uom } from "@/modules/product/models/uom";
import { Company } from "@/modules/company/models/company";
import { protectProduct, protectUnit, protectCompany } from "../lib/history";

export const InventoryProduct = extendModel(Product, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectProduct(result, context); return result;
  }
});
export const InventoryUom = extendModel(Uom, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectUnit(result, context); return result;
  }
});
export const InventoryCompany = extendModel(Company, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectCompany(result, context); return result;
  }
});
