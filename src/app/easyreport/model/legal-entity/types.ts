export type LegalEntityStatus = "ACTIVE" | "INACTIVE";

export interface LegalEntity {
  id: string;
  code: string;
  name: string;
  country: string;   // ISO code, es. "IT"
  currency: string;  // ISO code, es. "EUR"
  status: LegalEntityStatus;
  description?: string;
}
