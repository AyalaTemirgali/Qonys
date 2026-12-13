import { useTranslations } from "next-intl";

import {
  Building2,
  House,
  LandPlot,
  Store,
  ArrowUpRight,
  ShieldCheck,
  MapPin,
  CalendarDays,
  Plus,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import Hero from "@/components/home/Hero";

export default function HomePage() {
  const t = useTranslations("Home");
  const h = useTranslations("Header");

  const categories = [
    {
      name: t("apartment"),
      icon: Building2,
      type: "apartment",
    },
    {
      name: t("house"),
      icon: House,
      type: "house",
    },
    {
      name: t("commercial"),
      icon: Store,
      type: "commercial",
    },
    {
      name: t("land"),
      icon: LandPlot,
      type: "land",
    },
  ];

  return (
    <main className="home-page">
      <Hero />

      <section className="content-section">
        <span className="section-label">
          {t("categoriesLabel")}
        </span>

        <h2>{t("categoriesTitle")}</h2>

        <p className="section-description">
          {t("categoriesDescription")}
        </p>

        <div className="new-category-grid">
          {categories.map((item) => (
            <Link
              key={item.type}
              href={`/properties?property_type=${item.type}`}
              className="new-category-card"
            >
              <div className="new-category-icon">
                <item.icon size={30} strokeWidth={1.5} />
              </div>

              <ArrowUpRight
                className="category-arrow-new"
                size={22}
              />

              <h3>{item.name}</h3>
            </Link>
          ))}
        </div>
      </section>

      <section className="content-section">
        <div className="section-top">
          <h2>{t("latest")}</h2>

          <Link href="/properties" className="view-all">
            {t("viewAll")}
            <ArrowUpRight size={18} />
          </Link>
        </div>

        <div className="new-empty-state">
          <Building2 size={46} strokeWidth={1.3} />

          <h3>{t("empty")}</h3>

          <p>{t("emptyDescription")}</p>

          <Link
            href="/properties/create"
            className="solid-button"
          >
            <Plus size={18} />
            {h("add")}
          </Link>
        </div>
      </section>

      <section className="content-section benefits-new">
        <div>
          <ShieldCheck size={32} strokeWidth={1.5} />
          <h3>{t("verified")}</h3>
          <p>{t("verifiedDescription")}</p>
        </div>

        <div>
          <MapPin size={32} strokeWidth={1.5} />
          <h3>{t("mapTitle")}</h3>
          <p>{t("mapDescription")}</p>
        </div>

        <div>
          <CalendarDays size={32} strokeWidth={1.5} />
          <h3>{t("viewing")}</h3>
          <p>{t("viewingDescription")}</p>
        </div>
      </section>
    </main>
  );
}