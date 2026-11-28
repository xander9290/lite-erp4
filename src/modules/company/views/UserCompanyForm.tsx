"use client";

import FieldRelationTag from "@/components/ui/form/FieldRelationTag";
import { Inserter } from "@/components/ui/form/insertions/Insertions";

export default function UserCompanyForm() {
  return (
    <Inserter target="group:loginInfo" position="inside">
      <FieldRelationTag name="companyIds" direction="inline" />
    </Inserter>
  );
}
