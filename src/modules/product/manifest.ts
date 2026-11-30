import { Uom } from "./models/uom";
import "server-only";
import { defineModule } from "@/lib/modules/define";

export default defineModule({
  id: "product",
  name: "Productos",
  icon: "blocks",
  models: {
    uom: Uom,
  },
  groups: {
    admin: "Administrador",
    auxiliar: "Auxiliar",
    read: "Consulta",
  },
  access: [
    { group: "admin", models: "uom", perms: "crud" },
    { group: "auxiliar", models: "uom", perms: "cru" },
    { group: "read", models: "uom", perms: "r" },
  ],
  menu: {
    Configuración: {
      "Unidades de medida": "uom",
    },
  },
});
