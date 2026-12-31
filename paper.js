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
  // Match consecutive section numbers only. A paragraph can refer back to （１）.
  function layout(essay) {
    let next = 1;
    const blocks = Array.from(essay.children, node => {
      const text = node.textContent;
      const match = text.normalize('NFKC').match(/^(?:\(([1-9])\)|([1-9])\s)/);
      const heading = !!match && Number(match[1] || match[2]) === next;
      const gap = heading && next > 1;
      if (heading) next++;
      if (gap) node.style.marginBlockStart = '1lh';
      return {text, gap, fixed: heading || node.tagName === 'H3', lines: splitRows([text])};
    });
    function measure(parts) {
      const rows = [];
      let stranded = 0;
      for (const part of parts) {
        if (part.gap) {
          rows.push([]);
          if (rows.length % height === height-1) stranded++;
        }
        rows.push(...part.lines);
      }
      return {rows, penalty: Math.max(0,rows.length-limit*height)*height + stranded};
    }
    let best = measure(blocks);
    // Keep a full blank row. Only join adjacent body paragraphs within a
    // section when needed for the sheet limit or a heading on the last row.
    while (best.penalty > 0) {
      let choice;
      for (let i = 1; i < blocks.length; i++) {
        const a = blocks[i-1], b = blocks[i];
        if (a.fixed || b.fixed) continue;
        const text = a.text + b.text;
        const merged = {text, lines: splitRows([text])};
        if (merged.lines.length >= a.lines.length+b.lines.length) continue;
        const test = measure([...blocks.slice(0,i-1),merged,...blocks.slice(i+1)]);
        if (test.penalty < best.penalty && (!choice || test.penalty < choice.test.penalty ||
            (test.penalty === choice.test.penalty && text.length < choice.merged.text.length))) {
          choice = {i,merged,test};
        }
      }
      if (!choice) break;
      blocks.splice(choice.i-1,2,choice.merged);
      best = choice.test;
    }
    return {rows: best.rows, spaced: next > 2};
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
    const {rows, spaced} = layout(essay);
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
    const note = el('p','ap-note',(spaced ? '設問の間は１行空け、空行も使用行数に含めています。' : '') +
      '半角も１字１マスで数え、句読点などが行頭に来ないようにしています。');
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
