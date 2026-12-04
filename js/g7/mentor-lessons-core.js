import { runConsolePython } from './py-console-runner.js';

export const MENTOR_LESSONS_CORE = [
  {
    id: 'm1',
    num: 1,
    mode: 'console',
    shortTitle: 'Алгоритми і транслятори',
    title: 'Алгоритми, інтерфейс, компілятор та інтерпретатор',
    botIntro: 'Привіт. Почнемо з самого початку: що таке алгоритм і як комп’ютер читає код на Python.',
    cards: [
      {
        heading: 'Що таке алгоритм і програма',
        text: 'Алгоритм є порядком кроків для виконання задачі, як інструкція або рецепт. Коли цей порядок записаний мовою програмування для комп’ютера, це вже програма.'
      },
      {
        heading: 'Інтерфейс користувача',
        text: 'Це кнопки, меню, вікна або текстова консоль, через які людина керує програмою і бачить відповідь.'
      },
      {
        heading: 'Компілятор та інтерпретатор',
        text: 'Процесор розуміє тільки машинний код з нулів і одиниць. Компілятор перекладає всю програму наперед в окремий файл (.exe). Інтерпретатор (так працює Python) читає й виконує код рядок за рядком.'
      },
      {
        heading: 'Які бувають мови',
        text: 'Машинні коди та асемблер ближчі до заліза, а Python, C# чи JavaScript пишуть словами, зрозумілими людині.'
      }
    ],
    demoCode: `# Інтерпретатор Python виконує рядки по черзі:\nprint('Крок 1: Старт програми')\nprint('Крок 2: Обчислення 2 + 3 =', 2 + 3)\nprint('Крок 3: Готово')`,
    demoNote: 'Натисни «Запустити приклад» і подивись, у якому порядку з’являться рядки.',
    quiz: {
      q: 'Як працює інтерпретатор мови Python?',
      options: [
        'Перекладає та виконує програму послідовно, рядок за рядком',
        'Малює лише картинки без коду',
        'Зберігає файли в архів ZIP',
        'Вимикає комп’ютер після першої команди'
      ],
      answer: 0,
      explain: 'Python виконується інтерпретатором, який читає і запускає інструкції по черзі.'
    },
    task: {
      prompt: 'Напиши команду, яка виведе в консоль текст: Привіт, Python!',
      starterCode: `# Допиши команду print нижче\nprint('')`,
      hint: "Напиши всередині лапок: print('Привіт, Python!')",
      check: (code) => {
        const res = runConsolePython(code);
        if (!res.ok) return { ok: false, feedback: `Помилка в рядку ${res.error.line}: ${res.error.message}` };
        const joined = res.output.join('\n').toLowerCase();
        if (joined.includes('привіт, python')) {
          return { ok: true, feedback: 'Вийшло, текст з’явився в консолі.' };
        }
        return { ok: false, feedback: 'У консолі має бути текст «Привіт, Python!». Перевір лапки і літери.' };
      }
    }
  },
  {
    id: 'm2',
    num: 2,
    mode: 'console',
    shortTitle: 'Змінні та типи даних',
    title: 'Python, IDLE, команда присвоювання та типи змінних',
    botIntro: 'Розберемо, як зберігати числа та текст у змінних в середовищі IDLE.',
    cards: [
      {
        heading: 'IDLE та знак присвоювання =',
        text: 'У стандартному середовищі IDLE код пишуть у редакторі та запускають клавішею F5. Знак = кладе значення у змінну: score = 12.',
        snippet: `name = 'Олена'\nage = 13`
      },
      {
        heading: 'Три основні типи',
        text: 'int: цілі числа (12, -5). float: дробові числа з крапкою (3.14, 1.65). str: текст у лапках (\'Привіт\', \'12\'). Без лапок 12 є числом, а \'12\' є текстом. Тип перевіряють командою type(x).'
      }
    ],
    demoCode: `name = 'Максим'\nage = 13\nheight = 1.64\nprint('Учень:', name, type(name))\nprint('Вік:', age, type(age))\nprint('Зріст:', height, type(height))`,
    demoNote: 'Запусти приклад і порівняй типи для тексту, цілого та дробового числа.',
    quiz: {
      q: 'Який тип даних має значення змінної x = 3.5 у Python?',
      options: ['int (ціле число)', 'float (дробове число)', 'str (рядок тексту)', 'button'],
      answer: 1,
      explain: 'Числа з крапкою у Python належать до типу float.'
    },
    task: {
      prompt: 'Створи змінну score зі значенням 12 (число без лапок) і виведи її командою print(score).',
      starterCode: `# Створи змінну score = 12 і виведи її\nscore = 0\nprint(score)`,
      hint: 'Заміни 0 на 12 у рядку score = 12, а далі залиш print(score).',
      check: (code) => {
        const res = runConsolePython(code);
        if (!res.ok) return { ok: false, feedback: `Помилка в рядку ${res.error.line}: ${res.error.message}` };
        if (res.vars.score !== 12) {
          return { ok: false, feedback: 'Змінна score повинна мати числове значення 12 без лапок.' };
        }
        if (!res.output.some((l) => l.trim() === '12')) {
          return { ok: false, feedback: 'Виведи змінну в консоль командою print(score).' };
        }
        return { ok: true, feedback: 'Зараховано, змінна score має значення 12.' };
      }
    }
  },
  {
    id: 'm3',
    num: 3,
    mode: 'console',
    shortTitle: 'Введення і виведення',
    title: 'Команди введення input() та виведення print()',
    botIntro: 'Тепер спробуємо приймати дані від користувача через input() і виводити відповідь через print().',
    cards: [
      {
        heading: 'Команда input()',
        text: 'Зупиняє програму і чекає, поки користувач щось напише. Завжди повертає рядок тексту (str), навіть якщо ввели цифри.',
        snippet: `name = input('Як тебе звати? ')`
      },
      {
        heading: 'Перетворення в число: int(input())',
        text: 'Щоб додавати або множити введене число, його перетворюють через int() або float().',
        snippet: `n = int(input('Введи число: '))\nprint(n + 1)`
      },
      {
        heading: 'Команда print()',
        text: 'Друкує текст і значення змінних у консоль. Кілька значень пишуть через кому: print(\'Відповідь:\', res).'
      }
    ],
    demoCode: `name = input('Твоє ім’я: ')\nage = int(input('Скільки років: '))\nprint('Привіт,', name)\nprint('Через рік тобі буде:', age + 1)`,
    demoInputs: ['Артем', '13'],
    demoNote: 'Спробуй змінити ім’я та вік у полі вводу нижче і запусти код ще раз.',
    quiz: {
      q: 'Як правильно зчитати ціле число з клавіатури у змінну n?',
      options: ['n = input()', 'n = int(input())', 'n = print(int)', 'int = input(n)'],
      answer: 1,
      explain: 'Спочатку input() зчитує текст, а int() перетворює його на ціле число.'
    },
    task: {
      prompt: 'Зчитай ціле число у змінну n через int(input()) та виведи подвоєне число (n * 2).',
      starterCode: `n = int(input())\n# Виведи n * 2 нижче\nprint(n)`,
      defaultInputs: ['7'],
      hint: 'Заміни print(n) на print(n * 2). Для числа 7 вийде 14.',
      check: (code) => {
        const r1 = runConsolePython(code, ['7']);
        if (!r1.ok) return { ok: false, feedback: `Помилка в рядку ${r1.error.line}: ${r1.error.message}` };
        const r2 = runConsolePython(code, ['5']);
        if (!r2.ok) return { ok: false, feedback: `Помилка на тесті 5: ${r2.error.message}` };
        const out1 = r1.output[r1.output.length - 1]?.trim() || '';
        const out2 = r2.output[r2.output.length - 1]?.trim() || '';
        if (/(^|\D)14(\D|$)/.test(out1) && /(^|\D)10(\D|$)/.test(out2)) {
          return { ok: true, feedback: 'Правильно: для 7 вивело 14, для 5 вивело 10.' };
        }
        return { ok: false, feedback: `Для вводу 7 очікується 14, а для 5 очікується 10 (зараз: ${out1 || 'порожньо'}).` };
      }
    }
  },
  {
    id: 'm4',
    num: 4,
    mode: 'console',
    shortTitle: 'Розгалуження if / else',
    title: 'Команди розгалуження if / elif / else у Python',
    botIntro: 'Подивимось, як програма перевіряє умови за допомогою if, elif та else.',
    cards: [
      {
        heading: 'Повне розгалуження if та else',
        text: 'Коли умова правильна, виконуються рядки під if:. Коли ні, працюють рядки під else:. Після умови завжди ставлять двокрапку ":", а всередині роблять відступ 4 пробіли.',
        snippet: `if temp < 0:\n    print('Мороз')\nelse:\n    print('Тепло')`
      },
      {
        heading: 'Порівняння чисел',
        text: 'У Python перевірку рівності пишуть двома знаками ==, бо один знак = уже зайнятий присвоюванням. Також є != (не дорівнює), <, >, <=, >=.'
      },
      {
        heading: 'Гілка elif',
        text: 'Якщо варіантів більше двох, між if і else ставлять elif («інакше якщо»).'
      }
    ],
    demoCode: `score = int(input('Оцінка: '))\nif score >= 10:\n    print('Високий рівень')\nelif score >= 7:\n    print('Достатній рівень')\nelse:\n    print('Варто повторити тему')`,
    demoInputs: ['11'],
    demoNote: 'Запусти приклад із різними оцінками (11, 8, 5) у полі вводу.',
    quiz: {
      q: 'Який оператор у Python перевіряє, чи рівні два значення в умові if?',
      options: ['=', '==', ':=', '=>'],
      answer: 1,
      explain: 'Знак = записує значення у змінну, а == порівнює два значення.'
    },
    task: {
      prompt: "Зчитай температуру temp = int(input()). Якщо temp < 0, виведи 'Мороз', інакше виведи 'Тепло'.",
      starterCode: `temp = int(input())\nif temp < 0:\n    print('Мороз')\n# Допиши гілку else нижче\n`,
      defaultInputs: ['-5'],
      hint: "Додай рядки:\nelse:\n    print('Тепло')",
      check: (code) => {
        const cold = runConsolePython(code, ['-5']);
        if (!cold.ok) return { ok: false, feedback: `Помилка в рядку ${cold.error.line}: ${cold.error.message}` };
        const warm = runConsolePython(code, ['10']);
        if (!warm.ok) return { ok: false, feedback: `Помилка: ${warm.error.message}` };
        const coldText = cold.output.join('\n');
        const warmText = warm.output.join('\n');
        const coldOk = /мороз/i.test(coldText) && !/тепло/i.test(coldText);
        const warmOk = /тепло/i.test(warmText) && !/мороз/i.test(warmText);
        if (coldOk && warmOk) {
          return { ok: true, feedback: 'Обидві гілки працюють: при -5 виводить «Мороз», при 10 «Тепло».' };
        }
        return { ok: false, feedback: 'Перевір обидві гілки: для -5 має бути «Мороз», для 10 «Тепло».' };
      }
    }
  },
  {
    id: 'm5',
    num: 5,
    mode: 'console',
    shortTitle: 'Підпрограми (def)',
    title: 'Підпрограми (функції): def, параметри та return',
    botIntro: 'Якщо одну й ту саму дію треба запускати кілька разів, її виносять у підпрограму (функцію) через def.',
    cards: [
      {
        heading: 'Як оголосити функцію',
        text: 'Після def пишуть назву, параметри в дужках і двокрапку ":". Усі команди всередині функції зсувають на 4 пробіли праворуч. У віконних програмах на Tkinter кожна реакція на кнопку чи клік теж описується через def.',
        snippet: `def area(a, b):\n    return a * b`
      },
      {
        heading: 'Повернення результату через return',
        text: 'Команда return віддає результат туди, звідки викликали функцію. Потім його можна вивести через print() або записати у змінну.'
      }
    ],
    demoCode: `def area(a, b):\n    return a * b\n\nprint('Площа 5x4 =', area(5, 4))\nprint('Площа 10x3 =', area(10, 3))`,
    demoNote: 'Запусти приклад: функція area() рахує площу для двох різних прямокутників.',
    quiz: {
      q: 'Для чого всередині функції використовують ключове слово return?',
      options: [
        'Щоб видалити функцію з пам’яті',
        'Щоб повернути обчислений результат назад у програму',
        'Щоб змінити колір тексту',
        'Щоб зупинити комп’ютер'
      ],
      answer: 1,
      explain: 'Команда return передає результат роботи функції в місце її виклику.'
    },
    task: {
      prompt: 'Створи функцію def double(x): яка повертає x * 2, і виведи результат виклику print(double(7)).',
      starterCode: `def double(x):\n    return x\n\nprint(double(7))`,
      hint: 'Заміни return x на return x * 2, щоб double(7) повернуло 14.',
      check: (code) => {
        const res = runConsolePython(code);
        if (!res.ok) return { ok: false, feedback: `Помилка в рядку ${res.error.line}: ${res.error.message}` };
        if (!res.funcs.double) return { ok: false, feedback: 'Не знайдено функцію def double(x):' };
        const res2 = runConsolePython(`${code}\nprint(double(5))`);
        const out1 = res.output.some((l) => l.trim() === '14');
        const out2 = res2.ok && res2.output[res2.output.length - 1]?.trim() === '10';
        if (out1 && out2) {
          return { ok: true, feedback: 'Є, double(7) повернула 14, а double(5) повернула 10.' };
        }
        return { ok: false, feedback: 'Функція double(x) повинна повертати x * 2, тоді виведе 14.' };
      }
    }
  }
];
