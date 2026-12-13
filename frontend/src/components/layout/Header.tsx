
"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";

import { useTranslations } from "next-intl";

import {
  House,
  Heart,
  UserRound,
  Plus,
  Menu,
  X,
  CalendarDays,
  ShieldCheck,
  MessageCircle,
} from "lucide-react";

import { Link, usePathname } from "@/i18n/navigation";

import LanguageSwitcher from "./LanguageSwitcher";
import ThemeSwitcher from "./ThemeSwitcher";

import MessagesNavButton from "@/components/messages/MessagesNavButton";

import api from "@/lib/api";
import type { User } from "@/types";

// Отслеживание авторизации
function subscribeAuth(callback: () => void) {
  window.addEventListener(
    "qonys-auth-change",
    callback,
  );

  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(
      "qonys-auth-change",
      callback,
    );

    window.removeEventListener(
      "storage",
      callback,
    );
  };
}

export default function Header() {
  const t = useTranslations("Header");
  const auth = useTranslations("Auth");
  const messages = useTranslations("Messages");

  const pathname = usePathname();

  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Получаем текущий токен
  const token = useSyncExternalStore(
    subscribeAuth,
    () => sessionStorage.getItem("qonys-token"),
    () => null,
  );

  // Загружаем пользователя
  useEffect(() => {
    const controller = new AbortController();

    setUser(null);

    if (!token) {
      return () => controller.abort();
    }

    async function loadUser() {
      try {
        const response = await api.get<User>(
          "/auth/me",
          {
            signal: controller.signal,
          },
        );

        if (!controller.signal.aborted) {
          setUser(response.data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setUser(null);
        }
      }
    }

    void loadUser();

    return () => controller.abort();
  }, [token]);

  const isLoggedIn = Boolean(token && user);

  const isOwner =
    isLoggedIn && user?.role === "owner";

  const isSeeker =
    isLoggedIn && user?.role === "seeker";

  const isModerator =
    isLoggedIn && user?.role === "moderator";

  const canUseFavorites = isOwner || isSeeker;
  const canUseViewings = isOwner || isSeeker;
  const canUseMessages = isOwner || isSeeker;

  const links = [
    {
      href: "/",
      label: t("home"),
    },
    {
      href: "/properties?deal_type=sale",
      label: t("buy"),
    },
    {
      href: "/properties?deal_type=rent",
      label: t("rent"),
    },
    {
      href: "/map",
      label: t("map"),
    },
  ];

  function closeMenu() {
    setOpen(false);
  }

  return (
    <header className="site-header">
      <div className="glass-navigation">

        {/* Логотип */}

        <Link
          href="/"
          className="brand"
          onClick={closeMenu}
        >
          <House
            size={27}
            strokeWidth={1.8}
          />

          Qonys<span>.</span>
        </Link>

        {/* Основная навигация */}

        <nav className="main-navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                pathname === link.href
                  ? "nav-link active"
                  : "nav-link"
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Правая часть Header */}

        <div className="header-actions">

          <LanguageSwitcher />

          <ThemeSwitcher />

          {/* Избранное */}

          {canUseFavorites && (
            <Link
              href="/favorites"
              className="glass-icon hide-mobile"
              aria-label={t("favorites")}
              title={t("favorites")}
            >
              <Heart size={20} />
            </Link>
          )}

          {/* Заявки на просмотр */}

          {canUseViewings && (
            <Link
              href="/viewings"
              className="glass-icon hide-mobile"
              aria-label={t("viewings")}
              title={t("viewings")}
            >
              <CalendarDays size={20} />
            </Link>
          )}

          {/* Сообщения */}

          {canUseMessages && (
            <div className="header-messages hide-mobile">
              <MessagesNavButton />
            </div>
          )}

          {/* Профиль или вход */}

          <Link
            href={token ? "/profile" : "/login"}
            className="glass-icon"
            aria-label={
              token
                ? auth("profile")
                : t("login")
            }
            title={
              token
                ? auth("profile")
                : t("login")
            }
          >
            <UserRound size={20} />
          </Link>

          {/* Подать объявление — только Owner */}

          {isOwner && (
            <Link
              href="/properties/create"
              className="glass-add hide-mobile"
            >
              <Plus size={18} />

              {t("add")}
            </Link>
          )}

          {/* Модерация — только Moderator */}

          {isModerator && (
            <Link
              href="/profile"
              className="glass-add hide-mobile"
            >
              <ShieldCheck size={18} />

              {t("moderation")}
            </Link>
          )}

          {/* Мобильное меню */}

          <button
            type="button"
            className="glass-icon menu-toggle"
            aria-label={t("menu")}
            aria-expanded={open}
            onClick={() =>
              setOpen((previous) => !previous)
            }
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {/* Мобильная навигация */}

      {open && (
        <nav className="mobile-navigation">

          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={closeMenu}
            >
              {link.label}
            </Link>
          ))}

          {canUseFavorites && (
            <Link
              href="/favorites"
              onClick={closeMenu}
            >
              <Heart size={19} />

              {t("favorites")}
            </Link>
          )}

          {canUseViewings && (
            <Link
              href="/viewings"
              onClick={closeMenu}
            >
              <CalendarDays size={19} />

              {t("viewings")}
            </Link>
          )}

          {canUseMessages && (
            <Link
              href="/messages"
              onClick={closeMenu}
            >
              <MessageCircle size={19} />

              {messages("title")}
            </Link>
          )}

          {isOwner && (
            <Link
              href="/properties/create"
              onClick={closeMenu}
            >
              <Plus size={19} />

              {t("add")}
            </Link>
          )}

          {isModerator && (
            <Link
              href="/profile"
              onClick={closeMenu}
            >
              <ShieldCheck size={19} />

              {t("moderation")}
            </Link>
          )}

          <Link
            href={token ? "/profile" : "/login"}
            onClick={closeMenu}
          >
            <UserRound size={19} />

            {token
              ? auth("profile")
              : t("login")}
          </Link>

        </nav>
      )}
    </header>
  );
}
