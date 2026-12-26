'use strict';
const $ = id => document.getElementById(id);
const yen = n => Math.round(n).toLocaleString('ja-JP') + '円';

function calc() {
  const [b, p, c, v, s] = ['budget', 'profit', 'cpc', 'cvr', 'close'].map(i => parseFloat($(i).value));
  if (![b, p, c, v, s].every(Number.isFinite) || b <= 0 || c <= 0 || p < 0 || v < 0 || s < 0) {
    $('result').textContent = 'すべての欄に数字を入れてください（広告費とクリック単価は1以上）。';
    return;
  }
  const orders = b / c * v / 100 * s / 100, gross = orders * p, roi = Math.round((gross - b) / b * 100);
  const need = p > 0 && s > 0 ? c / (p * s / 100) * 100 : null;
  $('result').innerHTML = `注文数 約<strong>${orders.toFixed(1)}件</strong>　粗利 <strong>${yen(gross)}</strong>　ROI <strong style="color:${roi < 0 ? '#b42318' : '#067647'}">${roi}%</strong><br>` +
    `1日の平均予算の目安：${yen(b / 30.4)}` + (need === null ? '' : `<br>赤字にならないために必要な購入率・問い合わせ率：${need.toFixed(1)}%以上`);
}
if ($('budget')) {
  ['budget', 'profit', 'cpc', 'cvr', 'close'].forEach(i => $(i).addEventListener('input', calc));
  calc();
}

$('copy')?.addEventListener('click', async event => {
  try {
    await navigator.clipboard.writeText($('prompt').textContent);
    event.target.textContent = 'コピーしました';
  } catch {
    getSelection().selectAllChildren($('prompt'));
    event.target.textContent = '選択しました。コピーしてください';
  }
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
