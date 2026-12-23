import { Button } from "@/react/components/ui/button";
import { Slider } from "@/react/components/ui/slider";
import { AppearancePreviews } from "@/react/components/settings-appearance";
import { Page } from "@/react/components/page";
import { detectAppOs } from "@/react/lib/platform";
import {
  resetSettings,
  updateSettings,
  useSettings,
} from "@/react/state/settings";

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b border-line py-4 last:border-b-0 sm:flex-row sm:items-start sm:gap-6">
      <div className="w-32 shrink-0 pt-1 text-sm font-semibold text-ink">{label}</div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">{children}</div>
    </div>
  );
}

export function SettingsPage() {
  const settings = useSettings();
  const os = detectAppOs();

  return (
    <Page
      title="设置"
      actions={
        <Button size="sm" onClick={() => resetSettings()}>
          恢复默认值
        </Button>
      }
    >
      <div className="mx-auto w-full max-w-[820px]">
        <SettingRow label="明暗模式">
          <AppearancePreviews
            os={os}
            value={settings.appearance}
            onChange={(appearance) => updateSettings({ appearance })}
          />
        </SettingRow>
        <SettingRow label="界面字号">
          <Slider
            aria-label="界面字号"
            min={11}
            max={20}
            value={settings.fontSize}
            formatTip={(size) => `${size} px`}
            onChange={(fontSize) => updateSettings({ fontSize })}
          />
          <span className="text-sm tabular-nums">{settings.fontSize} px</span>
        </SettingRow>
      </div>
    </Page>
  );
}
