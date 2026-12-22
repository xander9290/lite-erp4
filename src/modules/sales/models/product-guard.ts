import "server-only";
import { extendModel } from "@/lib/modules/extend";
import type { ModelContext } from "@/lib/orm";
import { Product } from "@/modules/product/models/product";
import { protectSoldProduct } from "../lib/orders";

export const SalesProduct = extendModel(Product, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectSoldProduct(result, context); return result;
  }
});
