
"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import {
  CalendarDays,
  Clock,
  UserRound,
  MapPin,
  RefreshCw,
  Check,
  X,
  ArrowUpRight,
  CalendarCheck,
  LogIn,
  MessageSquare,
} from "lucide-react";

import api from "@/lib/api";
import { Link } from "@/i18n/navigation";
import type { User } from "@/types";

type ViewingStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed";

interface Viewing {
  id: string;
  property_id: string;
  seeker_id: string;
  property_title: string;
  property_status: string;
  scheduled_at: string;
  comment: string | null;
  status: ViewingStatus;
  price: string | number;
  currency: string;
  city: string;
  address: string;
  owner_name?: string;
  seeker_name?: string;
  created_at: string;
}

interface ViewingsResponse {
  data: Viewing[];
  total: number;
}

export default function ViewingsPage() {
  const t = useTranslations("Viewings");
  const locale = useLocale();

  const [user, setUser] = useState<User | null>(null);
  const [viewings, setViewings] = useState<Viewing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [actionError, setActionError] = useState("");
  const [reload, setReload] = useState(0);

  const [filter, setFilter] =
    useState<ViewingStatus | "all">("all");

  const [updatingId, setUpdatingId] =
    useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(false);

      try {
        const token =
          sessionStorage.getItem("qonys-token");

        if (!token) {
          setUser(null);
          setViewings([]);
          return;
        }

        const userResponse = await api.get<User>(
          "/auth/me",
          { signal: controller.signal }
        );

        if (controller.signal.aborted) return;

        const currentUser = userResponse.data;

        setUser(currentUser);

        if (currentUser.role === "moderator") {
          setViewings([]);
          return;
        }

        const endpoint =
          currentUser.role === "owner"
            ? "/viewings/owner"
            : "/viewings/my";

        const response =
          await api.get<ViewingsResponse>(
            endpoint,
            { signal: controller.signal }
          );

        if (!controller.signal.aborted) {
          setViewings(response.data.data);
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

    load();

    return () => controller.abort();
  }, [reload]);

  async function updateStatus(
    id: string,
    status: ViewingStatus
  ) {
    if (updatingId) return;

    if (!window.confirm(t("confirmAction"))) {
      return;
    }

    setUpdatingId(id);
    setActionError("");

    try {
      await api.patch(`/viewings/${id}/status`, {
        status,
      });

      setViewings((previous) =>
        previous.map((viewing) =>
          viewing.id === id
            ? { ...viewing, status }
            : viewing
        )
      );
    } catch {
      setActionError(t("updateError"));
    } finally {
      setUpdatingId(null);
    }
  }

  const isOwner = user?.role === "owner";

  const pendingCount = viewings.filter(
    (item) => item.status === "pending"
  ).length;

  const confirmedCount = viewings.filter(
    (item) => item.status === "confirmed"
  ).length;

  const visibleViewings =
    filter === "all"
      ? viewings
      : viewings.filter(
          (item) => item.status === filter
        );

  const filters: (ViewingStatus | "all")[] = [
    "all",
    "pending",
    "confirmed",
    "rejected",
    "cancelled",
    "completed",
  ];

  function formatDate(value: string) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: "Asia/Almaty",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(value));
  }

  function formatTime(value: string) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: "Asia/Almaty",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value));
  }

  function formatPrice(viewing: Viewing) {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: viewing.currency,
      maximumFractionDigits: 0,
    }).format(Number(viewing.price));
  }

  return (
    <main className="owner-dashboard viewings-page">

      <section className="catalog-heading">
        <span className="dashboard-eyebrow">
          QONYS / VIEWINGS
        </span>

        <h1>
          {isOwner
            ? t("incoming")
            : t("myViewings")}
        </h1>

        <p>
          {isOwner
            ? t("ownerSubtitle")
            : t("seekerSubtitle")}
        </p>
      </section>

      {loading ? (
        <div className="catalog-skeleton" />
      ) : error ? (
        <section className="favorites-empty">
          <h2>{t("loadError")}</h2>

          <button
            className="dashboard-primary"
            onClick={() => setReload((n) => n + 1)}
          >
            <RefreshCw size={18} />
            {t("refresh")}
          </button>
        </section>
      ) : !user ? (
        <section className="favorites-empty">
          <LogIn size={42} />

          <h2>{t("loginRequired")}</h2>

          <Link
            href="/login"
            className="dashboard-primary"
          >
            {t("login")}
          </Link>
        </section>
      ) : user.role === "moderator" ? (
        <section className="favorites-empty">
          <h2>{t("accessDenied")}</h2>

          <Link
            href="/profile"
            className="dashboard-primary"
          >
            {t("profile")}
          </Link>
        </section>
      ) : (
        <>
          <div className="viewings-stats">
            {[
              {
                label: t("total"),
                value: viewings.length,
              },
              {
                label: t("pending"),
                value: pendingCount,
              },
              {
                label: t("confirmed"),
                value: confirmedCount,
              },
            ].map((item) => (
              <div
                className="viewings-stat"
                key={item.label}
              >
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>

          <div className="viewings-toolbar">
            <div className="viewings-filters">
              {filters.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={
                    filter === item
                      ? "viewings-filter active"
                      : "viewings-filter"
                  }
                  onClick={() => setFilter(item)}
                >
                  {t(item)}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="viewings-filter"
              onClick={() => setReload((n) => n + 1)}
              title={t("refresh")}
              aria-label={t("refresh")}
              disabled={updatingId !== null}
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {actionError && (
            <div
              className="viewing-error"
              role="alert"
            >
              {actionError}
            </div>
          )}

          {visibleViewings.length === 0 ? (
            <section className="favorites-empty">
              <div className="favorites-empty-icon">
                <CalendarDays size={42} />
              </div>

              <h2>{t("empty")}</h2>

              <p>{t("emptyDescription")}</p>

              {!isOwner && (
                <Link
                  href="/properties"
                  className="dashboard-primary"
                >
                  {t("browse")}
                  <ArrowUpRight size={18} />
                </Link>
              )}
            </section>
          ) : (
            <div className="viewings-list">
              {visibleViewings.map((viewing) => {
                const busy =
                  updatingId === viewing.id;

                const isFuture =
                  new Date(
                    viewing.scheduled_at
                  ).getTime() > Date.now();

                const canCancel =
                  viewing.status === "pending" ||
                  viewing.status === "confirmed";

                return (
                  <article
                    key={viewing.id}
                    className="viewings-card"
                  >
                    <div className="viewings-card-header">
                      <div>
                        <h2>
                          {viewing.property_title}
                        </h2>

                        <strong className="viewings-price">
                          {formatPrice(viewing)}
                        </strong>
                      </div>

                      <span
                        className={
                          `viewings-status ${viewing.status}`
                        }
                      >
                        {t(viewing.status)}
                      </span>
                    </div>

                    <div className="viewings-information">
                      <div>
                        <CalendarDays size={20} />
                        <section>
                          <small>{t("date")}</small>
                          <strong>
                            {formatDate(
                              viewing.scheduled_at
                            )}
                          </strong>
                        </section>
                      </div>

                      <div>
                        <Clock size={20} />
                        <section>
                          <small>{t("time")}</small>
                          <strong>
                            {formatTime(
                              viewing.scheduled_at
                            )}
                          </strong>
                        </section>
                      </div>

                      <div>
                        <UserRound size={20} />
                        <section>
                          <small>
                            {isOwner
                              ? t("seeker")
                              : t("owner")}
                          </small>
                          <strong>
                            {isOwner
                              ? viewing.seeker_name
                              : viewing.owner_name}
                          </strong>
                        </section>
                      </div>

                      <div>
                        <MapPin size={20} />
                        <section>
                          <small>{t("address")}</small>
                          <strong>
                            {viewing.city},{" "}
                            {viewing.address}
                          </strong>
                        </section>
                      </div>
                    </div>

                    <p className="viewing-timezone">
                      {t("timezone")}
                    </p>

                    {viewing.comment && (
                      <div className="viewings-comment">
                        <MessageSquare size={19} />

                        <div>
                          <small>{t("comment")}</small>
                          <p>{viewing.comment}</p>
                        </div>
                      </div>
                    )}

                    <div className="viewings-actions">

                      {viewing.property_status ===
                        "approved" && (
                        <Link
                          href={`/properties/${viewing.property_id}`}
                          className="viewings-action"
                        >
                          {t("openProperty")}
                          <ArrowUpRight size={17} />
                        </Link>
                      )}

                      {isOwner &&
                        viewing.status === "pending" && (
                          <>
                            {isFuture &&
                              viewing.property_status ===
                                "approved" && (
                                <button
                                  className="viewings-action primary"
                                  disabled={busy}
                                  onClick={() =>
                                    updateStatus(
                                      viewing.id,
                                      "confirmed"
                                    )
                                  }
                                >
                                  <Check size={18} />
                                  {t("approve")}
                                </button>
                              )}

                            <button
                              className="viewings-action danger"
                              disabled={busy}
                              onClick={() =>
                                updateStatus(
                                  viewing.id,
                                  "rejected"
                                )
                              }
                            >
                              <X size={18} />
                              {t("reject")}
                            </button>
                          </>
                        )}

                      {canCancel && (
                        <button
                          className="viewings-action danger"
                          disabled={busy}
                          onClick={() =>
                            updateStatus(
                              viewing.id,
                              "cancelled"
                            )
                          }
                        >
                          {t("cancel")}
                        </button>
                      )}

                      {isOwner &&
                        viewing.status === "confirmed" &&
                        !isFuture && (
                          <button
                            className="viewings-action primary"
                            disabled={busy}
                            onClick={() =>
                              updateStatus(
                                viewing.id,
                                "completed"
                              )
                            }
                          >
                            <CalendarCheck size={18} />
                            {t("complete")}
                          </button>
                        )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </main>
  );
}
