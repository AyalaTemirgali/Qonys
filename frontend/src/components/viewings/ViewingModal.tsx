
"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import axios from "axios";

import {
  X,
  CalendarDays,
  Clock,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import api from "@/lib/api";
import { Link } from "@/i18n/navigation";

interface Props {
  propertyId: string;
  propertyTitle: string;
  onClose: () => void;
}

export default function ViewingModal({
  propertyId,
  propertyTitle,
  onClose,
}: Props) {
  const t = useTranslations("Viewings");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [comment, setComment] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Almaty",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () =>
      window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, loading]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (!date || !time) {
      setError(t("required"));
      return;
    }

    const scheduledAt = new Date(
      `${date}T${time}:00+05:00`
    );

    if (
      Number.isNaN(scheduledAt.getTime()) ||
      scheduledAt.getTime() <= Date.now()
    ) {
      setError(t("futureDate"));
      return;
    }

    setLoading(true);

    try {
      await api.post("/viewings", {
        propertyId,
        scheduledAt: scheduledAt.toISOString(),
        comment: comment.trim(),
      });

      setSuccess(true);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;

        if (status === 409) {
          setError(t("conflict"));
        } else if (status === 403) {
          setError(t("onlySeeker"));
        } else if (status === 401) {
          setError(t("loginRequired"));
        } else if (status === 404) {
          setError(t("unavailable"));
        } else {
          setError(t("error"));
        }
      } else {
        setError(t("error"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="viewing-overlay"
      onClick={() => {
        if (!loading) onClose();
      }}
    >
      <section
        className="viewing-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="viewing-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="viewing-close"
          onClick={onClose}
          disabled={loading}
          aria-label={t("close")}
        >
          <X size={22} />
        </button>

        {success ? (
          <div className="viewing-success">
            <div className="viewing-success-icon">
              <CheckCircle2 size={46} />
            </div>

            <h2 id="viewing-modal-title">
              {t("successTitle")}
            </h2>

            <p>{t("successDescription")}</p>

            <Link
              href="/viewings"
              className="viewing-submit"
            >
              {t("myViewings")}
            </Link>

            <button
              type="button"
              className="viewing-secondary"
              onClick={onClose}
            >
              {t("close")}
            </button>
          </div>
        ) : (
          <>
            <div className="viewing-modal-icon">
              <CalendarDays size={30} />
            </div>

            <h2 id="viewing-modal-title">
              {t("title")}
            </h2>

            <p className="viewing-property-title">
              {propertyTitle}
            </p>

            <form
              className="viewing-form"
              onSubmit={handleSubmit}
            >
              <div className="viewing-form-grid">
                <label>
                  <span>
                    <CalendarDays size={17} />
                    {t("date")}
                  </span>

                  <input
                    type="date"
                    min={today}
                    value={date}
                    onChange={(event) =>
                      setDate(event.target.value)
                    }
                    required
                    disabled={loading}
                  />
                </label>

                <label>
                  <span>
                    <Clock size={17} />
                    {t("time")}
                  </span>

                  <input
                    type="time"
                    value={time}
                    onChange={(event) =>
                      setTime(event.target.value)
                    }
                    required
                    disabled={loading}
                  />
                </label>
              </div>

              <p className="viewing-timezone">
                {t("timezone")}
              </p>

              <label>
                <span>{t("comment")}</span>

                <textarea
                  value={comment}
                  onChange={(event) =>
                    setComment(event.target.value)
                  }
                  placeholder={t("commentPlaceholder")}
                  maxLength={1000}
                  rows={4}
                  disabled={loading}
                />

                <small className="viewing-counter">
                  {comment.length}/1000
                </small>
              </label>

              {error && (
                <div
                  className="viewing-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="viewing-submit"
                disabled={loading}
              >
                {loading ? (
                  <LoaderCircle
                    size={20}
                    className="viewing-spinner"
                  />
                ) : (
                  <CalendarDays size={20} />
                )}

                {loading ? t("sending") : t("submit")}
              </button>

              <p className="viewing-form-note">
                {t("note")}
              </p>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
