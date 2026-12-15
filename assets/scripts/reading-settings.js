const html = document.documentElement;
const key = 'mcwiki:';
const dialog = document.querySelector('#settings');
document.querySelector('.settings-open')?.addEventListener('click', () => dialog?.showModal());

const safeGet = name => { try { return localStorage.getItem(key + name); } catch { return null; } };
const safeSet = (name, value) => { try { localStorage.setItem(key + name, value); } catch {} };
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('[data-setting]').forEach(select => {
  const id = select.dataset.setting;
  const saved = safeGet(id);
  if (saved && [...select.options].some(option => option.value === saved)) select.value = saved;
  else if (id === 'motion' && systemMotion.matches) select.value = 'reduced';

  const apply = () => {
    safeSet(id, select.value);
    if (id === 'theme') html.dataset.theme = select.value;
    if (id === 'size') html.dataset.size = select.value;
    if (id === 'width') html.dataset.width = select.value;
    if (id === 'motion') html.dataset.motion = select.value;
    document.body.classList.toggle('leaves-on', document.querySelector('[data-setting="ambient"]')?.value === 'leaves');
    document.dispatchEvent(new Event('wiki-settings-change'));
  };
  select.addEventListener('change', apply);
  apply();
});

document.querySelector('.reset')?.addEventListener('click', () => {
  try { Object.keys(localStorage).filter(name => name.startsWith(key)).forEach(name => localStorage.removeItem(name)); } catch {}
  location.reload();
});
