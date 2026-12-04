import { runConsolePython } from './py-console-runner.js';

export const MENTOR_LESSONS_CORE = [
  {
    id: 'm1',
    num: 1,
    mode: 'console',
    shortTitle: 'Алгоритми і транслятори',
    title: 'Алгоритми, інтерфейс, компілятор та інтерпретатор',
    botIntro: 'Привіт! Я Байт. Почнемо з бази: що таке алгоритм і як комп’ютер розуміє наш Python-код!',
    cards: [
      {
        heading: 'Алгоритм і програма',
        text: 'Алгоритм — це чітка послідовність кроків для розв’язання задачі (як рецепт борщу). Програма — це алгоритм, записаний мовою програмування для комп’ютера.'
      },
      {
        heading: 'Інтерфейс користувача',
        text: 'Це все, з чим взаємодіє людина: кнопки, вікна, меню або текстова консоль, куди ми вводимо дані й бачимо результат.'
      },
      {
        heading: 'Транслятори: компілятор vs інтерпретатор',
        text: 'Процесор розуміє лише 0 і 1. Компілятор перекладає всю програму одразу в окремий файл (.exe), а інтерпретатор (як у Python) перекладає й виконує код рядок за рядком!'
      }
    ],
    demoCode: `# Інтерпретатор Python виконує команди по черзі:\nprint('Крок 1: Старт програми')\nprint('Крок 2: Обчислення 2 + 3 =', 2 + 3)\nprint('Крок 3: Готово!')`,
    demoNote: 'Натисни «▶ Запустити приклад» і подивись, як інтерпретатор виконає 3 рядки зверху вниз.',
    quiz: {
      q: 'Як працює інтерпретатор мови Python?',
      options: [
        'Перекладає та виконує програму послідовно, рядок за рядком',
        'Малює лише картинки без коду',
        'Зберігає файли в архів ZIP',
        'Вимикає комп’ютер після першої команди'
      ],
      answer: 0,
      explain: 'Python — інтерпретована мова: інтерпретатор читає й одразу виконує кожен рядок.'
    },
    task: {
      prompt: 'Напиши команду, яка виведе в консоль текст: Привіт, Python!',
      starterCode: `# Допиши команду print нижче\nprint('')`,
      hint: "Напиши всередині лапок точний текст: print('Привіт, Python!')",
      check: (code) => {
        const res = runConsolePython(code);
        if (!res.ok) return { ok: false, feedback: `Помилка (рядок ${res.error.line}): ${res.error.message}` };
        const joined = res.output.join('\n').toLowerCase();
        if (joined.includes('привіт, python')) {
          return { ok: true, feedback: 'Чудово! Ти написав свою першу команду виведення в Python!' };
        }
        return { ok: false, feedback: "У консолі має з'явитися текст «Привіт, Python!». Перевір лапки й правопис." };
      }
    }
  },
  {
    id: 'm2',
    num: 2,
    mode: 'console',
    shortTitle: 'Змінні та типи даних',
    title: 'Python, IDLE, команда присвоювання та типи змінних',
    botIntro: 'Змінна — це як підписана коробка в пам’яті комп’ютера. Подивимось, що можна туди покласти!',
    cards: [
      {
        heading: 'Середовище IDLE та присвоювання =',
        text: 'У Python IDLE ми пишемо код і запускаємо його клавішею F5. Знак = означає «покласти значення у змінну», наприклад score = 12.',
        snippet: `name = 'Олена'\nage = 13`
      },
      {
        heading: 'Три головні типи змінних',
        text: 'int — цілі числа (12, -5), float — дробові з крапкою (3.14, 1.65), str — текст у лапках (\'Привіт\', \'12\').'
      },
      {
        heading: 'Обережно з лапками!',
        text: '12 — це число (можна додавати), а \'12\' — це рядок тексту! Перевірити тип можна функцією type(x).'
      }
    ],
    demoCode: `name = 'Максим'\nage = 13\nheight = 1.64\nprint('Учень:', name, type(name))\nprint('Вік:', age, type(age))\nprint('Зріст:', height, type(height))`,
    demoNote: 'Запусти приклад, щоб побачити, які типи Python визначає для тексту, цілого та дробового числа.',
    quiz: {
      q: 'Який тип даних має значення змінної x = 3.5 у Python?',
      options: ['int (ціле число)', 'float (дробове число)', 'str (рядок тексту)', 'button'],
      answer: 1,
      explain: 'Числа з десятковою крапкою в Python мають тип `float`.'
    },
    task: {
      prompt: 'Створи змінну score зі значенням 12 (число, без лапок!) і виведи її командою print(score).',
      starterCode: `# Створи змінну score = 12 і виведи її\nscore = 0\nprint(score)`,
      hint: 'Заміни 0 на 12: score = 12, а наступним рядком залиш print(score).',
      check: (code) => {
        const res = runConsolePython(code);
        if (!res.ok) return { ok: false, feedback: `Помилка (рядок ${res.error.line}): ${res.error.message}` };
        if (res.vars.score !== 12) {
          return { ok: false, feedback: 'Змінна score має дорівнювати числу 12 (без лапок!).' };
        }
        if (!res.output.some((l) => l.trim() === '12')) {
          return { ok: false, feedback: 'Виведи змінну в консоль: print(score).' };
        }
        return { ok: true, feedback: 'Точно! Змінна score має тип int і значення 12.' };
      }
    }
  },
  {
    id: 'm3',
    num: 3,
    mode: 'console',
    shortTitle: 'Введення і виведення',
    title: 'Команди введення input() та виведення print()',
    botIntro: 'Щоб програма вела діалог з користувачем, потрібні input() для запитання і print() для відповіді!',
    cards: [
      {
        heading: 'Команда input()',
        text: 'Зчитує те, що користувач ввів із клавіатури. Важливо: input() ЗАВЖДИ повертає текст (str)!',
        snippet: `name = input('Як тебе звати? ')`
      },
      {
        heading: 'Як ввести число: int(input())',
        text: 'Якщо потрібно рахувати з введеним числом, обгортаємо input() у int() або float(): age = int(input()).',
        snippet: `n = int(input('Введи число: '))\nprint(n + 1)`
      },
      {
        heading: 'Команда print()',
        text: 'Виводить текст і змінні на екран. Кілька значень можна перелічувати через кому: print(\'Відповідь:\', res).'
      }
    ],
    demoCode: `name = input('Твоє ім’я: ')\nage = int(input('Скільки років: '))\nprint('Привіт,', name)\nprint('Через рік тобі буде:', age + 1)`,
    demoInputs: ['Артем', '13'],
    demoNote: 'Спробуй змінити вхідні дані нижче (напр. своє ім’я та вік) і запустити діалог!',
    quiz: {
      q: 'Як правильно зчитати ціле число з клавіатури у змінну n?',
      options: ['n = input()', 'n = int(input())', 'n = print(int)', 'int = input(n)'],
      answer: 1,
      explain: 'Функція `int(input())` зчитує рядок і одразу перетворює його на ціле число.'
    },
    task: {
      prompt: 'Зчитай ціле число у змінну n через int(input()) та виведи подвоєне число (n * 2).',
      starterCode: `n = int(input())\n# Виведи n * 2 нижче\nprint(n)`,
      defaultInputs: ['7'],
      hint: 'Заміни print(n) на print(n * 2). Для числа 7 у консолі має вийти 14.',
      check: (code) => {
        const r1 = runConsolePython(code, ['7']);
        if (!r1.ok) return { ok: false, feedback: `Помилка (рядок ${r1.error.line}): ${r1.error.message}` };
        const r2 = runConsolePython(code, ['5']);
        if (!r2.ok) return { ok: false, feedback: `Помилка на тесті 5: ${r2.error.message}` };
        const out1 = r1.output[r1.output.length - 1]?.trim();
        const out2 = r2.output[r2.output.length - 1]?.trim();
        if (out1 === '14' && out2 === '10') {
          return { ok: true, feedback: 'Ідеально! Для 7 вийшло 14, для 5 вийшло 10.' };
        }
        return { ok: false, feedback: `Очікувалось 14 для вводу 7 і 10 для вводу 5 (зараз вийшло: ${out1 || 'порожньо'}).` };
      }
    }
  },
  {
    id: 'm4',
    num: 4,
    mode: 'console',
    shortTitle: 'Розгалуження if / else',
    title: 'Команди розгалуження if / elif / else у Python',
    botIntro: 'Програми стають розумними, коли вміють приймати рішення! Розберемо умови if, elif та else.',
    cards: [
      {
        heading: 'Повне розгалуження if ... else',
        text: 'Якщо умова істинна — виконується блок після if:, інакше — блок після else:. Не забувай двокрапку ":" і відступ 4 пробіли!',
        snippet: `if temp < 0:\n    print('Мороз')\nelse:\n    print('Тепло')`
      },
      {
        heading: 'Оператори порівняння',
        text: '== (дорівнює), != (не дорівнює), < (менше), > (більше), <=, >=. Увага: для перевірки рівності завжди два знаки ==!'
      },
      {
        heading: 'Кілька варіантів через elif',
        text: 'Якщо варіантів більше двох, між if та else додають elif (інакше якщо).'
      }
    ],
    demoCode: `score = int(input('Оцінка: '))\nif score >= 10:\n    print('Високий рівень!')\nelif score >= 7:\n    print('Достатній рівень')\nelse:\n    print('Повтори тему з Байтом')`,
    demoInputs: ['11'],
    demoNote: 'Спробуй запустити приклад із різними оцінками (11, 8, 5) у полі вводу!',
    quiz: {
      q: 'Який оператор у Python перевіряє, чи рівні два значення в умові if?',
      options: ['=', '==', ':=', '=>'],
      answer: 1,
      explain: 'Один знак `=` присвоює значення змінній, а два знаки `==` порівнюють два значення.'
    },
    task: {
      prompt: "Зчитай температуру temp = int(input()). Якщо temp < 0 — виведи 'Мороз', інакше — виведи 'Тепло'.",
      starterCode: `temp = int(input())\nif temp < 0:\n    print('Мороз')\n# Допиши гілку else нижче\n`,
      defaultInputs: ['-5'],
      hint: "Додай рядки:\nelse:\n    print('Тепло')",
      check: (code) => {
        const cold = runConsolePython(code, ['-5']);
        if (!cold.ok) return { ok: false, feedback: `Помилка (рядок ${cold.error.line}): ${cold.error.message}` };
        const warm = runConsolePython(code, ['10']);
        if (!warm.ok) return { ok: false, feedback: `Помилка: ${warm.error.message}` };
        const coldOk = cold.output.some((l) => /мороз/i.test(l));
        const warmOk = warm.output.some((l) => /тепло/i.test(l));
        if (coldOk && warmOk) {
          return { ok: true, feedback: 'Супер! При -5 виводить «Мороз», при +10 — «Тепло»!' };
        }
        return { ok: false, feedback: 'Перевір обидві гілки: для -5 має вивести «Мороз», а для 10 — «Тепло».' };
      }
    }
  },
  {
    id: 'm5',
    num: 5,
    mode: 'console',
    shortTitle: 'Підпрограми (def)',
    title: 'Підпрограми (функції): def, параметри та return',
    botIntro: 'Щоб не копіювати той самий код 10 разів, програмісти створюють власні команди — функції (підпрограми)!',
    cards: [
      {
        heading: 'Створення функції через def',
        text: 'Слово def створює функцію. У дужках пишуть параметри, в кінці рядка — двокрапка ":", а всередині — команди з відступом.',
        snippet: `def area(a, b):\n    return a * b`
      },
      {
        heading: 'Ключове слово return',
        text: 'Команда return повертає результат обчислення туди, звідки викликали функцію, щоб його можна було вивести чи зберегти.'
      },
      {
        heading: 'Чому це важливо для Tkinter?',
        text: 'У віконних програмах кожна реакція на кнопку чи клік — це теж функція def! Тож ти вже за крок до ПР №4.'
      }
    ],
    demoCode: `def area(a, b):\n    return a * b\n\nprint('Площа 5x4 =', area(5, 4))\nprint('Площа 10x3 =', area(10, 3))`,
    demoNote: 'Запусти приклад: функція area() викликається двічі з різними параметрами!',
    quiz: {
      q: 'Для чого всередині функції використовують ключове слово return?',
      options: [
        'Щоб видалити функцію з пам’яті',
        'Щоб повернути обчислений результат назад у програму',
        'Щоб змінити колір тексту',
        'Щоб зупинити комп’ютер'
      ],
      answer: 1,
      explain: 'Команда `return` завершує функцію й передає обчислене значення у місце виклику.'
    },
    task: {
      prompt: 'Створи функцію def double(x): яка повертає x * 2, і виведи результат виклику print(double(7)).',
      starterCode: `def double(x):\n    return x\n\nprint(double(7))`,
      hint: 'Зміни тіло функції на return x * 2, щоб double(7) повернуло 14.',
      check: (code) => {
        const res = runConsolePython(code);
        if (!res.ok) return { ok: false, feedback: `Помилка (рядок ${res.error.line}): ${res.error.message}` };
        if (!res.funcs.double) return { ok: false, feedback: 'Не знайдено функцію def double(x):' };
        if (res.output.some((l) => l.trim() === '14')) {
          return { ok: true, feedback: 'Клас! Функція double(7) повернула 14 — підпрограми підкорено!' };
        }
        return { ok: false, feedback: 'Функція double(x) має повертати x * 2, щоб print(double(7)) вивело 14.' };
      }
    }
  }
];
