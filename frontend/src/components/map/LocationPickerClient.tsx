"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { LoaderCircle } from "lucide-react";

function MapLoading() {
  const t = useTranslations("Map");

  return (
    <div className="qonys-map-loading">

      <LoaderCircle
        size={30}
        className="listing-spinner"
      />

      <span>{t("loading")}</span>

    </div>
  );
}

const LocationPickerClient = dynamic(
  () => import("./LocationPicker"),
  {
    ssr: false,
    loading: MapLoading,
  }
);

export default LocationPickerClient;