
"use client";

import {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import {
  useLocale,
  useTranslations,
} from "next-intl";

import { useSearchParams } from "next/navigation";

import {
  MessageCircle,
  Search,
  Send,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCheck,
  RefreshCw,
  LogIn,
  LoaderCircle,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import api from "@/lib/api";
import type { User } from "@/types";

interface Dialog {
  partner_id: string;
  partner_name: string;
  partner_avatar?: string | null;
  partner_role: string;
  property_id: string;
  property_title: string;
  property_price: string | number;
  currency: string;
  property_status: string;
  last_message: string;
  last_sender_id: string;
  last_message_at: string;
  last_message_is_read: boolean;
  unread_count: number;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  property_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender_name?: string;
}

interface Conversation {
  partnerId: string;
  partnerName: string;
  propertyId: string;
  propertyTitle: string;
}

interface DialogsResponse {
  data: Dialog[];
  total: number;
}

interface HistoryResponse {
  data: Message[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function MessagesPage() {
  const t = useTranslations("Messages");
  const locale = useLocale();
  const searchParams = useSearchParams();

  const requestedProperty =
    searchParams.get("propertyId");

  const [user, setUser] = useState<User | null>(null);

  const [dialogs, setDialogs] = useState<Dialog[]>([]);

  const [active, setActive] =
    useState<Conversation | null>(null);

  const [messages, setMessages] =
    useState<Message[]>([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] =
    useState(false);

  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const [chatError, setChatError] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [reload, setReload] = useState(0);
  const [mobileChat, setMobileChat] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(50);
  const [historyTotal, setHistoryTotal] = useState(0);

  const messagesEnd = useRef<HTMLDivElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);

  const activeRef = useRef<Conversation | null>(null);

  const conversationKey = (
    conversation: Conversation | null,
  ) =>
    conversation
      ? `${conversation.partnerId}:${conversation.propertyId}`
      : "";

  const selectConversation = useCallback(
    (conversation: Conversation) => {
      activeRef.current = conversation;
      setActive(conversation);
      setMessages([]);
      setDraft("");
      setChatError(false);
      setSendError(false);
      setHistoryLimit(50);
      setHistoryTotal(0);
      setHistoryLoading(true);
      setMobileChat(true);
    },
    [],
  );

  // Авторизация и первоначальная загрузка
  useEffect(() => {
    const controller = new AbortController();

    async function initialize() {
      setLoading(true);
      setError(false);

      try {
        const token =
          sessionStorage.getItem("qonys-token");

        if (!token) {
          setUser(null);
          setDialogs([]);
          setLoading(false);
          return;
        }

        const response = await api.get<User>(
          "/auth/me",
          { signal: controller.signal },
        );

        if (controller.signal.aborted) return;

        const currentUser = response.data;
        setUser(currentUser);

        if (
          currentUser.role !== "owner" &&
          currentUser.role !== "seeker"
        ) {
          return;
        }

        const result =
          await api.get<DialogsResponse>(
            "/messages/dialogs",
            { signal: controller.signal },
          );

        if (controller.signal.aborted) return;

        setDialogs(result.data.data);

        // Открытие чата со страницы объявления
        if (
          requestedProperty &&
          currentUser.role === "seeker"
        ) {
          const existing = result.data.data.find(
            (item) =>
              item.property_id === requestedProperty,
          );

          if (existing) {
            selectConversation({
              partnerId: existing.partner_id,
              partnerName: existing.partner_name,
              propertyId: existing.property_id,
              propertyTitle: existing.property_title,
            });
          } else {
            const property = await api.get<{
              id: string;
              owner_id: string;
              owner_name: string;
              title: string;
            }>(
              `/properties/${requestedProperty}`,
              { signal: controller.signal },
            );

            if (controller.signal.aborted) return;

            selectConversation({
              partnerId: property.data.owner_id,
              partnerName: property.data.owner_name,
              propertyId: property.data.id,
              propertyTitle: property.data.title,
            });
          }
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;

        const status = (
          err as { response?: { status?: number } }
        )?.response?.status;

        if (status === 401) {
          setUser(null);
        } else {
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void initialize();

    return () => controller.abort();
  }, [
    requestedProperty,
    reload,
    selectConversation,
  ]);

  // Обновление списка диалогов
  useEffect(() => {
    if (
      !user ||
      !["owner", "seeker"].includes(user.role)
    ) {
      return;
    }

    const controller = new AbortController();
    let busy = false;

    async function refreshDialogs() {
      if (busy || document.hidden) return;

      busy = true;

      try {
        const response =
          await api.get<DialogsResponse>(
            "/messages/dialogs",
            { signal: controller.signal },
          );

        if (!controller.signal.aborted) {
          setDialogs(response.data.data);
        }
      } catch {
        // При временном сбое сохраняем старые диалоги
      } finally {
        busy = false;
      }
    }

    const timer = window.setInterval(
      refreshDialogs,
      3000,
    );

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [user]);

  // Загрузка истории и автоматическое обновление
  useEffect(() => {
    if (!active || !user) return;

    const controller = new AbortController();
    let busy = false;

    const current = active;

    async function loadHistory() {
      if (busy || document.hidden) return;

      busy = true;

      try {
        const response =
          await api.get<HistoryResponse>(
            "/messages/history",
            {
              params: {
                partnerId: current.partnerId,
                propertyId: current.propertyId,
                page: 1,
                limit: historyLimit,
              },
              signal: controller.signal,
            },
          );

        if (
          controller.signal.aborted ||
          conversationKey(activeRef.current) !==
            conversationKey(current)
        ) {
          return;
        }

        setMessages((previous) => {
          const incoming = response.data.data;

          // Сохраняем ранее загруженные сообщения
          const combined = new Map(
            previous.map((item) => [item.id, item]),
          );

          incoming.forEach((item) => {
            combined.set(item.id, item);
          });

          return Array.from(combined.values()).sort(
            (a, b) =>
              new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime() ||
              a.id.localeCompare(b.id),
          );
        });

        setHistoryTotal(
          response.data.pagination.total,
        );

        setChatError(false);

        const unread = response.data.data.some(
          (item) =>
            item.receiver_id === user?.id &&
            !item.is_read,
        );

        if (unread && !document.hidden) {
          await api.patch(
            "/messages/read",
            {
              partnerId: current.partnerId,
              propertyId: current.propertyId,
            },
            { signal: controller.signal },
          );

          if (!controller.signal.aborted) {
            setMessages((previous) =>
              previous.map((item) =>
                item.receiver_id === user?.id
                  ? { ...item, is_read: true }
                  : item,
              ),
            );

            setDialogs((previous) =>
              previous.map((item) =>
                item.partner_id === current.partnerId &&
                item.property_id === current.propertyId
                  ? { ...item, unread_count: 0 }
                  : item,
              ),
            );

            window.dispatchEvent(
              new Event("qonys-messages-change"),
            );
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setChatError(true);
        }
      } finally {
        busy = false;

        if (!controller.signal.aborted) {
          setHistoryLoading(false);
        }
      }
    }

    void loadHistory();

    const timer = window.setInterval(
      loadHistory,
      3000,
    );

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [active, user, historyLimit]);

  // Прокрутка к последнему сообщению
  const lastMessageId =
    messages[messages.length - 1]?.id;

  useEffect(() => {
    const element = scrollArea.current;

    if (!element) return;

    const distance =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    if (distance < 250 || messages.length <= 50) {
      messagesEnd.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [lastMessageId, active, historyLoading, messages.length]);

  // Отправка сообщения
  async function sendMessage(
    event: React.FormEvent,
  ) {
    event.preventDefault();

    const content = draft.trim();

    if (
      !content ||
      !active ||
      sendingRef.current ||
      content.length > 2000
    ) {
      return;
    }

    const current = active;

    sendingRef.current = true;
    setSending(true);
    setSendError(false);

    try {
      const response = await api.post<{
        data: Message;
      }>("/messages", {
        receiverId: current.partnerId,
        propertyId: current.propertyId,
        content,
      });

      if (
        conversationKey(activeRef.current) ===
        conversationKey(current)
      ) {
        setMessages((previous) => {
          if (
            previous.some(
              (item) =>
                item.id === response.data.data.id,
            )
          ) {
            return previous;
          }

          return [...previous, response.data.data];
        });

        setDraft("");
      }

      try {
        const updated =
          await api.get<DialogsResponse>(
            "/messages/dialogs",
          );

        setDialogs(updated.data.data);
      } catch {
        // Сообщение уже отправлено.
        // Список обновится при следующем запросе.
      }

      window.dispatchEvent(
        new Event("qonys-messages-change"),
      );
    } catch {
      setSendError(true);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  const formatTime = (value: string) =>
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Almaty",
      hourCycle: "h23",
    }).format(new Date(value));

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Almaty",
    }).format(new Date(value));

  const initials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();

  const filteredDialogs = dialogs.filter(
    (dialog) =>
      `${dialog.partner_name} ${dialog.property_title ?? ""}`
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );

  const unreadTotal = dialogs.reduce(
    (sum, item) => sum + item.unread_count,
    0,
  );

  if (loading) {
    return (
      <main className="owner-dashboard messages-page">
        <div className="messages-state">
          <LoaderCircle
            size={32}
            className="messages-spinner"
          />
          <p>{t("loading")}</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="owner-dashboard messages-page">
        <div className="messages-state">
          <MessageCircle size={40} />
          <h2>{t("loadError")}</h2>

          <button
            className="dashboard-primary"
            onClick={() => setReload((n) => n + 1)}
          >
            <RefreshCw size={18} />
            {t("retry")}
          </button>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="owner-dashboard messages-page">
        <div className="messages-state">
          <MessageCircle size={44} />
          <h2>{t("loginRequired")}</h2>
          <p>{t("loginDescription")}</p>

          <Link
            href="/login"
            className="dashboard-primary"
          >
            <LogIn size={18} />
            {t("login")}
          </Link>
        </div>
      </main>
    );
  }

  if (user.role === "moderator") {
    return (
      <main className="owner-dashboard messages-page">
        <div className="messages-state">
          <MessageCircle size={40} />
          <h2>{t("accessDenied")}</h2>

          <Link
            href="/profile"
            className="dashboard-primary"
          >
            {t("profile")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="owner-dashboard messages-page">
      <div className="messages-heading">
        <div>
          <span className="messages-eyebrow">
            QONYS / MESSAGES
          </span>

          <h1>{t("title")}</h1>
          <p>{t("subtitle")}</p>
        </div>

        {unreadTotal > 0 && (
          <span className="messages-total">
            {t("unread")}: {unreadTotal}
          </span>
        )}
      </div>

      <div
        className={`messages-layout ${
          mobileChat ? "mobile-chat-open" : ""
        }`}
      >
        {/* Список диалогов */}
        <aside className="messages-sidebar">
          <div className="messages-sidebar-heading">
            <h2>{t("dialogs")}</h2>
            <span>{dialogs.length}</span>
          </div>

          <div className="messages-search">
            <Search size={19} />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder={t("search")}
            />
          </div>

          <div className="messages-dialog-list">
            {filteredDialogs.length === 0 ? (
              <div className="messages-empty-list">
                <MessageCircle size={30} />
                <p>
                  {search
                    ? t("noResults")
                    : t("noDialogs")}
                </p>
              </div>
            ) : (
              filteredDialogs.map((dialog) => {
                const selected =
                  active?.partnerId ===
                    dialog.partner_id &&
                  active?.propertyId ===
                    dialog.property_id;

                return (
                  <button
                    key={`${dialog.partner_id}:${dialog.property_id}`}
                    className={`messages-dialog ${
                      selected ? "selected" : ""
                    }`}
                    disabled={!dialog.property_id}
                    onClick={() => {
                      selectConversation({
                        partnerId: dialog.partner_id,
                        partnerName: dialog.partner_name,
                        propertyId: dialog.property_id,
                        propertyTitle:
                          dialog.property_title ??
                          t("unavailableProperty"),
                      });
                    }}
                  >
                    <div className="messages-avatar">
                      {initials(dialog.partner_name)}
                    </div>

                    <div className="messages-dialog-info">
                      <div className="messages-dialog-top">
                        <strong>
                          {dialog.partner_name}
                        </strong>

                        <time>
                          {formatTime(
                            dialog.last_message_at,
                          )}
                        </time>
                      </div>

                      <span className="messages-property-name">
                        {dialog.property_title ??
                          t("unavailableProperty")}
                      </span>

                      <div className="messages-preview">
                        <span>
                          {dialog.last_sender_id ===
                          user.id
                            ? `${t("you")}: `
                            : ""}
                          {dialog.last_message}
                        </span>

                        {dialog.unread_count > 0 && (
                          <b>
                            {dialog.unread_count}
                          </b>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Окно переписки */}
        <section className="messages-chat">
          {!active ? (
            <div className="messages-placeholder">
              <div className="messages-placeholder-icon">
                <MessageCircle size={48} />
              </div>

              <h2>{t("selectDialog")}</h2>
              <p>{t("selectDescription")}</p>

              <Link
                href="/properties"
                className="dashboard-primary"
              >
                {t("browse")}
              </Link>
            </div>
          ) : (
            <>
              <header className="messages-chat-header">
                <button
                  type="button"
                  className="messages-back"
                  aria-label={t("back")}
                  onClick={() => {
                    activeRef.current = null;
                    setActive(null);
                    setMobileChat(false);
                    setMessages([]);
                  }}
                >
                  <ArrowLeft size={22} />
                </button>

                <div className="messages-avatar">
                  {initials(active.partnerName)}
                </div>

                <div className="messages-chat-person">
                  <strong>{active.partnerName}</strong>
                  <span>{active.propertyTitle}</span>
                </div>

                <Link
                  href={`/properties/${active.propertyId}`}
                  className="messages-property-link"
                  title={t("openProperty")}
                >
                  <ArrowUpRight size={22} />
                </Link>
              </header>

              <div
                ref={scrollArea}
                className="messages-history"
              >
                {historyLoading ? (
                  <div className="messages-inline-state">
                    <LoaderCircle
                      size={24}
                      className="messages-spinner"
                    />
                  </div>
                ) : (
                  <>
                    {historyTotal > messages.length &&
                      historyLimit < 100 && (
                        <button
                          className="messages-load-more"
                          onClick={() =>
                            setHistoryLimit(100)
                          }
                        >
                          {t("loadMore")}
                        </button>
                      )}

                    {historyTotal > 100 &&
                      historyLimit === 100 && (
                        <div className="messages-inline-state">
                          {t("historyLimit")}
                        </div>
                      )}

                    {chatError && (
                      <div className="messages-error">
                        {t("historyError")}
                      </div>
                    )}

                    {messages.length === 0 &&
                      !chatError && (
                        <div className="messages-start">
                          <MessageCircle size={34} />
                          <h3>{t("startChat")}</h3>
                          <p>{t("startDescription")}</p>
                        </div>
                      )}

                    {messages.map((message, index) => {
                      const own =
                        message.sender_id === user.id;

                      const date = formatDate(
                        message.created_at,
                      );

                      const previousDate =
                        index > 0
                          ? formatDate(
                              messages[index - 1]
                                .created_at,
                            )
                          : "";

                      return (
                        <div key={message.id}>
                          {date !== previousDate && (
                            <div className="messages-date">
                              {date}
                            </div>
                          )}

                          <div
                            className={`messages-bubble-row ${
                              own ? "own" : "received"
                            }`}
                          >
                            <div className="messages-bubble">
                              <p>{message.content}</p>

                              <div className="messages-meta">
                                <time>
                                  {formatTime(
                                    message.created_at,
                                  )}
                                </time>

                                {own &&
                                  (message.is_read ? (
                                    <CheckCheck
                                      size={15}
                                      aria-label={t("read")}
                                    />
                                  ) : (
                                    <Check
                                      size={15}
                                      aria-label={t("sent")}
                                    />
                                  ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}

                <div ref={messagesEnd} />
              </div>

              {sendError && (
                <div className="messages-error">
                  {t("sendError")}
                </div>
              )}

              <form
                className="messages-composer"
                onSubmit={sendMessage}
              >
                <div className="messages-input-wrap">
                  <textarea
                    value={draft}
                    maxLength={2000}
                    rows={1}
                    disabled={sending}
                    placeholder={t("placeholder")}
                    onChange={(event) =>
                      setDraft(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" &&
                        !event.shiftKey &&
                        !event.nativeEvent.isComposing
                      ) {
                        event.preventDefault();

                        if (
                          draft.trim() &&
                          !sending
                        ) {
                          event.currentTarget.form
                            ?.requestSubmit();
                        }
                      }
                    }}
                  />

                  <span className="messages-character-count">
                    {draft.length}/2000
                  </span>
                </div>

                <button
                  type="submit"
                  className="messages-send"
                  disabled={
                    sending || !draft.trim()
                  }
                  aria-label={t("send")}
                  title={t("send")}
                >
                  {sending ? (
                    <LoaderCircle
                      size={21}
                      className="messages-spinner"
                    />
                  ) : (
                    <Send size={21} />
                  )}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
