"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { motion } from "motion/react";

import {
  MapPin,
  Search,
  ArrowUpRight,
} from "lucide-react";

import { useRouter } from "@/i18n/navigation";

const cities = [
  { value: "Астана", en: "Astana" },
  { value: "Алматы", en: "Almaty" },
  { value: "Шымкент", en: "Shymkent" },
  { value: "Караганда", kk: "Қарағанды", en: "Karaganda" },
  { value: "Актобе", kk: "Ақтөбе", en: "Aktobe" },
];

export default function Hero() {
  const t = useTranslations("Home");
  const locale = useLocale();
  const router = useRouter();

  const [deal, setDeal] = useState("sale");
  const [city, setCity] = useState("Астана");
  const [rooms, setRooms] = useState("");
  const [price, setPrice] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();

    const params = new URLSearchParams({
      deal_type: deal,
      city,
    });

    if (rooms) params.set("rooms", rooms);
    if (price) params.set("max_price", price);

    router.push(`/properties?${params.toString()}`);
  }

  return (
    <section className="hero-new">
      <motion.div
        className="hero-new-content"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <div className="hero-glass-badge">
          <MapPin size={15} />
          {t("badge")}
        </div>

        <h1>
          {t("title1")}
          <br />
          <span>{t("title2")}</span>
        </h1>

        <p>{t("description")}</p>

        <form
          className="glass-search"
          onSubmit={handleSearch}
        >
          <div className="glass-tabs">
            <button
              type="button"
              className={deal === "sale" ? "active" : ""}
              onClick={() => setDeal("sale")}
            >
              {t("buy")}
            </button>

            <button
              type="button"
              className={deal === "rent" ? "active" : ""}
              onClick={() => setDeal("rent")}
            >
              {t("rent")}
            </button>
          </div>

          <div className="glass-fields">
            <label>
              <span>{t("city")}</span>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
              >
                {cities.map((item) => (
                  <option
                    key={item.value}
                    value={item.value}
                  >
                    {locale === "en"
                      ? item.en
                      : locale === "kk"
                        ? item.kk || item.value
                        : item.value}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>{t("rooms")}</span>

              <select
                value={rooms}
                onChange={(e) => setRooms(e.target.value)}
              >
                <option value="">{t("any")}</option>

                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>{t("price")}</span>

              <input
                type="number"
                min="0"
                value={price}
                placeholder={t("unlimited")}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>

            <button className="hero-search-button">
              <Search size={19} />
              {t("search")}
              <ArrowUpRight size={17} />
            </button>
          </div>
        </form>
      </motion.div>

      <div className="hero-decoration">
        QONYS / KZ
      </div>
    </section>
  );
}