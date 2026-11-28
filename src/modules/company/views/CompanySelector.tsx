import "server-only";
import { getCurrentUser } from "@/lib/auth/access";
import CompanySelectorControl from "./CompanySelectorControl";

export default async function CompanySelector() {
  const user = await getCurrentUser();
  return user ? <CompanySelectorControl company={user.company ?? null} choices={user.companyChoices ?? []} /> : null;
}
