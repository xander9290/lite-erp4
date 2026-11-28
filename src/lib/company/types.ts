import type { Prisma } from "@/generated/prisma/client";

export type SessionCompany = Readonly<{ id: string; name: string; parentId: string }>;
export type CompanyChoice = SessionCompany & Readonly<{ code: string; parentName: string }>;
export type CompanySessionState = Readonly<{ company: SessionCompany | null; choices: readonly CompanyChoice[] }>;
/** Optional module contribution. Account authentication remains the framework's responsibility. */
export type CompanyContextProvider = {
  resolve(tx: Prisma.TransactionClient, userId: string, selectedId?: string | null): Promise<CompanySessionState>;
};
