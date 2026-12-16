let transitionToken = 0;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Smoothly transitions between two top-level views with a centered loading overlay.
 * Overlapping calls cancel prior transitions via a monotonic token.
 */
export async function transitionBetweenViews({ fromEl, toEl, label = 'Carregando...', onPrepare } = {}) {
  const token = ++transitionToken;
  const loader = document.getElementById('page-loader');
  const loaderLabel = document.getElementById('page-loader-label');

  if (loaderLabel) loaderLabel.textContent = label;
  if (loader) loader.classList.add('is-visible');
  if (fromEl && !fromEl.classList.contains('hidden')) {
    fromEl.classList.add('view-exiting');
  }

  await delay(180);
  if (token !== transitionToken) return;

  await Promise.all([
    delay(220),
    Promise.resolve().then(() => onPrepare?.()),
  ]);
  if (token !== transitionToken) return;

  if (fromEl) {
    fromEl.classList.add('hidden');
    fromEl.classList.remove('view-exiting');
  }

  if (toEl) {
    toEl.classList.remove('hidden');
    toEl.classList.add('view-entering');
    void toEl.offsetWidth;
    requestAnimationFrame(() => {
      if (token !== transitionToken) return;
      toEl.classList.remove('view-entering');
      if (loader) loader.classList.remove('is-visible');
    });
  } else if (loader) {
    loader.classList.remove('is-visible');
  }
}
