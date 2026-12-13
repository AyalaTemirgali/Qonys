
"use client";

import { useLocale, useTranslations } from "next-intl";

import {
  MapPin,
  BedDouble,
  Maximize,
  Building2,
  ImageOff,
  ArrowUpRight,
  Images,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import type { Property } from "@/types";

import FavoriteButton from "@/components/favorites/FavoriteButton";

export interface CatalogProperty extends Property {
  cover_url?: string | null;
  photos_count?: number;
  photos?: {
    id: string;
    url: string;
    is_cover: boolean;
  }[];
}

interface Props {
  property: CatalogProperty;
}

export default function PropertyCard({
  property,
}: Props) {
  const t = useTranslations("Catalog");
  const locale = useLocale();

  const price = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Number(property.price));

  return (
    <article className="catalog-card">

      <div className="catalog-image-wrapper">

        <Link
          href={`/properties/${property.id}`}
          className="catalog-card-image"
        >
          {property.cover_url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={property.cover_url}
              alt={property.title}
              loading="lazy"
            />
          ) : (
            <div className="catalog-no-photo">
              <ImageOff size={38} />
              <span>{t("noPhoto")}</span>
            </div>
          )}

          <span className="catalog-deal-badge">
            {t(property.deal_type)}
          </span>

          {!!property.photos_count && (
            <span className="catalog-photo-count">
              <Images size={15} />
              {property.photos_count}
            </span>
          )}
        </Link>

        {/* Кнопка избранного */}

        <div className="catalog-favorite-position">
          <FavoriteButton propertyId={property.id} />
        </div>

      </div>

      <div className="catalog-card-content">

        <span className="catalog-property-type">
          {t(property.property_type)}
        </span>

        <div className="catalog-price">
          {price} {property.currency === "KZT"
            ? "₸"
            : property.currency}

          {property.deal_type === "rent" && (
            <small> / {t("month")}</small>
          )}
        </div>

        <Link
          href={`/properties/${property.id}`}
          className="catalog-card-title"
        >
          {property.title}
        </Link>

        <p className="catalog-location">
          <MapPin size={16} />

          {property.city}

          {property.district
            ? `, ${property.district}`
            : ""}
        </p>

        <div className="catalog-features">

          {property.rooms != null && (
            <span>
              <BedDouble size={17} />
              {property.rooms} {t("roomsShort")}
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

              {" "}{t("floor")}
            </span>
          )}

        </div>

        <Link
          href={`/properties/${property.id}`}
          className="catalog-details-button"
        >
          {t("details")}
          <ArrowUpRight size={18} />
        </Link>

      </div>

    </article>
  );
}
