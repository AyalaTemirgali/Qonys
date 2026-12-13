"use client";

import { useEffect } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
  useMap,
} from "react-leaflet";

import L from "leaflet";

import { useTranslations } from "next-intl";

import "leaflet/dist/leaflet.css";

interface LocationPickerProps {
  latitude: string;
  longitude: string;
  onChange: (
    latitude: number,
    longitude: number
  ) => void;
  disabled?: boolean;
}

const defaultCenter: [number, number] = [
  51.1282,
  71.4304,
];

const propertyIcon = L.divIcon({
  className: "qonys-map-marker",

  html: `
    <div class="qonys-marker-pin">
      <div class="qonys-marker-dot"></div>
    </div>
  `,

  iconSize: [36, 42],
  iconAnchor: [18, 40],
  popupAnchor: [0, -38],
});

interface MapClickHandlerProps {
  onChange: (
    latitude: number,
    longitude: number
  ) => void;

  disabled: boolean;
}

function MapClickHandler({
  onChange,
  disabled,
}: MapClickHandlerProps) {
  useMapEvents({
    click(event) {
      if (disabled) return;

      onChange(
        event.latlng.lat,
        event.latlng.lng
      );
    },
  });

  return null;
}

interface MapPositionUpdaterProps {
  latitude: number;
  longitude: number;
  hasLocation: boolean;
}

function MapPositionUpdater({
  latitude,
  longitude,
  hasLocation,
}: MapPositionUpdaterProps) {
  const map = useMap();

  useEffect(() => {
    if (!hasLocation) return;

    map.flyTo(
      [latitude, longitude],
      Math.max(map.getZoom(), 17),
      {
        animate: true,
        duration: 0.8,
      }
    );
  }, [
    map,
    latitude,
    longitude,
    hasLocation,
  ]);

  return null;
}

function MapResize() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });

    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [map]);

  return null;
}

export default function LocationPicker({
  latitude,
  longitude,
  onChange,
  disabled = false,
}: LocationPickerProps) {
  const t = useTranslations("Map");

  const lat = Number(latitude);
  const lng = Number(longitude);

  const hasLocation =
    latitude.trim() !== "" &&
    longitude.trim() !== "" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180;

  const position: [number, number] =
    hasLocation
      ? [lat, lng]
      : defaultCenter;

  return (
    <div className="qonys-location-picker">

      <div className="qonys-map-wrapper">

        <MapContainer
          center={position}
          zoom={13}
          minZoom={3}
          maxZoom={19}
          scrollWheelZoom={false}
          className="qonys-leaflet-map"
        >

          <TileLayer
            attribution={
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />

          <MapClickHandler
            onChange={onChange}
            disabled={disabled}
          />

          <MapResize />

          <MapPositionUpdater
  latitude={lat}
  longitude={lng}
  hasLocation={hasLocation}
/>

          {hasLocation && (
            <Marker
              position={position}
              icon={propertyIcon}
              draggable={!disabled}
              eventHandlers={{
                dragend(event) {
                  if (disabled) return;

                  const marker =
                    event.target as L.Marker;

                  const coordinates =
                    marker.getLatLng();

                  onChange(
                    coordinates.lat,
                    coordinates.lng
                  );
                },
              }}
            >

              <Popup>
                {t("selected")}
              </Popup>

            </Marker>
          )}

        </MapContainer>

      </div>

      <div className="qonys-map-status">

        <span
          className={
            hasLocation
              ? "map-status-dot selected"
              : "map-status-dot"
          }
        />

        {hasLocation
          ? t("selected")
          : t("selectLocation")}

      </div>

      <div className="qonys-coordinate-grid">

        <div className="qonys-coordinate">

          <span>{t("latitude")}</span>

          <strong>
            {hasLocation
              ? lat.toFixed(6)
              : "—"}
          </strong>

        </div>

        <div className="qonys-coordinate">

          <span>{t("longitude")}</span>

          <strong>
            {hasLocation
              ? lng.toFixed(6)
              : "—"}
          </strong>

        </div>

      </div>

      <p className="listing-hint">
        {t("hint")}
      </p>

    </div>
  );
}