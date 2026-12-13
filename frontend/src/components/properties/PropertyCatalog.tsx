"use client";

import {
  useEffect,
  useState,
} from "react";

import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

import {
  Search,
  SlidersHorizontal,
  House,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import api from "@/lib/api";

import PropertyCard, {
  type CatalogProperty,
} from "./PropertyCard";

interface Filters {
  search: string;
  city: string;
  district: string;
  dealType: string;
  propertyType: string;
  minPrice: string;
  maxPrice: string;
  rooms: string;
  sort: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CatalogResponse {
  data: CatalogProperty[];
  pagination: Pagination;
}

const initialFilters: Filters = {
  search: "",
  city: "",
  district: "",
  dealType: "",
  propertyType: "",
  minPrice: "",
  maxPrice: "",
  rooms: "",
  sort: "newest",
};

export default function PropertyCatalog() {
  const t = useTranslations("Catalog");

  const searchParams = useSearchParams();

  const urlDealType =
    searchParams.get("dealType") ||
    searchParams.get("deal_type") ||
    "";

  const dealType =
    urlDealType === "sale" ||
    urlDealType === "rent"
      ? urlDealType
      : "";

  const [filters, setFilters] = useState<Filters>({
    ...initialFilters,
    dealType,
  });

  const [appliedFilters, setAppliedFilters] =
    useState<Filters>({
      ...initialFilters,
      dealType,
    });

  const [properties, setProperties] =
    useState<CatalogProperty[]>([]);

  const [pagination, setPagination] =
    useState<Pagination>({
      page: 1,
      limit: 12,
      total: 0,
      totalPages: 0,
    });

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [validationError, setValidationError] =
    useState("");

  const [showFilters, setShowFilters] =
    useState(false);

  const [reload, setReload] = useState(0);

  // Переход из меню Продажа / Аренда

  useEffect(() => {
    setFilters((previous) => ({
      ...previous,
      dealType,
    }));

    setAppliedFilters((previous) => ({
      ...previous,
      dealType,
    }));

    setPage(1);
  }, [dealType]);

  // Получение объявлений

  useEffect(() => {
    const controller = new AbortController();

    async function loadProperties() {
      setLoading(true);
      setError("");

      try {
        const params: Record<string, string | number> = {
          page,
          limit: 12,
        };

        Object.entries(appliedFilters).forEach(
          ([key, value]) => {
            if (value.trim() !== "") {
              params[key] = value.trim();
            }
          }
        );

        const response =
          await api.get<CatalogResponse>(
            "/properties",
            {
              params,
              signal: controller.signal,
            }
          );

        if (controller.signal.aborted) return;

        setProperties(response.data.data);
        setPagination(response.data.pagination);

      } catch {
        if (!controller.signal.aborted) {
          setError(t("loadError"));
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProperties();

    return () => controller.abort();

  }, [appliedFilters, page, reload, t]);

  function updateFilter(
    key: keyof Filters,
    value: string
  ) {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function applyFilters(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setValidationError("");

    if (
      filters.minPrice !== "" &&
      filters.maxPrice !== "" &&
      Number(filters.minPrice) >
        Number(filters.maxPrice)
    ) {
      setValidationError(t("priceError"));
      return;
    }

    setPage(1);
    setAppliedFilters({ ...filters });
    setShowFilters(false);
  }

  function resetFilters() {
    setFilters({ ...initialFilters });
    setAppliedFilters({ ...initialFilters });
    setValidationError("");
    setPage(1);
  }

  function changeDealType(value: string) {
    setFilters((previous) => ({
      ...previous,
      dealType: value,
    }));

    setAppliedFilters((previous) => ({
      ...previous,
      dealType: value,
    }));

    setPage(1);
  }

  function changeSort(value: string) {
    updateFilter("sort", value);

    setAppliedFilters((previous) => ({
      ...previous,
      sort: value,
    }));

    setPage(1);
  }

  return (
    <main className="owner-dashboard property-catalog">

      <section className="catalog-heading">

        <span className="dashboard-eyebrow">
          QONYS / REAL ESTATE
        </span>

        <h1>{t("title")}</h1>

        <p>{t("subtitle")}</p>

      </section>

      {/* Продажа и аренда */}

      <div className="catalog-tabs">

        {["", "sale", "rent"].map((value) => (
          <button
            type="button"
            key={value || "all"}
            className={
              filters.dealType === value
                ? "catalog-tab active"
                : "catalog-tab"
            }
            onClick={() => changeDealType(value)}
          >
            {t(value || "all")}
          </button>
        ))}

      </div>

      {/* Поиск и фильтры */}

      <form
        className="catalog-filter-panel"
        onSubmit={applyFilters}
      >

        <div className="catalog-search-row">

          <div className="catalog-search-input">
            <Search size={21} />

            <input
              type="search"
              value={filters.search}
              placeholder={t("searchPlaceholder")}
              aria-label={t("search")}
              onChange={(event) =>
                updateFilter(
                  "search",
                  event.target.value
                )
              }
            />
          </div>

          <button
            type="button"
            className="catalog-filter-toggle"
            aria-expanded={showFilters}
            onClick={() =>
              setShowFilters(!showFilters)
            }
          >
            <SlidersHorizontal size={19} />
            {t("filters")}
          </button>

          <button
            type="submit"
            className="dashboard-primary"
          >
            <Search size={18} />
            {t("search")}
          </button>

        </div>

        <div className={
          showFilters
            ? "catalog-filter-grid expanded"
            : "catalog-filter-grid"
        }>

          <label>
            {t("city")}

            <input
              value={filters.city}
              placeholder={t("anyCity")}
              onChange={(event) =>
                updateFilter("city", event.target.value)
              }
            />
          </label>

          <label>
            {t("district")}

            <input
              value={filters.district}
              placeholder={t("anyDistrict")}
              onChange={(event) =>
                updateFilter(
                  "district",
                  event.target.value
                )
              }
            />
          </label>

          <label>
            {t("propertyType")}

            <select
              value={filters.propertyType}
              onChange={(event) =>
                updateFilter(
                  "propertyType",
                  event.target.value
                )
              }
            >
              <option value="">{t("allTypes")}</option>

              <option value="apartment">
                {t("apartment")}
              </option>

              <option value="house">
                {t("house")}
              </option>

              <option value="commercial">
                {t("commercial")}
              </option>

              <option value="land">
                {t("land")}
              </option>
            </select>
          </label>

          <label>
            {t("rooms")}

            <select
              value={filters.rooms}
              onChange={(event) =>
                updateFilter(
                  "rooms",
                  event.target.value
                )
              }
            >
              <option value="">{t("anyRooms")}</option>

              {[1, 2, 3, 4, 5, 6].map((room) => (
                <option key={room} value={room}>
                  {room}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t("minPrice")}

            <input
              type="number"
              min="0"
              step="any"
              value={filters.minPrice}
              placeholder="0 ₸"
              onChange={(event) =>
                updateFilter(
                  "minPrice",
                  event.target.value
                )
              }
            />
          </label>

          <label>
            {t("maxPrice")}

            <input
              type="number"
              min="0"
              step="any"
              value={filters.maxPrice}
              placeholder="₸"
              onChange={(event) =>
                updateFilter(
                  "maxPrice",
                  event.target.value
                )
              }
            />
          </label>

        </div>

        {validationError && (
          <p className="auth-error" role="alert">
            {validationError}
          </p>
        )}

        <button
          type="button"
          className="catalog-reset"
          onClick={resetFilters}
        >
          <X size={16} />
          {t("reset")}
        </button>

      </form>

      {/* Результаты поиска */}

      <section className="catalog-results-toolbar">

        <div>
          <h2>{t("results")}</h2>

          <p>
            {loading
              ? t("loading")
              : error
                ? t("loadError")
                : t("found", {
                    count: pagination.total,
                  })}
          </p>
        </div>

        <div className="catalog-sort">

          <select
            aria-label={t("sort")}
            value={filters.sort}
            onChange={(event) =>
              changeSort(event.target.value)
            }
          >
            <option value="newest">
              {t("newest")}
            </option>

            <option value="price_asc">
              {t("priceAsc")}
            </option>

            <option value="price_desc">
              {t("priceDesc")}
            </option>
          </select>

          <button
            type="button"
            className="dashboard-icon-button"
            aria-label={t("refresh")}
            disabled={loading}
            onClick={() =>
              setReload((previous) => previous + 1)
            }
          >
            <RefreshCw size={18} />
          </button>

        </div>

      </section>

      {loading ? (
        <div className="catalog-grid">

          {[1, 2, 3].map((item) => (
            <div
              className="catalog-skeleton"
              key={item}
            />
          ))}

        </div>

      ) : error ? (
        <div className="dashboard-empty">

          <p>{error}</p>

          <button
            type="button"
            className="dashboard-primary"
            onClick={() =>
              setReload((previous) => previous + 1)
            }
          >
            {t("refresh")}
          </button>

        </div>

      ) : properties.length === 0 ? (
        <div className="dashboard-empty">

          <House size={48} />

          <h3>{t("empty")}</h3>

          <p>{t("emptyDescription")}</p>

          <button
            type="button"
            className="dashboard-primary"
            onClick={resetFilters}
          >
            {t("reset")}
          </button>

        </div>

      ) : (
        <section className="catalog-grid">

          {properties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
            />
          ))}

        </section>
      )}

      {/* Пагинация */}

      {!loading &&
        !error &&
        pagination.totalPages > 1 && (

          <div className="catalog-pagination">

            <button
              type="button"
              disabled={page <= 1}
              aria-label={t("previous")}
              onClick={() =>
                setPage((previous) => previous - 1)
              }
            >
              <ChevronLeft size={20} />
            </button>

            <span>
              {page} / {pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={
                page >= pagination.totalPages
              }
              aria-label={t("next")}
              onClick={() =>
                setPage((previous) => previous + 1)
              }
            >
              <ChevronRight size={20} />
            </button>

          </div>
        )}

    </main>
  );
}