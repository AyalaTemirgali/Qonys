
"use client";

import { useState } from "react";
import { Heart, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { useFavorites } from "./FavoritesProvider";

interface Props {
  propertyId: string;
  variant?: "icon" | "full";
}

export default function FavoriteButton({
  propertyId,
  variant = "icon",
}: Props) {
  const t = useTranslations("Favorites");
  const router = useRouter();

  const {
    isFavorite,
    isAuthenticated,
    toggleFavorite,
    loading,
  } = useFavorites();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const active = isFavorite(propertyId);

  const label = active
    ? t("remove")
    : t("add");

  async function handleClick(
    event: React.MouseEvent<HTMLButtonElement>
  ) {
    event.preventDefault();
    event.stopPropagation();

    if (
      !sessionStorage.getItem("qonys-token") ||
      !isAuthenticated
    ) {
      router.push("/login");
      return;
    }

    if (busy) return;

    setBusy(true);
    setError(false);

    try {
      await toggleFavorite(propertyId);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="favorite-button-wrapper">
      <button
        type="button"
        className={[
          "favorite-button",
          variant === "full"
            ? "favorite-button-full"
            : "favorite-button-icon",
          active ? "active" : "",
        ].join(" ")}
        aria-label={label}
        aria-pressed={active}
        title={label}
        disabled={busy || loading}
        onClick={handleClick}
      >
        {busy ? (
          <LoaderCircle
            size={21}
            className="favorite-spinner"
          />
        ) : (
          <Heart
            size={21}
            fill={active ? "currentColor" : "none"}
            strokeWidth={1.8}
          />
        )}

        {variant === "full" && (
          <span>{label}</span>
        )}
      </button>

      {error && (
        <span
          className="favorite-button-error"
          role="alert"
        >
          {t("actionError")}
        </span>
      )}
    </div>
  );
}
