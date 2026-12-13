"use client";

import { useEffect, useState, useCallback } from "react";
import { useTranslations, useLocale } from "next-intl";
import axios from "axios";

import {
  ShieldCheck,
  House,
  Clock3,
  CircleCheck,
  CircleX,
  Archive,
  RefreshCw,
  MapPin,
  BedDouble,
  Maximize,
  Building2,
  UserRound,
  Mail,
  Phone,
  ImageOff,
  Images,
  Check,
  X,
  LogOut,
  ExternalLink,
} from "lucide-react";

import api from "@/lib/api";
import type { User, Property } from "@/types";

type Filter =
  | "all"
  | "pending"
  | "approved"
  | "rejected"
  | "archived";

interface Photo {
  id: string;
  url: string;
  is_cover: boolean;
}

interface ModerationProperty extends Property {
  owner_name: string;
  owner_email: string;
  owner_phone: string | null;
  moderator_name: string | null;
  moderated_at: string | null;
  latitude: number;
  longitude: number;
  photos: Photo[];
  photos_count: number;
  cover_url: string | null;
}

interface Stats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  archived: number;
}

interface Props {
  user: User;
  onLogout: () => void;
}

const initialStats: Stats = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  archived: 0,
};

const filters: Filter[] = [
  "pending",
  "approved",
  "rejected",
  "archived",
  "all",
];

export default function ModeratorDashboard({
  user,
  onLogout,
}: Props) {
  const t = useTranslations("Moderation");
  const td = useTranslations("Dashboard");
  const locale = useLocale();

  const [stats, setStats] =
    useState<Stats>(initialStats);

  const [properties, setProperties] =
    useState<ModerationProperty[]>([]);

  const [filter, setFilter] =
    useState<Filter>("pending");

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [actionError, setActionError] =
    useState("");

  const [busyId, setBusyId] =
    useState<string | null>(null);

  const [rejectId, setRejectId] =
    useState<string | null>(null);

  const [reason, setReason] = useState("");

  const [selectedPhotos, setSelectedPhotos] =
    useState<Record<string, number>>({});

  const [reload, setReload] = useState(0);

  const refresh = useCallback(() => {
    setReload((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const [statsResponse, listResponse] =
          await Promise.all([
            api.get<Stats>(
              "/moderation/stats",
              { signal: controller.signal }
            ),

            api.get<ModerationProperty[]>(
              "/moderation/properties",
              {
                params: { status: filter },
                signal: controller.signal,
              }
            ),
          ]);

        if (controller.signal.aborted) return;

        setStats(statsResponse.data);
        setProperties(listResponse.data);
        setSelectedPhotos({});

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

    load();

    return () => controller.abort();

  }, [filter, reload, t]);

  async function reviewProperty(
    propertyId: string,
    status: "approved" | "rejected"
  ) {
    if (busyId) return;

    if (
      status === "rejected" &&
      !reason.trim()
    ) {
      setActionError(t("reasonRequired"));
      return;
    }

    if (
      status === "approved" &&
      !window.confirm(t("approveConfirm"))
    ) {
      return;
    }

    setBusyId(propertyId);
    setActionError("");

    try {
      await api.patch(
        `/moderation/properties/${propertyId}/review`,
        {
          status,

          ...(status === "rejected"
            ? { reason: reason.trim() }
            : {}),
        }
      );

      setRejectId(null);
      setReason("");
      refresh();

    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 409
      ) {
        setActionError(t("alreadyReviewed"));
        refresh();

      } else {
        setActionError(t("reviewError"));
      }

    } finally {
      setBusyId(null);
    }
  }

  function formatPrice(
    property: ModerationProperty
  ) {
    if (property.currency === "KZT") {
      return (
        new Intl.NumberFormat(locale, {
          maximumFractionDigits: 0,
        }).format(Number(property.price)) + " ₸"
      );
    }

    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: property.currency,
      maximumFractionDigits: 0,
    }).format(Number(property.price));
  }

  function formatDate(value: string) {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  }

  const statItems = [
    {
      label: t("total"),
      value: stats.total,
      icon: House,
    },
    {
      label: t("pending"),
      value: stats.pending,
      icon: Clock3,
    },
    {
      label: t("approved"),
      value: stats.approved,
      icon: CircleCheck,
    },
    {
      label: t("rejected"),
      value: stats.rejected,
      icon: CircleX,
    },
  ];

  return (
    <main className="owner-dashboard moderator-dashboard">

      <section className="dashboard-heading">

        <div>
          <span className="dashboard-eyebrow">
            QONYS / MODERATION
          </span>

          <h1>{t("title")}</h1>

          <p>
            {t("welcome")}, {user.full_name}!
          </p>
        </div>

        <button
          type="button"
          className="dashboard-primary"
          onClick={onLogout}
        >
          <LogOut size={19} />
          {td("logout")}
        </button>

      </section>

      {/* Статистика */}

      <section className="dashboard-stats">

        {statItems.map((item) => {
          const Icon = item.icon;

          return (
            <article
              key={item.label}
              className="dashboard-stat"
            >

              <div className="dashboard-stat-icon">
                <Icon size={23} />
              </div>

              <strong>
                {loading || error
                  ? "—"
                  : item.value}
              </strong>

              <span>{item.label}</span>

            </article>
          );
        })}

      </section>

      {/* Фильтры */}

      <section className="moderation-toolbar">

        <div className="moderation-filters">

          {filters.map((item) => (
            <button
              type="button"
              key={item}
              disabled={!!busyId}
              className={
                filter === item
                  ? "moderation-filter active"
                  : "moderation-filter"
              }
              onClick={() => {
                setFilter(item);
                setRejectId(null);
                setReason("");
                setActionError("");
              }}
            >
              {t(item)}

              {item === "pending" && (
                <span>{stats.pending}</span>
              )}
            </button>
          ))}

        </div>

        <button
          type="button"
          className="dashboard-icon-button"
          onClick={refresh}
          disabled={loading || !!busyId}
          title={td("refresh")}
          aria-label={td("refresh")}
        >
          <RefreshCw size={19} />
        </button>

      </section>

      {actionError && (
        <p className="auth-error" role="alert">
          {actionError}
        </p>
      )}

      {/* Список объявлений */}

      {loading ? (
        <div className="dashboard-empty">
          {td("loading")}
        </div>

      ) : error ? (
        <div className="dashboard-empty">

          <p>{error}</p>

          <button
            type="button"
            className="dashboard-primary"
            onClick={refresh}
          >
            {td("refresh")}
          </button>

        </div>

      ) : properties.length === 0 ? (
        <div className="dashboard-empty">

          <ShieldCheck size={48} />

          <h3>{t("empty")}</h3>

          <p>{t("emptyDescription")}</p>

        </div>

      ) : (
        <section className="moderation-list">

          {properties.map((property) => {
            const photoIndex =
              selectedPhotos[property.id] || 0;

            const currentPhoto =
              property.photos[photoIndex];

            const mapUrl =
              `https://www.openstreetmap.org/` +
              `?mlat=${property.latitude}` +
              `&mlon=${property.longitude}` +
              `#map=17/${property.latitude}` +
              `/${property.longitude}`;

            return (
              <article
                className="moderation-card"
                key={property.id}
              >

                {/* Галерея */}

                <div className="moderation-gallery">

                  <div className="moderation-main-photo">

                    {currentPhoto ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={currentPhoto.url}
                          alt={property.title}
                          loading="lazy"
                        />

                        <span className="moderation-photo-count">
                          <Images size={16} />
                          {photoIndex + 1} /{" "}
                          {property.photos.length}
                        </span>
                      </>
                    ) : (
                      <div className="moderation-no-photo">

                        <ImageOff size={38} />

                        <span>{td("noPhoto")}</span>

                      </div>
                    )}

                  </div>

                  {property.photos.length > 1 && (
                    <div className="moderation-thumbnails">

                      {property.photos.map(
                        (photo, index) => (
                          <button
                            type="button"
                            key={photo.id}
                            aria-label={
                              `${t("photo")} ${index + 1}`
                            }
                            aria-pressed={
                              index === photoIndex
                            }
                            className={
                              index === photoIndex
                                ? "moderation-thumbnail active"
                                : "moderation-thumbnail"
                            }
                            onClick={() =>
                              setSelectedPhotos(
                                (previous) => ({
                                  ...previous,
                                  [property.id]: index,
                                })
                              )
                            }
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={photo.url}
                              alt=""
                            />
                          </button>
                        )
                      )}

                    </div>
                  )}

                </div>

                {/* Информация */}

                <div className="moderation-content">

                  <div className="dashboard-property-top">

                    <span className="dashboard-deal">
                      {td(property.deal_type)}
                    </span>

                    <span
                      className={
                        `dashboard-status status-${property.status}`
                      }
                    >
                      {td(property.status)}
                    </span>

                  </div>

                  <h2>{property.title}</h2>

                  <p className="dashboard-location">
                    <MapPin size={17} />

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

                        {property.rooms} {td("rooms")}
                      </span>
                    )}

                    <span>
                      <Maximize size={17} />

                      {Number(property.area)} m²
                    </span>

                    {property.floor != null && (
                      <span>
                        <Building2 size={17} />

                        {property.floor}

                        {property.total_floors != null
                          ? `/${property.total_floors}`
                          : ""}

                        {" "}{td("floor")}
                      </span>
                    )}

                  </div>

                  <div className="moderation-description">

                    <h3>{t("description")}</h3>

                    <p>{property.description}</p>

                  </div>

                  {/* Собственник */}

                  <div className="moderation-info">

                    <h3>
                      <UserRound size={19} />

                      {t("owner")}
                    </h3>

                    <strong>
                      {property.owner_name}
                    </strong>

                    <span>
                      <Mail size={16} />

                      {property.owner_email}
                    </span>

                    {property.owner_phone && (
                      <span>
                        <Phone size={16} />

                        {property.owner_phone}
                      </span>
                    )}

                  </div>

                  {/* Адрес */}

                  <div className="moderation-info">

                    <h3>
                      <MapPin size={19} />

                      {t("location")}
                    </h3>

                    <p>{property.address}</p>

                    <span>
                      {Number(
                        property.latitude
                      ).toFixed(6)}

                      {", "}

                      {Number(
                        property.longitude
                      ).toFixed(6)}
                    </span>

                    <a
                      className="moderation-map-link"
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={16} />

                      {t("openMap")}
                    </a>

                  </div>

                  <p className="moderation-date">
                    {t("created")}:{" "}

                    {formatDate(property.created_at)}
                  </p>

                  {property.moderated_at && (
                    <p className="moderation-date">

                      {t("reviewed")}:{" "}

                      {formatDate(
                        property.moderated_at
                      )}

                      {property.moderator_name
                        ? ` · ${property.moderator_name}`
                        : ""}

                    </p>
                  )}

                  {property.rejection_reason && (
                    <div className="moderation-rejection">

                      <strong>{t("reason")}</strong>

                      <p>
                        {property.rejection_reason}
                      </p>

                    </div>
                  )}

                  {/* Кнопки модерации */}

                  {property.status === "pending" && (
                    <>

                      {property.photos.length === 0 && (
                        <p className="moderation-warning">
                          {t("noPhotosWarning")}
                        </p>
                      )}

                      {rejectId === property.id ? (
                        <div className="moderation-reject-form">

                          <label
                            htmlFor={`reason-${property.id}`}
                          >
                            {t("reason")}
                          </label>

                          <textarea
                            id={`reason-${property.id}`}
                            value={reason}
                            maxLength={1000}
                            rows={4}
                            placeholder={t("reasonPlaceholder")}
                            onChange={(event) =>
                              setReason(event.target.value)
                            }
                            disabled={!!busyId}
                          />

                          <div className="moderation-actions">

                            <button
                              type="button"
                              className="moderation-cancel"
                              disabled={!!busyId}
                              onClick={() => {
                                setRejectId(null);
                                setReason("");
                                setActionError("");
                              }}
                            >
                              {t("cancel")}
                            </button>

                            <button
                              type="button"
                              className="moderation-reject"
                              disabled={
                                !!busyId ||
                                !reason.trim()
                              }
                              onClick={() =>
                                reviewProperty(
                                  property.id,
                                  "rejected"
                                )
                              }
                            >
                              <X size={18} />

                              {t("reject")}
                            </button>

                          </div>

                        </div>

                      ) : (
                        <div className="moderation-actions">

                          <button
                            type="button"
                            className="moderation-reject"
                            disabled={!!busyId}
                            onClick={() => {
                              setRejectId(property.id);
                              setReason("");
                              setActionError("");
                            }}
                          >
                            <X size={18} />

                            {t("reject")}
                          </button>

                          <button
                            type="button"
                            className="moderation-approve"
                            disabled={
                              !!busyId ||
                              property.photos.length === 0
                            }
                            onClick={() =>
                              reviewProperty(
                                property.id,
                                "approved"
                              )
                            }
                          >
                            <Check size={18} />

                            {t("approve")}
                          </button>

                        </div>
                      )}

                    </>
                  )}

                  {property.status === "archived" && (
                    <p className="moderation-date">
                      <Archive size={16} />

                      {t("archived")}
                    </p>
                  )}

                </div>

              </article>
            );
          })}

        </section>
      )}

    </main>
  );
}