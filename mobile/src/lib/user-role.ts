export type UserRole =
  | "main_manager"
  | "warehouse"
  | "sales"
  | "accounting";

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  main_manager: "مدیر اصلی",
  warehouse: "انباردار",
  sales: "فروش",
  accounting: "حسابداری",
};

export function roleLabel(role: string | undefined): string {
  if (!role) return "—";
  if (role in USER_ROLE_LABELS) {
    return USER_ROLE_LABELS[role as UserRole];
  }
  return role;
}