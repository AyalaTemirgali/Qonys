const fs = require("fs");

const translations = {
  ru: {
    myViewings: "Мои заявки",
    incoming: "Входящие заявки",
    ownerSubtitle: "Управляйте заявками на просмотр недвижимости.",
    seekerSubtitle: "Следите за статусом ваших заявок.",
    total: "Всего заявок",
    all: "Все",
    pending: "Ожидает",
    confirmed: "Подтверждена",
    rejected: "Отклонена",
    cancelled: "Отменена",
    completed: "Завершена",
    seeker: "Покупатель / арендатор",
    owner: "Собственник",
    address: "Адрес",
    approve: "Подтвердить",
    reject: "Отклонить",
    cancel: "Отменить запись",
    complete: "Завершить просмотр",
    openProperty: "Объявление",
    confirmAction: "Изменить статус заявки?",
    updateError: "Не удалось изменить статус заявки.",
    loadError: "Не удалось загрузить заявки.",
    refresh: "Обновить",
    login: "Войти",
    loginRequired: "Войдите в аккаунт",
    accessDenied: "Раздел недоступен для вашей роли.",
    profile: "Личный кабинет",
    empty: "Заявок пока нет",
    emptyDescription: "Здесь будут отображаться ваши заявки.",
    browse: "Перейти в каталог"
  },

  kk: {
    myViewings: "Менің өтінімдерім",
    incoming: "Келіп түскен өтінімдер",
    ownerSubtitle: "Жылжымайтын мүлікті көру өтінімдерін басқарыңыз.",
    seekerSubtitle: "Өтінімдеріңіздің мәртебесін бақылаңыз.",
    total: "Барлық өтінімдер",
    all: "Барлығы",
    pending: "Күтуде",
    confirmed: "Расталды",
    rejected: "Қабылданбады",
    cancelled: "Бас тартылды",
    completed: "Аяқталды",
    seeker: "Сатып алушы / жалға алушы",
    owner: "Меншік иесі",
    address: "Мекенжай",
    approve: "Растау",
    reject: "Қабылдамау",
    cancel: "Жазылудан бас тарту",
    complete: "Көруді аяқтау",
    openProperty: "Хабарландыру",
    confirmAction: "Өтінім мәртебесін өзгертесіз бе?",
    updateError: "Өтінім мәртебесін өзгерту мүмкін болмады.",
    loadError: "Өтінімдерді жүктеу мүмкін болмады.",
    refresh: "Жаңарту",
    login: "Кіру",
    loginRequired: "Аккаунтыңызға кіріңіз",
    accessDenied: "Бұл бөлім сіздің рөліңізге қолжетімсіз.",
    profile: "Жеке кабинет",
    empty: "Әзірге өтінімдер жоқ",
    emptyDescription: "Мұнда сіздің өтінімдеріңіз көрсетіледі.",
    browse: "Каталогке өту"
  },

  en: {
    myViewings: "My viewings",
    incoming: "Incoming viewings",
    ownerSubtitle: "Manage viewing requests for your properties.",
    seekerSubtitle: "Track the status of your viewing requests.",
    total: "Total requests",
    all: "All",
    pending: "Pending",
    confirmed: "Confirmed",
    rejected: "Rejected",
    cancelled: "Cancelled",
    completed: "Completed",
    seeker: "Buyer / Tenant",
    owner: "Property owner",
    address: "Address",
    approve: "Confirm",
    reject: "Reject",
    cancel: "Cancel viewing",
    complete: "Complete viewing",
    openProperty: "View property",
    confirmAction: "Change the request status?",
    updateError: "Unable to update the request.",
    loadError: "Unable to load viewing requests.",
    refresh: "Refresh",
    login: "Sign in",
    loginRequired: "Sign in to your account",
    accessDenied: "This section is unavailable for your role.",
    profile: "Profile",
    empty: "No viewing requests yet",
    emptyDescription: "Your viewing requests will appear here.",
    browse: "Explore properties"
  }
};

for (const locale of ["ru", "kk", "en"]) {
  const file = `messages/${locale}.json`;

  const messages = JSON.parse(
    fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "")
  );

  const backup = file + ".viewings-page.bak";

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

console.log("Viewings page translations added!");
