import { WorkspaceLayout } from "@/react/components/workspace-layout";
import { DialogHost } from "@/react/components/ui/confirm-dialog";
import { HostsPage } from "@/react/pages/hosts";
import { SettingsPage } from "@/react/pages/settings-page";
import { SpeedtestPage } from "@/react/pages/speedtest";
import { SessionProvider, useSession } from "@/react/state/session";
import { useEffect } from "react";
import { initializeWindowTheme } from "@/react/state/window-theme";

export function App() {
  return (
    <SessionProvider>
      <Shell />
    </SessionProvider>
  );
}

function Shell() {
  useEffect(() => initializeWindowTheme(), []);
  const session = useSession();

  return (
    <>
      <WorkspaceLayout>
        {session.workspace === "hosts" ? (
          <HostsPage />
        ) : session.workspace === "settings" ? (
          <SettingsPage />
        ) : (
          <SpeedtestPage />
        )}
      </WorkspaceLayout>
      <DialogHost />
    </>
  );
}
