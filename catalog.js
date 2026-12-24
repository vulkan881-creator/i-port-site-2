/* ============================================================
   Справочник моделей iPhone — общий, не привязан к продавцу.
   Здесь только справочные характеристики, без цен и без
   утверждений о наличии. Наличие и стоимость подтверждает
   продавец; бюджет из подбора передаётся как пожелание.
   ============================================================ */

window.IPORT_CATALOG = {
  note: "Характеристики справочные. Наличие, память и цена подтверждаются продавцом.",

  priorities: [
    { id: "camera",  label: "Камера",              hint: "Фото и видео" },
    { id: "daily",   label: "Повседневные задачи", hint: "Связь, приложения, работа" },
    { id: "games",   label: "Игры",                hint: "Производительность и экран" },
    { id: "compact", label: "Компактность",        hint: "Удобно одной рукой" },
    { id: "big",     label: "Большой экран",       hint: "Кино, чтение, карты" },
    { id: "battery", label: "Автономность",        hint: "Дольше без зарядки" }
  ],

  // tags: camera / daily / games / compact / big / battery
  // size: compact (до 6.0"), standard (6.1–6.4"), large (6.5" и больше)
  models: [
    {
      id: "iphone-13-mini",
      name: "iPhone 13 mini",
      year: 2021,
      screen: "5,4″",
      chip: "A15 Bionic",
      camera: "Два модуля, 12 Мп",
      tags: ["compact", "daily", "camera"],
      size: "compact",
      note: "Самый компактный вариант в подборке — экран меньше, зато помещается в любую руку."
    },
    {
      id: "iphone-13",
      name: "iPhone 13",
      year: 2021,
      screen: "6,1″",
      chip: "A15 Bionic",
      camera: "Два модуля, 12 Мп",
      tags: ["daily", "camera", "battery"],
      size: "standard",
      note: "Сбалансированная базовая модель: привычный размер и хорошая автономность."
    },
    {
      id: "iphone-14",
      name: "iPhone 14",
      year: 2022,
      screen: "6,1″",
      chip: "A15 Bionic",
      camera: "Два модуля, 12 Мп",
      tags: ["daily", "camera"],
      size: "standard",
      note: "Спокойный вариант на каждый день без лишних компромиссов."
    },
    {
      id: "iphone-14-plus",
      name: "iPhone 14 Plus",
      year: 2022,
      screen: "6,7″",
      chip: "A15 Bionic",
      camera: "Два модуля, 12 Мп",
      tags: ["big", "battery", "daily"],
      size: "large",
      note: "Большой экран и заметно более ёмкий аккумулятор в этом корпусе."
    },
    {
      id: "iphone-15",
      name: "iPhone 15",
      year: 2023,
      screen: "6,1″",
      chip: "A16 Bionic",
      camera: "48 Мп основной",
      tags: ["daily", "camera"],
      size: "standard",
      note: "Переход на USB‑C и основной модуль 48 Мп."
    },
    {
      id: "iphone-15-pro",
      name: "iPhone 15 Pro",
      year: 2023,
      screen: "6,1″",
      chip: "A17 Pro",
      camera: "Три модуля, 48 Мп основной",
      tags: ["camera", "games", "compact"],
      size: "standard",
      note: "Титановый корпус, кнопка действия и Pro‑камера в компактном размере."
    },
    {
      id: "iphone-15-pro-max",
      name: "iPhone 15 Pro Max",
      year: 2023,
      screen: "6,7″",
      chip: "A17 Pro",
      camera: "Три модуля, телеобъектив 5×",
      tags: ["camera", "big", "battery", "games"],
      size: "large",
      note: "Максимальный набор для съёмки и большой экран."
    },
    {
      id: "iphone-16",
      name: "iPhone 16",
      year: 2024,
      screen: "6,1″",
      chip: "A18",
      camera: "48 Мп основной",
      tags: ["daily", "camera", "games"],
      size: "standard",
      note: "Актуальная базовая модель с новым чипом и кнопкой управления камерой."
    },
    {
      id: "iphone-16-plus",
      name: "iPhone 16 Plus",
      year: 2024,
      screen: "6,7″",
      chip: "A18",
      camera: "48 Мп основной",
      tags: ["big", "battery", "daily"],
      size: "large",
      note: "Тот же набор, что у iPhone 16, но с большим экраном и запасом автономности."
    },
    {
      id: "iphone-16-pro",
      name: "iPhone 16 Pro",
      year: 2024,
      screen: "6,3″",
      chip: "A18 Pro",
      camera: "Три модуля, 48 Мп + телеобъектив 5×",
      tags: ["camera", "games", "battery"],
      size: "standard",
      note: "Pro‑возможности в корпусе, который чуть больше базового."
    },
    {
      id: "iphone-16-pro-max",
      name: "iPhone 16 Pro Max",
      year: 2024,
      screen: "6,9″",
      chip: "A18 Pro",
      camera: "Три модуля, 48 Мп + телеобъектив 5×",
      tags: ["camera", "big", "battery", "games"],
      size: "large",
      note: "Самый большой экран и полный набор Pro‑камеры."
    },
    {
      id: "iphone-17",
      name: "iPhone 17",
      year: 2025,
      screen: "6,3″",
      chip: "A19",
      camera: "Два модуля, 48 Мп",
      tags: ["daily", "camera", "games"],
      size: "standard",
      note: "Новейшая базовая модель: экран с высокой частотой обновления и новый чип."
    },
    {
      id: "iphone-air",
      name: "iPhone Air",
      year: 2025,
      screen: "6,5″",
      chip: "A19 Pro",
      camera: "Один модуль, 48 Мп",
      tags: ["big", "camera", "daily"],
      size: "large",
      note: "Тонкий корпус и большой экран — выбор ради формы, а не рекордов автономности."
    },
    {
      id: "iphone-17-pro",
      name: "iPhone 17 Pro",
      year: 2025,
      screen: "6,3″",
      chip: "A19 Pro",
      camera: "Три модуля, 48 Мп у каждого",
      tags: ["camera", "games", "battery"],
      size: "standard",
      note: "Топовая камера и производительность в размере 6,3″."
    },
    {
      id: "iphone-17-pro-max",
      name: "iPhone 17 Pro Max",
      year: 2025,
      screen: "6,9″",
      chip: "A19 Pro",
      camera: "Три модуля, 48 Мп у каждого",
      tags: ["camera", "big", "battery", "games"],
      size: "large",
      note: "Максимум экрана, автономности и камеры в линейке."
    }
  ]
};
