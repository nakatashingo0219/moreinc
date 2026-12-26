'use strict';
const $ = id => document.getElementById(id);
const yen = n => Math.round(n).toLocaleString('ja-JP') + '円';

function calc() {
  const inquiry = $('mode').value === 'inquiry';
  $('close-box').hidden = !inquiry;
  $('cvr-label').textContent = inquiry ? '問い合わせ率（%）クリックした人のうち、問い合わせる人' : '購入率（%）クリックした人のうち、買う人';
  const [b, p, c, v] = ['budget', 'profit', 'cpc', 'cvr'].map(i => parseFloat($(i).value));
  const s = inquiry ? parseFloat($('close').value) : 100;
  if (![b, p, c, v, s].every(Number.isFinite) || b <= 0 || c <= 0 || p < 0 || v < 0 || s < 0) {
    $('result').textContent = 'すべての欄に数字を入れてください（広告費とクリック単価は1以上）。';
    return;
  }
  const clicks = b / c, leads = clicks * v / 100, orders = leads * s / 100;
  const gross = orders * p, roi = Math.round((gross - b) / b * 100);
  const need = p > 0 && s > 0 ? c / (p * s / 100) * 100 : null;
  const path = `クリック 約${Math.round(clicks).toLocaleString('ja-JP')}回 → ` +
    (inquiry ? `問い合わせ 約${leads.toFixed(1)}件 → 契約 約<strong>${orders.toFixed(1)}件</strong>` : `注文 約<strong>${orders.toFixed(1)}件</strong>`);
  $('result').innerHTML = `${path}<br>粗利 <strong>${yen(gross)}</strong>　ROI <strong style="color:${roi < 0 ? '#b42318' : '#067647'}">${roi}%</strong><br>` +
    `1日の平均予算の目安：${yen(b / 30.4)}` + (need === null ? '' : `<br>赤字にならないために必要な${inquiry ? '問い合わせ率' : '購入率'}：${need.toFixed(1)}%以上`);
}
['mode', 'budget', 'profit', 'cpc', 'cvr', 'close'].forEach(i => $(i).addEventListener('input', calc));
calc();

$('copy')?.addEventListener('click', async event => {
  try {
    await navigator.clipboard.writeText($('prompt').textContent);
    event.target.textContent = 'コピーしました';
  } catch {
    getSelection().selectAllChildren($('prompt'));
    event.target.textContent = '選択しました。コピーしてください';
  }
});

// 練習問題の答え合わせ。全角の数字やカンマ、「円」などが付いていても読めるようにする
document.querySelectorAll('.drill').forEach(drill => {
  drill.querySelector('.drill-check').addEventListener('click', () => {
    const items = [...drill.querySelectorAll('.drill-item')];
    let n = 0;
    items.forEach(item => {
      const field = item.querySelector('input[type=text], input:checked'), p = item.querySelector('.answer');
      const value = (field?.value ?? '').normalize('NFKC').replace(/[^0-9.]/g, '');
      const ok = value !== '' && Number(value) === Number(item.dataset.answer);
      p.className = 'answer ' + (ok ? 'ok' : 'ng');
      p.textContent = value === '' ? '未回答です。' : ok ? '正解。' + item.dataset.why : 'もう一度。ヒントを見て、考え直してみましょう。';
      if (ok) n++;
    });
    drill.querySelector('.drill-score').textContent = `${items.length}問中 ${n}問正解`;
  });
});

$('quiz').addEventListener('submit', event => {
  event.preventDefault();
  const all = [...$('quiz').querySelectorAll('fieldset')];
  let n = 0;
  all.forEach(f => {
    const picked = f.querySelector('input:checked');
    const ok = picked && picked.value === f.dataset.answer;
    let a = f.querySelector('.answer');
    if (!a) { a = document.createElement('p'); f.appendChild(a); }
    a.className = 'answer ' + (ok ? 'ok' : 'ng');
    a.textContent = picked ? (ok ? '正解。' : '不正解。') + f.dataset.why : '未回答です。';
    if (ok) n++;
  });
  $('score').textContent = `${all.length}問中 ${n}問正解`;
});

// assets に画像を置くと、「画像を入れる場所」の枠が画像に置き換わる
document.querySelectorAll('.capture-pending').forEach(box => {
  const small = box.querySelector('small');
  const img = new Image();
  img.alt = box.querySelector('p').textContent;
  img.style.cssText = 'max-width:100%;height:auto';
  img.onload = () => box.replaceWith(img);
  img.src = small.dataset.src || small.textContent;
});
