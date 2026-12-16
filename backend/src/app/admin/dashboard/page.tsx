import { getCurrentUser } from "@/lib/auth";
import AdminDashboard from "../AdminDashboard";
import { redirect } from "next/navigation";

export const metadata = { title: "Admin · Portfolio CMS" };

export const instant = false;

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (user) {
    return <AdminDashboard />;
  }
  redirect("/admin");
}
