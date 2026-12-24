import { WorkspaceLayout } from "@/react/components/workspace-layout";
import { DialogHost } from "@/react/components/ui/confirm-dialog";
import { SpeedtestPage } from "@/react/pages/speedtest";
import { SessionProvider } from "@/react/state/session";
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
  return (
    <>
      <WorkspaceLayout>
        <SpeedtestPage />
      </WorkspaceLayout>
      <DialogHost />
    </>
  );
}
