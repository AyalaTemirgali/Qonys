"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import axios from "axios";
import FavoriteButton from "@/components/favorites/FavoriteButton";
import ViewingButton from "@/components/viewings/ViewingButton";
import {
  useLocale,
  useTranslations,
} from "next-intl";

import MessageButton from "@/components/messages/MessageButton";

import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  BedDouble,
  Maximize,
  Building2,
  CalendarDays,
  Eye,
  UserRound,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Images,
  Share2,
  Check,
  ShieldCheck,
  House,
  RefreshCw,
  X,
} from "lucide-react";

import api from "@/lib/api";
import { Link } from "@/i18n/navigation";

import type {
  CatalogProperty,
} from "./PropertyCard";

const PropertyLocationMap = dynamic(
  () => import("./PropertyLocationMap"),
  {
    ssr: false,
    loading: () => (
      <div className="property-location-map catalog-skeleton" />
    ),
  }
);

interface PropertyDetailsData
  extends CatalogProperty {
  owner_name: string;
  latitude: number;
  longitude: number;
  year_built: number | null;
  views_count: number;
  created_at: string;
}

interface Props {
  id: string;
}

export default function PropertyDetails({
  id,
}: Props) {
  const t = useTranslations("PropertyDetails");
  const catalog = useTranslations("Catalog");
  const locale = useLocale();

  const [property, setProperty] =
    useState<PropertyDetailsData | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [notFound, setNotFound] = useState(false);

  const [activePhoto, setActivePhoto] =
    useState(0);

  const [fullscreen, setFullscreen] =
    useState(false);

  const [copied, setCopied] = useState(false);

  const [shareError, setShareError] =
    useState(false);

  const [reload, setReload] = useState(0);

  // Получение информации об объявлении

  useEffect(() => {
    const controller = new AbortController();

    async function loadProperty() {
      setLoading(true);
      setError("");
      setNotFound(false);
      setProperty(null);
      setActivePhoto(0);

      try {
        const response =
          await api.get<PropertyDetailsData>(
            `/properties/${id}`,
            {
              signal: controller.signal,
            }
          );

        if (!controller.signal.aborted) {
          setProperty(response.data);
        }

      } catch (err) {
        if (controller.signal.aborted) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 404
        ) {
          setNotFound(true);
        } else {
          setError(t("loadError"));
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProperty();

    return () => controller.abort();

  }, [id, reload, t]);

  const photos = property?.photos?.length
    ? property.photos
    : property?.cover_url
      ? [
          {
            id: "cover",
            url: property.cover_url,
            is_cover: true,
          },
        ]
      : [];

  const photoCount = photos.length;

  // Управление полноэкранной галереей

  useEffect(() => {
    if (!fullscreen) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setFullscreen(false);
      }

      if (
        event.key === "ArrowRight" &&
        photoCount > 0
      ) {
        setActivePhoto(
          (previous) =>
            (previous + 1) % photoCount
        );
      }

      if (
        event.key === "ArrowLeft" &&
        photoCount > 0
      ) {
        setActivePhoto(
          (previous) =>
            (previous - 1 + photoCount) %
            photoCount
        );
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [fullscreen, photoCount]);

  function nextPhoto() {
    if (!photoCount) return;

    setActivePhoto(
      (previous) =>
        (previous + 1) % photoCount
    );
  }

  function previousPhoto() {
    if (!photoCount) return;

    setActivePhoto(
      (previous) =>
        (previous - 1 + photoCount) %
        photoCount
    );
  }

  // Поделиться объявлением

  async function shareProperty() {
    setShareError(false);

    try {
      if (navigator.share) {
        await navigator.share({
          title: property?.title,
          url: window.location.href,
        });

        return;
      }

      await navigator.clipboard.writeText(
        window.location.href
      );

      setCopied(true);

      window.setTimeout(
        () => setCopied(false),
        2000
      );

    } catch (err) {
      if (
        err instanceof Error &&
        err.name === "AbortError"
      ) {
        return;
      }

      setShareError(true);
    }
  }

  // Загрузка

  if (loading) {
    return (
      <main className="owner-dashboard">
        <div className="catalog-skeleton" />
      </main>
    );
  }

  // Объявление не найдено

  if (notFound) {
    return (
      <main className="owner-dashboard">

        <div className="dashboard-empty">

          <House size={48} />

          <h2>{t("notFound")}</h2>

          <p>{t("notFoundDescription")}</p>

          <Link
            href="/properties"
            className="dashboard-primary"
          >
            <ArrowLeft size={18} />
            {t("back")}
          </Link>

        </div>

      </main>
    );
  }

  // Ошибка сервера

  if (error || !property) {
    return (
      <main className="owner-dashboard">

        <div className="dashboard-empty">

          <p>{error || t("loadError")}</p>

          <button
            className="dashboard-primary"
            onClick={() =>
              setReload((previous) => previous + 1)
            }
          >
            <RefreshCw size={18} />
            {catalog("refresh")}
          </button>

        </div>

      </main>
    );
  }

  const price = new Intl.NumberFormat(
    locale,
    {
      maximumFractionDigits: 0,
    }
  ).format(Number(property.price));

  const area = new Intl.NumberFormat(
    locale
  ).format(Number(property.area));

  const pricePerMeter = new Intl.NumberFormat(
    locale,
    {
      maximumFractionDigits: 0,
    }
  ).format(
    Number(property.price) /
      Number(property.area)
  );

  const createdDate = new Intl.DateTimeFormat(
    locale,
    {
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  ).format(new Date(property.created_at));

  const currency =
    property.currency === "KZT"
      ? "₸"
      : property.currency;

  const hasLocation =
    Number.isFinite(property.latitude) &&
    Number.isFinite(property.longitude);

  return (
    <main className="owner-dashboard property-details">

      {/* Верхняя навигация */}

      <div className="details-navigation">

        <Link
          href="/properties"
          className="details-back"
        >
          <ArrowLeft size={19} />
          {t("back")}
        </Link>

        <button
          type="button"
          className="details-share"
          onClick={shareProperty}
        >
          {copied
            ? <Check size={19} />
            : <Share2 size={19} />}

          {copied
            ? t("copied")
            : t("share")}
        </button>

      </div>

      {shareError && (
        <p role="alert" className="auth-error">
          {t("shareError")}
        </p>
      )}

      {/* Заголовок */}

      <header className="details-heading">

        <div className="details-badges">

          <span className="details-type-badge">
            {catalog(property.deal_type)}
          </span>

          <span className="details-verified">
            <ShieldCheck size={17} />
            {t("verified")}
          </span>

        </div>

        <h1>{property.title}</h1>

        <p className="details-address">
          <MapPin size={20} />

          {[
            property.city,
            property.district,
            property.address,
          ].filter(Boolean).join(", ")}
        </p>

      </header>

      <div className="details-layout">

        <div className="details-main">

          {/* Галерея фотографий */}

          <section className="details-gallery">

            <div className="details-main-photo">

              {photoCount > 0 ? (
                <button
                  type="button"
                  className="details-photo-open"
                  onClick={() =>
                    setFullscreen(true)
                  }
                  aria-label={t("openPhoto")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photos[activePhoto]?.url}
                    alt={property.title}
                  />
                </button>

              ) : (
                <div className="catalog-no-photo">
                  <ImageOff size={50} />
                  {catalog("noPhoto")}
                </div>
              )}

              {photoCount > 1 && (
                <>
                  <button
                    type="button"
                    className="details-photo-arrow left"
                    onClick={previousPhoto}
                    aria-label={t("previousPhoto")}
                  >
                    <ChevronLeft size={24} />
                  </button>

                  <button
                    type="button"
                    className="details-photo-arrow right"
                    onClick={nextPhoto}
                    aria-label={t("nextPhoto")}
                  >
                    <ChevronRight size={24} />
                  </button>
                </>
              )}

              {photoCount > 0 && (
                <span className="details-photo-counter">
                  <Images size={17} />
                  {activePhoto + 1} / {photoCount}
                </span>
              )}

            </div>

            {photoCount > 1 && (
              <div className="details-thumbnails">

                {photos.map((photo, index) => (
                  <button
                    type="button"
                    key={photo.id}
                    className={
                      activePhoto === index
                        ? "details-thumbnail active"
                        : "details-thumbnail"
                    }
                    aria-label={`${t("photo")} ${index + 1}`}
                    aria-pressed={
                      activePhoto === index
                    }
                    onClick={() =>
                      setActivePhoto(index)
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={`${t("photo")} ${index + 1}`}
                      loading="lazy"
                    />
                  </button>
                ))}

              </div>
            )}

          </section>

          {/* Основные характеристики */}

          <section className="details-section">

            <h2>{t("characteristics")}</h2>

            <div className="details-features">

              <div className="details-feature">
                <House size={24} />

                <span>{catalog("propertyType")}</span>

                <strong>
                  {catalog(property.property_type)}
                </strong>
              </div>

              {property.rooms != null && (
                <div className="details-feature">
                  <BedDouble size={24} />

                  <span>{catalog("rooms")}</span>

                  <strong>{property.rooms}</strong>
                </div>
              )}

              <div className="details-feature">
                <Maximize size={24} />

                <span>{t("area")}</span>

                <strong>{area} m²</strong>
              </div>

              {property.floor != null && (
                <div className="details-feature">
                  <Building2 size={24} />

                  <span>{t("floor")}</span>

                  <strong>
                    {property.floor}

                    {property.total_floors != null
                      ? ` / ${property.total_floors}`
                      : ""}
                  </strong>
                </div>
              )}

              {property.year_built != null && (
                <div className="details-feature">
                  <CalendarDays size={24} />

                  <span>{t("yearBuilt")}</span>

                  <strong>
                    {property.year_built}
                  </strong>
                </div>
              )}

            </div>

          </section>

          {/* Описание */}

          <section className="details-section">

            <h2>{t("description")}</h2>

            <p className="details-description">
              {property.description}
            </p>

          </section>

          {/* Карта */}

          {hasLocation && (
            <section className="details-section">

              <h2>{t("location")}</h2>

              <p className="details-map-address">
                <MapPin size={18} />
                {property.address}
              </p>

              <PropertyLocationMap
                latitude={property.latitude}
                longitude={property.longitude}
                title={property.title}
              />

              <a
                className="details-map-link"
                target="_blank"
                rel="noopener noreferrer"
                href={
                  `https://www.openstreetmap.org/` +
                  `?mlat=${property.latitude}` +
                  `&mlon=${property.longitude}` +
                  `#map=17/${property.latitude}/${property.longitude}`
                }
              >
                {t("openMap")}
                <ArrowUpRight size={17} />
              </a>

            </section>
          )}

        </div>

        {/* Правая панель */}

        <aside className="details-sidebar">

          <section className="details-price-panel">

            <span className="details-price-label">
              {t("price")}
            </span>
           <div className="details-action-buttons">
  <ViewingButton
    propertyId={property.id}
    propertyTitle={property.title}
  />
    <MessageButton propertyId={property.id} />
  <FavoriteButton
    propertyId={property.id}
    variant="full"
  />
</div>

            <h2 className="details-price">
              {price} {currency}
            </h2>

            {property.deal_type === "rent" && (
              <p className="details-muted">
                / {catalog("month")}
              </p>
            )}

            {property.deal_type === "sale" &&
              Number(property.area) > 0 && (
                <p className="details-muted">
                  {pricePerMeter} {currency} / m²
                </p>
              )}

            <div className="details-divider" />

            <div className="details-owner">

              <div className="details-owner-avatar">
                <UserRound size={28} />
              </div>

              <div>
                <span>{t("owner")}</span>

                <h3>{property.owner_name}</h3>
              </div>

            </div>

            <div className="details-security">
              <ShieldCheck size={23} />

              <div>
                <strong>{t("verified")}</strong>

                <p>{t("verifiedDescription")}</p>
              </div>
            </div>

          </section>

          <section className="details-section details-meta">

            <h2>{t("information")}</h2>

            <div>
              <CalendarDays size={19} />

              <span>{t("published")}</span>

              <strong>{createdDate}</strong>
            </div>

            <div>
              <Eye size={19} />

              <span>{t("views")}</span>

              <strong>
                {property.views_count ?? 0}
              </strong>
            </div>

          </section>

        </aside>

      </div>

      {/* Полноэкранная галерея */}

      {fullscreen && photoCount > 0 && (
        <div
          className="details-fullscreen"
          role="dialog"
          aria-modal="true"
          aria-label={t("photo")}
          onClick={() => setFullscreen(false)}
        >

          <button
            type="button"
            autoFocus
            className="details-fullscreen-close"
            aria-label={t("close")}
            onClick={() => setFullscreen(false)}
          >
            <X size={28} />
          </button>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photos[activePhoto]?.url}
            alt={property.title}
            onClick={(event) =>
              event.stopPropagation()
            }
          />

          {photoCount > 1 && (
            <>
              <button
                type="button"
                className="details-photo-arrow left"
                aria-label={t("previousPhoto")}
                onClick={(event) => {
                  event.stopPropagation();
                  previousPhoto();
                }}
              >
                <ChevronLeft size={28} />
              </button>

              <button
                type="button"
                className="details-photo-arrow right"
                aria-label={t("nextPhoto")}
                onClick={(event) => {
                  event.stopPropagation();
                  nextPhoto();
                }}
              >
                <ChevronRight size={28} />
              </button>
            </>
          )}

          <span className="details-photo-counter">
            {activePhoto + 1} / {photoCount}
          </span>

        </div>
      )}

    </main>
  );
}