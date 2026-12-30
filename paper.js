// The same 24-cell practice convention as guide/toolkit.html.
(() => {
  'use strict';
  const width = 24, height = 25;
  const rule = document.querySelector('.reader .rule')?.textContent.match(/答案用紙\s*([123])/);
  if (!rule) return;
  const limit = Number(rule[1]);
  const subject = document.querySelector('.reader > small').textContent.trim();
  function splitRows(paragraphs) {
    const rows = [];
    for (const paragraph of paragraphs) {
      const chars = Array.from(paragraph);
      let start = 0;
      while (chars.length - start > width) {
        let cut = start + width;
        while (cut > start + 2 && ('、。，．）」』】％・'.includes(chars[cut]) ||
               '（「『【'.includes(chars[cut - 1]))) cut--;
        rows.push(chars.slice(start, cut));
        start = cut;
      }
      rows.push(chars.slice(start));
    }
    return rows;
  }
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function makeSheet(rows, n, label) {
    const page = el('div','ap-sheet');
    const head = el('div','ap-head');
    head.append(el('b','','答案用紙'),el('span','ap-course',label),
      el('strong','ap-number',n < limit ? (n+1)+' / '+limit+' 枚' : '上限超過'));
    const grid = el('div','ap-grid');
    for (let line = 0; line < height; line++) {
      const row = el('div','ap-row');
      const chars = rows[n * height + line] || [];
      for (let col = 0; col < width; col++) row.append(el('span','',chars[col] || ''));
      if ((line+1)%5 === 0) row.dataset.line = line+1;
      grid.append(row);
    }
    const foot = el('div','ap-foot');
    const used = Math.min(height, Math.max(0, rows.length - n*height));
    foot.append(el('span','','演習用　24字 × 25行'),el('span','',used+' 行使用　／　残り '+(height-used)+' 行'));
    page.append(head,grid,foot);
    return page;
  }
  function button(text, action) {
    const b = el('button','',text);
    b.type = 'button';
    b.addEventListener('click',action);
    return b;
  }
  function prepare(essay) {
    const detail = essay.closest('details');
    if (!detail || detail.classList.contains('ap-loaded')) return;
    const alt = detail.querySelector('summary').textContent.match(/答案例\s*([A-Z])/);
    const label = subject + (alt ? '　答案 '+alt[1] : '');
    const parts = Array.from(essay.children, child => child.textContent);
    const rows = splitRows(parts);
    const count = Array.from(parts.join('')).length;
    const remaining = limit * height - rows.length;
    const toolbar = el('div','ap-tools');
    const views = el('div','ap-views');
    views.setAttribute('role','group');
    views.setAttribute('aria-label','答案の表示形式');
    const stats = el('div','ap-stat',count.toLocaleString('ja-JP')+'字　'+rows.length+' / '+limit*height+'行');
    stats.append(el('b','', remaining >= 0 ? '残り '+remaining+' 行' : -remaining+' 行超過'));
    const stack = el('div','ap-stack');
    stack.setAttribute('aria-hidden','true');
    for (let p = 0; p < Math.max(limit, Math.ceil(rows.length/height)); p++) {
      stack.append(makeSheet(rows,p,label));
    }
    const paper = button('マス目',()=>show(true));
    const prose = button('本文',()=>show(false));
    const print = button('用紙を印刷',()=>{
      detail.classList.add('ap-print');
      try { window.print(); } finally { detail.classList.remove('ap-print'); }
    });
    print.className = 'ap-print-btn';
    function show(on) {
      detail.classList.toggle('ap-paper',on);
      paper.setAttribute('aria-pressed',String(on));
      prose.setAttribute('aria-pressed',String(!on));
    }
    views.append(paper,prose);
    toolbar.append(views,stats,print);
    const note = el('p','ap-note','見出しと改行を含めた練習用の行割りです。半角も１字１マスで数え、句読点などが行頭に来ないようにしています。');
    essay.before(toolbar);
    essay.after(stack,note);
    detail.classList.add('ap-loaded');
    show(true);
  }
  for (const essay of document.querySelectorAll('.reader details > .essay')) {
    const panel = essay.closest('details');
    if (panel.open) prepare(essay);
    else panel.addEventListener('toggle',()=>{ if(panel.open) prepare(essay); });
  }
})();
