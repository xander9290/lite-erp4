import { Location } from "./models/location";
import { Warehouse } from "./models/warehouse";
import "server-only";
import { defineModule } from "@/lib/modules/define";

export default defineModule({
  id: "inventory",
  name: "Inventario",
  icon: "circle-pile",
  depends: ["company"],
  models: {
    warehouse: {
      model: Warehouse,
      defaultScreen: "warehouses",
      screens: {
        warehouses: {
          label: "Almacenes",
          views: { form: () => import("./views/WarehouseForm"), list: () => import("./views/WarehouseList") },
          domain: (d) => d.eq("companyId", d.company.id),
        },
      },
    },

    location: Location,
  },
  groups: {
    admin: "Administrador",
    auxiliar: "Auxiliar",
    read: "Consulta",
  },
  access: [
    { group: "admin", models: ["warehouse", "location"], perms: "crud" },
    { group: "auxiliar", models: ["warehouse", "location"], perms: "cru" },
    { group: "read", models: ["warehouse", "location"], perms: "r" },
  ],
  rules: [
    {
      id: "warehouse-company",
      label: "Almacenes de la empresa activa",
      models: ["warehouse", "location"],
      bypassAdmin: false,
      domain: (d) => d.eq("companyId", d.company.id),
    },
  ],
  menu: {
    Alamacenes: {
      model: "warehouse",
      screen: "warehouses",
    },
    Ubicaciones: "location",
  },
});
