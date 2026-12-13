"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import api from "@/lib/api";
import type { User } from "@/types";

export default function MessagesNavButton() {
  const t = useTranslations("Messages");

  const [visible, setVisible] = useState(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    let disposed = false;
    let busy = false;
    let generation = 0;

    async function update() {
      if (busy || disposed) return;

      const token =
        sessionStorage.getItem("qonys-token");

      if (!token) {
        setVisible(false);
        setCount(0);
        return;
      }

      busy = true;
      const current = generation;

      try {
        const user = await api.get<User>("/auth/me");

        if (disposed || current !== generation) {
          return;
        }

        if (
          !["owner", "seeker"].includes(user.data.role)
        ) {
          setVisible(false);
          setCount(0);
          return;
        }

        setVisible(true);

        const response = await api.get<{
          unread_count: number;
        }>("/messages/unread");

        if (!disposed && current === generation) {
          setCount(response.data.unread_count);
        }
      } catch {
        // При временном сбое сохраняем счётчик
      } finally {
        busy = false;
      }
    }

    function authChanged() {
      generation += 1;
      setVisible(false);
      setCount(0);
      void update();
    }

    function refresh() {
      if (!document.hidden) {
        void update();
      }
    }

    void update();

    const timer = window.setInterval(refresh, 3000);

    window.addEventListener(
      "qonys-auth-change",
      authChanged,
    );

    window.addEventListener(
      "qonys-messages-change",
      refresh,
    );

    return () => {
      disposed = true;
      window.clearInterval(timer);

      window.removeEventListener(
        "qonys-auth-change",
        authChanged,
      );

      window.removeEventListener(
        "qonys-messages-change",
        refresh,
      );
    };
  }, []);

  if (!visible) return null;

  return (
    <Link
      href="/messages"
      className="messages-nav-button"
      title={t("title")}
      aria-label={`${t("title")}: ${count}`}
    >
      <MessageCircle size={22} />

      {count > 0 && (
        <span className="messages-nav-badge">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}