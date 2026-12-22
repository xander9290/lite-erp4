import "server-only";
import type { ModelContext } from "@/lib/orm";

type Env = Pick<ModelContext["env"], "InventoryWarehouse" | "InventoryOperationtype">;

/** A warehouse delivers sales when it has an active operation type of class Entrega. */
export async function deliversSales(warehouseId: string, env: Pick<Env, "InventoryOperationtype">): Promise<boolean> {
  const types = await env.InventoryOperationtype.search(d => d.all(d.eq("warehouseId", warehouseId), d.eq("type", "delivery"), d.eq("active", true)), { fields: ["warehouseId"], limit: 1 });
  return types.length > 0;
}

/** Warehouses of the active branch that deliver sales: Inventario's own rules limit both reads. */
export async function deliveryWarehouses(env: Env): Promise<{ id: string; name: string }[]> {
  const types = await env.InventoryOperationtype.search(d => d.all(d.eq("type", "delivery"), d.eq("active", true)), { fields: ["warehouseId"], limit: 100 });
  const ids = [...new Set(types.map(type => String(type.warehouseId)))];
  const warehouses = ids.length ? await env.InventoryWarehouse.readMany(ids, ["name", "active"]) : [];
  return warehouses.filter(warehouse => warehouse.active).map(({ id, name }) => ({ id, name: String(name) })).sort((a, b) => a.name.localeCompare(b.name, "es"));
}
