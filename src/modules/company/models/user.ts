import "server-only";
import { User } from "@/lib/core/models/user";
import { extendModel } from "@/lib/modules/extend";
import { Fields } from "@/lib/orm";

export const UserCompany = extendModel(User, Base => {
  class UserCompany extends Base {
    companyIds = Fields.Many2many("CompanyCompany", {
      label: "Sucursales permitidas",
      domain: d => d.neq("parentId", null),
    });
  }
  return UserCompany;
});
