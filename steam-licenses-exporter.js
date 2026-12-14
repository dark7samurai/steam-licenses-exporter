/*
 * Steam Licenses Exporter
 * Экспортирует историю лицензий/покупок Steam в JSON.
 * Запускать в консоли браузера на странице лицензий Steam.
 */
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const BASE = 'https://store.steampowered.com/account/licenses/';
  let url = BASE;
  const rows = [];
  let page = 0;

  while (url) {
    let res;
    try {
      res = await fetch(url, { credentials: 'include' });
      if (res.status === 429 || res.status === 503) {
        console.warn('Ждём 5 сек (стр.', page + 1, ')');
        await sleep(5000);
        continue;
      }
      if (!res.ok) { console.error('HTTP', res.status, '— стоп'); break; }
    } catch (e) { console.error('Сбой сети:', e); await sleep(3000); continue; }

    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const table = doc.querySelector('table.account_table');
    if (!table) { console.error('Это не страница лицензий (логин?) — стоп'); break; }

    table.querySelectorAll('tr[role="button"]').forEach(tr => {
      const tds = tr.querySelectorAll('td');
      if (tds.length < 3) return;
      const clone = tds[1].cloneNode(true);
      clone.querySelectorAll('div, a').forEach(n => n.remove()); // вырезаем кнопку, не трогаем её
      const norm = s => (s.textContent || '').replace(/\s+/g, ' ').trim();
      rows.push({ date: norm(tds[0]), name: norm(clone), type: norm(tds[2]) });
    });

    page++;
    if (page % 25 === 0) console.log(`Страница ${page}, записей: ${rows.length}`);

    const next = doc.querySelector('a.license_paginator_next');
    url = next ? new URL(next.getAttribute('href'), BASE).href : null;
    await sleep(300);
  }

  console.log('ГОТОВО:', rows.length, 'записей,', page, 'страниц');
  const blob = new Blob([JSON.stringify(rows)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'steam_licenses.json';
  a.click();
})();
