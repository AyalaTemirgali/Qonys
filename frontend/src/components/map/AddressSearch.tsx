
"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  MapPin,
  LoaderCircle,
  Search,
} from "lucide-react";

interface AddressSearchProps {
  city: string;
  address: string;
  onAddressChange: (address: string) => void;
  onLocationChange: (
    latitude: number,
    longitude: number
  ) => void;
  disabled?: boolean;
  skipSearch?: boolean;
}

interface AddressResult {
  label: string;
  address: string;
  latitude: number;
  longitude: number;
  houseNumber: string;
}

interface PhotonFeature {
  geometry: {
    coordinates: [number, number];
  };
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
    countrycode?: string;
  };
}

export default function AddressSearch({
  city,
  address,
  onAddressChange,
  onLocationChange,
  disabled = false,
  skipSearch = false,
}: AddressSearchProps) {
  const t = useTranslations("AddressSearch");

  const [results, setResults] =
    useState<AddressResult[]>([]);

  const [loading, setLoading] = useState(false);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState(false);
  const [searched, setSearched] = useState(false);

  const selectedQuery = useRef("");
  const automaticLocation = useRef(onLocationChange);

  useEffect(() => {
    automaticLocation.current = onLocationChange;
  }, [onLocationChange]);

  useEffect(() => {
    if (skipSearch) {
  setResults([]);
  setOpened(false);
  setLoading(false);
  setSearched(false);
  setError(false);
  return;
}
    const queryKey = `${city}|${address}`;

    if (
      disabled ||
      !city.trim() ||
      address.trim().length < 3 ||
      selectedQuery.current === queryKey
    ) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(false);
      setSearched(false);

      try {
        const query = [
          address.trim(),
          city.trim(),
          "Kazakhstan",
        ].join(", ");

        const params = new URLSearchParams({
          q: query,
          limit: "8",
        });

        const response = await fetch(
          `https://photon.komoot.io/api/?${params}`,
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error("Address search failed");
        }

        const data = await response.json();

        const features: PhotonFeature[] =
          data.features || [];

        const found: AddressResult[] = features
          .filter((item) =>
            item.properties.countrycode
              ?.toUpperCase() === "KZ"
          )
          .map((item) => {
            const p = item.properties;

            const street =
              p.street || p.name || "";

            const houseNumber =
              p.housenumber || "";

            const fullAddress = [
              street,
              houseNumber,
            ].filter(Boolean).join(", ");

            return {
              label: [
                fullAddress,
                p.city || p.state,
                p.country,
              ].filter(Boolean).join(", "),

              address: fullAddress,

              longitude:
                item.geometry.coordinates[0],

              latitude:
                item.geometry.coordinates[1],

              houseNumber,
            };
          })
          .filter((item) =>
            item.address &&
            Number.isFinite(item.latitude) &&
            Number.isFinite(item.longitude)
          );

        if (controller.signal.aborted) return;

        const unique = found.filter(
          (item, index, list) =>
            list.findIndex(
              (other) =>
                other.latitude === item.latitude &&
                other.longitude === item.longitude
            ) === index
        );

        setResults(unique);
        setOpened(true);
        setSearched(true);

        // Автоматическая установка маркера,
        // если найден один адрес с номером дома.

        const enteredNumber = address
          .trim()
          .match(/\d+[a-zа-яёәіңғүұқөһ]?(?:\/\d+)?$/i)
          ?.[0];

        const exact = unique.filter(
          (item) =>
            enteredNumber &&
            item.houseNumber.toLowerCase() ===
              enteredNumber.toLowerCase()
        );

        if (unique.length === 1 && exact.length === 1) {
          automaticLocation.current(
            exact[0].latitude,
            exact[0].longitude
          );
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(true);
          setResults([]);
          setOpened(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 1000);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [city, address, disabled, skipSearch]);

  function selectAddress(result: AddressResult) {
    selectedQuery.current =
      `${city}|${result.address}`;

    onAddressChange(result.address);

    onLocationChange(
      result.latitude,
      result.longitude
    );

    setOpened(false);
    setResults([]);
    setLoading(false);
    setSearched(false);
  }

  return (
    <div className="address-search">

      <label className="listing-field">
        <span>{t("label")} <b>*</b></span>

        <div className="address-search-input">

          <Search size={19} />

          <input
            name="address"
            type="text"
            value={address}
            required
            maxLength={500}
            disabled={disabled}
            autoComplete="off"
            placeholder={t("placeholder")}
            onFocus={() => {
              if (results.length > 0) {
                setOpened(true);
              }
            }}
            onChange={(event) => {
              selectedQuery.current = "";
              setResults([]);
              setSearched(false);
              setLoading(false);
              setError(false);

              onAddressChange(event.target.value);
            }}
          />

          {loading && (
            <LoaderCircle
              size={19}
              className="listing-spinner"
            />
          )}

        </div>
      </label>

      {!disabled && opened && results.length > 0 && (
        <div className="address-results">

          {results.map((result) => (
            <button
              key={`${result.latitude}-${result.longitude}`}
              type="button"
              className="address-result"
              onClick={() => selectAddress(result)}
            >
              <MapPin size={21} />

              <div>
                <strong>{result.address}</strong>
                <small>{result.label}</small>
              </div>
            </button>
          ))}

        </div>
      )}

      {!disabled && searched && !loading &&
        results.length === 0 && !error && (
          <p className="listing-hint">
            {t("notFound")}
          </p>
        )}

      {!disabled && error && (
        <p className="listing-hint">
          {t("error")}
        </p>
      )}

      <p className="listing-hint">
        {t("hint")}
      </p>

    </div>
  );
}
