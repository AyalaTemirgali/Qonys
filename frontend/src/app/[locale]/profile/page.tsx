"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import ModeratorDashboard from
  "@/components/profile/ModeratorDashboard";

import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  LogOut,
} from "lucide-react";

import axios from "axios";

import { useRouter } from "@/i18n/navigation";

import api from "@/lib/api";

import type { User } from "@/types";

import OwnerDashboard from
  "@/components/profile/OwnerDashboard";

export default function ProfilePage() {
  const t = useTranslations("Auth");
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("qonys-token");

    if (!token) {
      router.replace("/login");
      return;
    }

    api.get<User>("/auth/me")
      .then((response) => {
        setUser(response.data);
      })
      .catch((err) => {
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
          setError(true);
        }
      });
  }, [router]);

  function logout() {
    sessionStorage.removeItem("qonys-token");

    window.dispatchEvent(
      new Event("qonys-auth-change")
    );

    router.replace("/login");
  }

  // Кабинет собственника
  if (user?.role === "owner") {
    return (
      <OwnerDashboard
        user={user}
        onLogout={logout}
      />
    );
  }

  if (user?.role === "moderator") {
  return (
    <ModeratorDashboard
      user={user}
      onLogout={logout}
    />
  );
}

  // Обычный профиль остальных пользователей
  return (
    <main className="auth-page">

      <section className="auth-glass-card">

        <div className="auth-logo">
          <UserRound size={32} />
        </div>

        {error ? (
          <div className="auth-error">
            {t("error")}
          </div>
        ) : !user ? (
          <p className="auth-description">
            {t("loading")}
          </p>
        ) : (
          <>
            <h1>{t("profile")}</h1>

            <p className="auth-description">
              {t("welcome")}, {user.full_name}!
            </p>

            <div className="profile-info">

              <div>
                <UserRound size={20} />
                <span>{user.full_name}</span>
              </div>

              <div>
                <Mail size={20} />
                <span>{user.email}</span>
              </div>

              {user.phone && (
                <div>
                  <Phone size={20} />
                  <span>{user.phone}</span>
                </div>
              )}

              <div>
                <ShieldCheck size={20} />
                <span>{t(user.role)}</span>
              </div>

            </div>

            <button
              className="auth-submit profile-logout"
              onClick={logout}
            >
              <LogOut size={19} />
              {t("logout")}
            </button>
          </>
        )}

      </section>

    </main>
  );
}