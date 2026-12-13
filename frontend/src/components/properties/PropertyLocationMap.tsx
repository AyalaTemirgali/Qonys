"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface Props {
  latitude: number;
  longitude: number;
  title: string;
}

export default function PropertyLocationMap({
  latitude,
  longitude,
  title,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      scrollWheelZoom: false,
    }).setView([latitude, longitude], 16);

    L.tileLayer(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }
    ).addTo(map);

    const markerIcon = L.divIcon({
      className: "qonys-location-marker",
      html: `
        <div class="qonys-marker-pin">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            stroke-width="2"
          >
            <path d="M3 10L12 3L21 10V21H3Z"/>
            <path d="M9 21V14H15V21"/>
          </svg>
        </div>
      `,
      iconSize: [46, 46],
      iconAnchor: [23, 46],
      popupAnchor: [0, -46],
    });

    const popup = document.createElement("div");
    popup.textContent = title;

    L.marker([latitude, longitude], {
      icon: markerIcon,
    })
      .addTo(map)
      .bindPopup(popup);

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });

    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      map.remove();
    };
  }, [latitude, longitude, title]);

  return (
    <div
      ref={containerRef}
      className="property-location-map"
    />
  );
}