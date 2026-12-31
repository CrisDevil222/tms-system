import { redirect } from "next/navigation";
import { getOverviewAccessAndFallback } from "@/lib/checkPermission";
import OverviewDashboard from "./components/OverviewDashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { allowed, redirectTo } = await getOverviewAccessAndFallback();
  if (!allowed) {
    redirect(redirectTo);
  }
  return <OverviewDashboard />;
}
