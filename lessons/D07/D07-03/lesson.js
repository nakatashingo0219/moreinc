'use strict';
const $ = id => document.getElementById(id);
// 数え方は公式ヘルプの考え方(販売は全件、見込み客の獲得は初回のみ)に合わせる
const ACTIONS = {
  buy: { name: '注文の完了', count: '全件', why: '1件ごとに売上になるため' },
  form: { name: 'お問い合わせ・資料請求の送信', count: '初回のみ', why: '同じ人が何回送っても、見込みのお客様は1人のため' },
  reserve: { name: '予約の完了', count: '初回のみ', why: '新しいお客様の人数を知りたい場合。予約1件ごとに売上を見たいなら「全件」' },
  tel: { name: '電話番号のタップ', count: '初回のみ', why: '同じ人のかけ直しを、重ねて数えないため' },
  view: { name: 'ページの閲覧', count: '初回のみ', why: '同じ人が何回見ても、1件とするため' }
};
function design() {
  const key = $('action').value, a = ACTIONS[key], isGoal = $('goal').value === 'yes';
  const when = key === 'tel' ? '電話番号のリンクがクリックされたとき'
    : key === 'view' ? '見てほしいページが表示されたとき'
    : $('thanks').value === 'yes' ? 'サンクスページが表示されたとき'
    : 'まず、サンクスページを作れないか制作会社に相談する';
  const notes = [];
  if (key === 'view' && isGoal) notes.push('ページを見ただけでは成果と言えないので、サブをすすめます。');
  if (key === 'tel') notes.push('タップの数です。実際に通話したかどうかは分かりません。');
  $('design').innerHTML = `<strong>${a.name}</strong><br>メイン／サブ：<strong>${isGoal && key !== 'view' ? 'メイン' : 'サブ'}</strong><br>` +
    `数え方：<strong>${a.count}</strong>（${a.why}）<br>いつ数えるか：<strong>${when}</strong>` + notes.map(n => `<br>⚠️ ${n}`).join('');
}
['action', 'goal', 'thanks'].forEach(i => $(i).addEventListener('change', design));
design();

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
