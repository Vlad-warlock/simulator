import { escapeHtml } from './utils.js';
import { getUnlockedAchievements } from './achievements.js';
import { evaluateCode } from './evaluator.js';

function computeReportSignature({ student, cls, levelTitle, score, spins, evalResult, code }) {
  const criteriaMask = (evalResult?.criteria || []).map((c) => (c.ok ? '1' : '0')).join('');
  const junkFlag = evalResult?.hasJunk ? 'J' : 'C';
  const payload = [
    student,
    cls,
    levelTitle,
    score,
    spins,
    criteriaMask,
    junkFlag,
    code?.html || '',
    code?.css || '',
    code?.js || ''
  ].join('|');

  let h1 = 0x811c9dc5;
  let h2 = 0x517cc1b7;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (h2 + ch + (h1 & 0xff)) >>> 0;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const p1 = h1.toString(36).toUpperCase().padStart(5, '0').slice(0, 5);
  const p2 = h2.toString(36).toUpperCase().padStart(5, '0').slice(0, 5);
  return `KA-${p1}-${p2}`;
}

function buildStandaloneHtml({ html, css, js }, title, metaComment = '') {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
${metaComment ? `  <!-- ${metaComment} -->\n` : ''}  <style>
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

function extractTagBlock(raw, tag) {
  const match = raw.match(new RegExp(`<${tag}[^>]*>\\n?([\\s\\S]*?)\\n?\\s*</${tag}>`, 'i'));
  return match ? match[1] : '';
}

function verifyStudentHtmlFile(content) {
  const metaMatch = content.match(/<!--\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*(\d+)\s*\/\s*(\d+)\s*\|\s*(KA-[A-Z0-9]{5}-[A-Z0-9]{5})\s*-->/);
  const html = extractTagBlock(content, 'body');
  const css = extractTagBlock(content, 'style');
  const js = extractTagBlock(content, 'script');
  const evalRes = evaluateCode({ html, css, js });

  if (!metaMatch) {
    return {
      ok: false,
      msg: `Не знайдено мітку перевірки (реальна оцінка за кодом: ${evalRes.score} / ${evalRes.maxScore}).`
    };
  }

  const [, student, cls, claimedScoreStr, , claimedSig] = metaMatch;
  const claimedScore = Number(claimedScoreStr);
  const scoreMatches = claimedScore === evalRes.score;
  return {
    ok: scoreMatches,
    msg: scoreMatches
      ? `✅ Робота справжня: ${student.trim()} (${cls.trim()}) — ${evalRes.score}/${evalRes.maxScore} (${claimedSig})`
      : `⚠️ Увага: заявлено ${claimedScore}/${evalRes.maxScore}, але реальна оцінка за кодом ${evalRes.score}/${evalRes.maxScore}!`
  };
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
  sigBoxEl = null,
  verifyInputEl = null,
  verifyResultEl = null,
  downloadBtn,
  copyBtn,
  getReportData,
  getActiveStudent
}) {
  function getSignatureForData(data) {
    const student = nameInput.value.trim() || 'Учень';
    const cls = classInput.value.trim() || '10 клас';
    return computeReportSignature({
      student,
      cls,
      levelTitle: data.levelTitle,
      score: data.evalResult.score,
      spins: data.spins,
      evalResult: data.evalResult,
      code: data.code
    });
  }

  function renderSigBox(data) {
    if (!sigBoxEl) return;
    const sig = getSignatureForData(data);
    sigBoxEl.innerHTML = `
      <div class="cert-sig-line">Код перевірки: <strong class="cert-sig-code">#${escapeHtml(sig)}</strong></div>
      <div class="cert-sig-note">Для захисту від редагування балів прикріпи у Google Classroom і текст звіту, і завантажений <code>.html</code>.</div>
    `;
  }

  function open() {
    const data = getReportData();
    const evalRes = data.evalResult;
    const passed = evalRes.criteria.filter((c) => c.ok).length;
    const active = getActiveStudent?.();
    if (active) {
      if (!nameInput.value.trim()) nameInput.value = active.name;
      if (!classInput.value.trim()) classInput.value = active.cls;
    }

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
    renderSigBox(data);
    if (verifyResultEl) {
      verifyResultEl.textContent = '';
      verifyResultEl.className = 'cert-verify-result';
    }

    modalEl.classList.add('open');
  }

  function close() {
    modalEl.classList.remove('open');
  }

  const refreshSigOnInput = () => {
    if (modalEl.classList.contains('open')) renderSigBox(getReportData());
  };
  nameInput.addEventListener('input', refreshSigOnInput);
  classInput.addEventListener('input', refreshSigOnInput);

  verifyInputEl?.addEventListener('change', async () => {
    const file = verifyInputEl.files?.[0];
    if (!file || !verifyResultEl) return;
    const text = await file.text();
    const res = verifyStudentHtmlFile(text);
    verifyResultEl.textContent = res.msg;
    verifyResultEl.className = `cert-verify-result ${res.ok ? 'ok' : 'bad'}`;
    verifyInputEl.value = '';
  });

  downloadBtn.addEventListener('click', () => {
    const data = getReportData();
    const student = nameInput.value.trim() || 'Учень';
    const cls = classInput.value.trim() || '10 клас';
    const sig = getSignatureForData(data);
    const meta = `${student} | ${cls} | ${data.evalResult.score}/${data.evalResult.maxScore} | ${sig}`.replace(/--/g, '-');
    const htmlDoc = buildStandaloneHtml(data.code, data.levelTitle, meta);
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = student.replace(/[^\p{L}\p{N}_-]+/gu, '_');
    a.href = url;
    a.download = `kod_avtomat_${slug}.html`;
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
    const sig = computeReportSignature({
      student,
      cls,
      levelTitle: data.levelTitle,
      score: r.score,
      spins: data.spins,
      evalResult: r,
      code: data.code
    });
    const timestamp = new Date().toLocaleString('uk-UA');
    const lines = [
      `Код-Автомат: Збери Форму (Звіт учня)`,
      `Учень: ${student} (${cls})`,
      `Завдання: ${data.levelTitle}`,
      `Оцінка: ${r.score} / ${r.maxScore} балів`,
      `Круток автомата: ${data.spins} · Підказок куплено: ${data.hintsUsed || 0}`,
      achs.length ? `Ачівки: ${achs.map((a) => `${a.icon} ${a.title}`).join(', ')}` : '',
      `Критерії:`,
      ...r.criteria.map((c) => `  ${c.ok ? '[+]' : '[ ]'} ${c.label}`),
      r.hasJunk ? `  [!] Штраф -2 б. за сміття в коді` : '',
      `Час здачі: ${timestamp}`,
      `Код перевірки: #${sig}`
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
