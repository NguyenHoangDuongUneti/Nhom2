/* Trang chi tiết sản phẩm */
'use strict';
renderHeader('shop');
const app = document.getElementById('app');

function specItems(text) {
  if (!text) return [];
  const parts = text.includes('\n') ? text.split(/\r?\n/) : text.split(/,\s+/);
  return parts.map((s) => s.trim()).filter(Boolean);
}

(async function init() {
  const id = Number(new URLSearchParams(location.search).get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    render(app, html`<div class="empty" style="margin-top:40px"><strong>Không tìm thấy sản phẩm</strong><a class="btn primary" href="index.html">Về cửa hàng</a></div>`);
    return;
  }
  let p;
  try { p = await GET('/api/products/' + id); }
  catch (e) {
    render(app, html`<div class="empty" style="margin-top:40px" role="alert"><strong>${e.status === 404 ? 'Không tìm thấy sản phẩm' : 'Không tải được sản phẩm'}</strong>${errMsg(e)}
      <div><a class="btn primary" href="index.html">Về cửa hàng</a></div></div>`);
    return;
  }
  document.title = p.tenSanPham + ' - Flash Mobile';
  const out = p.soLuongTon <= 0;
  const specs = specItems(p.thongSoKyThuat);

  render(app, html`
    <p class="crumbs" style="margin-top:20px"><a href="index.html">Cửa hàng</a> / <a href="index.html?categoryId=${p.maDanhMuc}">${p.tenDanhMuc}</a></p>
    <div class="detail" style="margin-top:12px">
      <div class="detail-img"><img src="${imgSrc(p.hinhAnh)}" alt="${p.tenSanPham}"></div>
      <div class="detail-info">
        <h1>${p.tenSanPham}</h1>
        <div class="row"><span class="price-tag lg" style="--tag-hole:#f4f6f6">${money(p.giaBan)}</span>${stockLabel(p.soLuongTon)}</div>
        ${p.moTa ? html`<p>${p.moTa}</p>` : ''}
        <div class="buy-row">
          <div>
            <label for="qty">Số lượng</label>
            <div class="qty">
              <button type="button" id="minus" aria-label="Giảm">−</button>
              <input id="qty" type="number" min="1" max="${Math.max(p.soLuongTon, 1)}" value="1" ${out ? raw('disabled') : ''}>
              <button type="button" id="plus" aria-label="Tăng">+</button>
            </div>
          </div>
          <button type="button" class="btn primary" id="add" ${out ? raw('disabled') : ''}>${out ? 'Hết hàng' : 'Thêm vào giỏ'}</button>
        </div>
        ${specs.length ? html`<div><h2 style="margin-bottom:8px">Thông số kỹ thuật</h2><ul class="spec">${specs.map((s) => html`<li>${s}</li>`)}</ul></div>` : ''}
      </div>
    </div>`);

  const qty = document.getElementById('qty');
  const clamp = () => {
    let v = parseInt(qty.value, 10);
    if (!Number.isFinite(v) || v < 1) v = 1;
    if (v > p.soLuongTon) v = Math.max(p.soLuongTon, 1);
    qty.value = v;
    return v;
  };
  document.getElementById('minus').addEventListener('click', () => { qty.value = Number(qty.value) - 1; clamp(); });
  document.getElementById('plus').addEventListener('click', () => { qty.value = Number(qty.value) + 1; clamp(); });
  qty.addEventListener('change', clamp);
  document.getElementById('add').addEventListener('click', async (e) => {
    e.target.disabled = true;
    await addToCart(p.maSanPham, clamp());
    e.target.disabled = false;
  });
})();
