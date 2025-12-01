import { LegalEntity } from "./types";

export const MOCK_LEGAL_ENTITIES: LegalEntity[] = [
  {
    id: "1",
    code: "IT001",
    name: "ACME Italia S.p.A.",
    country: "IT",
    currency: "EUR",
    status: "ACTIVE",
    description: "Società italiana - reporting in EUR",
  },
  {
    id: "2",
    code: "US010",
    name: "ACME US Inc.",
    country: "US",
    currency: "USD",
    status: "ACTIVE",
    description: "Società USA - reporting in USD",
  },
  {
    id: "3",
    code: "UK005",
    name: "ACME UK Ltd.",
    country: "GB",
    currency: "GBP",
    status: "INACTIVE",
    description: "Entity in fase di dismissione",
  },
];
