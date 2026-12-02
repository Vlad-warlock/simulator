export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildPreviewSrcdoc({ html, css, js }) {
  const sandboxPrelude = `<script>
    (function () {
      const mem = Object.create(null);
      const fakeStorage = {
        getItem: (k) => (k in mem ? mem[k] : null),
        setItem: (k, v) => { mem[String(k)] = String(v); },
        removeItem: (k) => { delete mem[String(k)]; },
        clear: () => { Object.keys(mem).forEach((k) => delete mem[k]); }
      };
      try {
        Object.defineProperty(window, 'localStorage', { value: fakeStorage, configurable: true });
      } catch (e) {}
      window.addEventListener('error', function (ev) {
        parent.postMessage({ type: 'preview-error', message: ev.message || 'JS error' }, '*');
      });
    })();
  <\/script>`;

  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <style>${css}</style>
  ${sandboxPrelude}
</head>
<body>
  ${html}
  <script>${js}<\/script>
</body>
</html>`;
}
