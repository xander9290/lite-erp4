import "server-only";
import type { CompanyContextProvider } from "@/lib/company/types";
import { selectCompany } from "./selection";

const provider: CompanyContextProvider = {
  async resolve(tx, userId, selectedId) {
    const assignment = await tx.companyCoreUser.findUnique({
      where: { recordId: userId },
      select: { companyCoreUserCompanyIdsLinkSourceRecords: {
        select: { target: { select: { id: true, name: true, code: true, active: true, parentId: true, parent: { select: { name: true } } } } },
        take: 101,
      } },
    });
    const links = assignment?.companyCoreUserCompanyIdsLinkSourceRecords ?? [];
    if (links.length > 100) throw new Error("La asignación de sucursales supera el límite permitido.");
    const choices = links.flatMap(({ target }) => target.active && target.parentId && target.parent
      ? [{ id: target.id, name: target.name, code: target.code, parentId: target.parentId, parentName: target.parent.name }] : [])
      .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    return selectCompany(choices, selectedId);
  },
};
export default provider;
