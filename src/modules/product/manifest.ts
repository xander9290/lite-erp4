import { Product } from "./models/product";
import { Category } from "./models/category";
import { Uom } from "./models/uom";
import "server-only";
import { defineModule } from "@/lib/modules/define";

export default defineModule({
  id: "product",
  name: "Productos",
  icon: "blocks",
  models: {
    uom: Uom,

    category: Category,

    product: Product,
  },
  groups: {
    admin: "Administrador",
    auxiliar: "Auxiliar",
    read: "Consulta",
  },
  access: [
    { group: "admin", models: ["uom", "category", "product"], perms: "crud" },
    { group: "auxiliar", models: ["uom", "category", "product"], perms: "cru" },
    { group: "read", models: ["uom", "category", "product"], perms: "r" },
  ],
  menu: {
    Productos: "product",
    Configuración: {
      "Unidades de medida": "uom",
      Categorías: "category",
    },
  },
});
