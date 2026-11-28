import { Warehouse } from "./models/warehouse";
import "server-only";
import { defineModule } from "@/lib/modules/define";

export default defineModule({
  id: "inventory",
  name: "Inventario",
  icon: "circle-pile",
  depends: ["company"],
  models: {
    warehouse: Warehouse,
  },
});
