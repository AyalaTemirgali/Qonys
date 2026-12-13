import { useTranslations } from "next-intl";
import { House } from "lucide-react";
import { Link } from "@/i18n/navigation";

export default function Footer() {
  const t = useTranslations("Footer");

  return (
    <footer className="site-footer">
      <div>
        <Link href="/" className="brand">
          <House size={26} />
          Qonys<span>.</span>
        </Link>

        <p>{t("description")}</p>
      </div>

      <p>© 2026 Qonys. {t("rights")}</p>
    </footer>
  );
}