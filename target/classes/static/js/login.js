/* Trang đăng nhập */
'use strict';
renderHeader('login');

const form = document.getElementById('form');
const errorBox = document.getElementById('error');
const note = document.getElementById('note');

if (Auth.user() && Auth.token()) location.replace(landingFor(Auth.user()));

if (new URLSearchParams(location.search).get('expired')) {
  note.textContent = 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.';
  note.hidden = false;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.hidden = true;
  const body = { tenDangNhap: form.tenDangNhap.value.trim(), matKhau: form.matKhau.value };
  if (!body.tenDangNhap || !body.matKhau) {
    errorBox.textContent = 'Nhập tên đăng nhập và mật khẩu.';
    errorBox.hidden = false;
    return;
  }
  const btn = document.getElementById('submit');
  btn.disabled = true;
  try {
    const res = await api('POST', '/api/auth/login', body, { auth: false });
    Auth.save(res.token, res.user);
    location.href = landingFor(res.user);
  } catch (err) {
    errorBox.textContent = errMsg(err);
    errorBox.hidden = false;
    form.matKhau.value = '';
    form.matKhau.focus();
    btn.disabled = false;
  }
});
