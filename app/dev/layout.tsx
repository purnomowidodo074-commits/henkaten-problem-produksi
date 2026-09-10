import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DevLayout({ children }: { children: React.ReactNode }) {
  if (!(await requireRole("developer"))) redirect("/login");
  return <>{children}</>;
}
