import AuthProvider from "@/components/providers/AuthProvider";
import Sidebar from "@/components/ui/Sidebar";
import { PermissionProvider } from "@/hooks/usePermissions";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-screen flex overflow-hidden">
      <AuthProvider>
        <PermissionProvider>
          <Sidebar />
          <main className="flex-1 flex flex-col min-w-0 overflow-y-auto bg-slate-50">
            {children}
          </main>
        </PermissionProvider>
      </AuthProvider>
    </div>
  );
}


