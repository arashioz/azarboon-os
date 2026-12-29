import { redirect } from "next/navigation";

export default function LegacyNamesPage() {
  redirect("/dashboard/products/fields");
}