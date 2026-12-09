import { redirect } from "next/navigation";

// Subscriptions now live on the agency list (plan, status and days left in
// one table) — keep the old address working for bookmarks.
export default function AdminSubscriptionsRedirect() {
  redirect("/admin/acenteler");
}
