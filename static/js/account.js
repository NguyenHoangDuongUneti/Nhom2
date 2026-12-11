/* Tài khoản: lịch sử mua hàng (khách), thông tin cá nhân, đổi mật khẩu */
'use strict';
renderHeader('account');
const app = document.getElementById('app');
const isCustomer = Auth.role() === 'Customer';
let tab = isCustomer ? 'orders' : 'profile';

function orderCard(o) {
  return html`
    <details class="order">
      <summary>
        <strong>Đơn #${o.maHoaDon}</strong>
        <span class="muted small">${fmtDateTime(o.ngayLap)}</span>
        ${statusBadge(o.trangThai)}
        <span class="grow"></span>
        <span class="num"><strong>${money(o.tongTien)}</strong></span>
      </summary>
      <div class="order-body">
        <dl class="kv">
          <dt>Người nhận</dt><dd>${o.tenNguoiNhan || ''}, ${o.soDienThoaiNhan || ''}</dd>
          <dt>Địa chỉ</dt><dd>${o.diaChiGiao || ''}</dd>
          ${o.ghiChu ? html`<dt>Ghi chú</dt><dd>${o.ghiChu}</dd>` : ''}
        </dl>
        <div class="table-wrap"><table class="data">
          <thead><tr><th>Sản phẩm</th><th class="right">Đơn giá</th><th class="right">SL</th><th class="right">Thành tiền</th></tr></thead>
          <tbody>${o.items.map((i) => html`<tr><td>${i.tenSanPham}</td><td class="right num">${money(i.donGia)}</td><td class="right num">${i.soLuong}</td><td class="right num">${money(i.thanhTien)}</td></tr>`)}</tbody>
        </table></div>
      </div>
    </details>`;
}

async function drawOrders(mount) {
  render(mount, html`<p class="pending">Đang tải đơn hàng...</p>`);
  try {
    const orders = await GET('/api/orders');
    if (!orders.length) {
      render(mount, html`<div class="empty"><strong>Bạn chưa có đơn hàng nào</strong>Đơn bạn đặt sẽ hiện ở đây cùng trạng thái giao hàng.
        <div><a class="btn primary" href="index.html">Xem điện thoại</a></div></div>`);
      return;
    }
    render(mount, html`${orders.map(orderCard)}`);
  } catch (e) { render(mount, html`<div class="form-error" role="alert">${errMsg(e)}</div>`); }
}

async function drawProfile(mount) {
  let me;
  try { me = await GET('/api/me'); } catch (e) { render(mount, html`<div class="form-error" role="alert">${errMsg(e)}</div>`); return; }
  render(mount, html`
    <form id="profile" class="panel" novalidate>
      <h2>Thông tin cá nhân</h2>
      <p id="p-msg" role="status" hidden></p>
      <div class="form-grid">
        <div class="field"><label for="tdn">Tên đăng nhập</label><input id="tdn" value="${me.tenDangNhap}" disabled></div>
        <div class="field"><label for="hoTen">Họ và tên</label><input id="hoTen" name="hoTen" required maxlength="100" value="${me.hoTen}"></div>
        <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" required maxlength="100" value="${me.email}"></div>
        <div class="field"><label for="soDienThoai">Số điện thoại</label><input id="soDienThoai" name="soDienThoai" type="tel" pattern="[0-9+]{8,15}" value="${me.soDienThoai || ''}"></div>
        <div class="field full"><label for="diaChi">Địa chỉ</label><input id="diaChi" name="diaChi" maxlength="255" value="${me.diaChi || ''}"></div>
      </div>
      <button class="btn primary" type="submit">Lưu thông tin</button>
    </form>
    <form id="password" class="panel" style="margin-top:20px" novalidate>
      <h2>Đổi mật khẩu</h2>
      <p id="w-msg" role="status" hidden></p>
      <div class="form-grid">
        <div class="field full"><label for="matKhauCu">Mật khẩu hiện tại</label><input id="matKhauCu" name="matKhauCu" type="password" autocomplete="current-password" required></div>
        <div class="field"><label for="matKhauMoi">Mật khẩu mới <span class="hint">(ít nhất 6 ký tự)</span></label><input id="matKhauMoi" name="matKhauMoi" type="password" autocomplete="new-password" required minlength="6" maxlength="100"></div>
        <div class="field"><label for="matKhauMoi2">Nhập lại mật khẩu mới</label><input id="matKhauMoi2" type="password" autocomplete="new-password" required></div>
      </div>
      <button class="btn primary" type="submit">Đổi mật khẩu</button>
    </form>`);

  const say = (id, text, ok) => {
    const m = document.getElementById(id);
    m.textContent = text; m.className = ok ? 'form-ok' : 'form-error'; m.hidden = false;
  };

  document.getElementById('profile').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (!f.reportValidity()) return;
    try {
      const u = await PUT('/api/me', formData(f));
      Auth.setUser(u);
      renderHeader('account');
      say('p-msg', 'Đã lưu thông tin.', true);
    } catch (err) { say('p-msg', errMsg(err), false); }
  });

  document.getElementById('password').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (!f.reportValidity()) return;
    if (f.matKhauMoi.value !== f.matKhauMoi2.value) { say('w-msg', 'Hai mật khẩu mới chưa giống nhau.', false); return; }
    try {
      const r = await PUT('/api/me/password', { matKhauCu: f.matKhauCu.value, matKhauMoi: f.matKhauMoi.value });
      f.reset();
      say('w-msg', r.message || 'Đã đổi mật khẩu.', true);
    } catch (err) { say('w-msg', errMsg(err), false); }
  });
}

function draw() {
  const tabs = [];
  if (isCustomer) tabs.push(['orders', 'Lịch sử mua hàng']);
  tabs.push(['profile', 'Thông tin cá nhân']);
  render(app, html`
    <div class="page-title"><h1>${isCustomer ? 'Tài khoản của tôi' : 'Tài khoản'}</h1></div>
    <div class="tabs" role="tablist">${tabs.map(([id, label]) =>
      html`<button class="tab" role="tab" id="t-${id}" aria-selected="${String(tab === id)}" data-tab="${id}">${label}</button>`)}</div>
    <div id="panel" role="tabpanel"></div>`);
  const mount = document.getElementById('panel');
  if (tab === 'orders') drawOrders(mount); else drawProfile(mount);
}

app.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t && t.dataset.tab !== tab) { tab = t.dataset.tab; draw(); }
});

if (requireRole(null)) draw();
