"use client";

import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";
import { useTheme } from "@/components/ui/ThemeProvider";

export default function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const t = useTranslations("Header");

  return (
    <button
      type="button"
      className="glass-icon"
      aria-label={t("theme")}
      title={t("theme")}
      onClick={toggleTheme}
    >
      {theme === "dark" ? (
        <Sun size={19} />
      ) : (
        <Moon size={19} />
      )}
    </button>
  );
}