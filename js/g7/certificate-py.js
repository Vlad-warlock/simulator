import { escapeHtml } from '../utils.js';
import { getUnlockedAchievements } from '../achievements.js';
import { evaluatePythonCode } from './evaluator-py.js';

function computePythonSignature({ student, cls, levelTitle, score, spins, evalResult, code }) {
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
    code?.py || ''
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
  return `KA7-${p1}-${p2}`;
}

function buildPythonFileContent(pyCode, metaComment = '') {
  const header = metaComment ? `# ${metaComment}\n` : '';
  return `${header}${String(pyCode || '').trimEnd()}\n`;
}

function verifyStudentPyFile(content) {
  const firstLine = String(content || '').split('\n')[0] || '';
  const metaMatch = firstLine.match(/^#\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*(\d+)\s*\/\s*(\d+)\s*\|\s*(KA7-[A-Z0-9]{5}-[A-Z0-9]{5})/);
  const body = metaMatch ? content.slice(firstLine.length).replace(/^\r?\n/, '') : content;
  const evalRes = evaluatePythonCode({ py: body });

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

export function createPythonCertificateModal({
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
    const cls = classInput.value.trim() || '7 клас';
    return computePythonSignature({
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
      <div class="cert-sig-note">Прикріпи у Google Classroom текст звіту та файл <code>практична_4.py</code> — його можна одразу запустити в Python IDLE!</div>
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
    const res = verifyStudentPyFile(text);
    verifyResultEl.textContent = res.msg;
    verifyResultEl.className = `cert-verify-result ${res.ok ? 'ok' : 'bad'}`;
    verifyInputEl.value = '';
  });

  downloadBtn.addEventListener('click', () => {
    const data = getReportData();
    const student = nameInput.value.trim() || 'Учень';
    const cls = classInput.value.trim() || '7 клас';
    const sig = getSignatureForData(data);
    const meta = `${student} | ${cls} | ${data.evalResult.score}/${data.evalResult.maxScore} | ${sig}`;
    const pyText = buildPythonFileContent(data.code.py, meta);
    const blob = new Blob([pyText], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'практична_4.py';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  copyBtn.addEventListener('click', async () => {
    const data = getReportData();
    const student = nameInput.value.trim() || 'Учень (не вказано)';
    const cls = classInput.value.trim() || '7 клас';
    const r = data.evalResult;
    const achs = getUnlockedAchievements();
    const sig = computePythonSignature({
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
      `Код-Автомат: Python · Tkinter (7 клас, ПР №4)`,
      `Учень: ${student} (${cls})`,
      `Завдання: ${data.levelTitle}`,
      `Оцінка: ${r.score} / ${r.maxScore} балів`,
      `Дій автомата: ${data.spins} · Підказок куплено: ${data.hintsUsed || 0}`,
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
