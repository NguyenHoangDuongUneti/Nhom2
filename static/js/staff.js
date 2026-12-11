/* Nhân viên: xử lý đơn online + lập hóa đơn bán trực tiếp tại quầy */
'use strict';
renderHeader('staff');
const app = document.getElementById('app');

const STATUSES = ['Chờ duyệt', 'Đang giao', 'Đã giao', 'Đã hủy'];
let tab = location.hash === '#counter' ? 'counter' : 'online';
let online = [];
let filter = 'Chờ duyệt';

/* ===================== Đơn online ===================== */
function nextActions(o) {
  if (o.trangThai === 'Chờ duyệt') {
    return html`<button class="btn sm primary" data-act="Đang giao" title="Xác nhận đơn và bắt đầu giao">Xác nhận</button>
                <button class="btn sm danger" data-act="Đã hủy">Hủy đơn</button>`;
  }
  if (o.trangThai === 'Đang giao') return html`<button class="btn sm primary" data-act="Đã giao">Đã giao xong</button>`;
  return '';
}

function onlineRow(o) {
  return html`<tr data-id="${o.maHoaDon}">
    <td class="num">#${o.maHoaDon}</td>
    <td class="nowrap">${fmtDateTime(o.ngayLap)}</td>
    <td>${o.tenNguoiNhan}<div class="muted small">${o.soDienThoaiNhan}</div></td>
    <td class="right num">${money(o.tongTien)}</td>
    <td>${statusBadge(o.trangThai)}</td>
    <td class="actions"><button class="btn sm" data-detail>Chi tiết</button> ${nextActions(o)}</td>
  </tr>`;
}

function drawOnline(mount) {
  const count = (s) => online.filter((o) => o.trangThai === s).length;
  const shown = online.filter((o) => !filter || o.trangThai === filter);
  render(mount, html`
    <div class="chips" style="margin:0 0 16px" role="group" aria-label="Lọc theo trạng thái">
      <button class="chip" data-filter="" aria-pressed="${String(filter === '')}">Tất cả (${online.length})</button>
      ${STATUSES.map((s) => html`<button class="chip" data-filter="${s}" aria-pressed="${String(filter === s)}">${s} (${count(s)})</button>`)}
    </div>
    ${shown.length ? html`<div class="table-wrap"><table class="data">
      <thead><tr><th>Mã</th><th>Ngày đặt</th><th>Người nhận</th><th class="right">Tổng tiền</th><th>Trạng thái</th><th></th></tr></thead>
      <tbody>${shown.map(onlineRow)}</tbody></table></div>`
      : html`<div class="empty"><strong>Không có đơn ${filter ? '"' + filter.toLowerCase() + '"' : 'nào'}</strong>Đơn mới của khách sẽ xuất hiện ở đây.</div>`}`);
}

async function loadOnline(mount) {
  try { online = await GET('/api/staff/orders?loai=Online'); drawOnline(mount); }
  catch (e) { render(mount, html`<div class="form-error" role="alert">${errMsg(e)}</div>`); }
}

function orderDialog(o) {
  showDialog({
    title: 'Đơn #' + o.maHoaDon, wide: true,
    body: html`
      <p>${statusBadge(o.trangThai)} <span class="muted small">${fmtDateTime(o.ngayLap)}</span></p>
      <dl class="kv">
        ${o.loaiHoaDon === 'Online' ? html`
          <dt>Người nhận</dt><dd>${o.tenNguoiNhan}, ${o.soDienThoaiNhan}</dd>
          <dt>Địa chỉ</dt><dd>${o.diaChiGiao}</dd>` : ''}
        <dt>Khách hàng</dt><dd>${o.tenKhachHang || ''}</dd>
        ${o.tenNhanVien ? html`<dt>Nhân viên xử lý</dt><dd>${o.tenNhanVien}</dd>` : ''}
        ${o.ghiChu ? html`<dt>Ghi chú</dt><dd>${o.ghiChu}</dd>` : ''}
      </dl>
      <div class="table-wrap"><table class="data">
        <thead><tr><th>Sản phẩm</th><th class="right">Đơn giá</th><th class="right">SL</th><th class="right">Thành tiền</th></tr></thead>
        <tbody>${o.items.map((i) => html`<tr><td>${i.tenSanPham}</td><td class="right num">${money(i.donGia)}</td><td class="right num">${i.soLuong}</td><td class="right num">${money(i.thanhTien)}</td></tr>`)}</tbody>
        <tfoot><tr><td colspan="3">Tổng tiền</td><td class="right num">${money(o.tongTien)}</td></tr></tfoot>
      </table></div>`,
  });
}

async function changeStatus(id, status, mount) {
  if (status === 'Đã hủy' && !confirm('Hủy đơn #' + id + '? Số lượng sản phẩm sẽ được hoàn lại kho.')) return;
  try {
    await PUT('/api/staff/orders/' + id + '/status', { trangThai: status });
    toast('Đơn #' + id + ': ' + status + '.');
  } catch (e) { fail(e); }
  await loadOnline(mount);
}

/* ===================== Bán tại quầy ===================== */
let lines = [];            // {maSanPham, tenSanPham, donGia, soLuongTon, soLuong}
let customer = null;       // {maNguoiDung, hoTen} hoặc null = khách vãng lai

function lineTotal() { return lines.reduce((s, l) => s + l.donGia * l.soLuong, 0); }

function drawLines() {
  const box = document.getElementById('lines');
  if (!box) return;
  if (!lines.length) {
    render(box, html`<p class="muted">Chọn sản phẩm ở bên trái để thêm vào hóa đơn.</p>`);
  } else {
    render(box, html`<div class="table-wrap"><table class="data">
      <thead><tr><th>Sản phẩm</th><th>SL</th><th class="right">Thành tiền</th><th></th></tr></thead>
      <tbody>${lines.map((l) => html`<tr data-id="${l.maSanPham}">
        <td>${l.tenSanPham}<div class="muted small num">${money(l.donGia)}</div></td>
        <td><input type="number" min="1" max="${l.soLuongTon}" value="${l.soLuong}" style="width:72px;min-height:36px" aria-label="Số lượng ${l.tenSanPham}"></td>
        <td class="right num">${money(l.donGia * l.soLuong)}</td>
        <td class="actions"><button class="btn sm danger" data-remove aria-label="Bỏ ${l.tenSanPham}">Bỏ</button></td>
      </tr>`)}</tbody></table></div>`);
  }
  document.getElementById('sum').textContent = money(lineTotal());
  document.getElementById('create').disabled = !lines.length;
}

function drawCustomer() {
  const el = document.getElementById('cust-current');
  render(el, customer
    ? html`<span><strong>${customer.hoTen}</strong> <button type="button" class="btn sm ghost" id="cust-clear">Bỏ chọn</button></span>`
    : html`<span class="muted">Khách vãng lai</span>`);
}

function pickRow(p) {
  const out = p.soLuongTon <= 0;
  return html`<div class="pick" data-id="${p.maSanPham}">
    <div class="grow"><div class="name">${p.tenSanPham}</div>
      <div class="small muted"><span class="num">${money(p.giaBan)}</span>, tồn ${p.soLuongTon}</div></div>
    <button class="btn sm primary" data-add ${out ? raw('disabled') : ''}>${out ? 'Hết hàng' : 'Thêm'}</button>
  </div>`;
}

let products = [];
async function searchProducts(q) {
  const box = document.getElementById('picks');
  try {
    products = await GET('/api/products?sort=name' + (q ? '&q=' + encodeURIComponent(q) : ''));
    render(box, products.length ? html`${products.map(pickRow)}` : html`<p class="muted" style="padding:12px">Không tìm thấy sản phẩm.</p>`);
  } catch (e) { render(box, html`<p class="form-error" style="margin:8px">${errMsg(e)}</p>`); }
}

async function drawRecentCounter() {
  const box = document.getElementById('recent');
  try {
    const list = (await GET('/api/staff/orders?loai=TaiQuay')).slice(0, 10);
    render(box, list.length ? html`<div class="table-wrap"><table class="data">
      <thead><tr><th>Mã</th><th>Thời gian</th><th>Khách</th><th>Nhân viên</th><th class="right">Tổng tiền</th><th></th></tr></thead>
      <tbody>${list.map((o) => html`<tr data-id="${o.maHoaDon}"><td class="num">#${o.maHoaDon}</td><td class="nowrap">${fmtDateTime(o.ngayLap)}</td>
        <td>${o.tenKhachHang}</td><td>${o.tenNhanVien || ''}</td><td class="right num">${money(o.tongTien)}</td>
        <td class="actions"><button class="btn sm" data-detail>Chi tiết</button></td></tr>`)}</tbody></table></div>`
      : html`<p class="muted">Chưa có hóa đơn tại quầy nào.</p>`);
  } catch (e) { render(box, html`<p class="form-error">${errMsg(e)}</p>`); }
}

function drawCounter(mount) {
  lines = []; customer = null;
  render(mount, html`
    <div class="pos">
      <section class="panel" aria-label="Chọn sản phẩm">
        <h2>Sản phẩm</h2>
        <label for="ps" class="sr-only">Tìm sản phẩm</label>
        <input id="ps" type="search" placeholder="Tìm theo tên sản phẩm" autocomplete="off">
        <div class="pick-list" id="picks"><p class="pending" style="padding:12px">Đang tải...</p></div>
      </section>
      <section class="panel" aria-label="Hóa đơn">
        <h2>Hóa đơn bán tại quầy</h2>
        <p id="pos-error" class="form-error" role="alert" hidden></p>
        <div class="field">
          <label for="cs">Khách hàng <span class="hint">(để trống nếu là khách vãng lai)</span></label>
          <div id="cust-current" style="margin-bottom:6px"></div>
          <input id="cs" type="search" placeholder="Tìm khách theo tên hoặc số điện thoại" autocomplete="off">
          <div id="cust-list" class="suggest" hidden></div>
        </div>
        <div id="lines"></div>
        <div class="total-line"><span>Tổng tiền</span><span class="num" id="sum">0 ₫</span></div>
        <button class="btn primary block" id="create" disabled>Lập hóa đơn</button>
      </section>
    </div>
    <h2 style="margin:28px 0 12px">Hóa đơn tại quầy gần đây</h2>
    <div id="recent"></div>`);
  drawLines(); drawCustomer();
  searchProducts('');
  drawRecentCounter();
}

/* ===================== Khung trang ===================== */
function draw() {
  render(app, html`
    <div class="page-title"><h1>Bán hàng</h1></div>
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" aria-selected="${String(tab === 'online')}" data-tab="online">Đơn hàng online</button>
      <button class="tab" role="tab" aria-selected="${String(tab === 'counter')}" data-tab="counter">Bán tại quầy</button>
    </div>
    <div id="panel" role="tabpanel"></div>`);
  const mount = document.getElementById('panel');
  if (tab === 'online') { render(mount, html`<p class="pending">Đang tải đơn hàng...</p>`); loadOnline(mount); }
  else drawCounter(mount);
}

app.addEventListener('click', async (e) => {
  const mount = document.getElementById('panel');
  const t = e.target.closest('[data-tab]');
  if (t) { tab = t.dataset.tab; history.replaceState(null, '', tab === 'counter' ? '#counter' : location.pathname); draw(); return; }

  const f = e.target.closest('[data-filter]');
  if (f) { filter = f.dataset.filter; drawOnline(mount); return; }

  const row = e.target.closest('tr[data-id]');
  if (row && e.target.closest('[data-detail]')) {
    try { orderDialog(await GET('/api/staff/orders/' + row.dataset.id)); } catch (err) { fail(err); }
    return;
  }
  const act = e.target.closest('[data-act]');
  if (act && row) { act.disabled = true; await changeStatus(Number(row.dataset.id), act.dataset.act, mount); return; }

  // ----- quầy -----
  const add = e.target.closest('[data-add]');
  if (add) {
    const p = products.find((x) => x.maSanPham === Number(add.closest('.pick').dataset.id));
    if (!p) return;
    const ex = lines.find((l) => l.maSanPham === p.maSanPham);
    if (ex) { if (ex.soLuong < p.soLuongTon) ex.soLuong++; else toast('Chỉ còn ' + p.soLuongTon + ' sản phẩm trong kho.', 'err'); }
    else lines.push({ maSanPham: p.maSanPham, tenSanPham: p.tenSanPham, donGia: p.giaBan, soLuongTon: p.soLuongTon, soLuong: 1 });
    drawLines();
    return;
  }
  if (e.target.closest('[data-remove]')) {
    const id = Number(e.target.closest('tr').dataset.id);
    lines = lines.filter((l) => l.maSanPham !== id);
    drawLines();
    return;
  }
  if (e.target.closest('#cust-clear')) { customer = null; drawCustomer(); return; }
  const pickCust = e.target.closest('[data-cust]');
  if (pickCust) {
    customer = { maNguoiDung: Number(pickCust.dataset.cust), hoTen: pickCust.dataset.name };
    document.getElementById('cust-list').hidden = true;
    document.getElementById('cs').value = '';
    drawCustomer();
    return;
  }
  if (e.target.id === 'create') await createInvoice(e.target);
});

app.addEventListener('change', (e) => {
  if (e.target.matches('#lines input[type="number"]')) {
    const l = lines.find((x) => x.maSanPham === Number(e.target.closest('tr').dataset.id));
    let v = parseInt(e.target.value, 10);
    if (!Number.isFinite(v) || v < 1) v = 1;
    if (v > l.soLuongTon) { v = l.soLuongTon; toast('Chỉ còn ' + l.soLuongTon + ' sản phẩm trong kho.', 'err'); }
    l.soLuong = v;
    drawLines();
  }
});

app.addEventListener('input', debounce(async (e) => {
  if (e.target.id === 'ps') searchProducts(e.target.value.trim());
  if (e.target.id === 'cs') {
    const box = document.getElementById('cust-list');
    const q = e.target.value.trim();
    if (!q) { box.hidden = true; return; }
    try {
      const list = await GET('/api/staff/customers?q=' + encodeURIComponent(q));
      render(box, list.length
        ? html`${list.map((c) => html`<button type="button" data-cust="${c.maNguoiDung}" data-name="${c.hoTen}">${c.hoTen} <span class="muted small">${c.soDienThoai}</span></button>`)}`
        : html`<p class="muted small" style="padding:8px 10px">Không có khách hàng phù hợp.</p>`);
      box.hidden = false;
    } catch (err) { fail(err); }
  }
}, 250));

async function createInvoice(btn) {
  const err = document.getElementById('pos-error');
  err.hidden = true;
  btn.disabled = true;
  try {
    const o = await POST('/api/staff/orders/counter', {
      maKhachHang: customer ? customer.maNguoiDung : null,
      items: lines.map((l) => ({ maSanPham: l.maSanPham, soLuong: l.soLuong })),
    });
    toast('Đã lập hóa đơn #' + o.maHoaDon + ' (' + money(o.tongTien) + ').');
    drawCounter(document.getElementById('panel'));
  } catch (e) {
    err.textContent = errMsg(e); err.hidden = false;
    btn.disabled = false;
    searchProducts(document.getElementById('ps').value.trim());   // làm mới tồn kho
  }
}

if (requireRole(['Staff', 'Admin'])) draw();
