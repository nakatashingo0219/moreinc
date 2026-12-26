'use strict';
const $ = id => document.getElementById(id);
const sorters = [...document.querySelectorAll('.sorter select')];
function sort() {
  let n = 0;
  sorters.forEach(select => {
    const ok = select.value === select.dataset.answer, p = select.parentElement.querySelector('.answer');
    p.textContent = !select.value ? '' : ok ? '正解' : 'もう一度考えてみましょう';
    p.className = 'answer ' + (ok ? 'ok' : 'ng');
    if (ok) n++;
  });
  $('sorted').textContent = n === sorters.length ? '6つとも正解です。2つの目安の違いがつかめました。' : `${sorters.length}つ中 ${n}つ正解`;
}
sorters.forEach(select => select.addEventListener('change', sort));
sort();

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

// 画像を押すと、大きく表示する(スマホでは横に動かして見る)
const viewer = document.createElement('dialog');
viewer.className = 'shot-viewer';
viewer.innerHTML = '<button type="button">閉じる ×</button><div><img alt=""></div>';
viewer.addEventListener('click', event => { if (event.target.tagName !== 'IMG') viewer.close(); });
document.body.append(viewer);

// assets に画像を置くと、「画像を入れる場所」の枠が画像に置き換わる
document.querySelectorAll('.capture-pending').forEach(box => {
  const small = box.querySelector('small');
  const img = new Image();
  img.alt = box.querySelector('p').textContent;
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'shot';
  zoom.append(img);
  zoom.addEventListener('click', () => {
    viewer.querySelector('img').src = img.src;
    viewer.querySelector('img').alt = img.alt;
    viewer.showModal();
  });
  img.onload = () => box.replaceWith(zoom);
  img.src = small.dataset.src || small.textContent;
});
