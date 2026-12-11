/* ============ Phone Shop — thư viện dùng chung cho mọi trang ============ */
'use strict';

const SHOP_NAME = 'Flash Mobile';
const TOKEN_KEY = 'ps_token';
const USER_KEY = 'ps_user';

/* ---------- Chống XSS: mọi giá trị chèn vào html`...` đều được escape ---------- */
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const raw = (s) => new Raw(String(s));
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => {
    let s;
    if (v instanceof Raw) s = v.s;
    else if (Array.isArray(v)) s = v.map((x) => (x instanceof Raw ? x.s : esc(x))).join('');
    else s = esc(v);
    out += s + strings[i + 1];
  });
  return new Raw(out);
}
function render(el, content) { el.innerHTML = content instanceof Raw ? content.s : esc(content); }

/* ---------- Đăng nhập lưu trên trình duyệt ---------- */
const Auth = {
  token() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  user() { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } },
  role() { const u = this.user(); return u ? u.vaiTro : null; },
  save(token, user) { try { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch { /* bỏ qua */ } },
  setUser(user) { try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch { /* bỏ qua */ } },
  clear() { try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); } catch { /* bỏ qua */ } },
};

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/** Gọi REST API. opts.auth=false: không gửi token và không tự chuyển trang khi 401 (dùng cho đăng nhập). */
async function api(method, url, body, opts = {}) {
  const useAuth = opts.auth !== false;
  const headers = { Accept: 'application/json' };
  const token = Auth.token();
  if (useAuth && token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }

  let res;
  try { res = await fetch(url, { method, headers, body: payload }); }
  catch { throw new ApiError(0, 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }

  if (res.status === 204) return null;
  let data = null;
  const text = await res.text();
  if (text) { try { data = JSON.parse(text); } catch { /* không phải JSON */ } }

  if (!res.ok) {
    if (res.status === 401 && useAuth && token) {            // token hết hạn hoặc bị thu hồi
      Auth.clear();
      location.href = 'login.html?expired=1&next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search + location.hash);
    }
    throw new ApiError(res.status, (data && data.message) || 'Có lỗi xảy ra (mã ' + res.status + ').');
  }
  return data;
}
const GET = (u) => api('GET', u);
const POST = (u, b) => api('POST', u, b === undefined ? {} : b);
const PUT = (u, b) => api('PUT', u, b === undefined ? {} : b);
const DEL = (u) => api('DELETE', u);

/* ---------- Định dạng ---------- */
const nf = new Intl.NumberFormat('vi-VN');
const money = (n) => nf.format(Number(n) || 0) + ' ₫';
function fmtDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T00:00:00' : iso);
  return isNaN(d) ? '' : d.toLocaleDateString('vi-VN');
}
function isoToday() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function isoMonthStart() { return isoToday().slice(0, 8) + '01'; }

function statusClass(s) {
  return { 'Chờ duyệt': 'cho', 'Chờ xác nhận': 'cho', 'Đang giao': 'giao', 'Đã giao': 'xong', 'Đã xác nhận': 'xong', 'Đã hủy': 'huy' }[s] || 'huy';
}
const statusBadge = (s) => html`<span class="status ${statusClass(s)}">${s}</span>`;

const PLACEHOLDER_IMG = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><rect x="30" y="8" width="60" height="144" rx="10" fill="#dbe7fc" stroke="#1d4ec8" stroke-width="3"/><rect x="38" y="24" width="44" height="100" rx="3" fill="#fff" stroke="#bcd0f7" stroke-width="2"/><circle cx="60" cy="139" r="5" fill="none" stroke="#1d4ec8" stroke-width="2"/></svg>');
function imgSrc(v) {
  if (!v) return PLACEHOLDER_IMG;
  if (/^https?:\/\//i.test(v) || v.startsWith('/')) return v;
  return '/uploads/' + v;
}
// ảnh lỗi (tệp không tồn tại) → ảnh thay thế, chỉ thử một lần
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t && t.tagName === 'IMG' && !t.dataset.fallback) { t.dataset.fallback = '1'; t.src = PLACEHOLDER_IMG; }
}, true);

/* ---------- Thông báo nhanh ---------- */
function toast(message, type) {
  let box = document.querySelector('.toasts');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toasts';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    document.body.appendChild(box);
  }
  const t = document.createElement('div');
  t.className = 'toast' + (type === 'err' ? ' err' : '');
  t.textContent = message;
  box.appendChild(t);
  setTimeout(() => t.remove(), type === 'err' ? 6000 : 3500);
}
const errMsg = (e) => (e && e.message) || 'Có lỗi xảy ra.';
const fail = (e) => toast(errMsg(e), 'err');

/* ---------- Hộp thoại ---------- */
/**
 * showDialog({ title, body(Raw), submitLabel, onSubmit(form, dlg), wide, closeLabel })
 * onSubmit ném lỗi → hiện trong hộp thoại; chạy xong không lỗi → tự đóng.
 */
function showDialog({ title, body, submitLabel, onSubmit, wide, closeLabel }) {
  const dlg = document.createElement('dialog');
  dlg.className = 'dlg' + (wide ? ' wide' : '');
  dlg.innerHTML = html`
    <form class="dlg-form">
      <header><h2>${title}</h2><button type="button" class="icon-btn" data-close aria-label="Đóng">×</button></header>
      <div class="dlg-body">${body}</div>
      <p class="form-error" role="alert" hidden></p>
      <footer>
        <button type="button" class="btn ghost" data-close>${closeLabel || (submitLabel ? 'Hủy' : 'Đóng')}</button>
        ${submitLabel ? html`<button type="submit" class="btn primary">${submitLabel}</button>` : ''}
      </footer>
    </form>`.s;
  document.body.appendChild(dlg);
  const form = dlg.querySelector('form');
  const errBox = dlg.querySelector('.form-error');
  dlg.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!onSubmit) return;
    const btn = form.querySelector('button[type="submit"]');
    errBox.hidden = true;
    btn.disabled = true;
    try { await onSubmit(form, dlg); dlg.close(); }
    catch (err) { errBox.textContent = errMsg(err); errBox.hidden = false; dlg.querySelector('.dlg-body').scrollTop = 0; }
    finally { btn.disabled = false; }
  });
  dlg.showModal();
  const first = dlg.querySelector('input:not([type=hidden]), select, textarea');
  if (first) first.focus();
  return dlg;
}

/** Lấy giá trị form thành object; chuỗi rỗng → null, ô số → số. */
function formData(form) {
  const o = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'number') o[el.name] = el.value === '' ? null : Number(el.value);
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value.trim() === '' ? null : el.value.trim();
  }
  return o;
}

/* ---------- Khung trang: header, footer, kiểm tra quyền ---------- */
const ROLE_LABEL = { Admin: 'Quản trị', Staff: 'Nhân viên', Customer: 'Khách hàng' };

/* Dải thông tin phía trên cùng — sửa nội dung tại đây cho đúng cửa hàng */
const TOP_STRIP = ['Điện thoại chính hãng', 'Giá niêm yết rõ ràng', 'Số lượng cập nhật theo kho'];

const ICON = {
  menu: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  cart: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 7H6"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
};

function renderHeader(active) {
  const el = document.getElementById('site-header');
  if (!el) return;
  const u = Auth.user();
  const role = u && u.vaiTro;
  const showCart = !role || role === 'Customer';
  const cur = (id) => (active === id ? raw('aria-current="page"') : '');

  const menuItems = [];
  if (role === 'Customer') menuItems.push(html`<a href="account.html" ${cur('account')}>Đơn hàng của tôi</a>`);
  if (role === 'Staff' || role === 'Admin') menuItems.push(html`<a href="staff.html" ${cur('staff')}>Bán hàng</a>`);
  if (role === 'Admin') menuItems.push(html`<a href="admin.html" ${cur('admin')}>Quản trị</a>`);
  if (u) menuItems.push(html`<a href="account.html">Tài khoản</a>`);

  const right = u
    ? html`
      ${role === 'Staff' || role === 'Admin' ? html`<a class="hbtn" href="${role === 'Admin' ? 'admin.html' : 'staff.html'}">${role === 'Admin' ? 'Quản trị' : 'Bán hàng'}</a>` : ''}
      <div class="dd user-dd">
        <button type="button" class="hbtn" id="user-btn" aria-expanded="false" aria-haspopup="true">${raw(ICON.user)}<span class="hide-sm">${u.hoTen}</span></button>
        <div class="dd-menu right" id="user-menu" hidden>
          <p class="dd-who">${u.hoTen}<br><span>${ROLE_LABEL[role] || role}</span></p>
          ${menuItems}
          <button type="button" id="logout-btn">Đăng xuất</button>
        </div>
      </div>`
    : html`<a class="hbtn solid" href="login.html" ${cur('login')}>${raw(ICON.user)}Đăng nhập</a>
           <a class="hbtn" href="register.html" ${cur('register')}>Đăng ký</a>`;

  el.className = 'site-header';
  el.innerHTML = html`
    <div class="strip"><div class="wrap">${TOP_STRIP.map((t) => html`<span>${t}</span>`)}</div></div>
    <div class="wrap hmain">
      <a class="brand" href="index.html" aria-label="${SHOP_NAME} — trang chủ"><img src="img/logo.png" alt="Flash Mobile — Chớp deal công nghệ"></a>
      <div class="dd cat-dd">
        <button type="button" class="hbtn" id="cat-btn" aria-expanded="false" aria-haspopup="true">${raw(ICON.menu)}<span class="hide-sm">Danh mục</span></button>
        <div class="dd-menu" id="cat-menu" hidden><a href="index.html">Tất cả điện thoại</a></div>
      </div>
      <form class="hsearch" id="header-search" action="index.html" method="get" role="search">
        <label class="sr-only" for="q">Tìm điện thoại</label>
        <input id="q" name="q" type="search" placeholder="Bạn muốn mua gì hôm nay?" autocomplete="off">
        <button type="submit" aria-label="Tìm kiếm">${raw(ICON.search)}</button>
      </form>
      <div class="hright">
        ${showCart ? html`<a class="hbtn" href="cart.html" ${cur('cart')}>${raw(ICON.cart)}<span class="hide-sm">Giỏ hàng</span><span class="cart-count" id="cart-count" hidden>0</span></a>` : ''}
        ${right}
      </div>
    </div>`.s;

  // menu thả xuống: bấm ngoài hoặc Esc để đóng
  const dds = [...el.querySelectorAll('.dd')];
  const closeAll = (except) => dds.forEach((d) => {
    if (d === except) return;
    const m = d.querySelector('.dd-menu'), b = d.querySelector('button');
    if (m) m.hidden = true;
    if (b) b.setAttribute('aria-expanded', 'false');
  });
  dds.forEach((d) => {
    const b = d.querySelector('button'), m = d.querySelector('.dd-menu');
    b.addEventListener('click', () => {
      const open = m.hidden;
      closeAll(d);
      m.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('#site-header .dd')) closeAll(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });

  const out = document.getElementById('logout-btn');
  if (out) out.addEventListener('click', () => { Auth.clear(); location.href = 'index.html'; });

  // danh mục lấy từ API
  GET('/api/categories').then((cats) => {
    const m = document.getElementById('cat-menu');
    if (m) m.innerHTML = html`<a href="index.html">Tất cả điện thoại</a>${cats.map((c) => html`<a href="index.html?categoryId=${c.maDanhMuc}">${c.tenDanhMuc}</a>`)}`.s;
  }).catch(() => {});

  if (role === 'Customer') refreshCartCount();
}

/* Thông tin liên hệ ở chân trang — sửa số điện thoại, đường dẫn mạng xã hội cho đúng cửa hàng */
const CONTACT = {
  hours: '8:30 - 21:00',
  lines: [
    ['Hỗ trợ bán hàng', '0900 000 001'],
    ['Doanh nghiệp & Đối tác', '0900 000 002'],
    ['Hỗ trợ kỹ thuật', '0900 000 003'],
    ['Khiếu nại, góp ý', '0900 000 004'],
  ],
  social: [['Facebook', '#', 'img/social/facebook.svg'], ['Zalo', '#', 'img/social/zalo.svg'], ['YouTube', '#', 'img/social/youtube.svg'], ['TikTok', '#', 'img/social/tiktok.svg']],
  policies: ['Hướng dẫn thanh toán', 'Hướng dẫn đặt hàng', 'Quy định đổi mới sản phẩm', 'Quy định bảo hành - đổi trả', 'Quy định giao hàng tận nơi'],
  about: ['Giới thiệu', 'Tuyển dụng', 'Điều khoản sử dụng', 'Chính sách chất lượng', 'Bảo mật thông tin'],
  payments: ['Thẻ ATM', 'VISA', 'Mastercard'],
};

function renderFooter() {
  const el = document.getElementById('site-footer');
  if (!el) return;
  el.className = 'site-footer';
  const list = (arr) => html`<ul>${arr.map((t) => html`<li><a href="#">${t}</a></li>`)}</ul>`;
  el.innerHTML = html`
    <div class="wrap">
      <div class="ft-grid">
        <section>
          <h2>Kết nối với ${SHOP_NAME}</h2>
          <div class="ft-social">${CONTACT.social.map(([n, u, ic]) => html`<a href="${u}" aria-label="${n}" title="${n}"><img src="${ic}" alt="" width="38" height="38"></a>`)}</div>
          <p class="ft-hotline">TỔNG ĐÀI HỖ TRỢ <span>(${CONTACT.hours})</span></p>
          ${CONTACT.lines.map(([k, v]) => html`<p class="ft-line">${k}: <a href="tel:${v.replace(/\s/g, '')}">${v}</a></p>`)}
        </section>
        <section><h2>Chính sách</h2>${list(CONTACT.policies)}</section>
        <section><h2>Về chúng tôi</h2>${list(CONTACT.about)}</section>
        <section>
          <h2>Hỗ trợ thanh toán</h2>
          <div class="ft-pay">${CONTACT.payments.map((t) => html`<span>${t}</span>`)}</div>
        </section>
      </div>
      <p class="ft-copy">© ${new Date().getFullYear()} ${SHOP_NAME}. Điện thoại chính hãng.</p>
    </div>`.s;
}

async function refreshCartCount() {
  try {
    const cart = await GET('/api/cart');
    const b = document.getElementById('cart-count');
    if (b) { b.textContent = cart.tongSoLuong; b.hidden = cart.tongSoLuong === 0; }
  } catch { /* không quan trọng */ }
}

/**
 * Bắt buộc đăng nhập và đúng vai trò. Trả về true nếu được phép xem trang.
 * Chưa đăng nhập → chuyển tới trang đăng nhập; sai vai trò → báo không có quyền.
 */
function requireRole(roles, mountId) {
  const u = Auth.user();
  if (!u || !Auth.token()) {
    location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search + location.hash);
    return false;
  }
  if (roles && !roles.includes(u.vaiTro)) {
    const m = document.getElementById(mountId || 'app');
    render(m, html`<div class="wrap narrow denied"><div class="empty" role="alert">
      <strong>Bạn không có quyền truy cập trang này</strong>
      Tài khoản ${u.tenDangNhap} thuộc vai trò ${ROLE_LABEL[u.vaiTro] || u.vaiTro}.
      <div><a class="btn primary" href="index.html">Về cửa hàng</a></div></div></div>`);
    return false;
  }
  return true;
}

/** Trang đích sau khi đăng nhập: ưu tiên ?next= (chỉ nhận tên tệp nội bộ), nếu không thì theo vai trò. */
function landingFor(user) {
  const next = new URLSearchParams(location.search).get('next');
  if (next && /^[A-Za-z0-9_\-]+\.html([?#][^\s]*)?$/.test(next)) {
    const page = next.split(/[?#]/)[0];
    const ok = (page === 'admin.html' && user.vaiTro === 'Admin')
      || (page === 'staff.html' && (user.vaiTro === 'Staff' || user.vaiTro === 'Admin'))
      || (page !== 'admin.html' && page !== 'staff.html' && (page !== 'cart.html' || user.vaiTro === 'Customer'));
    if (ok) return next;
  }
  if (user.vaiTro === 'Admin') return 'admin.html';
  if (user.vaiTro === 'Staff') return 'staff.html';
  return 'index.html';
}

function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/** Thêm vào giỏ từ bất kỳ trang nào. */
async function addToCart(productId, qty) {
  const role = Auth.role();
  if (!role) {
    location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
    return false;
  }
  if (role !== 'Customer') { toast('Chỉ tài khoản khách hàng mới có giỏ hàng.', 'err'); return false; }
  try {
    await POST('/api/cart/items', { maSanPham: productId, soLuong: qty || 1 });
    toast('Đã thêm vào giỏ hàng.');
    refreshCartCount();
    return true;
  } catch (e) { fail(e); return false; }
}

function stockLabel(n) {
  if (n <= 0) return html`<span class="stock out">Hết hàng</span>`;
  if (n <= 5) return html`<span class="stock low">Chỉ còn ${n}</span>`;
  return html`<span class="stock ok">Còn hàng</span>`;
}

document.addEventListener('DOMContentLoaded', renderFooter);

/* ---------- Nút hiện/ẩn mật khẩu: tự gắn cho mọi ô type="password" (kể cả trong hộp thoại tạo sau) ---------- */
const EYE_ON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18 18 0 0 1 4.1-5M9.9 5.2A9.6 9.6 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

function addPasswordToggles(root) {
  (root || document).querySelectorAll('input[type="password"]:not([data-eye])').forEach((inp) => {
    inp.dataset.eye = '1';
    const wrap = document.createElement('div');
    wrap.className = 'pw-wrap';
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pw-toggle';
    btn.setAttribute('aria-label', 'Hiện mật khẩu');
    btn.setAttribute('aria-pressed', 'false');
    btn.innerHTML = EYE_ON;
    btn.addEventListener('click', () => {
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = show ? EYE_OFF : EYE_ON;
      btn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      btn.setAttribute('aria-pressed', String(show));
      inp.focus();
    });
    wrap.appendChild(btn);
  });
}
document.addEventListener('DOMContentLoaded', () => {
  addPasswordToggles();
  new MutationObserver(() => addPasswordToggles()).observe(document.body, { childList: true, subtree: true });
});
