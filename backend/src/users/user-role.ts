export const USER_ROLES = [
  'main_manager',
  'warehouse',
  'sales',
  'accounting',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  main_manager: 'مدیر اصلی',
  warehouse: 'انباردار',
  sales: 'فروش',
  accounting: 'حسابداری',
};

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}