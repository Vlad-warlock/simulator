import { escapeHtml } from './utils.js';

let bannerTimer = null;

export function isMobileCodeView() {
  return window.innerWidth <= 980 && document.getElementById('workspace')?.dataset.mobileView === 'code';
}

export function hideEditorBanner() {
  clearTimeout(bannerTimer);
  document.getElementById('editorBotBanner')?.classList.add('hidden');
}

export function showEditorBanner(text, { avatarSrc, sticker = null, duration = 5000 } = {}) {
  const banner = document.getElementById('editorBotBanner');
  if (!banner) return;
  const avatar = document.getElementById('editorBotAvatar');
  const stickerEl = document.getElementById('editorBotSticker');
  const textEl = document.getElementById('editorBotText');
  if (avatar && avatarSrc) avatar.src = avatarSrc;
  if (stickerEl) {
    stickerEl.className = sticker
      ? `editor-bot-sticker meme-${escapeHtml(sticker.accent || 'cyan')}`
      : 'editor-bot-sticker hidden';
    stickerEl.innerHTML = sticker
      ? `<span>${escapeHtml(sticker.icon || '⚡')}</span><strong>${escapeHtml(sticker.title)}</strong>`
      : '';
  }
  if (textEl) textEl.textContent = text;
  banner.classList.remove('hidden');
  clearTimeout(bannerTimer);
  if (duration > 0) bannerTimer = setTimeout(hideEditorBanner, duration);
}

export function createMobileShell({ editorEl, onCodeViewVisible, onQuickPreview, onMobileViewChange }) {
  const appShellEl = document.querySelector('.app-shell');
  const workspaceEl = document.getElementById('workspace');
  const codeTabBadgeEl = document.getElementById('codeTabBadge');
  const hudMoreBtn = document.getElementById('hudMoreBtn');
  const quickPreviewBtn = document.getElementById('quickPreviewBtn');
  const doneBtn = document.getElementById('editorDoneBtn');
  let unreadCodeInserts = 0;

  function updateCodeBadge() {
    if (!codeTabBadgeEl) return;
    codeTabBadgeEl.textContent = String(unreadCodeInserts);
    codeTabBadgeEl.classList.toggle('hidden', unreadCodeInserts <= 0);
  }

  function setMobileView(target) {
    if (workspaceEl) workspaceEl.dataset.mobileView = target;
    document.querySelectorAll('.mobile-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.mobileTarget === target);
    });
    appShellEl?.classList.toggle('is-mobile-code', target === 'code');
    if (target === 'code') {
      unreadCodeInserts = 0;
      updateCodeBadge();
      requestAnimationFrame(() => onCodeViewVisible?.());
    } else {
      appShellEl?.classList.remove('hud-expanded');
      hudMoreBtn?.setAttribute('aria-expanded', 'false');
    }
    onMobileViewChange?.(target);
  }

  function syncKeyboardViewport() {
    if (!appShellEl || !workspaceEl) return;
    const isMobile = window.innerWidth <= 980;
    const vv = window.visualViewport;
    const kbdByViewport = Boolean(vv && vv.height < window.innerHeight - 130);
    const kbdActive = isMobile && workspaceEl.dataset.mobileView === 'code' && (document.activeElement === editorEl || kbdByViewport);
    appShellEl.classList.toggle('is-kbd-open', kbdActive);
    doneBtn?.classList.toggle('hidden', !kbdActive);
    if (isMobile && vv) {
      appShellEl.style.setProperty('--app-vh', `${Math.round(vv.height)}px`);
    } else {
      appShellEl.style.removeProperty('--app-vh');
    }
    if (workspaceEl.dataset.mobileView === 'code') {
      requestAnimationFrame(() => onCodeViewVisible?.());
    }
  }

  document.querySelectorAll('.mobile-tab').forEach((btn) => {
    btn.addEventListener('click', () => setMobileView(btn.dataset.mobileTarget));
  });

  hudMoreBtn?.addEventListener('click', () => {
    if (!appShellEl) return;
    const expanded = appShellEl.classList.toggle('hud-expanded');
    hudMoreBtn.setAttribute('aria-expanded', String(expanded));
  });

  quickPreviewBtn?.addEventListener('click', () => {
    onQuickPreview?.();
    setMobileView('preview');
  });

  document.getElementById('editorBotClose')?.addEventListener('click', hideEditorBanner);
  editorEl.addEventListener('focus', syncKeyboardViewport);
  editorEl.addEventListener('blur', () => setTimeout(syncKeyboardViewport, 60));
  window.visualViewport?.addEventListener('resize', syncKeyboardViewport);
  window.addEventListener('resize', syncKeyboardViewport);

  return {
    setMobileView,
    notifyHiddenCodeInsert: () => {
      unreadCodeInserts += 1;
      updateCodeBadge();
    }
  };
}
