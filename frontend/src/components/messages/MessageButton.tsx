"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MessageCircle, LoaderCircle } from "lucide-react";

import { useRouter } from "@/i18n/navigation";
import api from "@/lib/api";
import type { User } from "@/types";

interface MessageButtonProps {
  propertyId: string;
}

export default function MessageButton({
  propertyId,
}: MessageButtonProps) {
  const t = useTranslations("Messages");
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function openChat() {
    const token =
      sessionStorage.getItem("qonys-token");

    if (!token) {
      router.push("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response =
        await api.get<User>("/auth/me");

      if (response.data.role !== "seeker") {
        setError(t("seekerOnly"));
        return;
      }

      router.push(
        `/messages?propertyId=${encodeURIComponent(propertyId)}`,
      );
    } catch {
      setError(t("openError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="message-button-wrap">
      <button
        type="button"
        className="message-owner-button"
        onClick={openChat}
        disabled={loading}
      >
        {loading ? (
          <LoaderCircle
            size={20}
            className="messages-spinner"
          />
        ) : (
          <MessageCircle size={20} />
        )}

        {t("contactOwner")}
      </button>

      {error && (
        <p className="messages-error">{error}</p>
      )}
    </div>
  );
}