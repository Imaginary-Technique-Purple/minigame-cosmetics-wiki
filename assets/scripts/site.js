const toggle = document.querySelector('.nav-toggle');
const sidebar = document.querySelector('#site-sidebar');
const header = document.querySelector('.site-header');
function syncHeaderHeight() {
  document.documentElement.style.setProperty('--wiki-header-height', `${header?.offsetHeight || 68}px`);
}
syncHeaderHeight();
window.addEventListener('resize', syncHeaderHeight);
function setNavigation(open) {
  document.body.classList.toggle('nav-open', open);
  toggle?.setAttribute('aria-expanded', String(open));
  toggle?.setAttribute('aria-label', open ? 'Close wiki navigation' : 'Open wiki navigation');
}
toggle?.addEventListener('click', () => setNavigation(!document.body.classList.contains('nav-open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') setNavigation(false);
});
document.addEventListener('click', event => {
  if (document.body.classList.contains('nav-open') && !sidebar?.contains(event.target) && !toggle?.contains(event.target)) setNavigation(false);
});
sidebar?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setNavigation(false)));

const form = document.querySelector('[role="search"]');
const input = document.querySelector('#wiki-search');
const results = document.querySelector('.search-results');
const root = new URL('.', document.querySelector('.brand').href);
function appendHighlighted(parent, value, query) {
  for (const part of window.WikiSearch.highlightParts(value, query)) {
    if (part.match) {
      const mark = document.createElement('mark');
      mark.className = 'search-term';
      mark.textContent = part.text;
      parent.append(mark);
    } else parent.append(document.createTextNode(part.text));
  }
}
function closeSearch() {
  results.hidden = true;
  input.setAttribute('aria-expanded', 'false');
}
function renderSearch() {
  const query = input.value.trim();
  results.replaceChildren();
  if (query.length < 2) { closeSearch(); return; }
  const matches = window.WikiSearch.search(window.WIKI_SEARCH || [], query);
  results.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  if (!matches.length) {
    const empty = document.createElement('p');
    empty.className = 'search-empty';
    empty.textContent = `No pages found for “${query}”. Try a cosmetic name, command, or feature.`;
    results.append(empty);
    return;
  }
  for (const item of matches) {
    const link = document.createElement('a');
    link.className = 'search-hit';
    const destination = new URL(item.route ? `${item.route}/index.html` : 'index.html', root);
    destination.searchParams.set('q', query);
    link.href = destination.href;
    const title = document.createElement('strong');
    appendHighlighted(title, item.title, query);
    const section = document.createElement('small');
    appendHighlighted(section, item.section, query);
    const excerpt = document.createElement('span');
    excerpt.className = 'search-excerpt';
    appendHighlighted(excerpt, item.excerpt, query);
    link.append(title, section, excerpt);
    results.append(link);
  }
}
form?.addEventListener('submit', event => {
  event.preventDefault();
  const first = results.querySelector('a');
  if (first) location.href = first.href;
});
input?.addEventListener('input', renderSearch);
input?.addEventListener('focus', () => { if (input.value.trim().length >= 2) renderSearch(); });
input?.addEventListener('keydown', event => {
  if (event.key === 'Escape') { input.value = ''; results.replaceChildren(); closeSearch(); }
  if (event.key === 'ArrowDown' && !results.hidden) {
    const first = results.querySelector('a');
    if (first) { event.preventDefault(); first.focus(); }
  }
});
results?.addEventListener('keydown', event => {
  const links = [...results.querySelectorAll('a')];
  const current = links.indexOf(document.activeElement);
  if (event.key === 'Escape') { event.preventDefault(); input.focus(); closeSearch(); }
  if (event.key === 'ArrowDown' && current >= 0) {
    event.preventDefault(); (links[current + 1] || links[0]).focus();
  }
  if (event.key === 'ArrowUp' && current >= 0) {
    event.preventDefault(); if (current === 0) input.focus(); else links[current - 1].focus();
  }
});
document.addEventListener('click', event => {
  if (!form?.contains(event.target)) closeSearch();
});

const pageQuery = new URL(location.href).searchParams.get('q') || '';
if (pageQuery.trim().length >= 2) {
  input.value = pageQuery;
  for (const scope of document.querySelectorAll('.page-head .eyebrow, .page-head h1, .article')) {
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      if (!node.parentElement || node.parentElement.closest('button, script, style, mark')) continue;
      const parts = window.WikiSearch.highlightParts(node.textContent, pageQuery);
      if (!parts.some(part => part.match)) continue;
      const fragment = document.createDocumentFragment();
      appendHighlighted(fragment, node.textContent, pageQuery);
      node.replaceWith(fragment);
    }
  }
  const marks = document.querySelectorAll('.page-head mark.search-term, .article mark.search-term');
  if (marks.length) {
    const article = document.querySelector('.article');
    const notice = document.createElement('div');
    notice.className = 'page-search-notice';
    const message = document.createElement('span');
    message.textContent = `Highlighted ${marks.length} match${marks.length === 1 ? '' : 'es'} for “${pageQuery}”.`;
    const clear = document.createElement('a');
    const cleanUrl = new URL(location.href);
    cleanUrl.searchParams.delete('q');
    clear.href = cleanUrl.href;
    clear.textContent = 'Clear highlights';
    notice.append(message, clear);
    article.before(notice);
    const first = article.querySelector('mark.search-term') || marks[0];
    first.classList.add('search-first-match');
    const scrollToMatch = () => requestAnimationFrame(() => first.scrollIntoView({ block: 'center', behavior: 'auto' }));
    if (document.readyState === 'complete') scrollToMatch();
    else window.addEventListener('load', scrollToMatch, { once: true });
  }
}

document.querySelectorAll('.copy-code').forEach(button => button.addEventListener('click', async () => {
  const code = button.closest('.code-panel')?.querySelector('code')?.textContent;
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = 'Copy'; }, 1800);
  } catch {
    button.textContent = 'Select code';
    setTimeout(() => { button.textContent = 'Copy'; }, 1800);
  }
}));

document.querySelectorAll('.bundled-collection').forEach(collection => {
  const filter = collection.querySelector('.catalog-filter');
  const rows = [...collection.querySelectorAll('tbody tr')];
  const count = collection.querySelector('.catalog-count');
  filter?.addEventListener('input', () => {
    const query = window.WikiSearch.normalize(filter.value);
    let shown = 0;
    for (const row of rows) {
      row.hidden = !window.WikiSearch.normalize(row.textContent).includes(query);
      if (!row.hidden) shown++;
    }
    count.textContent = `Showing ${shown} of ${rows.length} cosmetics`;
  });
});

const revealTargets = document.querySelectorAll(
  '.fact-grid>div,.quicklink,.doc-object:not(.doc-steps),.doc-steps li,.doc-details,.code-panel,.doc-image,.bundled-collection,.directory-heading,.category-directory>a,.wiki-routes h2,.wiki-routes dl>div'
);
if ('IntersectionObserver' in window && revealTargets.length) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
  revealTargets.forEach((element, index) => {
    element.classList.add('motion-reveal');
    element.style.setProperty('--reveal-delay', `${Math.min(index % 4, 3) * 55}ms`);
    revealObserver.observe(element);
  });
}

const tableBoxes = [...document.querySelectorAll('.table-scroll')]
  .filter(tableBox => tableBox.querySelector('table'));
if (tableBoxes.length) {
  const floating = document.createElement('div');
  floating.className = 'floating-table-scroll';
  floating.setAttribute('role', 'region');
  floating.setAttribute('aria-label', 'Horizontal scroll for the table currently in view');
  floating.tabIndex = 0;
  const track = document.createElement('div');
  track.className = 'floating-table-scroll-track';
  floating.append(track);
  document.body.append(floating);

  let activeBox = null, syncing = false, frame = 0;
  function scheduleUpdate() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; update(); });
  }

  function update() {
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const nextBox = tableBoxes.find(tableBox => {
      const rect = tableBox.getBoundingClientRect();
      return tableBox.scrollWidth > tableBox.clientWidth + 1 && rect.top < viewportHeight - 20 && rect.bottom > viewportHeight;
    }) || null;
    if (activeBox !== nextBox) activeBox?.classList.remove('has-floating-scroll');
    activeBox = nextBox;
    if (!activeBox) { floating.classList.remove('is-visible'); return; }
    activeBox.classList.add('has-floating-scroll');

    const contentWidth = activeBox.scrollWidth;
    const rect = activeBox.getBoundingClientRect();
    const barWidth = Math.max(0, Math.min(rect.width, viewportWidth - 24));
    const left = Math.max(12, Math.min(rect.left, viewportWidth - barWidth - 12));
    const top = viewportHeight - (floating.offsetHeight || 18) - 12;
    if (track.style.width !== `${contentWidth}px`) track.style.width = `${contentWidth}px`;
    floating.style.left = `${left}px`;
    floating.style.width = `${barWidth}px`;
    floating.style.top = `${top}px`;
    floating.classList.add('is-visible');
    if (Math.abs(floating.scrollLeft - activeBox.scrollLeft) > 1) floating.scrollLeft = activeBox.scrollLeft;
  }
  for (const tableBox of tableBoxes) {
    tableBox.addEventListener('scroll', () => {
      if (tableBox === activeBox && !syncing) {
        syncing = true;
        floating.scrollLeft = tableBox.scrollLeft;
        syncing = false;
      }
    }, { passive: true });
  }
  floating.addEventListener('scroll', () => {
    if (activeBox && !syncing) {
      syncing = true;
      activeBox.scrollLeft = floating.scrollLeft;
      syncing = false;
    }
  }, { passive: true });
  const observer = new ResizeObserver(scheduleUpdate);
  tableBoxes.forEach(tableBox => observer.observe(tableBox));
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  scheduleUpdate();
}
