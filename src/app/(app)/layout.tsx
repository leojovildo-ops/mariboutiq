import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "@/components/layout/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  const alertsCount = await prisma.alert.count({ where: { status: "PENDING" } });

  return (
    <div className="flex min-h-screen bg-cream-200">
      <Sidebar
        role={session.user.role}
        userName={session.user.name ?? session.user.email ?? ""}
        alertsCount={alertsCount}
      />
      <main className="min-w-0 flex-1 p-9">{children}</main>
    </div>
  );
}
