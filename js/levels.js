export const LEVELS = [
  {
    id: 'level-1',
    title: 'Рівень 1: Форма реєстрації + НБУ',
    subtitle: '10 клас · ТЗ від замовника',
    sampleTitle: 'Реєстрація учасника курсу',
    starterCode: {
      html: `<!-- Збери форму реєстрації за зразком!
     1. Крути автомат і перетягуй потрібні картки
     2. Уважно перевіряй код, тут трапляються баги й зайві блоки -->
<div class="form-card">
  <h2>Реєстрація на курс</h2>

  <!-- Вставляй фрагменти форми сюди -->

  <p id="statusMsg"></p>
</div>`,
      css: `body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #f1f5f9;
  color: #0f172a;
  margin: 0;
  padding: 14px;
}
.form-card {
  max-width: 340px;
  margin: 0 auto;
  background: #ffffff;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 14px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
}
h2 {
  margin: 0 0 10px;
  font-size: 1.1rem;
  text-align: center;
}
label {
  display: block;
  font-size: 0.82rem;
  font-weight: 600;
  margin: 8px 0 3px;
}
input:not([type="radio"]):not([type="checkbox"]) {
  width: 100%;
  padding: 7px 9px;
  border: 2px solid #cbd5e1;
  border-radius: 6px;
  box-sizing: border-box;
  outline: none;
}
.radio-row {
  display: flex;
  gap: 12px;
  margin: 8px 0;
}
.radio-row label, .check-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 400;
}
button {
  width: 100%;
  margin-top: 8px;
  padding: 8px;
  border: none;
  border-radius: 6px;
  font-weight: 700;
  cursor: pointer;
}
button[type="submit"] {
  background: #2563eb;
  color: #ffffff;
}
#nbuBtn {
  background: #0f172a;
  color: #38bdf8;
}
#statusMsg {
  font-size: 0.82rem;
  color: #0f766e;
  margin: 8px 0 0;
  min-height: 1.2em;
}`,
      js: `// Сюди вставляй JS-обробку форми`
    },
    batches: [
      [
        {
          id: 'b1-form',
          lang: 'html',
          tag: 'Контейнер форми',
          isBuggy: true,
          helpsCriteria: [0],
          code: `<form id="regForm" method="get">\n  <!-- Поля форми сюди -->\n</form>`,
          joke: 'Каркас форми на місці! Але чи точно безпечно відправляти паролі саме таким способом? 🤔'
        },
        {
          id: 'b1-mail',
          lang: 'html',
          tag: 'Поле Email',
          isBuggy: true,
          helpsCriteria: [1],
          code: `<label for="mail">Email</label>\n<input type="text" name="mail" placeholder="olena@school.ua" required>`,
          joke: 'Поле пошти додано! Перевір, чи спрацює валідація браузера, якщо ввести туди «борщ»...'
        },
        {
          id: 'b1-junk1',
          lang: 'html',
          tag: 'Рекламний банер',
          isJunk: true,
          code: `<marquee>🔥 Скачай 12 балів без реєстрації! 🔥</marquee>`,
          joke: 'Оце так ретро з 1999 року... Замовник точно просив такий банер? 🔥'
        }
      ],
      [
        {
          id: 'b2-name',
          lang: 'html',
          tag: 'Поле Ім’я',
          helpsCriteria: [1],
          code: `<label for="uname">Ім’я та прізвище</label>\n<input type="text" id="uname" name="name" minlength="2" placeholder="Олена Коваль" required>`,
          joke: 'Ім’я вже в коді, поїхали далі!'
        },
        {
          id: 'b2-phone',
          lang: 'html',
          tag: 'Поле Телефон',
          isBuggy: true,
          helpsCriteria: [2],
          code: `<label for="phone">Телефон</label>\n<input type="tel" id="phone" name="phone" placeholder="+380971234567">`,
          joke: 'Телефон на місці, але зараз туди можна написати хоч «алло». Подумай, чого бракує!'
        },
        {
          id: 'b2-pass',
          lang: 'html',
          tag: 'Поле Пароль',
          helpsCriteria: [3],
          code: `<label for="pass">Пароль</label>\n<input type="password" id="pass" name="pass" minlength="6" required>`,
          joke: 'Секретний пароль під крапочками, класика!'
        }
      ],
      [
        {
          id: 'b3-radio',
          lang: 'html',
          tag: 'Напрям навчання',
          isBuggy: true,
          helpsCriteria: [3],
          code: `<div class="radio-row">\n  <label><input type="radio" name="track1" value="frontend" checked> Frontend</label>\n  <label><input type="radio" name="track2" value="python"> Python</label>\n</div>`,
          joke: 'Спробуй поклікати обидва перемикачі в прев’ю. Нічого дивного не помічаєш? 🤨'
        },
        {
          id: 'b3-submit',
          lang: 'html',
          tag: 'Згода та кнопки',
          helpsCriteria: [3],
          code: `<label class="check-row"><input type="checkbox" id="agree" required> Погоджуюсь на обробку даних</label>\n<button type="submit">Зареєструватися</button>\n<button type="button" id="nbuBtn">Курс USD (НБУ)</button>`,
          joke: 'Кнопки й галочка на місці, форма вже схожа на справжній сайт!'
        },
        {
          id: 'b3-junk2',
          lang: 'html',
          tag: 'Швидка оцінка',
          isJunk: true,
          code: `<button type="button" onclick="alert('ВІРУС 99%')">Отримати безкоштовні 12 балів</button>`,
          joke: 'Хмм, безкоштовний сир буває тільки в мишоловці... Я тебе попередив 😏'
        }
      ],
      [
        {
          id: 'b4-js',
          lang: 'js',
          tag: 'Обробка форми',
          isBuggy: true,
          helpsCriteria: [5],
          code: `document.getElementById('Form').addEventListener('submit', (e) => {\n  const mail = document.getElementById('mail').value;\n  localStorage.setItem('studentEmail', mail);\n  document.getElementById('statusMsg').textContent = 'Збережено: ' + mail;\n});`,
          joke: 'JS вставлено! Тепер перевір кнопку «Зареєструватися», чи нічого не зламалося?'
        },
        {
          id: 'b4-css',
          lang: 'css',
          tag: 'Стилі полів',
          helpsCriteria: [4],
          code: `input:focus:invalid { border-color: #ef4444; }\ninput:focus:valid { border-color: #16a34a; }`,
          joke: 'Краса! Спробуй клікнути в поля форми праворуч і подивитися на рамки.'
        },
        {
          id: 'b4-nbu',
          lang: 'js',
          tag: 'Курс валют НБУ',
          helpsCriteria: [6],
          code: `document.getElementById('nbuBtn')?.addEventListener('click', () => {\n  fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=USD&json')\n    .then((r) => r.json())\n    .then((d) => {\n      document.getElementById('statusMsg').textContent = 'Курс USD: ' + d[0].rate + ' грн';\n    })\n    .catch(() => {\n      document.getElementById('statusMsg').textContent = 'Офлайн: API НБУ недоступне';\n    });\n});`,
          joke: 'Ооо, курс долара прямо з НБУ! Топовий бонус.'
        }
      ]
    ]
  }
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}

export function buildCleanSampleSrcdoc() {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 16px; }
    .card { max-width: 340px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08); }
    h2 { margin: 0 0 12px; font-size: 1.15rem; text-align: center; }
    label { display: block; font-size: 0.84rem; font-weight: 600; margin: 9px 0 4px; color: #334155; }
    input[type="text"], input[type="email"], input[type="tel"], input[type="password"] {
      width: 100%; padding: 8px 10px; border: 2px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; font-size: 0.9rem; outline: none;
    }
    input:focus:valid { border-color: #16a34a; }
    input:focus:invalid { border-color: #ef4444; }
    .radios { display: flex; gap: 14px; margin: 10px 0; font-size: 0.86rem; }
    .radios label, .agree { display: flex; align-items: center; gap: 6px; font-weight: 400; margin: 6px 0; }
    .btn { width: 100%; margin-top: 9px; padding: 9px; border: none; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 0.9rem; }
    .btn-primary { background: #2563eb; color: #fff; }
    .btn-nbu { background: #0f172a; color: #38bdf8; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Реєстрація на курс</h2>
    <form method="dialog">
      <label>Ім’я та прізвище<input type="text" placeholder="Олена Коваль" required></label>
      <label>Email<input type="email" placeholder="olena@school.ua" required></label>
      <label>Телефон<input type="tel" placeholder="+380971234567" pattern="^\\+380[0-9]{9}$" required></label>
      <label>Пароль<input type="password" placeholder="••••••" minlength="6" required></label>
      <div class="radios">
        <label><input type="radio" name="demoTrack" checked> Frontend</label>
        <label><input type="radio" name="demoTrack"> Python</label>
      </div>
      <label class="agree"><input type="checkbox" required> Погоджуюсь на обробку даних</label>
      <button class="btn btn-primary" type="submit">Зареєструватися</button>
      <button class="btn btn-nbu" type="button">Курс USD (НБУ)</button>
    </form>
  </div>
</body>
</html>`;
}
