import "server-only";
import { extendModel } from "@/lib/modules/extend";
import type { ModelContext } from "@/lib/orm";
import { Partner } from "@/modules/directory/models/partner";
import { protectSoldCustomer } from "../lib/orders";

export const SalesPartner = extendModel(Partner, Base => class extends Base {
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const result = await super.beforeSave?.(values, context) ?? values;
    await protectSoldCustomer(result, context); return result;
  }
});
