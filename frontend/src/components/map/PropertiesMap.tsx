"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import type {
  CatalogProperty,
} from "@/components/properties/PropertyCard";

export interface MapProperty
  extends CatalogProperty {
  latitude: number;
  longitude: number;
}

interface Props {
  properties: MapProperty[];
  selectedId: string | null;
  onSelect: (property: MapProperty) => void;
  locale: string;
}

function formatPrice(
  price: number,
  locale: string
) {
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(price);
}

export default function PropertiesMap({
  properties,
  selectedId,
  onSelect,
  locale,
}: Props) {
  const containerRef =
    useRef<HTMLDivElement>(null);

  const mapRef = useRef<L.Map | null>(null);

  const markersRef =
    useRef<L.LayerGroup | null>(null);

  const markerElementsRef =
    useRef<Map<string, L.Marker>>(new Map());

  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Инициализация карты

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView([51.1282, 71.4304], 12);

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution:
          "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }
    ).addTo(map);

    mapRef.current = map;

    markersRef.current =
      L.layerGroup().addTo(map);

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });

    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      map.remove();

      mapRef.current = null;
      markersRef.current = null;
      markerElementsRef.current.clear();
    };
  }, []);

  // Добавление объявлений на карту

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;

    if (!map || !layer) return;

    layer.clearLayers();
    markerElementsRef.current.clear();

    const validProperties = properties.filter(
      (property) =>
        Number.isFinite(property.latitude) &&
        Number.isFinite(property.longitude)
    );

    // Объединяем объявления с одинаковыми координатами

    const groups = new Map<string, MapProperty[]>();

    for (const property of validProperties) {
      const key =
        `${property.latitude},${property.longitude}`;

      const group = groups.get(key) || [];

      group.push(property);
      groups.set(key, group);
    }

    for (const group of groups.values()) {
      const property = group[0];

      const markerContent =
        document.createElement("div");

      markerContent.className =
        "qonys-price-marker";

      const price = formatPrice(
        Number(property.price),
        locale
      );

      markerContent.textContent =
        group.length > 1
          ? `${price} ₸ · +${group.length - 1}`
          : `${price} ₸`;

      const icon = L.divIcon({
        className: "qonys-map-marker",
        html: markerContent,
        iconSize: [130, 38],
        iconAnchor: [65, 38],
      });

      const marker = L.marker(
        [property.latitude, property.longitude],
        { icon }
      ).addTo(layer);

      if (group.length === 1) {
        marker.on("click", () => {
          onSelectRef.current(property);
        });
      } else {
        // Если несколько объектов в одной точке,
        // показываем список объявлений.

        const popup = document.createElement("div");

        popup.className = "qonys-group-popup";

        for (const item of group) {
          const button =
            document.createElement("button");

          button.type = "button";

          button.textContent =
            `${item.title} — ${formatPrice(
              Number(item.price),
              locale
            )} ₸`;

          button.addEventListener("click", () => {
            onSelectRef.current(item);
            marker.closePopup();
          });

          popup.appendChild(button);
        }

        marker.bindPopup(popup, {
          maxWidth: 300,
        });
      }

      for (const item of group) {
        markerElementsRef.current.set(
          item.id,
          marker
        );
      }
    }

    if (validProperties.length === 1) {
      const property = validProperties[0];

      map.setView(
        [property.latitude, property.longitude],
        15
      );

    } else if (validProperties.length > 1) {
      const bounds = L.latLngBounds(
        validProperties.map(
          (property): L.LatLngTuple => [
            property.latitude,
            property.longitude,
          ]
        )
      );

      map.fitBounds(bounds, {
        padding: [55, 55],
        maxZoom: 15,
      });
    }
  }, [properties, locale]);

  // Выделение выбранного объявления

  useEffect(() => {
    const uniqueMarkers = new Set(
      markerElementsRef.current.values()
    );

    for (const marker of uniqueMarkers) {
      marker
        .getElement()
        ?.classList.remove("selected");

      marker.setZIndexOffset(0);
    }

    if (!selectedId) return;

    const marker =
      markerElementsRef.current.get(selectedId);

    if (!marker) return;

    marker
      .getElement()
      ?.classList.add("selected");

    marker.setZIndexOffset(1000);

    mapRef.current?.panTo(
      marker.getLatLng(),
      { animate: true }
    );

  }, [selectedId, properties, locale]);

  return (
    <div
      ref={containerRef}
      className="qonys-explore-map"
    />
  );
}