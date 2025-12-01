export type Status = "ACTIVE" | "INACTIVE";

export type GenericRow = {
  id: string;
  code: string;
  name: string;
  status: Status;
  description?: string;
};
