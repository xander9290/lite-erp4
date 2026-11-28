import type { DefaultSession } from "next-auth";
import type { SessionCompany, CompanyChoice } from "@/lib/company/types";

declare module "next-auth" {
  interface User { login: string; isAdmin: boolean; darkMode: boolean; sessionVersion: number }
  interface Session {
    /** Update request only; the server resolves the full company and never echoes this input. */
    companyId?: string;
    user: DefaultSession["user"] & { id: string; login: string; isAdmin: boolean; darkMode: boolean; sessionVersion: number; company?: SessionCompany | null; companyChoices?: readonly CompanyChoice[] };
  }
}
declare module "@auth/core/jwt" {
  interface JWT { login?: string; isAdmin?: boolean; darkMode?: boolean; sessionVersion?: number; company?: SessionCompany | null }
}
