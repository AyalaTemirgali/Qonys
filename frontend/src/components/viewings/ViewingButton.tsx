
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarDays } from "lucide-react";

import { useRouter } from "@/i18n/navigation";
import ViewingModal from "./ViewingModal";

interface Props {
  propertyId: string;
  propertyTitle: string;
}

export default function ViewingButton({
  propertyId,
  propertyTitle,
}: Props) {
  const t = useTranslations("Viewings");
  const router = useRouter();

  const [open, setOpen] = useState(false);

  function handleClick() {
    const token = sessionStorage.getItem("qonys-token");

    if (!token) {
      router.push("/login");
      return;
    }

    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        className="viewing-book-button"
        onClick={handleClick}
      >
        <CalendarDays size={21} />
        {t("book")}
      </button>

      {open && (
        <ViewingModal
          propertyId={propertyId}
          propertyTitle={propertyTitle}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
