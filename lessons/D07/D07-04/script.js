'use strict';
// 各項目のURLだけ変更できます。YouTube共有URL・通常URL・埋め込みURL、ローカルMP4に対応。
// Example: bookmark: 'assets/videos/bookmark.mp4'
const VIDEO_SOURCES = {
  bookmark: '', login: '', home: '', create: '',
  template: '', text: '', photo: '', layout: '', download: ''
};

function youtubeId(source) {
  try {
    const url = new URL(source);
    const host = url.hostname.toLowerCase();
    let id = null;
    if (host === 'youtu.be') id = url.pathname.split('/')[1];
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(host)) {
      id = url.pathname === '/watch' ? url.searchParams.get('v') :
        /^\/(?:embed|shorts)\//.test(url.pathname) ? url.pathname.split('/')[2] : null;
    }
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

document.querySelectorAll('.video-card').forEach(card => {
  const id = card.dataset.videoId;
  const source = VIDEO_SOURCES[id];
  const preview = card.querySelector('.video-preview');
  if (source) {
    const youtube = youtubeId(source);
    let player;
    if (youtube) {
      player = document.createElement('iframe');
      player.src = `https://www.youtube.com/embed/${youtube}?autoplay=0&playsinline=1&fs=1&rel=0`;
      player.title = card.querySelector('h3').textContent + ' — YouTube動画';
      player.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      player.referrerPolicy = 'strict-origin-when-cross-origin';
    } else {
      player = document.createElement('video');
      player.controls = true;
      player.preload = 'metadata';
      player.playsInline = true;
      player.src = source;
      player.setAttribute('aria-label', card.querySelector('h3').textContent);
    }
    preview.classList.add('video-preview--player');
    preview.replaceChildren(player);
    // Keep instructions accessible even after the recorded video is added.
    const guide = card.querySelector('.video-guide');
    guide.hidden = false;
    guide.querySelector('.notice').textContent = '動画を一時停止しながら、次の操作を進めましょう。';
  } else {
    const button = card.querySelector('.play');
    const guide = document.getElementById(button.getAttribute('aria-controls'));
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', `${card.querySelector('h3').textContent}の操作手順を${open ? '閉じる' : '開く'}`);
      button.firstElementChild.textContent = open ? '−' : '▶';
      guide.hidden = !open;
    });
  }
});

const completionChecks = [...document.querySelectorAll('.completion-check')];
function updateProgress() {
  const count = completionChecks.filter(input => input.checked).length;
  const total = completionChecks.length;
  document.getElementById('side-progress').max = total;
  document.getElementById('side-count').textContent = `${count} / ${total}`;
  document.getElementById('side-progress').value = count;
  document.getElementById('check-count').textContent = `${count} / ${total} 達成`;
  document.getElementById('completion-message').textContent = count === total
    ? '今日のチェックがすべて完了しました。おつかれさまでした！ 最後に今日の学びを振り返りましょう。' : '';
}
completionChecks.forEach(input => input.addEventListener('change', updateProgress));
updateProgress();

const menu = document.getElementById('menu-toggle');
const sidebar = document.getElementById('sidebar');
function closeMenu() {
  sidebar.classList.remove('is-open');
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  sidebar.classList.toggle('is-open', open);
});
sidebar.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!sidebar.contains(event.target) && !menu.contains(event.target)) closeMenu();
});
window.matchMedia('(min-width: 769px)').addEventListener('change', closeMenu);

const dialog = document.getElementById('lesson-dialog');
document.querySelectorAll('.unavailable').forEach(button => {
  button.addEventListener('click', () => {
    document.getElementById('dialog-title').textContent = button.dataset.lesson;
    dialog.showModal();
  });
});
dialog.querySelectorAll('.dialog-close, .dialog-dismiss').forEach(button => {
  button.addEventListener('click', () => dialog.close());
});
// Native details/summary supports mouse, Enter and Space without JavaScript.

// The screenshot file is unannotated; numbered pins are HTML/CSS overlays.
// v11: 拡大ダイアログがないページ(DAY4 など)でも、この先の処理が止まらないようにした。
// ボタンの aria-controls に書いたダイアログを開くので、1ページに複数あっても使える。
document.querySelectorAll('.screen-enlarge').forEach(button => {
  const target = document.getElementById(button.getAttribute('aria-controls'));
  if (!target) return;
  button.addEventListener('click', () => target.showModal());
  const close = target.querySelector('.screen-close');
  if (close) close.addEventListener('click', () => target.close());
});

// 「困ったとき」ボタン: どこからでも、今の場所のまま開く。中身はページ下部の「困ったときは」(#help)の項目を写して表示する。
const helpFab = document.getElementById('help-fab');
const helpDialog = document.getElementById('help-dialog');
if (helpFab && helpDialog) {
  const helpBody = helpDialog.querySelector('.help-dialog-body');
  helpFab.addEventListener('click', () => {
    if (!helpBody.childElementCount) {
      document.querySelectorAll('#help details').forEach(item => {
        const copy = item.cloneNode(true);
        copy.open = false;
        helpBody.appendChild(copy);
      });
    }
    helpDialog.showModal();
  });
  helpDialog.querySelector('.help-dialog-close').addEventListener('click', () => helpDialog.close());
  helpDialog.addEventListener('click', event => { if (event.target === helpDialog) helpDialog.close(); });
  helpDialog.addEventListener('close', () => helpFab.focus());
}

// 操作動画: 大きな再生ボタンを重ね、帯に動画の長さを出す。読み込めないときは、下の手順で進めるよう案内する。
// JS が動かない環境では、ブラウザ標準の再生ボタンだけで再生できる(ボタンはここで足すため)。
document.querySelectorAll('.lesson-video').forEach(fig => {
  const video = fig.querySelector('video');
  const frame = fig.querySelector('.video-frame');
  if (!video || !frame) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'video-play';
  button.setAttribute('aria-label', '操作動画を再生する');
  button.innerHTML = '<span class="video-play-icon" aria-hidden="true"></span><span class="video-play-label">再生する</span>';
  frame.appendChild(button);
  fig.classList.add('is-enhanced');
  // 再生前は標準の操作バーを隠し、大きな再生ボタンだけにする(小さい画面で重ならないように)。再生したら操作バーを出す
  video.controls = false;
  const label = button.querySelector('.video-play-label');

  const duration = fig.querySelector('.video-duration');
  const showDuration = () => {
    if (!duration || !isFinite(video.duration)) return;
    const s = Math.max(1, Math.round(video.duration));
    duration.textContent = `約${s >= 60 ? Math.floor(s / 60) + '分' + (s % 60 ? (s % 60) + '秒' : '') : s + '秒'} · `;
  };
  const showError = () => {
    if (fig.classList.contains('is-error')) return;
    fig.classList.add('is-error');
    video.controls = true;
    button.remove();
    const note = document.createElement('p');
    note.className = 'video-error';
    note.textContent = '動画を読み込めませんでした。下の手順を見ながら進めてください。';
    frame.appendChild(note);
  };

  if (video.readyState >= 1) showDuration();
  video.addEventListener('loadedmetadata', showDuration);
  video.addEventListener('error', showError);
  if (video.error) showError();
  button.addEventListener('click', () => {
    const p = video.play();
    if (p && p.catch) p.catch(() => {});
  });
  video.addEventListener('play', () => {
    fig.classList.add('is-playing', 'is-started');
    video.controls = true;
    fig.classList.remove('is-ended');
    label.textContent = '再生する';
    button.setAttribute('aria-label', '操作動画を再生する');
  });
  video.addEventListener('pause', () => fig.classList.remove('is-playing'));
  video.addEventListener('ended', () => {
    fig.classList.remove('is-playing');
    fig.classList.add('is-ended');
    label.textContent = 'もう一度見る';
    button.setAttribute('aria-label', '操作動画をもう一度見る');
  });
});
