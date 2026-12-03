function findLineNumber(source, regex) {
  const lines = String(source || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (regex.test(lines[i])) return i + 1;
  }
  return 1;
}

function getFormInsertLine(html) {
  const lines = String(html || '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/Поля форми сюди|<\/form>/i.test(lines[i])) return i + 1;
  }
  return Math.max(1, lines.length);
}

export function evaluateCode({ html, css, js }) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const fullSource = `${html}\n${css}\n${js}`;

  const hasJunk = /<marquee\b|ВІРУС\s*99%|безкоштовні\s+12\s+балів/i.test(fullSource);

  const form = doc.querySelector('form');
  const formMethod = (form?.getAttribute('method') || '').trim().toLowerCase();
  const hasPostForm = Boolean(form && form.id === 'regForm' && formMethod === 'post');

  // Name input must not match the buggy text-typed mail field
  const nameInput = doc.querySelector('input[type="text"][required]:not([name="mail"]):not(#mail)');
  const mailInput = doc.querySelector('#mail') || doc.querySelector('input[name="mail"]');
  const mailValid = Boolean(
    mailInput &&
    mailInput.id === 'mail' &&
    (mailInput.getAttribute('type') || '').toLowerCase() === 'email' &&
    mailInput.hasAttribute('required')
  );
  const mailInsideForm = Boolean(form && mailInput && form.contains(mailInput));
  const nameInsideForm = Boolean(form && nameInput && form.contains(nameInput));
  const hasMailAndName = Boolean(
    nameInput &&
    mailValid &&
    (!form || (mailInsideForm && nameInsideForm))
  );

  const phoneInput = doc.querySelector('input[type="tel"]');
  const phonePattern = phoneInput ? (phoneInput.getAttribute('pattern') || '') : '';
  const hasPhone = Boolean(
    phoneInput &&
    phoneInput.hasAttribute('required') &&
    phonePattern.includes('+380') &&
    (!form || form.contains(phoneInput))
  );

  const passInput = doc.querySelector('input[type="password"]');
  const minLen = passInput ? Number(passInput.getAttribute('minlength') || 0) : 0;
  const radios = Array.from(doc.querySelectorAll('input[type="radio"]'));
  const firstRadioName = radios[0]?.getAttribute('name') || '';
  const hasRadioGroup =
    radios.length >= 2 &&
    Boolean(firstRadioName) &&
    radios.every((r) => r.getAttribute('name') === firstRadioName);
  const agreeInput = doc.querySelector('input[type="checkbox"][required]');
  const submitBtn = doc.querySelector('button[type="submit"]');
  const controlsInsideForm = !form || (
    Boolean(passInput && form.contains(passInput)) &&
    radios.every((r) => form.contains(r)) &&
    Boolean(agreeInput && form.contains(agreeInput)) &&
    Boolean(submitBtn && form.contains(submitBtn))
  );
  const hasControls = Boolean(
    passInput && passInput.hasAttribute('required') && minLen >= 6 &&
    hasRadioGroup && agreeInput && submitBtn && controlsInsideForm
  );

  const hasValidCss = /:focus:valid/.test(css);
  const hasInvalidCss = /:focus:invalid/.test(css);
  const hasCssValidation = hasValidCss && hasInvalidCss;

  const hasRegFormJs = /getElementById\(\s*['"]regForm['"]\s*\)/.test(js);
  const hasPreventDefault = /preventDefault\(\)/.test(js);
  const hasLocalStorage = /localStorage\.setItem/.test(js);
  const hasJsCore = Boolean(hasRegFormJs && hasPreventDefault && hasLocalStorage);

  const hasNbuApi = Boolean(/fetch\(/.test(js) && /bank\.gov\.ua/.test(js));

  function buildFormHint() {
    if (!form) {
      return {
        lang: 'html',
        line: findLineNumber(html, /Вставляй фрагменти|<div class="form-card">/i),
        text: 'У вкладку HTML (після заголовка <h2>) встав картку «Контейнер форми» і змінюй method="get" на method="post".'
      };
    }
    const line = findLineNumber(html, /<form\b/i);
    if (form.id !== 'regForm') {
      return { lang: 'html', line, text: `У рядку ${line} (тег <form>) додай або виправ id="regForm".` };
    }
    return { lang: 'html', line, text: `У рядку ${line} (тег <form>) заміни method="${formMethod || 'get'}" на безпечний method="post".` };
  }

  function buildMailNameHint() {
    if (mailInput && form && !mailInsideForm) {
      const line = findLineNumber(html, /id=["']mail["']|name=["']mail["']/i);
      return {
        lang: 'html',
        line,
        text: `Поле Email у рядку ${line} опинилося ПІСЛЯ </form>! Виріж <label> та <input> і встав їх вище — всередину <form>...</form>.`
      };
    }
    if (!mailInput) {
      return {
        lang: 'html',
        line: getFormInsertLine(html),
        text: 'Встав картку «Поле Email» всередину <form>...</form> і виправ type="text" на type="email", додавши id="mail".'
      };
    }
    if (!mailValid) {
      const line = findLineNumber(html, /id=["']mail["']|name=["']mail["']/i);
      const missing = [];
      if (mailInput.id !== 'mail') missing.push('id="mail"');
      if ((mailInput.getAttribute('type') || '').toLowerCase() !== 'email') missing.push('type="email"');
      if (!mailInput.hasAttribute('required')) missing.push('required');
      return {
        lang: 'html',
        line,
        text: `У рядку ${line} (поле Email) не вистачає: ${missing.join(', ')}. Допиши прямо в тег <input>.`
      };
    }
    if (!nameInput) {
      return {
        lang: 'html',
        line: getFormInsertLine(html),
        text: 'Email вже супер! Тепер додай картку «Поле Ім’я» (input type="text" required) всередину <form>...</form>.'
      };
    }
    const nameLine = findLineNumber(html, /type=["']text["']/i);
    return {
      lang: 'html',
      line: nameLine,
      text: `Поле Ім’я (рядок ${nameLine}) опинилося поза <form>! Перенеси його всередину між <form> і </form>.`
    };
  }

  function buildPhoneHint() {
    if (!phoneInput) {
      return {
        lang: 'html',
        line: getFormInsertLine(html),
        text: 'Встав картку «Поле Телефон» всередину <form>...</form> і додай туди required та pattern="^\\+380[0-9]{9}$".'
      };
    }
    const line = findLineNumber(html, /type=["']tel["']/i);
    if (form && !form.contains(phoneInput)) {
      return { lang: 'html', line, text: `Поле телефону (рядок ${line}) має бути всередині <form>...</form>.` };
    }
    return {
      lang: 'html',
      line,
      text: `У рядку ${line} (телефон type="tel") додай required і pattern="^\\+380[0-9]{9}$".`
    };
  }

  function buildControlsHint() {
    if (!passInput || !passInput.hasAttribute('required') || minLen < 6) {
      const line = passInput ? findLineNumber(html, /type=["']password["']/i) : getFormInsertLine(html);
      return {
        lang: 'html',
        line,
        text: passInput
          ? `У рядку ${line} (пароль) перевір наявність minlength="6" та required.`
          : 'Додай картку «Поле Пароль» (type="password" minlength="6" required) всередину <form>...</form>.'
      };
    }
    if (!hasRadioGroup) {
      const line = radios.length ? findLineNumber(html, /type=["']radio["']/i) : getFormInsertLine(html);
      return {
        lang: 'html',
        line,
        text: radios.length
          ? `У рядку ${line} (radio-кнопки) зроби однаковий name="track" для обох варіантів (замість track1 і track2).`
          : 'Додай картку «Напрям навчання» (radio-кнопки) всередину <form>...</form>.'
      };
    }
    if (!agreeInput || !submitBtn) {
      return {
        lang: 'html',
        line: getFormInsertLine(html),
        text: 'Додай всередину <form> картку «Згода та кнопки» (checkbox required + button type="submit").'
      };
    }
    const outLine = findLineNumber(html, /radio-row|check-row|type=["']submit["']/i);
    return {
      lang: 'html',
      line: outLine,
      text: `Елементи форми (рядок ${outLine}) опинилися ПІСЛЯ </form>! Перенеси пароль, radio, галочку згоди й кнопку всередину <form>...</form>.`
    };
  }

  function buildJsHint() {
    if (!/addEventListener/.test(js)) {
      return {
        lang: 'js',
        line: 1,
        text: 'Перейди у вкладку JS і встав картку «Обробка форми», потім виправ у ній id і preventDefault().'
      };
    }
    if (!hasRegFormJs) {
      const line = findLineNumber(js, /getElementById/);
      return {
        lang: 'js',
        line,
        text: `У вкладці JS (рядок ${line}) заміни getElementById('Form') на точний id форми: getElementById('regForm').`
      };
    }
    if (!hasPreventDefault) {
      const line = findLineNumber(js, /addEventListener/);
      return {
        lang: 'js',
        line,
        text: `У вкладці JS (одразу після рядка ${line}) додай e.preventDefault(); щоб сторінка не перезавантажувалась.`
      };
    }
    return {
      lang: 'js',
      line: findLineNumber(js, /addEventListener/),
      text: 'У вкладці JS додай збереження пошти: localStorage.setItem(\'studentEmail\', mail);'
    };
  }

  const formHint = buildFormHint();
  const mailHint = buildMailNameHint();
  const phoneHint = buildPhoneHint();
  const ctrlHint = buildControlsHint();
  const jsHint = buildJsHint();

  const criteria = [
    {
      ok: hasPostForm,
      pts: 2,
      label: 'Безпечна передача даних форми',
      hint: formHint.text,
      target: { lang: formHint.lang, line: formHint.line }
    },
    {
      ok: hasMailAndName,
      pts: 2,
      label: 'Обов’язкове ім’я та коректна пошта',
      hint: mailHint.text,
      target: { lang: mailHint.lang, line: mailHint.line }
    },
    {
      ok: hasPhone,
      pts: 2,
      label: 'Телефон із перевіркою формату +380',
      hint: phoneHint.text,
      target: { lang: phoneHint.lang, line: phoneHint.line }
    },
    {
      ok: hasControls,
      pts: 2,
      label: 'Пароль, група radio, згода і submit',
      hint: ctrlHint.text,
      target: { lang: ctrlHint.lang, line: ctrlHint.line }
    },
    {
      ok: hasCssValidation,
      pts: 1,
      label: 'CSS-підсвітка полів у фокусі',
      hint: 'Перейди у вкладку CSS і встав у кінець файлу картку «Стилі полів» (:focus:valid і :focus:invalid).',
      target: { lang: 'css', line: Math.max(1, String(css || '').split('\n').length) }
    },
    {
      ok: hasJsCore,
      pts: 2,
      label: 'JS-обробка без перезавантаження + збереження',
      hint: jsHint.text,
      target: { lang: jsHint.lang, line: jsHint.line }
    },
    {
      ok: hasNbuApi,
      pts: 1,
      label: 'Бонус: курс валют із сервісу НБУ',
      hint: 'У вкладку JS встав картку «Курс валют НБУ» (fetch до bank.gov.ua).',
      target: { lang: 'js', line: Math.max(1, String(js || '').split('\n').length) }
    }
  ];

  let score = criteria.reduce((sum, item) => sum + (item.ok ? item.pts : 0), 0);
  if (hasJunk) {
    score = Math.max(0, score - 2);
  }

  return {
    score,
    maxScore: 12,
    hasJunk,
    junkTarget: hasJunk
      ? {
          lang: /<marquee|безкоштовні\s+12\s+балів/i.test(html) ? 'html' : /ВІРУС/i.test(js) ? 'js' : 'html',
          line: findLineNumber(html, /<marquee\b|ВІРУС\s*99%|безкоштовні\s+12\s+балів/i)
        }
      : null,
    criteria
  };
}
