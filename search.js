const filters = document.querySelector('#filters');
const term = document.querySelector('#term');
const group = document.querySelector('#group');
const year = document.querySelector('#year');
const count = document.querySelector('#count');
const shelves = Array.from(document.querySelectorAll('.shelf'));
const params = new URLSearchParams(location.search);

function normalize(value) {
  return value.normalize('NFKC').toLowerCase();
}

function restoreSelect(field) {
  if (!field) return;
  const value = params.get(field.id);
  if (Array.from(field.options).some(option => option.value === value)) {
    field.value = value;
  }
}

function update() {
  const words = normalize(term.value).split(/\s+/).filter(Boolean);
  let total = 0;
  for (const shelf of shelves) {
    const matchesYear = !year || !year.value || shelf.dataset.year === year.value;
    let shown = 0;
    for (const item of shelf.querySelectorAll('li')) {
      const subject = item.dataset.group || shelf.dataset.group;
      const text = normalize([item.textContent, item.dataset.search, subject].join(' '));
      const matches = matchesYear && (!group.value || group.value === subject)
        && words.every(word => text.includes(word));
      item.hidden = !matches;
      if (matches) shown++;
    }
    shelf.hidden = shown === 0;
    if (!year) shelf.querySelector('h3 span').textContent = shown + ' 題';
    total += shown;
  }
  count.textContent = total ? total + ' 題を表示' : '該当する問題はありません。条件を変えてください。';
}

function saveFilters() {
  update();
  const url = new URL(location.href);
  for (const control of [term, group, year]) {
    if (!control) continue;
    if (control.value) url.searchParams.set(control.id, control.value);
    else url.searchParams.delete(control.id);
  }
  if (location.protocol !== 'file:') history.replaceState(null, '', url);
}

term.value = params.get('term') || '';
restoreSelect(group);
restoreSelect(year);
filters.hidden = false;
filters.addEventListener('submit', event => event.preventDefault());
filters.addEventListener('input', saveFilters);
filters.addEventListener('change', saveFilters);
window.addEventListener('pageshow', update);
update();
