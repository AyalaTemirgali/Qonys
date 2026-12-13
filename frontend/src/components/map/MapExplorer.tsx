"use client";

import {
  useEffect,
  useState,
  useMemo,
} from "react";

import dynamic from "next/dynamic";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import {
  useTranslations,
  useLocale,
} from "next-intl";

import {
  MapPin,
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  X,
  ImageOff,
  BedDouble,
  Maximize,
  RefreshCw,
  Map as MapIcon,
} from "lucide-react";

import api from "@/lib/api";
import { Link } from "@/i18n/navigation";

import type {
  MapProperty,
} from "./PropertiesMap";

const PropertiesMap = dynamic(
  () => import("./PropertiesMap"),
  {
    ssr: false,
    loading: () => (
      <div className="qonys-explore-map catalog-skeleton" />
    ),
  }
);

interface Filters {
  city: string;
  district: string;
  dealType: string;
  minPrice: string;
  maxPrice: string;
  rooms: string;
}

interface MapResponse {
  data: MapProperty[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const initialFilters: Filters = {
  city: "",
  district: "",
  dealType: "",
  minPrice: "",
  maxPrice: "",
  rooms: "",
};

export default function MapExplorer() {
  const t = useTranslations("MapExplorer");
  const catalog = useTranslations("Catalog");
  const locale = useLocale();

  const [filters, setFilters] =
    useState<Filters>(initialFilters);

  const [appliedFilters, setAppliedFilters] =
    useState<Filters>(initialFilters);

  const [properties, setProperties] =
    useState<MapProperty[]>([]);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [validationError, setValidationError] =
    useState("");

  const [reload, setReload] = useState(0);

  const [showFilters, setShowFilters] =
    useState(false);

  const [total, setTotal] = useState(0);

  const [truncated, setTruncated] =
    useState(false);

  const selectedProperty = useMemo(
    () =>
      properties.find(
        (property) => property.id === selectedId
      ) || null,
    [properties, selectedId]
  );

  // Загрузка всех страниц каталога

  useEffect(() => {
    const controller = new AbortController();

    async function loadProperties() {
      setLoading(true);
      setError("");
      setSelectedId(null);
      setTruncated(false);

      try {
        const params:
          Record<string, string | number> = {
            page: 1,
            limit: 100,
          };

        Object.entries(appliedFilters).forEach(
          ([key, value]) => {
            if (value.trim() !== "") {
              params[key] = value.trim();
            }
          }
        );

        const firstResponse =
          await api.get<MapResponse>(
            "/properties",
            {
              params,
              signal: controller.signal,
            }
          );

        const allProperties = [
          ...firstResponse.data.data,
        ];

        const totalPages =
          firstResponse.data.pagination.totalPages;

        // Максимум 1000 объектов за одну загрузку.

        const pagesToLoad =
          Math.min(totalPages, 10);

        for (
          let page = 2;
          page <= pagesToLoad;
          page++
        ) {
          const response =
            await api.get<MapResponse>(
              "/properties",
              {
                params: {
                  ...params,
                  page,
                },
                signal: controller.signal,
              }
            );

          allProperties.push(
            ...response.data.data
          );
        }

        if (controller.signal.aborted) return;

        const uniqueProperties = [
          ...new Map(
            allProperties.map((property) => [
              property.id,
              property,
            ])
          ).values(),
        ];

        setProperties(
          uniqueProperties.filter(
            (property) =>
              Number.isFinite(property.latitude) &&
              Number.isFinite(property.longitude)
          )
        );

        setTotal(
          firstResponse.data.pagination.total
        );

        setTruncated(totalPages > 10);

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

  }, [appliedFilters, reload, t]);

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
      setValidationError(
        catalog("priceError")
      );

      return;
    }

    setAppliedFilters({ ...filters });
    setShowFilters(false);
  }

  function resetFilters() {
    setFilters({ ...initialFilters });

    setAppliedFilters({
      ...initialFilters,
    });

    setValidationError("");
  }

  function formatPrice(
    price: number | string
  ) {
    return new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
    }).format(Number(price));
  }

  return (
    <main className="owner-dashboard map-explorer">

      <section className="catalog-heading">

        <span className="dashboard-eyebrow">
          QONYS / MAP
        </span>

        <h1>{t("title")}</h1>

        <p>{t("subtitle")}</p>

      </section>

      {/* Фильтры */}

      <form
        className="catalog-filter-panel"
        onSubmit={applyFilters}
      >

        <div className="map-filter-toolbar">

          <div className="catalog-search-input">

            <MapPin size={20} />

            <input
              value={filters.city}
              placeholder={catalog("anyCity")}
              aria-label={catalog("city")}
              onChange={(event) =>
                updateFilter(
                  "city",
                  event.target.value
                )
              }
            />

          </div>

          <button
            type="button"
            className="map-filter-button"
            aria-expanded={showFilters}
            onClick={() =>
              setShowFilters(!showFilters)
            }
          >
            <SlidersHorizontal size={18} />
            {catalog("filters")}
          </button>

          <button
            type="submit"
            className="dashboard-primary"
          >
            <Search size={18} />
            {catalog("search")}
          </button>

        </div>

        {showFilters && (
          <div className="catalog-filter-grid expanded">

            <label>
              {catalog("district")}

              <input
                value={filters.district}
                placeholder={catalog("anyDistrict")}
                onChange={(event) =>
                  updateFilter(
                    "district",
                    event.target.value
                  )
                }
              />
            </label>

            <label>
              {t("dealType")}

              <select
                value={filters.dealType}
                onChange={(event) =>
                  updateFilter(
                    "dealType",
                    event.target.value
                  )
                }
              >
                <option value="">
                  {catalog("all")}
                </option>

                <option value="sale">
                  {catalog("sale")}
                </option>

                <option value="rent">
                  {catalog("rent")}
                </option>
              </select>
            </label>

            <label>
              {catalog("rooms")}

              <select
                value={filters.rooms}
                onChange={(event) =>
                  updateFilter(
                    "rooms",
                    event.target.value
                  )
                }
              >
                <option value="">
                  {catalog("anyRooms")}
                </option>

                {[1, 2, 3, 4, 5, 6].map(
                  (room) => (
                    <option
                      key={room}
                      value={room}
                    >
                      {room}
                    </option>
                  )
                )}
              </select>
            </label>

            <label>
              {catalog("minPrice")}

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
              {catalog("maxPrice")}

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
        )}

        {validationError && (
          <p
            className="auth-error"
            role="alert"
          >
            {validationError}
          </p>
        )}

        <button
          type="button"
          className="catalog-reset"
          onClick={resetFilters}
        >
          <X size={16} />
          {catalog("reset")}
        </button>

      </form>

      {/* Количество объектов */}

      <div className="map-results-heading">

        <div>

          <h2>{t("objects")}</h2>

          <p>
            {loading
              ? catalog("loading")
              : error
                ? t("loadError")
                : t("found", {
                    count: properties.length,
                  })}
          </p>

        </div>

        <button
          type="button"
          className="map-filter-button"
          disabled={loading}
          onClick={() =>
            setReload(
              (previous) => previous + 1
            )
          }
        >
          <RefreshCw size={17} />
          {catalog("refresh")}
        </button>

      </div>

      {truncated && (
        <p className="map-notice">
          {t("limitNotice", { total })}
        </p>
      )}

      {/* Карта и список недвижимости */}

      <div className="map-explorer-layout">

        <aside className="map-property-list">

          {loading ? (
            <div className="catalog-skeleton" />

          ) : error ? (
            <div className="map-empty">

              <MapIcon size={35} />

              <p>{error}</p>

              <button
                type="button"
                className="dashboard-primary"
                onClick={() =>
                  setReload(
                    (previous) => previous + 1
                  )
                }
              >
                {catalog("refresh")}
              </button>

            </div>

          ) : properties.length === 0 ? (
            <div className="map-empty">

              <MapPin size={40} />

              <h3>{catalog("empty")}</h3>

              <p>
                {catalog("emptyDescription")}
              </p>

              <button
                type="button"
                className="dashboard-primary"
                onClick={resetFilters}
              >
                {catalog("reset")}
              </button>

            </div>

          ) : (
            properties.map((property) => (
              <button
                type="button"
                key={property.id}
                className={
                  selectedId === property.id
                    ? "map-list-card selected"
                    : "map-list-card"
                }
                onClick={() =>
                  setSelectedId(property.id)
                }
                aria-pressed={
                  selectedId === property.id
                }
              >

                <div className="map-list-image">

                  {property.cover_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={property.cover_url}
                      alt={property.title}
                      loading="lazy"
                    />
                  ) : (
                    <ImageOff size={28} />
                  )}

                </div>

                <div className="map-list-content">

                  <span>
                    {catalog(property.deal_type)}
                  </span>

                  <strong>
                    {formatPrice(property.price)} ₸
                  </strong>

                  <h3>{property.title}</h3>

                  <p>
                    {property.city}
                    {property.district
                      ? `, ${property.district}`
                      : ""}
                  </p>

                </div>

              </button>
            ))
          )}

        </aside>

        <section className="map-explorer-container">

          <PropertiesMap
            properties={
              error ? [] : properties
            }
            selectedId={selectedId}
            onSelect={(property) =>
              setSelectedId(property.id)
            }
            locale={locale}
          />

          {/* Карточка выбранного объекта */}

          {selectedProperty && !loading && !error && (
            <div className="map-selected-property">

              <button
                type="button"
                className="map-selected-close"
                aria-label={t("close")}
                onClick={() =>
                  setSelectedId(null)
                }
              >
                <X size={19} />
              </button>

              <div className="map-selected-image">

                {selectedProperty.cover_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={selectedProperty.cover_url}
                    alt={selectedProperty.title}
                  />
                ) : (
                  <ImageOff size={35} />
                )}

              </div>

             <div className="map-selected-content">

  <span className="catalog-property-type">
    {catalog(selectedProperty.deal_type)}
  </span>

  <strong className="map-selected-price">
    {formatPrice(selectedProperty.price)} ₸
  </strong>

  <h3>{selectedProperty.title}</h3>

  <div className="map-selected-features">

    {selectedProperty.rooms != null && (
      <span>
        <BedDouble size={16} />
        {selectedProperty.rooms}
      </span>
    )}

    <span>
      <Maximize size={16} />
      {Number(selectedProperty.area)} m²
    </span>

  </div>

  {/* Кнопка избранного */}
  <FavoriteButton
    propertyId={selectedProperty.id}
    variant="full"
  />

  <Link
    href={`/properties/${selectedProperty.id}`}
    className="catalog-details-button"
  >
    {catalog("details")}
    <ArrowUpRight size={17} />
  </Link>

</div>

            </div>
          )}

        </section>

      </div>

    </main>
  );
}