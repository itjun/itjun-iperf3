import { Alert, AlertDescription } from "@/react/components/ui/alert";
import { Button } from "@/react/components/ui/button";
import { X } from "lucide-react";
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { FlashMessage } from "@/react/lib/use-flash-message";
import { cn } from "@/react/lib/utils";

export function Page({
  title,
  actions,
  toolbar,
  children,
  dark = false,
  flush = false,
  onRefresh,
  refreshing = false,
  heading,
  scrollLabel,
  toolsDivider = true,
}: {
  title?: string;
  actions?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
  dark?: boolean;
  flush?: boolean;
  onRefresh?: () => void | Promise<void | boolean>;
  refreshing?: boolean;
  heading?: string | false;
  scrollLabel?: string;
  toolsDivider?: boolean;
}) {
  useEffect(() => {
    if (!onRefresh) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const isModifier = navigator.platform.includes("Mac")
        ? event.metaKey && !event.ctrlKey
        : event.ctrlKey && !event.metaKey;
      if (!isModifier || event.code !== "KeyR") return;
      event.preventDefault();
      if (!refreshing) void onRefresh();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onRefresh, refreshing]);

  const padded = !flush && !dark;
  const inlineTitle =
    heading === false
      ? undefined
      : typeof heading === "string"
        ? heading
        : title;

  let inlineToolbar: ReactNode = null;
  if (inlineTitle || toolbar || actions) {
    inlineToolbar = (
      <div
        className={cn(
          "uiux-page-tools drag-region flex min-h-8 min-w-0 shrink-0 flex-wrap items-center gap-3 pb-3",
          toolsDivider && "border-b border-line",
          !padded && "px-[var(--gap-card)] pt-[var(--gap-card)]",
        )}
        data-divider={toolsDivider ? undefined : "false"}
      >
        {inlineTitle ? <h1 className="uiux-page-title shrink-0 text-[20px] leading-[1.4] font-semibold">{inlineTitle}</h1> : null}
        <div className={cn("uiux-page-actions flex min-w-0 flex-1 flex-wrap items-center gap-2", inlineTitle && "justify-end @max-[641px]/page-content:basis-full @max-[641px]/page-content:justify-start")}>{toolbar}{actions}</div>
      </div>
    );
  }

  return (
    <div className="uiux-page flex h-full min-h-0 min-w-0 flex-col text-ink">
      {padded ? null : inlineToolbar}
      <div
        role={scrollLabel ? "region" : undefined}
        aria-label={scrollLabel}
        tabIndex={scrollLabel ? 0 : undefined}
        className={cn(
          "uiux-page-content @container/page-content content-float flex min-w-0 flex-1 flex-col",
          dark && "bg-graphite text-graphite-text",
          padded && "gap-card p-4",
          scrollLabel && "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
        )}
      >
        {padded ? inlineToolbar : null}
        {children}
      </div>
    </div>
  );
}

/** 状态提示的四种颜色；warn 是 warning 的旧名 */
type NoticeTone = "success" | "info" | "warning" | "warn" | "error";

function NoticeIcon({ tone }: { tone: NoticeTone }) {
  let symbol: ReactNode;
  if (tone === "success") {
    symbol = <path d="M7.5 12.5l3 3 6-6" fill="none" strokeWidth={2} />;
  } else if (tone === "info") {
    symbol = (
      <>
        <circle cx={12} cy={7.5} r={1.25} className="fill-surface" stroke="none" />
        <path d="M12 11v6" fill="none" strokeWidth={2} />
      </>
    );
  } else {
    symbol = (
      <>
        <path d="M12 7v6" fill="none" strokeWidth={2} />
        <circle cx={12} cy={16.5} r={1.25} className="fill-surface" stroke="none" />
      </>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="mt-1 size-4 shrink-0 stroke-surface"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx={12} cy={12} r={11} fill="currentColor" stroke="none" />
      {symbol}
    </svg>
  );
}

export function Notice({
  text,
  tone = "error",
  actions,
  onClose,
  leaving = false,
  onMouseEnter,
  onMouseLeave,
}: {
  text: string;
  tone?: NoticeTone;
  actions?: ReactNode;
  onClose?: () => void;
  leaving?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  return (
    <Alert
      variant={tone}
      className={cn(actions && "flex-wrap", leaving ? "motion-notice-out" : "motion-notice-in")}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <NoticeIcon tone={tone} />
      <AlertDescription className={actions ? "basis-48" : undefined}>{text}</AlertDescription>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      {onClose ? (
        <Button variant="icon"
          aria-label="关闭提示"
          onClick={onClose}
          size="icon-sm" className="-mr-1 focus-visible:text-ink focus-visible:outline-accent"
        >
          <X size={16} strokeWidth={1.5} aria-hidden />
        </Button>
      ) : null}
    </Alert>
  );
}

/** 提示条锚定 C 区内容起点。 */
function useContentTop(): number {
  const [bottom, setBottom] = useState(0);
  useLayoutEffect(() => {
    const toolbar = document.querySelector(".glass-chrome-main");
    if (!toolbar) return;
    const measure = () => setBottom(toolbar.getBoundingClientRect().top);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(toolbar);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return bottom;
}

/**
 * 渲染 useFlashMessage 的错误 / 待处理 / 成功提示条；三者互斥，同一时刻最多一条。
 */
export function FlashNotices({ flash }: { flash: FlashMessage }) {
  const top = useContentTop();

  let notice: ReactNode = null;
  if (flash.error) {
    notice = <Notice text={flash.error} onClose={flash.clearError} />;
  } else if (flash.warn) {
    notice = <Notice text={flash.warn} tone="warning" onClose={flash.clearWarn} />;
  } else if (flash.toast) {
    notice = (
      <Notice
        text={flash.toast}
        tone="success"
        leaving={flash.toastLeaving}
        onClose={flash.clearToast}
        onMouseEnter={flash.pauseToast}
        onMouseLeave={flash.resumeToast}
      />
    );
  }
  if (!notice) return null;

  return createPortal(
    <div
      className="pointer-events-none fixed inset-x-0 z-[100] flex justify-center px-4 pt-4"
      style={{ top }}
    >
      <div
        className="pointer-events-auto w-fit max-w-[min(560px,100%)]"
        onPointerDown={(event) => event.stopPropagation()}
      >
        {notice}
      </div>
    </div>,
    document.body,
  );
}
