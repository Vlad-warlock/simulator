export function evaluateCode({ html, css, js }) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const fullSource = `${html}\n${css}\n${js}`;

  const hasJunk = /<marquee\b|ВІРУС\s*99%|безкоштовні\s+12\s+балів/i.test(fullSource);

  const form = doc.querySelector('form');
  const hasPostForm = Boolean(
    form &&
    form.id === 'regForm' &&
    (form.getAttribute('method') || '').trim().toLowerCase() === 'post'
  );

  const nameInput = doc.querySelector('input[type="text"][required]');
  const mailInput = doc.querySelector('#mail');
  const hasMailAndName = Boolean(
    nameInput &&
    mailInput &&
    (mailInput.getAttribute('type') || '').toLowerCase() === 'email' &&
    mailInput.hasAttribute('required')
  );

  const phoneInput = doc.querySelector('input[type="tel"]');
  const phonePattern = phoneInput ? (phoneInput.getAttribute('pattern') || '') : '';
  const hasPhone = Boolean(
    phoneInput &&
    phoneInput.hasAttribute('required') &&
    phonePattern.includes('+380')
  );

  const passInput = doc.querySelector('input[type="password"]');
  const minLen = passInput ? Number(passInput.getAttribute('minlength') || 0) : 0;
  const radios = Array.from(doc.querySelectorAll('input[type="radio"]'));
  const firstRadioName = radios[0]?.getAttribute('name') || '';
  const hasRadioGroup =
    radios.length >= 2 &&
    Boolean(firstRadioName) &&
    radios.every((r) => r.getAttribute('name') === firstRadioName);
  const hasAgreeSubmit = Boolean(
    doc.querySelector('input[type="checkbox"][required]') &&
    doc.querySelector('button[type="submit"]')
  );
  const hasControls = Boolean(passInput && passInput.hasAttribute('required') && minLen >= 6 && hasRadioGroup && hasAgreeSubmit);

  const hasCssValidation = /:focus:invalid/.test(css) && /:focus:valid/.test(css);

  const hasJsCore = Boolean(
    /getElementById\(\s*['"]regForm['"]\s*\)/.test(js) &&
    /preventDefault\(\)/.test(js) &&
    /localStorage\.setItem/.test(js)
  );

  const hasNbuApi = Boolean(/fetch\(/.test(js) && /bank\.gov\.ua/.test(js));

  const criteria = [
    {
      ok: hasPostForm,
      pts: 2,
      label: 'Безпечна передача даних форми',
      hint: 'Перевір тег <form>: потрібен id="regForm" і безпечний method="post" (а не get).'
    },
    {
      ok: hasMailAndName,
      pts: 2,
      label: 'Обов’язкове ім’я та коректна пошта',
      hint: 'Для Email потрібен id="mail", type="email" та required, а для імені: type="text" і required.'
    },
    {
      ok: hasPhone,
      pts: 2,
      label: 'Телефон із перевіркою формату +380',
      hint: 'Додай полю телефону (type="tel") атрибут required і pattern="^\\+380[0-9]{9}$".'
    },
    {
      ok: hasControls,
      pts: 2,
      label: 'Пароль, група radio, згода і submit',
      hint: 'Зроби однаковий name="track" для обох radio, пароль із minlength="6" required, checkbox required і кнопку submit.'
    },
    {
      ok: hasCssValidation,
      pts: 1,
      label: 'CSS-підсвітка полів у фокусі',
      hint: 'У вкладці CSS мають бути селектори input:focus:valid та input:focus:invalid.'
    },
    {
      ok: hasJsCore,
      pts: 2,
      label: 'JS-обробка без перезавантаження + збереження',
      hint: 'У вкладці JS виправ getElementById(\'regForm\'), додай e.preventDefault() і localStorage.setItem(...).'
    },
    {
      ok: hasNbuApi,
      pts: 1,
      label: 'Бонус: курс валют із сервісу НБУ',
      hint: 'Додай у вкладку JS картку з fetch() до API НБУ (bank.gov.ua).'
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
    criteria
  };
}
