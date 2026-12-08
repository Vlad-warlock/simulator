export const SHIFTS = [
  { id: 0, label: 'Урок 22', name: 'Збірка піци' },
  { id: 1, label: 'Урок 23', name: 'Перевірка чеків' },
  { id: 2, label: 'Урок 24', name: 'Доставка (API)' },
  { id: 3, label: 'Урок 25', name: 'Ремонт каси' }
];

export const SIZES = [
  { id: 'small', label: 'Мала (25 см)', radius: 74 },
  { id: 'medium', label: 'Середня (30 см)', radius: 92 },
  { id: 'large', label: 'Велика (35 см)', radius: 108 }
];

export const TOPPINGS = [
  { id: 'sauce', label: 'Томатний соус' },
  { id: 'cheese', label: 'Сир моцарела' },
  { id: 'pepperoni', label: 'Пепероні' },
  { id: 'mushrooms', label: 'Гриби' },
  { id: 'olives', label: 'Оливки' }
];

export const PIZZA_ORDERS = [
  {
    id: 'cat-order',
    clientName: 'Кіт Марсель',
    sprite: './assets/bot-cat.png',
    speech: 'Мені велику піцу: томатний соус, сир і пепероні.',
    needSize: 'large',
    needToppings: ['sauce', 'cheese', 'pepperoni'],
    theoryTitle: 'Урок 22. Елементи форми',
    theoryText: 'Розмір піци обирають перемикачем radio (можна вибрати лише один варіант). Начинки обирають прапорцями checkbox (можна кілька одразу). Кнопка submit відправляє готове замовлення в піч.',
    codeHint: '<input type="radio"> · <input type="checkbox"> · <button type="submit">'
  },
  {
    id: 'goose-order',
    clientName: 'Гусак Степан',
    sprite: './assets/bot-goose.png',
    speech: 'Хочу середню піцу: сир, гриби та оливки. Без соусу.',
    needSize: 'medium',
    needToppings: ['cheese', 'mushrooms', 'olives'],
    theoryTitle: 'Урок 22. Практика з формою',
    theoryText: 'Зверни увагу: цього разу соус не потрібен. Якщо натиснув зайву начинку, просто клікни по ній ще раз, щоб зняти галочку.',
    codeHint: 'checkbox вмикається і вимикається повторним кліком'
  }
];

export const VALIDATION_TICKETS = [
  {
    id: 't1',
    client: 'Олена',
    phone: '+380 67 123 45 67',
    email: 'olena@ukr.net',
    pizza: 'Велика з сиром',
    valid: true,
    reason: 'Усі поля заповнені правильно. Чек збережено в пам’яті каси (localStorage).'
  },
  {
    id: 't2',
    client: 'Максим',
    phone: '+380 50 987 65 43',
    email: 'maksym.gmail.com',
    pizza: 'Середня з пепероні',
    valid: false,
    reason: 'У пошті немає знака @. Валідація має зупинити таке замовлення.'
  },
  {
    id: 't3',
    client: '(порожньо)',
    phone: 'привіт_як_справи',
    email: 'test@gmail.com',
    pizza: 'Мала з грибами',
    valid: false,
    reason: 'Порожнє ім’я та текст замість номера телефону. Обов’язкові поля (required) не пройшли перевірку.'
  },
  {
    id: 't4',
    client: 'Данило',
    phone: '+380 93 444 22 11',
    email: 'danylo10@gmail.com',
    pizza: 'Велика з оливками',
    valid: true,
    reason: 'Дані коректні. Замовлення додано в журнал каси (localStorage).'
  }
];

export const API_STEPS = [
  {
    id: 'route',
    question: 'Кур’єр не знає дороги до клієнта. Який сервіс викличемо через API?',
    theoryTitle: 'Урок 24. Що таке API',
    theoryText: 'API передає запит від нашого сайту до іншого сервісу і повертає готову відповідь. Піцерії не треба малювати власну карту світу, вона бере маршрут через API карт.',
    codeHint: 'fetch("/api/maps/route") -> { distance: "2.4 км", time: "12 хв" }',
    options: [
      { label: 'API Карти маршруту', sub: 'Прокладе шлях до будинку клієнта', correct: true },
      { label: 'Редактор шрифтів CSS', sub: 'Змінює вигляд тексту на сторінці', correct: false },
      { label: 'Калькулятор знижок', sub: 'Рахує ціну, але не знає доріг', correct: false }
    ],
    jsonReply: '{ "service": "maps", "distance": "2.4 км", "eta": "12 хв" }',
    successMsg: 'Маршрут прокладено. Кур’єр бачить дорогу на карті.'
  },
  {
    id: 'weather',
    question: 'Треба знати, чи брати термосумку від дощу. Що запитаємо через fetch()?',
    theoryTitle: 'Урок 24. Запит fetch() та JSON',
    theoryText: 'Команда fetch() забирає свіжі дані з сервера без перезавантаження сторінки. Відповідь зазвичай приходить у форматі JSON — це простий список пар «ключ: значення».',
    codeHint: 'fetch("/api/weather") -> { temp: "+14°C", rain: true }',
    options: [
      { label: 'Змінити фон сайту', sub: 'Оформлення не знає погоди на вулиці', correct: false },
      { label: 'API Погоди', sub: 'Поверне температуру та чи є дощ', correct: true },
      { label: 'Видалити localStorage', sub: 'Очистить журнал збережених чеків', correct: false }
    ],
    jsonReply: '{ "service": "weather", "temp": "+14°C", "rain": true }',
    successMsg: 'Погода отримана: на вулиці дощ, кур’єр взяв вологостійку сумку.'
  },
  {
    id: 'payment',
    question: 'Залишилось перевірити, чи пройшла онлайн-оплата, і відправити скутер:',
    theoryTitle: 'Урок 24. Підтвердження оплати',
    theoryText: 'Платіжний сервіс через API повідомляє піцерії статус оплати. Коли приходить status: "paid", кур’єр може вирушати.',
    codeHint: 'fetch("/api/pay/status") -> { status: "paid" }',
    options: [
      { label: 'Додати заголовок <h2>', sub: 'Звичайний текст не перевіряє гроші', correct: false },
      { label: 'Перезавантажити комп’ютер', sub: 'Це перерве роботу сайту', correct: false },
      { label: 'API Оплати', sub: 'Перевірить статус чеку і запустить доставку', correct: true }
    ],
    jsonReply: '{ "service": "pay", "status": "paid", "courier": "виїхав" }',
    successMsg: 'Оплата пройшла. Кур’єр виїхав і вже доставив піцу клієнту.'
  }
];

export const QA_TERMINAL_BUGS = [
  {
    id: 'email',
    key: '1',
    label: 'Поле пошти клієнта',
    brokenVal: 'client.gmail.com',
    fixedVal: 'client@gmail.com',
    brokenTag: 'Пропускає без @',
    fixedTag: 'type="email" працює',
    feedback: 'Виправлено: тепер поле перевіряє наявність знака @.'
  },
  {
    id: 'password',
    key: '2',
    label: 'Пароль касира',
    brokenVal: 'pizza2026',
    fixedVal: '•••••••••',
    brokenTag: 'Пароль видно відкрито',
    fixedTag: 'type="password" приховує',
    feedback: 'Виправлено: пароль сховано за крапочками.'
  },
  {
    id: 'submit',
    key: '3',
    label: 'Кнопка «Оплатити»',
    brokenVal: 'Оплатити (не реагує)',
    fixedVal: 'Оплатити (працює)',
    brokenTag: 'Кнопка заблокована',
    fixedTag: 'type="submit" активний',
    feedback: 'Виправлено: кнопка знову приймає замовлення.'
  }
];

export const FINAL_VIP_ORDER = {
  clientName: 'Привид Каспер',
  sprite: './assets/bot-ghost.png',
  speech: 'Останнє замовлення на сьогодні: мала піца, соус, сир і гриби. І не забудь галочку перевірки.',
  needSize: 'small',
  needToppings: ['sauce', 'cheese', 'mushrooms']
};
