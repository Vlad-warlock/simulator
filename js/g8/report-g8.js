import { escapeHtml } from '../utils.js';
import { evaluateGrade8Level } from './evaluator-g8.js';
import { playCoin } from '../sound.js';

function computeSignature(student, cls, perLevel, totalPoints) {
  const mask = perLevel.map((r) => `${r.level.id}:${r.eval.score}`).join('|');
  const raw = `${student}|${cls}|${mask}|${totalPoints}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x517cc1b7;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (h2 + ch + (h1 & 0xff)) >>> 0;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const p1 = h1.toString(36).toUpperCase().padStart(5, '0').slice(0, 5);
  const p2 = h2.toString(36).toUpperCase().padStart(5, '0').slice(0, 5);
  return `KA8-${p1}-${p2}`;
}

function verifyStudentFile(content) {
  const text = String(content || '');
  const firstLine = text.split('\n')[0] || '';
  const metaMatch = firstLine.match(/^#\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*(ex-4-4-[123])\s*\|\s*(\d+)\s*\/\s*(\d+)\s*\|\s*(KA8-[A-Z0-9]{5}-[A-Z0-9]{5})/);
  const body = metaMatch ? text.slice(firstLine.length).replace(/^\r?\n/, '') : text;

  if (!metaMatch) {
    const best = ['ex-4-4-1', 'ex-4-4-2', 'ex-4-4-3']
      .map((id) => ({ id, res: evaluateGrade8Level(id, body) }))
      .sort((a, b) => b.res.score - a.res.score)[0];
    return {
      ok: false,
      msg: `Мітку KA8 не знайдено. Найближча перевірка (${best.id}): ${best.res.score} / ${best.res.maxScore}.`
    };
  }

  const [, student, cls, levelId, claimedStr, , sig] = metaMatch;
  const claimed = Number(claimedStr);
  const real = evaluateGrade8Level(levelId, body);
  const matches = claimed === real.score;
  return {
    ok: matches,
    msg: matches
      ? `✅ Робота справжня: ${student.trim()} (${cls.trim()}) · ${levelId} — ${real.score}/${real.maxScore} (${sig})`
      : `⚠️ Заявлено ${claimed}/${real.maxScore}, але код дає ${real.score}/${real.maxScore} (${levelId})!`
  };
}

export function createGrade8ReportModal({
  modalEl,
  nameInput,
  classInput,
  summaryListEl,
  totalScoreEl,
  avgScoreEl,
  pointsEl,
  sigBoxEl,
  downloadBtn,
  copyBtn,
  verifyInputEl,
  verifyResultEl,
  getReportContext
}) {
  let cachedSummary = null;

  function buildSummary() {
    const ctx = getReportContext();
    const student = nameInput.value.trim() || ctx.activeStudent?.name || 'Учень';
    const cls = classInput.value.trim() || ctx.activeStudent?.cls || '8 клас';
    const perLevel = ctx.levels.map((level) => {
      const code = ctx.codesByLevel[level.id] || level.starterCode;
      return { level, code, eval: evaluateGrade8Level(level.id, code) };
    });
    const sumScore = perLevel.reduce((acc, item) => acc + item.eval.score, 0);
    const maxTotal = perLevel.reduce((acc, item) => acc + item.eval.maxScore, 0);
    const avgScore = Math.round(sumScore / Math.max(1, perLevel.length));
    const sig = computeSignature(student, cls, perLevel, ctx.points);
    return { ctx, student, cls, perLevel, sumScore, maxTotal, avgScore, sig };
  }

  function render() {
    cachedSummary = buildSummary();
    const { ctx, student, cls, perLevel, sumScore, maxTotal, avgScore, sig } = cachedSummary;
    if (ctx.activeStudent) {
      if (!nameInput.value.trim()) nameInput.value = ctx.activeStudent.name;
      if (!classInput.value.trim() || classInput.value.trim() === '8 клас') classInput.value = ctx.activeStudent.cls;
    }

    totalScoreEl.textContent = `${sumScore} / ${maxTotal}`;
    avgScoreEl.textContent = `${avgScore} / 12`;
    pointsEl.textContent = String(ctx.points);
    sigBoxEl.textContent = `Підпис: ${sig} (${student} · ${cls})`;

    summaryListEl.innerHTML = perLevel.map(({ level, eval: ev }) => {
      const okClass = ev.score >= 10 ? 'pass' : ev.score > 0 ? 'mid' : 'fail';
      return `
        <div class="check-item ${okClass}">
          <span>${escapeHtml(level.title)}</span>
          <strong>${ev.score} / ${ev.maxScore}</strong>
        </div>
      `;
    }).join('');
  }

  function open() {
    render();
    modalEl.classList.add('open');
  }

  nameInput.addEventListener('input', render);
  classInput.addEventListener('input', render);

  downloadBtn.addEventListener('click', () => {
    const s = buildSummary();
    const cur = s.perLevel.find((x) => x.level.id === s.ctx.currentLevel.id) || s.perLevel[0];
    const fileSig = computeSignature(s.student, s.cls, [cur], s.ctx.points);
    const content = `# ${s.student} | ${s.cls} | ${cur.level.id} | ${cur.eval.score}/${cur.eval.maxScore} | ${fileSig}\n${cur.code.trimEnd()}\n`;
    const blob = new Blob([content], { type: 'text/x-python;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${cur.level.id}.py`;
    a.click();
    URL.revokeObjectURL(a.href);
    playCoin();
  });

  copyBtn.addEventListener('click', async () => {
    const s = buildSummary();
    const lines = s.perLevel.map((x) => `• ${x.level.title}: ${x.eval.score}/${x.eval.maxScore}`);
    const report = [
      `Учень: ${s.student} (${s.cls})`,
      ...lines,
      `Загалом: ${s.sumScore}/${s.maxTotal} (середня: ${s.avgScore}/12) | Очки цеху: ${s.ctx.points}`,
      `Підпис: ${s.sig}`
    ].join('\n');
    try {
      await navigator.clipboard.writeText(report);
      copyBtn.textContent = 'Скопійовано!';
      playCoin();
      setTimeout(() => { copyBtn.textContent = 'Скопіювати звіт'; }, 1500);
    } catch {
      // Ignore clipboard restriction
    }
  });

  verifyInputEl?.addEventListener('change', () => {
    const file = verifyInputEl.files?.[0];
    if (!file || !verifyResultEl) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = verifyStudentFile(String(reader.result || ''));
      verifyResultEl.textContent = res.msg;
      verifyResultEl.className = `cert-verify-result ${res.ok ? 'ok' : 'err'}`;
    };
    reader.readAsText(file, 'utf-8');
    verifyInputEl.value = '';
  });

  return { open, render };
}
