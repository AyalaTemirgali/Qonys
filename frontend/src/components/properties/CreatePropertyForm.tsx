"use client";

import { useEffect, useState, useRef } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import PhotoUploader from "./PhotoUploader";
import type { SelectedPhoto } from "./PhotoUploader";
import AddressSearch from "@/components/map/AddressSearch";
import LocationPickerClient from

  "@/components/map/LocationPickerClient";

import {
  House,
  MapPin,
  ArrowLeft,
  ArrowRight,
  FileText,
  Building2,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";

import axios from "axios";

import { Link, useRouter } from "@/i18n/navigation";
import api from "@/lib/api";
import type { User } from "@/types";

const initialForm = {
  title: "",
  description: "",
  dealType: "sale",
  propertyType: "apartment",
  price: "",
  city: "Астана",
  district: "",
  address: "",
  rooms: "",
  area: "",
  floor: "",
  totalFloors: "",
  yearBuilt: "",
  latitude: "",
  longitude: "",
};

type FormData = typeof initialForm;

export default function CreatePropertyForm() {
  const t = useTranslations("CreateProperty");
  const router = useRouter();
  const tm = useTranslations("Map");
  const [form, setForm] = useState(initialForm);
  const reverseRequest = useRef<AbortController | null>(null);

const [reverseLoading, setReverseLoading] = useState(false);

const [addressFromMap, setAddressFromMap] = useState(false);
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [photos, setPhotos] =
  useState<SelectedPhoto[]>([]);

const [createdPropertyId, setCreatedPropertyId] =
  useState<string | null>(null);

const [uploadFailed, setUploadFailed] =
  useState(false);

const tp = useTranslations("Photos");

  useEffect(() => {
    let active = true;

    if (!sessionStorage.getItem("qonys-token")) {
      router.replace("/login");
      return;
    }

    api.get<User>("/auth/me")
      .then(({ data }) => {
        if (!active) return;

        setAllowed(data.role === "owner");
      })
      .catch((err) => {
        if (!active) return;

        if (
          axios.isAxiosError(err) &&
          err.response?.status === 401
        ) {
          sessionStorage.removeItem("qonys-token");

          window.dispatchEvent(
            new Event("qonys-auth-change")
          );

          router.replace("/login");
        } else {
          setError(t("error"));
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [router, t]);

  function update(
  name: keyof FormData,
  value: string
) {
  if (createdPropertyId || loading) return;

  if (name === "address" || name === "city") {
    reverseRequest.current?.abort();
    setReverseLoading(false);
    setAddressFromMap(false);
  }

  setForm((previous) => ({
    ...previous,
    [name]: value,

    ...(name === "address" || name === "city"
      ? {
          latitude: "",
          longitude: "",
        }
      : {}),
  }));
}

function updateLocation(
  latitude: number,
  longitude: number
) {
  if (loading || createdPropertyId) return;

  setForm((previous) => ({
    ...previous,

    latitude: latitude.toFixed(6),

    longitude: longitude.toFixed(6),
  }));

  setError("");
}



async function updateLocationFromMap(
  latitude: number,
  longitude: number
) {
  if (loading || createdPropertyId) return;

  reverseRequest.current?.abort();

  const controller = new AbortController();
  reverseRequest.current = controller;

  setAddressFromMap(true);
  setReverseLoading(true);
  setError("");

  setForm((previous) => ({
    ...previous,
    latitude: latitude.toFixed(6),
    longitude: longitude.toFixed(6),
    address: "",
  }));

  try {
    const params = new URLSearchParams({
      format: "jsonv2",
      lat: String(latitude),
      lon: String(longitude),
      zoom: "18",
      addressdetails: "1",
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params}`,
      {
        signal: controller.signal,
        headers: {
          "Accept-Language": document.documentElement.lang || "ru",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (controller.signal.aborted) return;

    const a = data.address;

    if (!a) {
      throw new Error("Address not found");
    }

    const street =
      a.road ||
      a.pedestrian ||
      a.residential ||
      a.footway ||
      a.square ||
      "";

    const house = a.house_number || "";

    const address = [street, house]
      .filter(Boolean)
      .join(", ");

    setForm((previous) => ({
      ...previous,

      city:
        a.city ||
        a.town ||
        a.village ||
        previous.city,

      district:
        a.city_district ||
        a.borough ||
        a.suburb ||
        "",

      address: address,

      latitude: latitude.toFixed(6),
      longitude: longitude.toFixed(6),
    }));

    if (!address) {
      setError(t("reverseError"));
    }

  } catch (err) {
    if (!controller.signal.aborted) {
      console.error("Reverse geocoding:", err);
      setError(t("reverseError"));
    }
  } finally {
    if (!controller.signal.aborted) {
      setReverseLoading(false);
    }
  }
}



  async function submit(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  if (loading || reverseLoading || !allowed) return;

  setError("");
  if (
  form.latitude.trim() === "" ||
  form.longitude.trim() === ""
) {
  setError(tm("required"));
  return;
}

  if (photos.length === 0) {
    setError(tp("required"));
    return;
  }

  if (
    form.floor !== "" &&
    form.totalFloors !== "" &&
    Number(form.floor) > Number(form.totalFloors)
  ) {
    setError(t("floorError"));
    return;
  }

  if (
  form.area.trim() === "" ||
  !Number.isFinite(Number(form.area)) ||
  Number(form.area) < 0.01
) {
  setError(t("areaError"));
  return;
}

  setLoading(true);

  let propertyId = createdPropertyId;

  const payload = {
    title: form.title.trim(),
    description: form.description.trim(),
    dealType: form.dealType,
    propertyType: form.propertyType,
    price: Number(form.price),
    city: form.city.trim(),
    district: form.district.trim() || undefined,
    address: form.address.trim(),
    area: Number(form.area),

    rooms:
      form.rooms === ""
        ? undefined
        : Number(form.rooms),

    floor:
      form.floor === ""
        ? undefined
        : Number(form.floor),

    totalFloors:
      form.totalFloors === ""
        ? undefined
        : Number(form.totalFloors),

    yearBuilt:
      form.yearBuilt === ""
        ? undefined
        : Number(form.yearBuilt),

    latitude: Number(form.latitude),
    longitude: Number(form.longitude),
  };

  try {
    // 1. Создаём объявление только один раз

    if (!propertyId) {
      const response = await api.post<{
        property: {
          id: string;
        };
      }>("/properties", payload);

      propertyId = response.data.property.id;

      setCreatedPropertyId(propertyId);
    }

    // 2. Проверяем, не были ли фотографии
    // уже сохранены при предыдущей попытке

    if (uploadFailed) {
      const existing = await api.get(
        `/properties/${propertyId}/photos/my`
      );

      if (
        Array.isArray(existing.data) &&
        existing.data.length === photos.length
      ) {
        setUploadFailed(false);
        setSuccess(true);
        return;
      }

      if (
        Array.isArray(existing.data) &&
        existing.data.length > 0
      ) {
        setError(tp("partialUpload"));
        return;
      }
    }

    // 3. Подготавливаем файлы

    const photoData = new FormData();

    photos.forEach((photo) => {
      photoData.append(
        "photos",
        photo.file
      );
    });

    // 4. Загружаем фотографии в MinIO

    await api.post(
      `/properties/${propertyId}/photos`,
      photoData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 120000,
      }
    );

    // 5. Показываем успешный результат

    setUploadFailed(false);
    setSuccess(true);

  } catch (err) {
    if (
      axios.isAxiosError(err) &&
      err.response?.status === 401
    ) {
      sessionStorage.removeItem("qonys-token");

      window.dispatchEvent(
        new Event("qonys-auth-change")
      );

      router.replace("/login");

    } else if (propertyId) {
      setUploadFailed(true);
      setError(tp("uploadError"));

    } else {
      setError(t("error"));
    }

  } finally {
    setLoading(false);
  }
}

  function field(
    name: keyof FormData,
    type = "text",
    required = false,
    min?: number,
    max?: number,
    step?: string,
    maxLength?: number
  ) {
    return (
      <label className="listing-field">
        <span>
          {t(name)}
          {required && <b> *</b>}
        </span>

        <input
          name={name}
          type={type}
          value={form[name]}
          onChange={(event) =>
            update(name, event.target.value)
          }
          required={required}
          min={min}
          max={max}
          step={step}
          maxLength={maxLength}
        />
      </label>
    );
  }

  if (checking) {
    return (
      <main className="listing-page">
        <div className="listing-state">
          <LoaderCircle className="listing-spinner" />
          <p>{t("loading")}</p>
        </div>
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="listing-page">
        <div className="listing-state">
          <House size={42} />

          <h2>
            {error || t("ownerOnly")}
          </h2>

          <Link
            href="/profile"
            className="listing-submit"
          >
            {t("back")}
          </Link>
        </div>
      </main>
    );
  }

  if (success) {
    return (
      <main className="listing-page">
        <div className="listing-state">
          <CheckCircle2 size={64} />

          <h2>{t("successTitle")}</h2>

          <p>{t("successText")}</p>

          <Link
            href="/profile"
            className="listing-submit"
          >
            {t("back")}
            <ArrowRight size={19} />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="listing-page">

      <Link
        href="/profile"
        className="listing-back"
      >
        <ArrowLeft size={18} />
        {t("back")}
      </Link>

      <header className="listing-heading">
        <span>QONYS / {t("workspace")}</span>

        <h1>{t("pageTitle")}</h1>

        <p>{t("subtitle")}</p>
      </header>

      <form
        className="listing-layout"
        onSubmit={submit}
      >

        <div className="listing-main">
<PhotoUploader
  photos={photos}
  onChange={setPhotos}
  disabled={loading || !!createdPropertyId}
/>
          {/* Основная информация */}

          <section className="listing-card">

            <div className="listing-section-title">
              <FileText size={23} />
              <h2>{t("basic")}</h2>
            </div>

            <div className="listing-field">
              <span>{t("dealType")}</span>

              <div className="listing-options">
                {["sale", "rent"].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={form.dealType === value}
                    className={
                      form.dealType === value
                        ? "listing-option selected"
                        : "listing-option"
                    }
                    onClick={() =>
                      update("dealType", value)
                    }
                  >
                    {t(value)}
                  </button>
                ))}
              </div>
            </div>

            <label className="listing-field">
              <span>{t("propertyType")}</span>

              <select
                value={form.propertyType}
                onChange={(event) =>
                  update(
                    "propertyType",
                    event.target.value
                  )
                }
              >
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

            {field(
              "title", "text", true,
              undefined, undefined, undefined, 200
            )}

            <label className="listing-field">
              <span>{t("description")} *</span>

              <textarea
                rows={6}
                value={form.description}
                onChange={(event) =>
                  update(
                    "description",
                    event.target.value
                  )
                }
                maxLength={10000}
                required
              />
            </label>

            {field(
              "price", "number", true,
              1, 9999999999999, "0.01"
            )}

          </section>

          {/* Характеристики */}

          
          {/* Характеристики */}

          <section className="listing-card">

            <div className="listing-section-title">
              <Building2 size={23} />
              <h2>{t("features")}</h2>
            </div>

            <div className="listing-grid">

              {field(
                "area", "number", true,
                0.01, 99999999, "0.01"
              )}

              {field(
                "rooms", "number", false,
                1, undefined, "1"
              )}

              {field(
                "floor", "number", false,
                0, undefined, "1"
              )}

              {field(
                "totalFloors", "number", false,
                1, undefined, "1"
              )}

              {field(
                "yearBuilt", "number", false,
                1800, 2100, "1"
              )}

            </div>

          </section>

          {/* Местоположение */}

          <section className="listing-card">

            <div className="listing-section-title">
              <MapPin size={23} />
              <h2>{t("location")}</h2>
            </div>

            <div className="listing-grid">

              {field(
                "city", "text", true,
                undefined, undefined, undefined, 100
              )}

              {field(
                "district", "text", false,
                undefined, undefined, undefined, 100
              )}

            </div>

            <AddressSearch
  city={form.city}
  address={form.address}
  onAddressChange={(address) =>
    update("address", address)
  }
  onLocationChange={updateLocation}
  skipSearch={addressFromMap}
  disabled={loading || !!createdPropertyId}
/>

{reverseLoading && (
  <div className="reverse-loading">
    <LoaderCircle
      size={19}
      className="listing-spinner"
    />
    <span>{t("reverseLoading")}</span>
  </div>
)}

            <LocationPickerClient
  latitude={form.latitude}
  longitude={form.longitude}
  onChange={updateLocationFromMap}
  disabled={loading || !!createdPropertyId}
/>

          </section>

        </div>



        {/* Правая панель */}

        <aside className="listing-sidebar">

          <section className="listing-card">

            <div className="listing-section-title">
              <House size={24} />
              <h2>{t("preview")}</h2>
            </div>

           <div
  className={
    photos.length > 0
      ? "listing-preview-image has-photo"
      : "listing-preview-image"
  }
>
  {photos.length > 0 ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photos[0].preview}
        alt={form.title || tp("cover")}
      />

      <span className="preview-photo-count">
        {photos.length} / 10
      </span>
    </>
  ) : (
    <>
      <House size={48} strokeWidth={1.2} />
      <span>{tp("noPhotos")}</span>
    </>
  )}
</div>

            <h3>
              {form.title || t("untitled")}
            </h3>

            <p className="listing-preview-location">
              <MapPin size={16} />

              {form.city}

              {form.district
                ? `, ${form.district}`
                : ""}
            </p>

            <strong className="listing-preview-price">
              {Number(form.price || 0)
                .toLocaleString()} ₸
            </strong>

            <p className="listing-hint">
              {t("moderationHint")}
            </p>

            {error && (
              <div
                className="auth-error"
                role="alert"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className="listing-submit"
              disabled={loading || reverseLoading}
            >
              {loading ? (
                <LoaderCircle
                  size={20}
                  className="listing-spinner"
                />
              ) : (
                <ArrowRight size={20} />
              )}

              {loading
                ? t("loading")
                : t("submit")}
            </button>

          </section>

        </aside>

      </form>

    </main>
  );
}