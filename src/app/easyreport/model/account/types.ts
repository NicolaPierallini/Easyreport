export type AccountType = "BS" | "PL" | "STATISTICAL" | "OFF_BALANCE";
export type NormalSign = "DEBIT" | "CREDIT";
export type AccountStatus = "ACTIVE" | "INACTIVE";

export interface Account {
  id: string;
  code: string;
  name: string;
  description?: string;
  parentCode?: string;
  accountType: AccountType;
  normalSign: NormalSign;
  isPosting: boolean;     // true = conto di movimento, false = totale
  isCalculated: boolean;  // true = conto calcolato
  reportGroup?: string;   // es. "Revenue", "COGS", "Opex"
  status: AccountStatus;
}
