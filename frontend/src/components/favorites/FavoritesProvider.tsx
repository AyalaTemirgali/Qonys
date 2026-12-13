
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";

import api from "@/lib/api";

interface FavoritesContextType {
  ids: string[];
  isAuthenticated: boolean;
  loading: boolean;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const FavoritesContext =
  createContext<FavoritesContextType | null>(null);

export default function FavoritesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [ids, setIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [isAuthenticated, setIsAuthenticated] =
    useState(false);

  const pending = useRef(new Set<string>());
  const requestVersion = useRef(0);

  const refresh = useCallback(async () => {
    const version = ++requestVersion.current;

    const token =
      sessionStorage.getItem("qonys-token");

    setIsAuthenticated(Boolean(token));
    setLoading(true);

    if (!token) {
      setIds([]);
      setLoading(false);
      return;
    }

    try {
      const response = await api.get<{
        ids: string[];
      }>("/favorites/ids");

      if (version === requestVersion.current) {
        setIds(response.data.ids);
      }
    } catch {
      if (version === requestVersion.current) {
        setIds([]);
      }
    } finally {
      if (version === requestVersion.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refresh();

    function handleAuthChange() {
      setIds([]);
      refresh();
    }

    window.addEventListener(
      "qonys-auth-change",
      handleAuthChange
    );

    return () => {
      requestVersion.current++;

      window.removeEventListener(
        "qonys-auth-change",
        handleAuthChange
      );
    };
  }, [refresh]);

  function isFavorite(id: string) {
    return ids.includes(id);
  }

  async function toggleFavorite(id: string) {
    const token =
      sessionStorage.getItem("qonys-token");

    if (!token) {
      throw new Error("AUTH_REQUIRED");
    }

    if (pending.current.has(id)) return;

    pending.current.add(id);

    const exists = ids.includes(id);

    try {
      if (exists) {
        await api.delete(`/favorites/${id}`);
      } else {
        await api.post(`/favorites/${id}`);
      }

      if (
        sessionStorage.getItem("qonys-token") !== token
      ) {
        return;
      }

      setIds((previous) =>
        exists
          ? previous.filter((item) => item !== id)
          : [...new Set([...previous, id])]
      );
    } finally {
      pending.current.delete(id);
    }
  }

  return (
    <FavoritesContext.Provider
      value={{
        ids,
        loading,
        isAuthenticated,
        isFavorite,
        toggleFavorite,
        refresh,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);

  if (!context) {
    throw new Error(
      "useFavorites must be used inside FavoritesProvider"
    );
  }

  return context;
}
