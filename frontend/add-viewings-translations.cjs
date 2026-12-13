
const fs = require("fs");
const path = require("path");

const translations = {
  ru: {
    title: "Запись на просмотр",
    book: "Записаться на просмотр",
    date: "Дата просмотра",
    time: "Время",
    timezone: "Время Казахстана (UTC+5)",
    comment: "Комментарий (необязательно)",
    commentPlaceholder: "Напишите пожелания собственнику...",
    submit: "Отправить заявку",
    sending: "Отправляем...",
    close: "Закрыть",
    required: "Выберите дату и время.",
    futureDate: "Выберите дату и время в будущем.",
    conflict: "У вас уже есть активная заявка или это время занято.",
    onlySeeker: "Записаться на просмотр может только покупатель или арендатор.",
    loginRequired: "Войдите в аккаунт повторно.",
    unavailable: "Объявление больше недоступно.",
    error: "Не удалось отправить заявку.",
    successTitle: "Заявка отправлена!",
    successDescription: "Собственник рассмотрит вашу заявку. Следите за статусом в разделе заявок.",
    myViewings: "Мои заявки",
    note: "Запись будет действительна после подтверждения собственником."
  },

  kk: {
    title: "Көруге жазылу",
    book: "Көруге жазылу",
    date: "Көру күні",
    time: "Уақыты",
    timezone: "Қазақстан уақыты (UTC+5)",
    comment: "Пікір (міндетті емес)",
    commentPlaceholder: "Меншік иесіне тілектеріңізді жазыңыз...",
    submit: "Өтінім жіберу",
    sending: "Жіберілуде...",
    close: "Жабу",
    required: "Күн мен уақытты таңдаңыз.",
    futureDate: "Алдағы күн мен уақытты таңдаңыз.",
    conflict: "Сізде белсенді өтінім бар немесе бұл уақыт бос емес.",
    onlySeeker: "Көруге тек сатып алушы немесе жалға алушы жазыла алады.",
    loginRequired: "Аккаунтыңызға қайта кіріңіз.",
    unavailable: "Хабарландыру енді қолжетімді емес.",
    error: "Өтінімді жіберу мүмкін болмады.",
    successTitle: "Өтінім жіберілді!",
    successDescription: "Меншік иесі өтініміңізді қарайды. Өтінімдер бөлімінен мәртебесін бақылаңыз.",
    myViewings: "Менің өтінімдерім",
    note: "Жазылу меншік иесі растағаннан кейін күшіне енеді."
  },

  en: {
    title: "Book a viewing",
    book: "Book a viewing",
    date: "Viewing date",
    time: "Time",
    timezone: "Kazakhstan time (UTC+5)",
    comment: "Comment (optional)",
    commentPlaceholder: "Leave a message for the owner...",
    submit: "Send request",
    sending: "Sending...",
    close: "Close",
    required: "Select a date and time.",
    futureDate: "Select a future date and time.",
    conflict: "You already have an active request or this time is booked.",
    onlySeeker: "Only buyers or tenants can book viewings.",
    loginRequired: "Please sign in again.",
    unavailable: "This listing is no longer available.",
    error: "Unable to send your request.",
    successTitle: "Request sent!",
    successDescription: "The owner will review your request. Track its status in your viewings.",
    myViewings: "My viewings",
    note: "Your viewing is subject to confirmation by the owner."
  }
};

for (const locale of ["ru", "kk", "en"]) {
  const file = path.join(
    __dirname,
    "messages",
    `${locale}.json`
  );

  const original = fs.readFileSync(file, "utf8");
  const messages = JSON.parse(
    original.replace(/^\uFEFF/, "")
  );

  const backup = file + ".viewings.bak";

  if (!fs.existsSync(backup)) {
    fs.copyFileSync(file, backup);
  }

  messages.Viewings = {
    ...messages.Viewings,
    ...translations[locale]
  };

  fs.writeFileSync(
    file,
    JSON.stringify(messages, null, 2) + "\n",
    "utf8"
  );

  console.log(`[OK] ${locale}.json`);
}

console.log("Viewings translations added!");
