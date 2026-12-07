/* ============ Phone Shop — thư viện dùng chung cho mọi trang ============ */
'use strict';

const SHOP_NAME = 'Phone Shop';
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
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 160"><rect x="30" y="8" width="60" height="144" rx="10" fill="#dcebe9" stroke="#14645f" stroke-width="3"/><rect x="38" y="24" width="44" height="100" rx="3" fill="#fff" stroke="#b9d6d2" stroke-width="2"/><circle cx="60" cy="139" r="5" fill="none" stroke="#14645f" stroke-width="2"/></svg>');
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

function renderHeader(active) {
  const el = document.getElementById('site-header');
  if (!el) return;
  const u = Auth.user();
  const role = u && u.vaiTro;
  const link = (id, href, text, extra) =>
    html`<a href="${href}" ${active === id ? raw('aria-current="page"') : ''}>${text}${extra || ''}</a>`;
  const items = [link('shop', 'index.html', 'Cửa hàng')];
  if (role === 'Customer') {
    items.push(link('cart', 'cart.html', 'Giỏ hàng', raw('<span class="cart-count" id="cart-count" hidden>0</span>')));
    items.push(link('account', 'account.html', 'Đơn hàng của tôi'));
  }
  if (role === 'Staff' || role === 'Admin') items.push(link('staff', 'staff.html', 'Bán hàng'));
  if (role === 'Admin') items.push(link('admin', 'admin.html', 'Quản trị'));
  if (u) {
    if (role !== 'Customer') items.push(link('account', 'account.html', 'Tài khoản'));
    items.push(html`<span class="who">${u.hoTen} (${ROLE_LABEL[role] || role})</span>`);
    items.push(html`<button class="linklike" type="button" id="logout-btn">Đăng xuất</button>`);
  } else {
    items.push(link('login', 'login.html', 'Đăng nhập'));
    items.push(link('register', 'register.html', 'Đăng ký'));
  }
  el.className = 'site-header';
  el.innerHTML = html`
    <div class="wrap">
      <a class="brand" href="index.html">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M10.5 18.5h3"/></svg>
        ${SHOP_NAME}
      </a>
      <nav class="nav" aria-label="Điều hướng chính">${items}</nav>
    </div>`.s;
  const out = document.getElementById('logout-btn');
  if (out) out.addEventListener('click', () => { Auth.clear(); location.href = 'index.html'; });
  if (role === 'Customer') refreshCartCount();
}

function renderFooter() {
  const el = document.getElementById('site-footer');
  if (!el) return;
  el.className = 'site-footer';
  el.innerHTML = html`<div class="wrap">© ${new Date().getFullYear()} ${SHOP_NAME}. Điện thoại chính hãng.</div>`.s;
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
