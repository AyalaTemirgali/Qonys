
"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import {
  Heart,
  ArrowUpRight,
  LogIn,
  RefreshCw,
} from "lucide-react";

import api from "@/lib/api";
import { Link } from "@/i18n/navigation";

import PropertyCard, {
  type CatalogProperty,
} from "@/components/properties/PropertyCard";

import { useFavorites } from "./FavoritesProvider";

interface FavoritesResponse {
  data: CatalogProperty[];
  total: number;
}

export default function FavoritesPage() {
  const t = useTranslations("Favorites");

  const {
    ids,
    loading: authLoading,
    isAuthenticated,
  } = useFavorites();

  const [properties, setProperties] =
    useState<CatalogProperty[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      setProperties([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadFavorites() {
      setLoading(true);
      setError(false);

      try {
        const response =
          await api.get<FavoritesResponse>(
            "/favorites",
            {
              signal: controller.signal,
            }
          );

        if (!controller.signal.aborted) {
          setProperties(response.data.data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadFavorites();

    return () => controller.abort();
  }, [
    ids,
    authLoading,
    isAuthenticated,
    reload,
  ]);

  const visibleProperties = properties.filter(
    (property) => ids.includes(property.id)
  );

  return (
    <main className="owner-dashboard favorites-page">

      <section className="catalog-heading">

        <span className="dashboard-eyebrow">
          QONYS / FAVORITES
        </span>

        <h1>{t("title")}</h1>

        <p>{t("subtitle")}</p>

      </section>

      {authLoading || loading ? (

        <div className="catalog-grid">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="catalog-skeleton"
            />
          ))}
        </div>

      ) : !isAuthenticated ? (

        <section className="favorites-empty">

          <div className="favorites-empty-icon">
            <LogIn size={38} />
          </div>

          <h2>{t("loginTitle")}</h2>

          <p>{t("loginDescription")}</p>

          <Link
            href="/login"
            className="dashboard-primary"
          >
            {t("login")}
            <ArrowUpRight size={18} />
          </Link>

        </section>

      ) : error ? (

        <section className="favorites-empty">

          <h2>{t("loadError")}</h2>

          <button
            type="button"
            className="dashboard-primary"
            onClick={() =>
              setReload((previous) => previous + 1)
            }
          >
            <RefreshCw size={18} />
            {t("refresh")}
          </button>

        </section>

      ) : visibleProperties.length === 0 ? (

        <section className="favorites-empty">

          <div className="favorites-empty-icon">
            <Heart size={42} strokeWidth={1.5} />
          </div>

          <h2>{t("empty")}</h2>

          <p>{t("emptyDescription")}</p>

          <Link
            href="/properties"
            className="dashboard-primary"
          >
            {t("browse")}
            <ArrowUpRight size={18} />
          </Link>

        </section>

      ) : (

        <>

          <div className="favorites-toolbar">

            <h2>
              {t("count", {
                count: visibleProperties.length,
              })}
            </h2>

            <Link
              href="/properties"
              className="details-back"
            >
              {t("browse")}
              <ArrowUpRight size={17} />
            </Link>

          </div>

          <div className="catalog-grid">

            {visibleProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
              />
            ))}

          </div>

        </>

      )}

    </main>
  );
}
