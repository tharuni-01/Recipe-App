// Shared className tokens so every surface uses the same warm, AA-contrast theme.
export const ui = {
  page: "mx-auto min-h-dvh max-w-3xl px-4 pb-20",
  input:
    "w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-base text-foreground placeholder:text-muted/80 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15",
  label: "flex flex-col gap-1.5 text-sm font-medium text-foreground/80",
  hint: "font-normal text-muted",
  btnPrimary:
    "inline-flex items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-base font-medium text-white shadow-sm transition hover:brightness-110 active:brightness-95 disabled:opacity-50",
  btnSmall:
    "inline-flex items-center justify-center rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white shadow-sm transition hover:brightness-110 active:brightness-95",
  btnGhost: "text-sm font-medium text-muted transition hover:text-foreground",
  card: "rounded-2xl border border-border bg-card shadow-sm",
  chip: "rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent",
};
