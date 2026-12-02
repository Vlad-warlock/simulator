// Реакції та фрази Байта
export const BOT_MEMES = {
  welcome: [
    {
      emotion: 'happy',
      sticker: { icon: '🚀', title: 'ПОГНАЛИ!', accent: 'cyan' },
      text: 'Йоу! Я Байт. Тягни важіль автомата (маєш 3 монети), а я буду літати поруч і стежити за кодом.'
    }
  ],
  noCoins: [
    {
      emotion: 'cringe',
      sticker: { icon: '💸', title: '0 МОНЕТ', accent: 'red' },
      text: 'У гаманці 0, а на крутку треба 3 монети. Залітай у «Фарм монет» (Бий крота або Код-Дощ)!'
    },
    {
      emotion: 'sus',
      sticker: { icon: '🗿', title: 'БАНКРОТ', accent: 'amber' },
      text: 'На балансі пусто. Монети самі себе не нафармлять, гайда в аркаду або вікторину!'
    }
  ],
  spin: [
    {
      emotion: 'cool',
      sticker: { icon: '🎰', title: 'ВИПАЛО!', accent: 'cyan' },
      text: 'Нові 3 картки на місці! Потрібне кидай у редактор, а сміття одразу пали кнопкою ✕.'
    }
  ],
  discardJunk: [
    {
      emotion: 'cool',
      sticker: { icon: '🧹', title: 'У СМІТНИК', accent: 'green' },
      text: 'Туди його! Добре, що не запхнув цю фігню в робочий код.'
    }
  ],
  insertJunk: [
    {
      emotion: 'cringe',
      sticker: { icon: '🔥', title: 'ГОРИТЬ', accent: 'red' },
      text: 'Ти серйозно вставив сміття?! Прибирай швидше, бо мінус 2 бали вже летять!'
    }
  ],
  moleBomb: [
    {
      emotion: 'shock',
      sticker: { icon: '💥', title: 'БАБАХ 404 (-3 🧩)', accent: 'red' },
      text: 'Ех, зловив 404! Збило комбо і мінус 3 частинки.'
    }
  ],
  moleCap: [
    {
      emotion: 'cool',
      sticker: { icon: '🤑', title: 'ЗАФАРМИВ 🪙', accent: 'amber' },
      text: 'Монети є! Тепер гайда крутити автомат.'
    }
  ],
  scorePerfect: [
    {
      emotion: 'cool',
      sticker: { icon: '🕶️', title: 'МАКСИМУМ · 12/12', accent: 'green' },
      text: '12 із 12! Форма працює, сміття нема, ти просто машина!'
    }
  ],
  junkPenalty: [
    {
      emotion: 'cringe',
      sticker: { icon: '🚨', title: 'ШТРАФ (-2)', accent: 'red' },
      text: 'Тривога! У коді лишилося сміття, тому зняло 2 бали. Прибери зайве й перевір знову.'
    }
  ],
  bigDelete: [
    {
      emotion: 'shock',
      sticker: { icon: '😱', title: 'CTRL+Z?!', accent: 'amber' },
      text: 'Ого, ти щойно зніс пів файлу! Сподіваюся, так і задумано...'
    },
    {
      emotion: 'cringe',
      sticker: { icon: '🔥', title: 'ОБЕРЕЖНО', accent: 'red' },
      text: 'Я все бачив! Якщо що, Ctrl+Z завжди рятує.'
    }
  ],
  idle: [
    {
      emotion: 'sus',
      sticker: { icon: '👀', title: 'Я СТЕЖУ', accent: 'cyan' },
      text: 'Задумався чи вже шукаєш баг очима? Якщо що, глянь у «Зразок замовника».'
    },
    {
      emotion: 'idle',
      sticker: { icon: '☕', title: 'ЖИТТЄВО', accent: 'amber' },
      text: 'Коли код не працює і ти не знаєш чому. А потім працює, і ти теж не знаєш чому.'
    },
    {
      emotion: 'cool',
      sticker: { icon: '💡', title: 'ФІШКА', accent: 'cyan' },
      text: 'До речі, картки з автомата можна просто перетягувати мишкою прямо в редактор.'
    },
    {
      emotion: 'sus',
      sticker: { icon: '🗿', title: 'ПРАЦЮЄ? НЕ ЧІПАЙ!', accent: 'amber' },
      text: 'Прилетів глянути, як там твій код. Поки тримаєшся норм!'
    }
  ],
  dragged: [
    {
      emotion: 'shock',
      sticker: { icon: '🌀', title: 'ВІДПУСТИ!', accent: 'amber' },
      text: 'Ей, не труси так! Зараз мікросхеми й пікселі повилітають!'
    },
    {
      emotion: 'cringe',
      sticker: { icon: '😵', title: 'ТУРБУЛЕНТНІСТЬ', accent: 'red' },
      text: 'Я тобі не м’ячик! Постав назад, бо зроблю синій екран!'
    }
  ],
  poked: [
    {
      emotion: 'happy',
      sticker: { icon: '⚡', title: 'ЛОСКОТНО!', accent: 'cyan' },
      text: 'Хе-хе, лоскотно! Краще тицяй у код або тягни важіль автомата.'
    },
    {
      emotion: 'cool',
      sticker: { icon: '😎', title: 'НА ЗВ’ЯЗКУ', accent: 'green' },
      text: 'Байт на місці! Готовий перевіряти твою форму на всі 12 балів.'
    }
  ],
  charging: [
    {
      emotion: 'happy',
      sticker: { icon: '🔋', title: 'НА БАЗІ 100%', accent: 'green' },
      text: 'Залетів підзарядити батарею. Клікни на базу або на мене, щоб знову полетів.'
    }
  ]
};

export function pickMeme(category) {
  const list = BOT_MEMES[category];
  if (!list || !list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}

export const REACTIONS = {
  welcome: BOT_MEMES.welcome[0].text,
  noCoins: BOT_MEMES.noCoins[0].text,
  spin: BOT_MEMES.spin[0].text,
  discardJunk: BOT_MEMES.discardJunk[0].text,
  moleBomb: BOT_MEMES.moleBomb[0].text,
  moleCap: BOT_MEMES.moleCap[0].text,
  moleDone: (earned) => `Раунд завершено! Ти заробив +${earned} 🪙. Час крутити автомат!`,
  junkPenalty: BOT_MEMES.junkPenalty[0].text,
  scorePerfect: BOT_MEMES.scorePerfect[0].text,
  scoreGood: (score) => `Вже ${score} із 12, дуже близько! Добий решту пунктів до 12.`,
  scoreLow: (score) => `Поки ${score} із 12. Звір форму зі «Зразком замовника» і виправляй баги.`
};
