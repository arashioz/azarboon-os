import { authFetchJson } from "./auth-fetch";

export type Customer = {
  id: string;
  name: string;
  phone: string | null;
  company: string | null;
  city: string | null;
  notes: string | null;
  categoryKey: string;
  categoryLabel: string;
};

export type CustomerCategory = {
  key: string;
  label: string;
  kind: "company" | "letter";
  customers: Customer[];
};

export async function apiListCustomers(token: string): Promise<{
  categories: CustomerCategory[];
  total: number;
}> {
  return authFetchJson(token, "/customers");
}