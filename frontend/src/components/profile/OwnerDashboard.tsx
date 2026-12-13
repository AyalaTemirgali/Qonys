"use client";

import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";

import {
  House,
  Plus,
  Eye,
  Clock3,
  CircleCheck,
  MapPin,
  BedDouble,
  Maximize,
  Building2,
  ImageOff,
  Images,
  Archive,
  LogOut,
  UserRound,
  Mail,
  Phone,
  RefreshCw,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import api from "@/lib/api";

import type { User, Property } from "@/types";

interface OwnerDashboardProps {
  user: User;
  onLogout: () => void;
}

interface PropertyPhoto {
  id: string;
  property_id: string;
  bucket_name: string;
  object_key: string;
  is_cover: boolean;
  sort_order: number;
  created_at: string;
  url: string;
}

interface DashboardProperty extends Property {
  photos: PropertyPhoto[];
  coverUrl: string | null;
  photosError: boolean;
}

async function fetchProperties(): Promise<DashboardProperty[]> {
  const response = await api.get<Property[]>(
    "/properties/my"
  );

  const properties = await Promise.all(
    response.data.map(async (property) => {
      try {
        const photoResponse = await api.get<PropertyPhoto[]>(
          `/properties/${property.id}/photos/my`
        );

        const photos = photoResponse.data;

        const cover =
          photos.find((photo) => photo.is_cover) ||
          photos[0];

        return {
          ...property,
          photos,
          coverUrl: cover?.url || null,
          photosError: false,
        };

      } catch {
        return {
          ...property,
          photos: [],
          coverUrl: null,
          photosError: true,
        };
      }
    })
  );

  return properties;
}

export default function OwnerDashboard({
  user,
  onLogout,
}: OwnerDashboardProps) {
  const t = useTranslations("Dashboard");
  const tp = useTranslations("Photos");
  const locale = useLocale();

  const [properties, setProperties] =
    useState<DashboardProperty[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [actionError, setActionError] = useState(false);

  const [archivingId, setArchivingId] =
    useState<string | null>(null);

  async function loadProperties() {
    setLoading(true);
    setError(false);

    try {
      const data = await fetchProperties();

      setProperties(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    fetchProperties()
      .then((data) => {
        if (active) {
          setProperties(data);
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function archiveProperty(id: string) {
    const confirmed = window.confirm(
      t("archiveConfirm")
    );

    if (!confirmed) return;

    setArchivingId(id);
    setActionError(false);

    try {
      await api.delete(`/properties/${id}`);

      setProperties((previous) =>
        previous.map((property) =>
          property.id === id
            ? {
                ...property,
                status: "archived",
              }
            : property
        )
      );
    } catch {
      setActionError(true);
    } finally {
      setArchivingId(null);
    }
  }

  function handleImageError(id: string) {
    setProperties((previous) =>
      previous.map((property) =>
        property.id === id
          ? {
              ...property,
              coverUrl: null,
              photosError: true,
            }
          : property
      )
    );
  }

  const approved = properties.filter(
    (property) => property.status === "approved"
  ).length;

  const pending = properties.filter(
    (property) => property.status === "pending"
  ).length;

  const views = properties.reduce(
    (total, property) =>
      total + Number(property.views_count || 0),
    0
  );

  const stats = [
    {
      label: t("total"),
      value: properties.length,
      icon: House,
    },
    {
      label: t("active"),
      value: approved,
      icon: CircleCheck,
    },
    {
      label: t("moderation"),
      value: pending,
      icon: Clock3,
    },
    {
      label: t("views"),
      value: views,
      icon: Eye,
    },
  ];

  function formatPrice(property: Property) {
    const price = new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
    }).format(Number(property.price));

    if (property.currency === "KZT") {
      return `${price} ₸`;
    }

    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: property.currency,
      maximumFractionDigits: 0,
    }).format(Number(property.price));
  }

  return (
    <main className="owner-dashboard">

      {/* Заголовок */}

      <section className="dashboard-heading">
        <div>
          <span className="dashboard-eyebrow">
            QONYS / {t("workspace")}
          </span>

          <h1>{t("title")}</h1>

          <p>
            {t("welcome")}, {user.full_name}!
          </p>
        </div>

        <Link
          href="/properties/create"
          className="dashboard-primary"
        >
          <Plus size={20} />
          {t("create")}
        </Link>
      </section>

      {/* Статистика */}

      <section className="dashboard-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              className="dashboard-stat"
              key={stat.label}
            >
              <div className="dashboard-stat-icon">
                <Icon size={23} strokeWidth={1.8} />
              </div>

              <strong>
                {loading || error ? "—" : stat.value}
              </strong>

              <span>{stat.label}</span>
            </article>
          );
        })}
      </section>

      <div className="dashboard-layout">

        {/* Список объявлений */}

        <section className="dashboard-properties">

          <div className="dashboard-section-heading">
            <div>
              <h2>{t("myProperties")}</h2>

              <p>{t("description")}</p>
            </div>

            <button
              type="button"
              className="dashboard-icon-button"
              onClick={loadProperties}
              disabled={loading}
              title={t("refresh")}
              aria-label={t("refresh")}
            >
              <RefreshCw size={19} />
            </button>
          </div>

          {actionError && (
            <div className="auth-error">
              {t("error")}
            </div>
          )}

          {loading ? (
            <div className="dashboard-empty">
              {t("loading")}
            </div>

          ) : error ? (
            <div className="dashboard-empty">
              <p>{t("error")}</p>

              <button
                className="dashboard-primary"
                onClick={loadProperties}
              >
                {t("refresh")}
              </button>
            </div>

          ) : properties.length === 0 ? (
            <div className="dashboard-empty">

              <House size={44} strokeWidth={1.3} />

              <h3>{t("empty")}</h3>

              <p>{t("emptyDescription")}</p>

              <Link
                href="/properties/create"
                className="dashboard-primary"
              >
                <Plus size={19} />
                {t("create")}
              </Link>

            </div>

          ) : (
            <div className="dashboard-property-list">

              {properties.map((property) => (
                <article
                  className="dashboard-property"
                  key={property.id}
                >

                  {/* Фотография недвижимости */}

                  <div
                    className={
                      property.coverUrl
                        ? "dashboard-property-image has-cover"
                        : "dashboard-property-image"
                    }
                  >

                    {property.coverUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={property.coverUrl}
                          alt={property.title}
                          loading="lazy"
                          onError={() =>
                            handleImageError(property.id)
                          }
                        />

                        <span className="dashboard-photo-count">
                          <Images size={15} />
                          {property.photos.length}
                        </span>
                      </>
                    ) : (
                      <>
                        <ImageOff
                          size={34}
                          strokeWidth={1.4}
                        />

                        <span>
                          {property.photosError
                            ? tp("loadError")
                            : t("noPhoto")}
                        </span>
                      </>
                    )}

                  </div>

                  {/* Информация об объявлении */}

                  <div className="dashboard-property-content">

                    <div className="dashboard-property-top">

                      <span className="dashboard-deal">
                        {t(property.deal_type)}
                      </span>

                      <span
                        className={
                          `dashboard-status status-${property.status}`
                        }
                      >
                        {t(property.status)}
                      </span>

                    </div>

                    <h3>{property.title}</h3>

                    <p className="dashboard-location">

                      <MapPin size={16} />

                      {property.city}

                      {property.district
                        ? `, ${property.district}`
                        : ""}

                    </p>

                    <strong className="dashboard-price">
                      {formatPrice(property)}
                    </strong>

                    <div className="dashboard-property-features">

                      {property.rooms != null && (
                        <span>
                          <BedDouble size={17} />

                          {property.rooms} {t("rooms")}
                        </span>
                      )}

                      <span>
                        <Maximize size={16} />

                        {Number(property.area)} m²
                      </span>

                      {property.floor != null && (
                        <span>

                          <Building2 size={16} />

                          {property.floor}

                          {property.total_floors != null
                            ? `/${property.total_floors}`
                            : ""}

                          {" "}{t("floor")}

                        </span>
                      )}

                    </div>

                    {property.status === "rejected" &&
                      property.rejection_reason && (
                        <p className="dashboard-rejection">
                          {property.rejection_reason}
                        </p>
                      )}

                    <div className="dashboard-property-bottom">

                      <span>
                        <Eye size={16} />
                        {property.views_count}
                      </span>

                      {property.status !== "archived" && (
                        <button
                          type="button"
                          className="dashboard-archive"
                          onClick={() =>
                            archiveProperty(property.id)
                          }
                          disabled={
                            archivingId === property.id
                          }
                        >

                          <Archive size={16} />

                          {archivingId === property.id
                            ? t("loading")
                            : t("archive")}

                        </button>
                      )}

                    </div>

                  </div>

                </article>
              ))}

            </div>
          )}

        </section>

        {/* Боковая панель */}

        <aside className="dashboard-sidebar">

          <section className="dashboard-user-card">

            <div className="dashboard-avatar">
              <UserRound
                size={34}
                strokeWidth={1.5}
              />
            </div>

            <h3>{user.full_name}</h3>

            <span className="dashboard-role">
              {t("owner")}
            </span>

            <div className="dashboard-user-details">

              <div>
                <Mail size={18} />
                <span>{user.email}</span>
              </div>

              {user.phone && (
                <div>
                  <Phone size={18} />
                  <span>{user.phone}</span>
                </div>
              )}

            </div>

            <button
              type="button"
              className="dashboard-logout"
              onClick={onLogout}
            >
              <LogOut size={18} />
              {t("logout")}
            </button>

          </section>

          <section className="dashboard-tip">

            <CircleCheck size={26} />

            <h3>{t("tipTitle")}</h3>

            <p>{t("tipText")}</p>

          </section>

        </aside>

      </div>

    </main>
  );
}