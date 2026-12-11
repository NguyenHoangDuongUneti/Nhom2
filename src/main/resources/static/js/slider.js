/* Banner trượt tự động: 3 giây/ảnh, dừng khi rê chuột hoặc focus, có nút và chấm điều hướng */
'use strict';
const SLIDER_MS = 3000;
// Sửa danh sách này để đổi banner: img = ảnh trong img/banners/, href = trang đích (có thể để trống)
const SLIDES = [
  { img: 'img/banners/banner1.jpg', alt: 'Săn deal chớp nhoáng', href: 'index.html' },
  { img: 'img/banners/banner2.jpg', alt: 'Phụ kiện giá tốt', href: 'index.html' },
  { img: 'img/banners/banner3.jpg', alt: 'Thu cũ đổi mới', href: 'index.html' },
];

(function initSlider() {
  const root = document.getElementById('slider');
  if (!root || !SLIDES.length) return;
  const n = SLIDES.length;
  root.innerHTML = html`
    <div class="sl-track">${SLIDES.map((s, i) => html`
      <div class="sl-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${n}">
        ${s.href ? raw('<a href="' + esc(s.href) + '">') : ''}<img src="${s.img}" alt="${s.alt}" ${i ? raw('loading="lazy"') : ''}>${s.href ? raw('</a>') : ''}
      </div>`)}</div>
    <button type="button" class="sl-nav prev" aria-label="Ảnh trước">‹</button>
    <button type="button" class="sl-nav next" aria-label="Ảnh sau">›</button>
    <div class="sl-dots">${SLIDES.map((s, i) => html`<button type="button" data-i="${i}" aria-label="Ảnh ${i + 1}"></button>`)}</div>`.s;

  const track = root.querySelector('.sl-track');
  const dots = [...root.querySelectorAll('.sl-dots button')];
  let cur = 0, timer = null;

  function go(i) {
    cur = (i + n) % n;
    track.style.transform = 'translateX(' + (-100 * cur) + '%)';
    dots.forEach((d, k) => d.setAttribute('aria-current', String(k === cur)));
  }
  function stop() { clearInterval(timer); timer = null; }
  function start() { if (n < 2 || timer) return; timer = setInterval(() => go(cur + 1), SLIDER_MS); }

  root.querySelector('.prev').addEventListener('click', () => go(cur - 1));
  root.querySelector('.next').addEventListener('click', () => go(cur + 1));
  dots.forEach((d) => d.addEventListener('click', () => go(Number(d.dataset.i))));
  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', start);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', start);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  if (n < 2) root.classList.add('single');
  go(0); start();
})();
