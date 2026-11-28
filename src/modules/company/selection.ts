import type { CompanyChoice, CompanySessionState } from "@/lib/company/types";

/** More than one assignment always needs an explicit valid selection. */
export function selectCompany(choices: readonly CompanyChoice[], selectedId?: string | null): CompanySessionState {
  const selected = choices.length === 1 ? choices[0] : choices.find(choice => choice.id === selectedId);
  return { choices, company: selected ? { id: selected.id, name: selected.name, parentId: selected.parentId } : null };
}
