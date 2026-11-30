import ModelCollection from "@/components/modules/ModelCollection";
import type { ModelClientConfig } from "@/lib/modules/config";

/**
 * Vista expulsada con eject:view: ordena, renombra o quita columnas.
 * Sólo se aceptan campos publicados por la política de lista del servidor.
 */
export default function WarehouseList({ config }: { config: ModelClientConfig }) {
  return <ModelCollection config={config} view="list" columns={[{ field: "name" }, { field: "code" }, { field: "companyId" }, { field: "active" }]} />;
}
