"use client";

import { useState, useEffect, useRef } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

const languages = [
  { code: "kk", short: "ҚАЗ", name: "Қазақша" },
  { code: "ru", short: "РУС", name: "Русский" },
  { code: "en", short: "ENG", name: "English" },
];

export default function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("Header");

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const current = languages.find(
    (item) => item.code === locale
  );

  useEffect(() => {
    function closeOutside(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  function changeLanguage(code: string) {
    setOpen(false);

    router.replace(
      `${pathname}${window.location.search}`,
      { locale: code }
    );
  }

  return (
    <div className="language-wrapper" ref={ref}>
      <button
        type="button"
        className="language-trigger"
        aria-label={t("language")}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Globe size={16} />
        <span>{current?.short}</span>
        <ChevronDown size={12} />
      </button>

      {open && (
        <div className="language-dropdown">
          {languages.map((language) => (
            <button
              type="button"
              key={language.code}
              className={
                locale === language.code
                  ? "language-option selected"
                  : "language-option"
              }
              onClick={() => changeLanguage(language.code)}
            >
              <span>{language.name}</span>

              {locale === language.code && (
                <Check size={17} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}