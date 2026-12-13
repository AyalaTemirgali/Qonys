
const fs = require("fs");
const path = require("path");

const translations = {
  ru: {
    title: "Избранное",
    subtitle: "Сохраняйте места, которые могут стать вашим новым домом.",
    add: "В избранное",
    remove: "Удалить из избранного",
    empty: "Пока ничего не сохранено",
    emptyDescription: "Нажмите на сердечко, чтобы сохранить понравившуюся недвижимость.",
    browse: "Перейти в каталог",
    count: "Сохранённые объекты: {count}",
    loginTitle: "Войдите в аккаунт",
    loginDescription: "Авторизуйтесь, чтобы сохранять понравившиеся объявления.",
    login: "Войти",
    loadError: "Не удалось загрузить избранное.",
    actionError: "Не удалось сохранить изменение.",
    refresh: "Обновить"
  },

  kk: {
    title: "Таңдаулылар",
    subtitle: "Жаңа үйіңізге айналуы мүмкін нысандарды сақтаңыз.",
    add: "Таңдаулыларға қосу",
    remove: "Таңдаулылардан жою",
    empty: "Әзірге сақталған нысандар жоқ",
    emptyDescription: "Ұнаған жылжымайтын мүлікті сақтау үшін жүрек белгісін басыңыз.",
    browse: "Каталогке өту",
    count: "Сақталған нысандар: {count}",
    loginTitle: "Аккаунтыңызға кіріңіз",
    loginDescription: "Ұнаған хабарландыруларды сақтау үшін жүйеге кіріңіз.",
    login: "Кіру",
    loadError: "Таңдаулыларды жүктеу мүмкін болмады.",
    actionError: "Өзгерісті сақтау мүмкін болмады.",
    refresh: "Жаңарту"
  },

  en: {
    title: "Favorites",
    subtitle: "Save the places that could become your new home.",
    add: "Add to favorites",
    remove: "Remove from favorites",
    empty: "Nothing saved yet",
    emptyDescription: "Tap the heart to save your favorite properties.",
    browse: "Explore properties",
    count: "Saved properties: {count}",
    loginTitle: "Sign in to your account",
    loginDescription: "Sign in to save your favorite property listings.",
    login: "Sign in",
    loadError: "Unable to load favorites.",
    actionError: "Unable to save changes.",
    refresh: "Refresh"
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

  const backup = file + ".bak";

  if (!fs.existsSync(backup)) {
    fs.copyFileSync(file, backup);
  }

  messages.Favorites = {
    ...messages.Favorites,
    ...translations[locale]
  };

  fs.writeFileSync(
    file,
    JSON.stringify(messages, null, 2) + "\n",
    "utf8"
  );

  console.log(
    `[OK] ${locale}.json — Favorites added`
  );
}

console.log("\nAll translations updated!");
