import AuthProvider from "@/components/providers/AuthProvider";
import AccessTracker from "@/components/providers/AccessTracker";
import MainShell from "@/components/ui/MainShell";
import { DeviceProvider } from "@/hooks/useDevice";
import { PermissionProvider } from "@/hooks/usePermissions";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <PermissionProvider>
        <AccessTracker />
        <DeviceProvider>
          <MainShell>{children}</MainShell>
        </DeviceProvider>
      </PermissionProvider>
    </AuthProvider>
  );
}


