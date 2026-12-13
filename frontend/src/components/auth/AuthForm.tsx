"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { motion } from "motion/react";
import axios from "axios";

import {
  House,
  UserRound,
  Mail,
  LockKeyhole,
  Phone,
  Eye,
  EyeOff,
  ArrowUpRight,
  KeyRound,
  LoaderCircle,
} from "lucide-react";

import { Link, useRouter } from "@/i18n/navigation";
import api from "@/lib/api";
import type { AuthResponse } from "@/types";

export default function AuthForm({
  mode,
}: {
  mode: "login" | "register";
}) {
  const t = useTranslations("Auth");
  const router = useRouter();

  const isRegister = mode === "register";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");

  const [role, setRole] = useState<
    "owner" | "seeker"
  >("seeker");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const body = isRegister
        ? {
            fullName: fullName.trim(),
            email: email.trim(),
            password,
            phone: phone.trim() || undefined,
            role,
          }
        : {
            email: email.trim(),
            password,
          };

      const response = await api.post<AuthResponse>(
        `/auth/${mode}`,
        body
      );

      sessionStorage.setItem(
        "qonys-token",
        response.data.accessToken
      );

      window.dispatchEvent(
        new Event("qonys-auth-change")
      );

      router.replace("/profile");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;

        if (status === 401) {
          setError(t("invalid"));
        } else if (status === 409) {
          setError(t("duplicate"));
        } else if (status === 400) {
          setError(t("validation"));
        } else {
          setError(t("error"));
        }
      } else {
        setError(t("error"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <motion.section
        className="auth-glass-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="auth-logo">
          <House size={32} strokeWidth={1.5} />
        </div>

        <h1>
          {isRegister ? t("register") : t("login")}
        </h1>

        <p className="auth-description">
          {isRegister
            ? t("registerDescription")
            : t("loginDescription")}
        </p>

        <div className="auth-tabs">
          <Link
            href="/login"
            className={!isRegister ? "active" : ""}
          >
            {t("loginButton")}
          </Link>

          <Link
            href="/register"
            className={isRegister ? "active" : ""}
          >
            {t("registerButton")}
          </Link>
        </div>

        <form
          className="auth-form"
          onSubmit={handleSubmit}
        >
          {isRegister && (
            <label className="auth-field">
              <span>{t("fullName")}</span>

              <div className="auth-input">
                <UserRound size={19} />

                <input
                  value={fullName}
                  onChange={(e) =>
                    setFullName(e.target.value)
                  }
                  autoComplete="name"
                  minLength={2}
                  maxLength={150}
                  required
                />
              </div>
            </label>
          )}

          <label className="auth-field">
            <span>{t("email")}</span>

            <div className="auth-input">
              <Mail size={19} />

              <input
                type="email"
                placeholder="example@mail.com"
                value={email}
                autoComplete="email"
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                required
              />
            </div>
          </label>

          <label className="auth-field">
            <span>{t("password")}</span>

            <div className="auth-input">
              <LockKeyhole size={19} />

              <input
                type={showPassword ? "text" : "password"}
                placeholder={
                  isRegister ? t("passwordHint") : "••••••••"
                }
                value={password}
                autoComplete={
                  isRegister
                    ? "new-password"
                    : "current-password"
                }
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                minLength={isRegister ? 8 : 1}
                maxLength={72}
                required
              />

              <button
                type="button"
                aria-label={
                  showPassword
                    ? t("hidePassword")
                    : t("showPassword")
                }
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>
          </label>

          {isRegister && (
            <>
              <label className="auth-field">
                <span>{t("phone")}</span>

                <div className="auth-input">
                  <Phone size={19} />

                  <input
                    type="tel"
                    placeholder="+7 700 000 00 00"
                    value={phone}
                    autoComplete="tel"
                    maxLength={30}
                    onChange={(e) =>
                      setPhone(e.target.value)
                    }
                  />
                </div>
              </label>

              <div className="auth-field">
                <span>{t("role")}</span>

                <div className="role-grid">
                  <button
                    type="button"
                    aria-pressed={role === "seeker"}
                    className={
                      role === "seeker"
                        ? "role-card selected"
                        : "role-card"
                    }
                    onClick={() => setRole("seeker")}
                  >
                    <UserRound size={23} />
                    <strong>{t("seeker")}</strong>
                    <small>
                      {t("seekerDescription")}
                    </small>
                  </button>

                  <button
                    type="button"
                    aria-pressed={role === "owner"}
                    className={
                      role === "owner"
                        ? "role-card selected"
                        : "role-card"
                    }
                    onClick={() => setRole("owner")}
                  >
                    <KeyRound size={23} />
                    <strong>{t("owner")}</strong>
                    <small>
                      {t("ownerDescription")}
                    </small>
                  </button>
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle
                  size={20}
                  className="auth-spinner"
                />
                {t("loading")}
              </>
            ) : (
              <>
                {isRegister
                  ? t("registerButton")
                  : t("loginButton")}

                <ArrowUpRight size={20} />
              </>
            )}
          </button>
        </form>

        <div className="auth-bottom">
          {isRegister
            ? t("haveAccount")
            : t("noAccount")}

          <Link
            href={isRegister ? "/login" : "/register"}
          >
            {isRegister
              ? t("loginButton")
              : t("registerButton")}
          </Link>
        </div>
      </motion.section>
    </main>
  );
}