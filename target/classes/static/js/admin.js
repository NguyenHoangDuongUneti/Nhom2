/* Quản trị: báo cáo, sản phẩm, danh mục, nhà cung cấp, nhập kho, tài khoản */
'use strict';
renderHeader('admin');
const app = document.getElementById('app');

const SECTIONS = [
  ['reports', 'Báo cáo'], ['products', 'Sản phẩm'], ['categories', 'Danh mục'],
  ['suppliers', 'Nhà cung cấp'], ['imports', 'Nhập kho'], ['users', 'Tài khoản'],
];
let section = SECTIONS.some((s) => '#' + s[0] === location.hash) ? location.hash.slice(1) : 'reports';
const panel = () => document.getElementById('panel');

function tbl(head, body) {
  return html`<div class="table-wrap"><table class="data"><thead><tr>${head.map((h) =>
    Array.isArray(h) ? html`<th class="${h[1]}">${h[0]}</th>` : html`<th>${h}</th>`)}</tr></thead><tbody>${body}</tbody></table></div>`;
}
const emptyBox = (title, text) => html`<div class="empty"><strong>${title}</strong>${text}</div>`;
const yesNo = (v, yes, no) => v ? html`<span class="status xong">${yes}</span>` : html`<span class="status off">${no}</span>`;

/* ===================== Báo cáo ===================== */
async function reportsView(mount) {
  render(mount, html`
    <form id="range" class="row" style="align-items:end;margin-bottom:16px">
      <div class="field" style="margin:0"><label for="from">Từ ngày</label><input id="from" type="date" required value="${isoMonthStart()}"></div>
      <div class="field" style="margin:0"><label for="to">Đến ngày</label><input id="to" type="date" required value="${isoToday()}"></div>
      <button class="btn primary" type="submit">Xem doanh thu</button>
    </form>
    <div id="rev"></div>
    <h2 style="margin:32px 0 6px">Tồn kho hiện tại</h2>
    <div id="inv"></div>`);
  loadRevenue();
  loadInventory();
}

async function loadRevenue() {
  const box = document.getElementById('rev');
  const from = document.getElementById('from').value;
  const to = document.getElementById('to').value;
  if (!from || !to) { render(box, html`<div class="form-error" role="alert">Chọn khoảng ngày cần xem.</div>`); return; }
  if (from > to) { render(box, html`<div class="form-error" role="alert">Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.</div>`); return; }
  render(box, html`<p class="pending">Đang tính doanh thu...</p>`);
  try {
    const r = await GET('/api/admin/reports/revenue?from=' + from + '&to=' + to);
    const max = Math.max(1, ...r.theoNgay.map((d) => d.doanhThu));
    render(box, html`
      <p class="muted">Chỉ tính đơn đã giao, từ ${fmtDate(r.tuNgay)} đến ${fmtDate(r.denNgay)}. Lợi nhuận gộp tính theo giá nhập hiện tại của sản phẩm.</p>
      <dl class="totals">
        <div><dt>Doanh thu</dt><dd>${money(r.tongDoanhThu)}</dd></div>
        <div><dt>Lợi nhuận gộp</dt><dd>${money(r.loiNhuanGop)}</dd></div>
        <div><dt>Số hóa đơn</dt><dd>${r.tongSoHoaDon}</dd></div>
      </dl>
      ${r.theoNgay.length ? html`
        <h2 style="margin:20px 0 8px">Doanh thu theo ngày</h2>
        <div class="bars">${r.theoNgay.map((d) => html`<div class="bar-row">
          <span class="num">${fmtDate(d.ngay)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round((d.doanhThu / max) * 100)}%"></div></div>
          <span class="num right">${money(d.doanhThu)} <span class="muted small">(${d.soHoaDon} đơn)</span></span></div>`)}</div>
        <h2 style="margin:24px 0 8px">Bán chạy nhất</h2>
        ${tbl(['Sản phẩm', ['Đã bán', 'right'], ['Doanh thu', 'right']], r.banChay.map((p) =>
          html`<tr><td>${p.tenSanPham}</td><td class="right num">${p.soLuongBan}</td><td class="right num">${money(p.doanhThu)}</td></tr>`))}`
        : emptyBox('Không có đơn đã giao trong khoảng này', 'Thử chọn khoảng ngày rộng hơn.')}`);
  } catch (e) { render(box, html`<div class="form-error" role="alert">${errMsg(e)}</div>`); }
}

async function loadInventory() {
  const box = document.getElementById('inv');
  try {
    const r = await GET('/api/admin/reports/inventory');
    render(box, html`
      <p class="muted" style="margin-bottom:10px">Tổng ${r.tongSoLuong} máy, giá trị theo giá nhập ${money(r.tongGiaTri)}. Dòng tô vàng là sản phẩm đang bán nhưng sắp hết (còn 5 máy trở xuống).</p>
      ${tbl(['Sản phẩm', 'Danh mục', ['Giá nhập', 'right'], ['Giá bán', 'right'], ['Tồn', 'right'], ['Giá trị tồn', 'right'], 'Trạng thái'], r.items.map((i) =>
        html`<tr class="${i.dangBan && i.soLuongTon <= 5 ? 'low' : ''}"><td>${i.tenSanPham}</td><td>${i.tenDanhMuc}</td>
          <td class="right num">${money(i.giaNhap)}</td><td class="right num">${money(i.giaBan)}</td>
          <td class="right num"><strong>${i.soLuongTon}</strong></td><td class="right num">${money(i.giaTriTonKho)}</td>
          <td>${yesNo(i.dangBan, 'Đang bán', 'Ngừng bán')}</td></tr>`))}`);
  } catch (e) { render(box, html`<div class="form-error" role="alert">${errMsg(e)}</div>`); }
}

/* ===================== Sản phẩm ===================== */
let cats = [];
let productCache = [];
let pq = '';

async function productsView(mount) {
  cats = await GET('/api/admin/categories');
  render(mount, html`
    <div class="row between" style="margin-bottom:14px">
      <input id="pq" type="search" placeholder="Tìm theo tên" value="${pq}" style="max-width:320px" aria-label="Tìm sản phẩm">
      <button class="btn primary" data-new-product ${cats.length ? '' : raw('disabled title="Hãy tạo danh mục trước"')}>Thêm điện thoại</button>
    </div>
    <div id="plist"></div>`);
  await drawProductList();
}

async function drawProductList() {
  const box = document.getElementById('plist');
  if (!box) return;
  try {
    productCache = await GET('/api/admin/products' + (pq ? '?q=' + encodeURIComponent(pq) : ''));
    render(box, productCache.length
      ? tbl(['', 'Tên', 'Danh mục', ['Giá nhập', 'right'], ['Giá bán', 'right'], ['Tồn', 'right'], 'Trạng thái', ''], productCache.map((p) => html`
        <tr data-id="${p.maSanPham}">
          <td><img class="thumb" src="${imgSrc(p.hinhAnh)}" alt=""></td>
          <td><strong>${p.tenSanPham}</strong></td><td>${p.tenDanhMuc}</td>
          <td class="right num">${money(p.giaNhap)}</td><td class="right num">${money(p.giaBan)}</td>
          <td class="right num">${p.soLuongTon}</td><td>${yesNo(p.trangThai, 'Đang bán', 'Ngừng bán')}</td>
          <td class="actions"><button class="btn sm" data-edit>Sửa</button><button class="btn sm danger" data-delete>Xóa</button></td></tr>`))
      : emptyBox('Chưa có sản phẩm nào', pq ? 'Không có sản phẩm khớp từ khóa.' : 'Bấm "Thêm điện thoại" để tạo sản phẩm đầu tiên.'));
  } catch (e) { render(box, html`<div class="form-error" role="alert">${errMsg(e)}</div>`); }
}

function productDialog(p) {
  const isNew = !p;
  const v = p || { trangThai: true, giaNhap: 0 };
  const dlg = showDialog({
    title: isNew ? 'Thêm điện thoại' : 'Sửa điện thoại', wide: true, submitLabel: isNew ? 'Thêm điện thoại' : 'Lưu thay đổi',
    body: html`<div class="form-grid">
      <div class="field full"><label for="f-ten">Tên điện thoại</label><input id="f-ten" name="tenSanPham" required maxlength="150" value="${v.tenSanPham || ''}"></div>
      <div class="field"><label for="f-dm">Danh mục</label><select id="f-dm" name="maDanhMuc" required>
        ${cats.map((c) => html`<option value="${c.maDanhMuc}" ${v.maDanhMuc === c.maDanhMuc ? raw('selected') : ''}>${c.tenDanhMuc}</option>`)}</select></div>
      <div class="field inline" style="align-self:end;min-height:42px"><input id="f-tt" type="checkbox" name="trangThai" ${v.trangThai ? raw('checked') : ''}><label for="f-tt">Đang bán</label></div>
      <div class="field"><label for="f-gb">Giá bán (₫)</label><input id="f-gb" name="giaBan" type="number" min="0" required value="${v.giaBan ?? ''}"></div>
      <div class="field"><label for="f-gn">Giá nhập (₫)</label><input id="f-gn" name="giaNhap" type="number" min="0" value="${v.giaNhap ?? 0}"></div>
      <div class="field full"><label for="f-img">Ảnh sản phẩm</label>
        <div class="row" style="flex-wrap:nowrap;align-items:flex-start">
          <img id="pimg" src="${imgSrc(v.hinhAnh)}" alt="" style="width:72px;height:72px;object-fit:contain;background:var(--teal-50);border-radius:4px;flex:none">
          <div class="grow"><input id="f-img" name="hinhAnh" maxlength="255" placeholder="Đường dẫn ảnh, hoặc tải ảnh lên ở dưới" value="${v.hinhAnh || ''}">
            <input id="f-file" type="file" accept="image/png,image/jpeg,image/gif,image/webp" style="margin-top:6px" aria-label="Tải ảnh lên">
            <p class="hint">JPG, PNG, GIF hoặc WEBP, tối đa 5MB.</p></div></div></div>
      <div class="field full"><label for="f-mt">Mô tả</label><textarea id="f-mt" name="moTa" style="min-height:70px">${v.moTa || ''}</textarea></div>
      <div class="field full"><label for="f-ts">Thông số kỹ thuật <span class="hint">(mỗi dòng một thông số)</span></label><textarea id="f-ts" name="thongSoKyThuat">${v.thongSoKyThuat || ''}</textarea></div>
      ${isNew ? '' : html`<p class="hint full">Tồn kho hiện tại: <strong>${v.soLuongTon}</strong>. Số lượng tồn chỉ thay đổi qua phiếu nhập kho và đơn bán.</p>`}
    </div>`,
    onSubmit: async (form) => {
      const b = formData(form);
      b.maDanhMuc = Number(b.maDanhMuc);
      if (isNew) await POST('/api/admin/products', b); else await PUT('/api/admin/products/' + p.maSanPham, b);
      toast(isNew ? 'Đã thêm sản phẩm.' : 'Đã lưu sản phẩm.');
      await drawProductList();
    },
  });
  const file = dlg.querySelector('#f-file');
  file.addEventListener('change', async () => {
    if (!file.files.length) return;
    const fd = new FormData();
    fd.append('file', file.files[0]);
    file.disabled = true;
    try {
      const r = await api('POST', '/api/admin/uploads', fd);
      dlg.querySelector('#f-img').value = r.url;
      dlg.querySelector('#pimg').src = r.url;
      toast('Đã tải ảnh lên.');
    } catch (e) { fail(e); file.value = ''; }
    file.disabled = false;
  });
  dlg.querySelector('#f-img').addEventListener('change', (e) => { dlg.querySelector('#pimg').src = imgSrc(e.target.value.trim()); });
}

/* ===================== Danh mục ===================== */
let catList = [];
async function categoriesView(mount) {
  catList = await GET('/api/admin/categories');
  render(mount, html`
    <div class="row between" style="margin-bottom:14px"><p class="muted">Mỗi danh mục tương ứng một thương hiệu (Apple, Samsung, Xiaomi...).</p>
      <button class="btn primary" data-new-cat>Thêm danh mục</button></div>
    ${catList.length ? tbl(['Tên danh mục', 'Mô tả', ''], catList.map((c) => html`<tr data-id="${c.maDanhMuc}">
      <td><strong>${c.tenDanhMuc}</strong></td><td>${c.moTa || ''}</td>
      <td class="actions"><button class="btn sm" data-edit>Sửa</button><button class="btn sm danger" data-delete>Xóa</button></td></tr>`))
      : emptyBox('Chưa có danh mục', 'Tạo danh mục trước khi thêm sản phẩm.')}`);
}

function categoryDialog(c) {
  showDialog({
    title: c ? 'Sửa danh mục' : 'Thêm danh mục', submitLabel: c ? 'Lưu thay đổi' : 'Thêm danh mục',
    body: html`<div class="field"><label for="c-ten">Tên danh mục</label><input id="c-ten" name="tenDanhMuc" required maxlength="100" value="${c ? c.tenDanhMuc : ''}"></div>
      <div class="field"><label for="c-mt">Mô tả</label><textarea id="c-mt" name="moTa" maxlength="500" style="min-height:70px">${c ? c.moTa || '' : ''}</textarea></div>`,
    onSubmit: async (form) => {
      const b = formData(form);
      if (c) await PUT('/api/admin/categories/' + c.maDanhMuc, b); else await POST('/api/admin/categories', b);
      toast(c ? 'Đã lưu danh mục.' : 'Đã thêm danh mục.');
      await categoriesView(panel());
    },
  });
}

/* ===================== Nhà cung cấp ===================== */
let supList = [];
async function suppliersView(mount) {
  supList = await GET('/api/admin/suppliers');
  render(mount, html`
    <div class="row between" style="margin-bottom:14px"><p class="muted">Nhà cung cấp được chọn khi lập phiếu nhập kho.</p>
      <button class="btn primary" data-new-sup>Thêm nhà cung cấp</button></div>
    ${supList.length ? tbl(['Tên', 'Địa chỉ', 'Điện thoại', 'Email', 'Trạng thái', ''], supList.map((s) => html`<tr data-id="${s.maNhaCungCap}">
      <td><strong>${s.tenNhaCungCap}</strong></td><td>${s.diaChi || ''}</td><td>${s.soDienThoai || ''}</td><td>${s.email || ''}</td>
      <td>${yesNo(s.trangThai, 'Đang hợp tác', 'Ngừng hợp tác')}</td>
      <td class="actions"><button class="btn sm" data-edit>Sửa</button><button class="btn sm danger" data-delete>Xóa</button></td></tr>`))
      : emptyBox('Chưa có nhà cung cấp', 'Thêm nhà cung cấp để bắt đầu nhập kho.')}`);
}

function supplierDialog(s) {
  const v = s || { trangThai: true };
  showDialog({
    title: s ? 'Sửa nhà cung cấp' : 'Thêm nhà cung cấp', submitLabel: s ? 'Lưu thay đổi' : 'Thêm nhà cung cấp',
    body: html`<div class="form-grid">
      <div class="field full"><label for="s-ten">Tên nhà cung cấp</label><input id="s-ten" name="tenNhaCungCap" required maxlength="150" value="${v.tenNhaCungCap || ''}"></div>
      <div class="field full"><label for="s-dc">Địa chỉ</label><input id="s-dc" name="diaChi" maxlength="255" value="${v.diaChi || ''}"></div>
      <div class="field"><label for="s-sdt">Điện thoại</label><input id="s-sdt" name="soDienThoai" type="tel" pattern="[0-9+]{8,15}" value="${v.soDienThoai || ''}"></div>
      <div class="field"><label for="s-em">Email</label><input id="s-em" name="email" type="email" maxlength="100" value="${v.email || ''}"></div>
      <div class="field inline"><input id="s-tt" type="checkbox" name="trangThai" ${v.trangThai ? raw('checked') : ''}><label for="s-tt">Đang hợp tác</label></div></div>`,
    onSubmit: async (form) => {
      const b = formData(form);
      if (s) await PUT('/api/admin/suppliers/' + s.maNhaCungCap, b); else await POST('/api/admin/suppliers', b);
      toast(s ? 'Đã lưu nhà cung cấp.' : 'Đã thêm nhà cung cấp.');
      await suppliersView(panel());
    },
  });
}

/* ===================== Nhập kho ===================== */
let impList = [];
async function importsView(mount) {
  impList = await GET('/api/admin/imports');
  render(mount, html`
    <div class="row between" style="margin-bottom:14px"><p class="muted">Phiếu nhập chỉ cộng vào tồn kho sau khi được xác nhận.</p>
      <button class="btn primary" data-new-import>Lập phiếu nhập</button></div>
    ${impList.length ? tbl(['Mã', 'Ngày lập', 'Nhà cung cấp', 'Người lập', ['Tổng tiền', 'right'], 'Trạng thái', ''], impList.map((p) => html`<tr data-id="${p.maPhieuNhap}">
      <td class="num">#${p.maPhieuNhap}</td><td class="nowrap">${fmtDateTime(p.ngayNhap)}</td><td>${p.tenNhaCungCap}</td><td>${p.tenNguoiLap}</td>
      <td class="right num">${money(p.tongTien)}</td><td>${statusBadge(p.trangThai)}</td>
      <td class="actions"><button class="btn sm" data-detail>Chi tiết</button>
        ${p.trangThai === 'Chờ xác nhận' ? html`<button class="btn sm primary" data-confirm>Xác nhận</button><button class="btn sm danger" data-cancel>Hủy phiếu</button>` : ''}</td></tr>`))
      : emptyBox('Chưa có phiếu nhập', 'Lập phiếu nhập để thêm hàng vào kho.')}`);
}

function importDetail(p) {
  showDialog({
    title: 'Phiếu nhập #' + p.maPhieuNhap, wide: true,
    body: html`<p>${statusBadge(p.trangThai)} <span class="muted small">${fmtDateTime(p.ngayNhap)}</span></p>
      <dl class="kv"><dt>Nhà cung cấp</dt><dd>${p.tenNhaCungCap}</dd><dt>Người lập</dt><dd>${p.tenNguoiLap}</dd>
        ${p.ghiChu ? html`<dt>Ghi chú</dt><dd>${p.ghiChu}</dd>` : ''}</dl>
      <div class="table-wrap"><table class="data"><thead><tr><th>Sản phẩm</th><th class="right">SL</th><th class="right">Giá nhập</th><th class="right">Thành tiền</th></tr></thead>
        <tbody>${p.items.map((i) => html`<tr><td>${i.tenSanPham}</td><td class="right num">${i.soLuong}</td><td class="right num">${money(i.donGiaNhap)}</td><td class="right num">${money(i.thanhTien)}</td></tr>`)}</tbody>
        <tfoot><tr><td colspan="3">Tổng tiền</td><td class="right num">${money(p.tongTien)}</td></tr></tfoot></table></div>`,
  });
}

async function importDialog() {
  const [sups, prods] = await Promise.all([GET('/api/admin/suppliers'), GET('/api/admin/products')]);
  const active = sups.filter((s) => s.trangThai);
  if (!active.length) { toast('Chưa có nhà cung cấp đang hợp tác. Hãy thêm nhà cung cấp trước.', 'err'); return; }
  if (!prods.length) { toast('Chưa có sản phẩm nào. Hãy thêm sản phẩm trước.', 'err'); return; }
  let items = [];

  const dlg = showDialog({
    title: 'Lập phiếu nhập', wide: true, submitLabel: 'Lập phiếu nhập',
    body: html`
      <div class="form-grid">
        <div class="field"><label for="i-ncc">Nhà cung cấp</label><select id="i-ncc" name="maNhaCungCap" required>
          ${active.map((s) => html`<option value="${s.maNhaCungCap}">${s.tenNhaCungCap}</option>`)}</select></div>
        <div class="field"><label for="i-gc">Ghi chú</label><input id="i-gc" name="ghiChu" maxlength="500"></div>
      </div>
      <h3 style="margin:6px 0 8px">Thêm sản phẩm vào phiếu</h3>
      <div class="row" style="align-items:end;margin-bottom:12px">
        <div class="field grow" style="margin:0;min-width:200px"><label for="l-sp">Sản phẩm</label><select id="l-sp">
          ${prods.map((p) => html`<option value="${p.maSanPham}">${p.tenSanPham}</option>`)}</select></div>
        <div class="field" style="margin:0;width:100px"><label for="l-sl">Số lượng</label><input id="l-sl" type="number" min="1" value="1"></div>
        <div class="field" style="margin:0;width:160px"><label for="l-gia">Giá nhập (₫)</label><input id="l-gia" type="number" min="0"></div>
        <button type="button" class="btn" id="l-add">Thêm vào phiếu</button>
      </div>
      <div id="il"></div>`,
    onSubmit: async (form) => {
      if (!items.length) throw new Error('Thêm ít nhất một sản phẩm vào phiếu.');
      const r = await POST('/api/admin/imports', {
        maNhaCungCap: Number(form.maNhaCungCap.value), ghiChu: form.ghiChu.value.trim() || null,
        items: items.map((i) => ({ maSanPham: i.maSanPham, soLuong: i.soLuong, donGiaNhap: i.donGiaNhap })),
      });
      toast('Đã lập phiếu nhập #' + r.maPhieuNhap + '. Hãy xác nhận phiếu để cộng tồn kho.');
      await importsView(panel());
    },
  });

  const sel = dlg.querySelector('#l-sp'), qty = dlg.querySelector('#l-sl'), price = dlg.querySelector('#l-gia');
  const syncPrice = () => { const p = prods.find((x) => x.maSanPham === Number(sel.value)); price.value = p ? p.giaNhap || 0 : 0; };
  syncPrice();
  sel.addEventListener('change', syncPrice);

  function drawItems() {
    const box = dlg.querySelector('#il');
    if (!items.length) { render(box, html`<p class="muted">Chưa có sản phẩm nào trong phiếu.</p>`); return; }
    const total = items.reduce((s, i) => s + i.soLuong * i.donGiaNhap, 0);
    render(box, html`<div class="table-wrap"><table class="data"><thead><tr><th>Sản phẩm</th><th class="right">SL</th><th class="right">Giá nhập</th><th class="right">Thành tiền</th><th></th></tr></thead>
      <tbody>${items.map((i) => html`<tr data-id="${i.maSanPham}"><td>${i.tenSanPham}</td><td class="right num">${i.soLuong}</td><td class="right num">${money(i.donGiaNhap)}</td>
        <td class="right num">${money(i.soLuong * i.donGiaNhap)}</td><td class="actions"><button type="button" class="btn sm danger" data-rm>Bỏ</button></td></tr>`)}</tbody>
      <tfoot><tr><td colspan="3">Tổng tiền</td><td class="right num">${money(total)}</td><td></td></tr></tfoot></table></div>`);
  }
  drawItems();

  function addLine() {
    const id = Number(sel.value), q = parseInt(qty.value, 10), g = parseInt(price.value, 10);
    if (!Number.isFinite(q) || q < 1) { toast('Số lượng phải từ 1 trở lên.', 'err'); qty.focus(); return; }
    if (!Number.isFinite(g) || g < 0) { toast('Nhập giá nhập hợp lệ.', 'err'); price.focus(); return; }
    const p = prods.find((x) => x.maSanPham === id);
    const ex = items.find((i) => i.maSanPham === id);
    if (ex) { ex.soLuong += q; ex.donGiaNhap = g; } else items.push({ maSanPham: id, tenSanPham: p.tenSanPham, soLuong: q, donGiaNhap: g });
    qty.value = 1;
    drawItems();
  }
  dlg.querySelector('#l-add').addEventListener('click', addLine);
  [qty, price].forEach((el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addLine(); } }));
  dlg.querySelector('#il').addEventListener('click', (e) => {
    if (!e.target.closest('[data-rm]')) return;
    const id = Number(e.target.closest('tr').dataset.id);
    items = items.filter((i) => i.maSanPham !== id);
    drawItems();
  });
}

/* ===================== Tài khoản & phân quyền ===================== */
let userList = [];
let roleFilter = '';
const ROLES = [['Admin', 'Quản trị viên'], ['Staff', 'Nhân viên bán hàng'], ['Customer', 'Khách hàng']];

async function usersView(mount) {
  render(mount, html`
    <div class="row between" style="margin-bottom:14px">
      <div class="field inline" style="margin:0"><label for="rf">Vai trò</label>
        <select id="rf" style="width:auto"><option value="">Tất cả</option>${ROLES.map(([v, l]) => html`<option value="${v}" ${roleFilter === v ? raw('selected') : ''}>${l}</option>`)}</select></div>
      <button class="btn primary" data-new-user>Thêm tài khoản</button></div>
    <div id="ulist"></div>`);
  await drawUserList();
}

async function drawUserList() {
  const box = document.getElementById('ulist');
  if (!box) return;
  userList = await GET('/api/admin/users' + (roleFilter ? '?role=' + roleFilter : ''));
  const label = Object.fromEntries(ROLES);
  render(box, userList.length ? tbl(['Tên đăng nhập', 'Họ tên', 'Email', 'Điện thoại', 'Vai trò', 'Trạng thái', ''], userList.map((u) => html`<tr data-id="${u.maNguoiDung}">
    <td><strong>${u.tenDangNhap}</strong></td><td>${u.hoTen}</td><td>${u.email}</td><td>${u.soDienThoai || ''}</td>
    <td>${label[u.vaiTro] || u.vaiTro}</td><td>${yesNo(u.trangThai, 'Hoạt động', 'Đã khóa')}</td>
    <td class="actions"><button class="btn sm" data-edit>Sửa</button></td></tr>`)) : emptyBox('Không có tài khoản', 'Không có tài khoản nào thuộc vai trò này.'));
}

function userDialog(u) {
  const isNew = !u;
  const self = u && u.maNguoiDung === Auth.user().maNguoiDung;
  const roleSel = (cur) => html`<select id="u-vt" name="vaiTro" required>${ROLES.map(([v, l]) => html`<option value="${v}" ${cur === v ? raw('selected') : ''}>${l}</option>`)}</select>`;
  showDialog({
    title: isNew ? 'Thêm tài khoản' : 'Sửa tài khoản ' + u.tenDangNhap, submitLabel: isNew ? 'Thêm tài khoản' : 'Lưu thay đổi',
    body: html`<div class="form-grid">
      ${isNew ? html`
        <div class="field"><label for="u-tdn">Tên đăng nhập</label><input id="u-tdn" name="tenDangNhap" required minlength="3" maxlength="50" pattern="[A-Za-z0-9_.]+" autocomplete="off"></div>
        <div class="field"><label for="u-mk">Mật khẩu</label><input id="u-mk" name="matKhau" type="password" required minlength="6" maxlength="100" autocomplete="new-password"></div>` : ''}
      <div class="field"><label for="u-ten">Họ và tên</label><input id="u-ten" name="hoTen" required maxlength="100" value="${isNew ? '' : u.hoTen}"></div>
      <div class="field"><label for="u-em">Email</label><input id="u-em" name="email" type="email" required maxlength="100" value="${isNew ? '' : u.email}"></div>
      <div class="field"><label for="u-sdt">Số điện thoại</label><input id="u-sdt" name="soDienThoai" type="tel" pattern="[0-9+]{8,15}" value="${isNew ? '' : u.soDienThoai || ''}"></div>
      <div class="field"><label for="u-vt">Vai trò</label>
        ${self ? html`<input value="${(ROLES.find((r) => r[0] === u.vaiTro) || [0, u.vaiTro])[1]}" disabled><input type="hidden" name="vaiTro" value="${u.vaiTro}">` : roleSel(isNew ? 'Staff' : u.vaiTro)}</div>
      ${isNew ? '' : html`
        <div class="field inline">${self
          ? html`<input id="u-tt" type="checkbox" checked disabled><input type="hidden" name="trangThai" value="true">`
          : html`<input id="u-tt" type="checkbox" name="trangThai" ${u.trangThai ? raw('checked') : ''}>`}<label for="u-tt">Đang hoạt động</label></div>
        <div class="field"><label for="u-mm">Mật khẩu mới <span class="hint">(bỏ trống nếu không đổi)</span></label><input id="u-mm" name="matKhauMoi" type="password" minlength="6" maxlength="100" autocomplete="new-password"></div>`}
      ${self ? html`<p class="hint full">Bạn không thể tự đổi vai trò hoặc khóa tài khoản của chính mình.</p>` : ''}
    </div>`,
    onSubmit: async (form) => {
      const b = formData(form);
      if (isNew) await POST('/api/admin/users', b);
      else { if (typeof b.trangThai === 'string') b.trangThai = b.trangThai === 'true'; await PUT('/api/admin/users/' + u.maNguoiDung, b); }
      toast(isNew ? 'Đã thêm tài khoản.' : 'Đã lưu tài khoản.');
      await drawUserList();
    },
  });
}

/* ===================== Điều phối ===================== */
const VIEWS = {
  reports: reportsView, products: productsView, categories: categoriesView,
  suppliers: suppliersView, imports: importsView, users: usersView,
};

function draw() {
  render(app, html`
    <div class="page-title"><h1>Quản trị</h1></div>
    <div class="tabs" role="tablist">${SECTIONS.map(([id, label]) =>
      html`<button class="tab" role="tab" aria-selected="${String(section === id)}" data-section="${id}">${label}</button>`)}</div>
    <div id="panel" role="tabpanel"></div>`);
  const mount = panel();
  render(mount, html`<p class="pending">Đang tải...</p>`);
  VIEWS[section](mount).catch((e) => render(mount, html`<div class="form-error" role="alert">${errMsg(e)}</div>`));
}

const rowId = (el) => Number(el.closest('tr').dataset.id);

app.addEventListener('click', async (e) => {
  const t = e.target;
  const tab = t.closest('[data-section]');
  if (tab) { section = tab.dataset.section; history.replaceState(null, '', '#' + section); draw(); return; }

  try {
    if (t.closest('[data-new-product]')) return productDialog(null);
    if (t.closest('[data-new-cat]')) return categoryDialog(null);
    if (t.closest('[data-new-sup]')) return supplierDialog(null);
    if (t.closest('[data-new-user]')) return userDialog(null);
    if (t.closest('[data-new-import]')) return await importDialog();

    const edit = t.closest('[data-edit]');
    const del = t.closest('[data-delete]');
    if (section === 'products' && (edit || del)) {
      const p = productCache.find((x) => x.maSanPham === rowId(t));
      if (edit) return productDialog(p);
      if (confirm('Xóa sản phẩm "' + p.tenSanPham + '"?')) { await DEL('/api/admin/products/' + p.maSanPham); toast('Đã xóa sản phẩm.'); await drawProductList(); }
    } else if (section === 'categories' && (edit || del)) {
      const c = catList.find((x) => x.maDanhMuc === rowId(t));
      if (edit) return categoryDialog(c);
      if (confirm('Xóa danh mục "' + c.tenDanhMuc + '"?')) { await DEL('/api/admin/categories/' + c.maDanhMuc); toast('Đã xóa danh mục.'); await categoriesView(panel()); }
    } else if (section === 'suppliers' && (edit || del)) {
      const s = supList.find((x) => x.maNhaCungCap === rowId(t));
      if (edit) return supplierDialog(s);
      if (confirm('Xóa nhà cung cấp "' + s.tenNhaCungCap + '"?')) { await DEL('/api/admin/suppliers/' + s.maNhaCungCap); toast('Đã xóa nhà cung cấp.'); await suppliersView(panel()); }
    } else if (section === 'users' && edit) {
      return userDialog(userList.find((x) => x.maNguoiDung === rowId(t)));
    } else if (section === 'imports') {
      const id = t.closest('tr') ? rowId(t) : null;
      if (t.closest('[data-detail]')) return importDetail(impList.find((x) => x.maPhieuNhap === id));
      if (t.closest('[data-confirm]') && confirm('Xác nhận phiếu nhập #' + id + '? Tồn kho sẽ được cộng và giá nhập của sản phẩm được cập nhật.')) {
        await PUT('/api/admin/imports/' + id + '/confirm'); toast('Đã xác nhận phiếu nhập #' + id + '.'); await importsView(panel());
      }
      if (t.closest('[data-cancel]') && confirm('Hủy phiếu nhập #' + id + '?')) {
        await PUT('/api/admin/imports/' + id + '/cancel'); toast('Đã hủy phiếu nhập #' + id + '.'); await importsView(panel());
      }
    }
  } catch (err) { fail(err); }
});

app.addEventListener('submit', (e) => {
  if (e.target.id === 'range') { e.preventDefault(); loadRevenue(); }
});

app.addEventListener('input', debounce((e) => {
  if (e.target.id === 'pq') { pq = e.target.value.trim(); drawProductList(); }
}, 300));

app.addEventListener('change', async (e) => {
  if (e.target.id === 'rf') { roleFilter = e.target.value; try { await drawUserList(); } catch (err) { fail(err); } }
});

if (requireRole(['Admin'])) draw();
