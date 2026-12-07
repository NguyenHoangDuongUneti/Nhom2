/* Giỏ hàng và đặt hàng trực tuyến */
'use strict';
renderHeader('cart');
const app = document.getElementById('app');
let cart = null;
let profile = null;

function itemRow(i) {
  const out = i.soLuongTon <= 0;
  const over = !out && i.soLuong > i.soLuongTon;
  return html`
    <div class="cart-item" data-id="${i.maSanPham}">
      <a href="product.html?id=${i.maSanPham}"><img src="${imgSrc(i.hinhAnh)}" alt=""></a>
      <div>
        <h3><a href="product.html?id=${i.maSanPham}" style="color:inherit">${i.tenSanPham}</a></h3>
        <p class="muted small num">${money(i.donGia)}</p>
        ${out ? html`<p class="warn-text">Sản phẩm đã hết hàng, hãy xóa khỏi giỏ để đặt hàng.</p>` : ''}
        ${over ? html`<p class="warn-text">Chỉ còn ${i.soLuongTon} sản phẩm, hãy giảm số lượng.</p>` : ''}
        <div class="row" style="margin-top:8px">
          <div class="qty">
            <button type="button" data-act="minus" aria-label="Giảm số lượng">−</button>
            <input type="number" min="1" max="${Math.max(i.soLuongTon, 1)}" value="${i.soLuong}" data-act="qty" aria-label="Số lượng ${i.tenSanPham}">
            <button type="button" data-act="plus" aria-label="Tăng số lượng">+</button>
          </div>
          <button type="button" class="btn sm danger" data-act="remove">Xóa</button>
        </div>
      </div>
      <div class="line-total num">${money(i.thanhTien)}</div>
    </div>`;
}

function blocked() {
  return cart.items.some((i) => i.soLuongTon <= 0 || i.soLuong > i.soLuongTon);
}

function draw() {
  if (!cart.items.length) {
    render(app, html`
      <div class="page-title"><h1>Giỏ hàng</h1></div>
      <div class="empty"><strong>Giỏ hàng đang trống</strong>Chọn điện thoại bạn thích rồi thêm vào giỏ.
        <div><a class="btn primary" href="index.html">Xem điện thoại</a></div></div>`);
    return;
  }
  render(app, html`
    <div class="page-title"><h1>Giỏ hàng</h1></div>
    <div class="cart-layout">
      <section class="panel" aria-label="Sản phẩm trong giỏ">${cart.items.map(itemRow)}
        <div class="total-line"><span>Tạm tính (${cart.tongSoLuong} sản phẩm)</span><span class="num">${money(cart.tongTien)}</span></div>
      </section>
      <section class="panel" aria-label="Thông tin nhận hàng">
        <h2>Thông tin nhận hàng</h2>
        <form id="checkout" novalidate>
          <p id="error" class="form-error" role="alert" hidden></p>
          <div class="field"><label for="tenNguoiNhan">Người nhận</label>
            <input id="tenNguoiNhan" name="tenNguoiNhan" required maxlength="100" autocomplete="name" value="${profile.hoTen || ''}"></div>
          <div class="field"><label for="soDienThoaiNhan">Số điện thoại</label>
            <input id="soDienThoaiNhan" name="soDienThoaiNhan" type="tel" required pattern="[0-9+]{8,15}" inputmode="tel" autocomplete="tel" value="${profile.soDienThoai || ''}"></div>
          <div class="field"><label for="diaChiGiao">Địa chỉ giao hàng</label>
            <input id="diaChiGiao" name="diaChiGiao" required maxlength="255" autocomplete="street-address" value="${profile.diaChi || ''}"></div>
          <div class="field"><label for="ghiChu">Ghi chú <span class="hint">(không bắt buộc)</span></label>
            <textarea id="ghiChu" name="ghiChu" maxlength="500" style="min-height:70px"></textarea></div>
          <button class="btn primary block" type="submit" id="place" ${blocked() ? raw('disabled') : ''}>Đặt hàng ${money(cart.tongTien)}</button>
          ${blocked() ? html`<p class="warn-text" style="margin-top:8px">Hãy xử lý các sản phẩm báo lỗi trong giỏ trước khi đặt.</p>` : ''}
        </form>
      </section>
    </div>`);
}

async function reload() {
  cart = await GET('/api/cart');
  draw();
  refreshCartCount();
}

async function changeQty(id, qty) {
  try { cart = await PUT('/api/cart/items/' + id, { soLuong: qty }); draw(); refreshCartCount(); }
  catch (e) { fail(e); await reload(); }
}

app.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const row = btn.closest('.cart-item');
  if (!row) return;
  const id = Number(row.dataset.id);
  const input = row.querySelector('input');
  const cur = Number(input.value) || 1;
  if (btn.dataset.act === 'plus') await changeQty(id, cur + 1);
  else if (btn.dataset.act === 'minus') { if (cur > 1) await changeQty(id, cur - 1); }
  else if (btn.dataset.act === 'remove') {
    try { cart = await DEL('/api/cart/items/' + id); draw(); refreshCartCount(); } catch (err) { fail(err); }
  }
});

app.addEventListener('change', (e) => {
  if (e.target.matches('input[data-act="qty"]')) {
    const v = parseInt(e.target.value, 10);
    changeQty(Number(e.target.closest('.cart-item').dataset.id), Number.isFinite(v) && v > 0 ? v : 1);
  }
});

app.addEventListener('submit', async (e) => {
  if (e.target.id !== 'checkout') return;
  e.preventDefault();
  const form = e.target;
  const errorBox = document.getElementById('error');
  errorBox.hidden = true;
  if (!form.reportValidity()) return;
  const btn = document.getElementById('place');
  btn.disabled = true;
  try {
    const order = await POST('/api/orders', formData(form));
    refreshCartCount();
    render(app, html`
      <div class="page-title"><h1>Đặt hàng thành công</h1></div>
      <div class="panel stack">
        <p>Đơn hàng <strong>#${order.maHoaDon}</strong> đang chờ nhân viên xác nhận.</p>
        <dl class="kv">
          <dt>Người nhận</dt><dd>${order.tenNguoiNhan}, ${order.soDienThoaiNhan}</dd>
          <dt>Địa chỉ</dt><dd>${order.diaChiGiao}</dd>
          <dt>Tổng tiền</dt><dd><span class="price-tag">${money(order.tongTien)}</span></dd>
        </dl>
        <div class="row"><a class="btn primary" href="account.html">Xem đơn hàng của tôi</a><a class="btn" href="index.html">Tiếp tục mua sắm</a></div>
      </div>`);
    window.scrollTo(0, 0);
  } catch (err) {
    errorBox.textContent = errMsg(err);
    errorBox.hidden = false;
    errorBox.scrollIntoView({ block: 'nearest' });
    if (err.status === 409) await reload();      // tồn kho thay đổi → hiện lại số liệu mới
  }
});

(async function init() {
  if (!requireRole(['Customer'])) return;
  try {
    [cart, profile] = await Promise.all([GET('/api/cart'), GET('/api/me')]);
    draw();
  } catch (e) {
    render(app, html`<div class="empty" role="alert" style="margin-top:32px"><strong>Không tải được giỏ hàng</strong>${errMsg(e)}</div>`);
  }
})();
