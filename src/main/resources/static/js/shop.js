/* Trang chủ: tìm kiếm, lọc theo thương hiệu và khoảng giá */
'use strict';
renderHeader('shop');

const els = {
  q: document.getElementById('q'),
  price: document.getElementById('price'),
  sort: document.getElementById('sort'),
  list: document.getElementById('list'),
  count: document.getElementById('count'),
};
let categoryId = '';
let categories = [];
let firstLoad = true;
let seq = 0;      // bỏ qua kết quả của lần tìm cũ nếu có lần tìm mới hơn

function readUrl() {
  const p = new URLSearchParams(location.search);
  els.q.value = p.get('q') || '';
  els.sort.value = p.get('sort') || 'newest';
  categoryId = p.get('categoryId') || '';
  const min = p.get('minPrice') || '', max = p.get('maxPrice') || '';
  const key = min || max ? min + '-' + max : '';
  els.price.value = [...els.price.options].some((o) => o.value === key) ? key : '';
}

function writeUrl() {
  const p = new URLSearchParams();
  if (els.q.value.trim()) p.set('q', els.q.value.trim());
  if (categoryId) p.set('categoryId', categoryId);
  const [min, max] = els.price.value ? els.price.value.split('-') : ['', ''];
  if (min) p.set('minPrice', min);
  if (max) p.set('maxPrice', max);
  if (els.sort.value !== 'newest') p.set('sort', els.sort.value);
  const qs = p.toString();
  history.replaceState(null, '', qs ? '?' + qs : location.pathname);
  return p;
}

function card(p) {
  const out = p.soLuongTon <= 0;
  return html`
    <article class="card">
      <a class="card-img" href="product.html?id=${p.maSanPham}" tabindex="-1" aria-hidden="true">
        <img src="${imgSrc(p.hinhAnh)}" alt="" loading="lazy">
      </a>
      <div class="card-body">
        <p class="brand-name">${p.tenDanhMuc}</p>
        <h3><a href="product.html?id=${p.maSanPham}">${p.tenSanPham}</a></h3>
        <div class="card-foot">
          <span class="price-tag">${money(p.giaBan)}</span>
          ${stockLabel(p.soLuongTon)}
        </div>
        <button type="button" class="btn primary block" data-add="${p.maSanPham}" ${out ? raw('disabled') : ''}>
          ${out ? 'Hết hàng' : 'Thêm vào giỏ'}
        </button>
      </div>
    </article>`;
}

async function load() {
  const my = ++seq;
  const p = writeUrl();
  try {
    const items = await GET('/api/products?' + p.toString());
    if (my !== seq) return;
    const cat = categories.find((c) => String(c.maDanhMuc) === String(categoryId));
    render(els.count, html`${items.length ? items.length + ' điện thoại' : ''}${cat ? html` · Thương hiệu ${cat.tenDanhMuc} <a href="index.html" id="clear-brand">Bỏ lọc</a>` : ''}`);
    if (!items.length) {
      render(els.list, html`<div class="empty" style="grid-column:1/-1">
        <strong>Không tìm thấy điện thoại phù hợp</strong>
        Thử bỏ bớt bộ lọc hoặc tìm bằng từ khóa khác.
        <div><button type="button" class="btn" id="reset">Xóa bộ lọc</button></div></div>`);
    } else {
      render(els.list, html`${items.map(card)}`);
    }
    if (firstLoad) { firstLoad = false; setTimeout(() => els.list.classList.remove('fresh'), 900); }
  } catch (e) {
    if (my !== seq) return;
    render(els.list, html`<div class="empty" style="grid-column:1/-1" role="alert"><strong>Không tải được danh sách</strong>${errMsg(e)}
      <div><button type="button" class="btn" id="retry">Thử lại</button></div></div>`);
  }
}

els.q.addEventListener('input', debounce(load, 300));
document.getElementById('header-search').addEventListener('submit', (e) => { e.preventDefault(); load(); });
els.price.addEventListener('change', load);
els.sort.addEventListener('change', load);

els.count.addEventListener('click', (e) => {
  if (!e.target.closest('#clear-brand')) return;
  e.preventDefault();
  categoryId = '';
  load();
});

els.list.addEventListener('click', async (e) => {
  const add = e.target.closest('[data-add]');
  if (add) {
    add.disabled = true;
    const ok = await addToCart(Number(add.dataset.add), 1);
    add.disabled = false;
    if (ok) load();      // cập nhật số lượng còn lại
    return;
  }
  if (e.target.closest('#reset')) {
    els.q.value = ''; els.price.value = ''; els.sort.value = 'newest'; categoryId = '';
    load();
  }
  if (e.target.closest('#retry')) load();
});

(async function init() {
  readUrl();
  try { categories = await GET('/api/categories'); } catch { categories = []; }
  load();
})();
