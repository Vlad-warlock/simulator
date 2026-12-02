import { escapeHtml } from './utils.js';
import { getUnlockedAchievements } from './achievements.js';

function buildStandaloneHtml({ html, css, js }, title) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
${css}
  </style>
</head>
<body>
${html}
  <script>
${js}
  </script>
</body>
</html>
`;
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  return ok;
}

export function createCertificateModal({
  modalEl,
  nameInput,
  classInput,
  scoreEl,
  spinsEl,
  criteriaCountEl,
  breakdownEl,
  downloadBtn,
  copyBtn,
  getReportData
}) {
  function open() {
    const data = getReportData();
    const evalRes = data.evalResult;
    const passed = evalRes.criteria.filter((c) => c.ok).length;

    scoreEl.textContent = `${evalRes.score} / ${evalRes.maxScore}`;
    spinsEl.textContent = String(data.spins);
    criteriaCountEl.textContent = `${passed} / ${evalRes.criteria.length}`;

    const rows = evalRes.criteria.map((c) => (
      `<div class="chk-line">${c.ok ? '✅' : '⬜'} ${escapeHtml(c.label)} (${c.ok ? c.pts : 0}/${c.pts} б.)</div>`
    ));
    if (evalRes.hasJunk) {
      rows.push('<div class="chk-line" style="color:#fda4af;">⚠️ Штраф -2 б.: у коді залишилося сміття</div>');
    }
    breakdownEl.innerHTML = rows.join('');

    modalEl.classList.add('open');
  }

  function close() {
    modalEl.classList.remove('open');
  }

  downloadBtn.addEventListener('click', () => {
    const data = getReportData();
    const htmlDoc = buildStandaloneHtml(data.code, data.levelTitle);
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kod_avtomat_form.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  copyBtn.addEventListener('click', async () => {
    const data = getReportData();
    const student = nameInput.value.trim() || 'Учень (не вказано)';
    const cls = classInput.value.trim() || '10 клас';
    const r = data.evalResult;
    const achs = getUnlockedAchievements();
    const lines = [
      `Код-Автомат: Збери Форму (Звіт учня)`,
      `Учень: ${student} (${cls})`,
      `Завдання: ${data.levelTitle}`,
      `Оцінка: ${r.score} / ${r.maxScore} балів`,
      `Круток автомата: ${data.spins} · Підказок куплено: ${data.hintsUsed || 0}`,
      achs.length ? `Ачівки: ${achs.map((a) => `${a.icon} ${a.title}`).join(', ')}` : '',
      `Критерії:`,
      ...r.criteria.map((c) => `  ${c.ok ? '[+]' : '[ ]'} ${c.label}`),
      r.hasJunk ? `  [!] Штраф -2 б. за сміття в коді` : ''
    ].filter(Boolean);

    const ok = await copyText(lines.join('\n'));
    const orig = copyBtn.textContent;
    copyBtn.textContent = ok ? '✓ Скопійовано для Google Classroom!' : 'Не вдалося скопіювати';
    setTimeout(() => {
      copyBtn.textContent = orig;
    }, 2000);
  });

  return { open, close };
}
