import { useTranslation } from "react-i18next";

export function AppFooter() {
  const { t } = useTranslation();
  return (
    <footer className="flex min-h-[56px] shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-t border-line-soft/80 px-5 py-3 text-xs leading-4 xl:py-0">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 whitespace-nowrap">
        <span className="font-medium text-ink-secondary">{t("shell.footer.copyright")}</span>
        <a
          href={`mailto:${t("shell.footer.supportEmail")}`}
          className="font-normal text-ink-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {t("shell.footer.supportEmail")}
        </a>
      </div>
      <span className="font-normal whitespace-nowrap text-ink-secondary">{t("shell.footer.project")}</span>
    </footer>
  );
}
