import "server-only";
import { extendModel } from "@/lib/modules/extend";
import type { ModelContext } from "@/lib/orm";
import { Product } from "@/modules/product/models/product";
import { protectOrderedProduct } from "../lib/orders";

export const PurchaseProduct = extendModel(Product, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectOrderedProduct(result, context); return result;
  }
});
