/* Trang đăng ký tài khoản khách hàng */
'use strict';
renderHeader('register');

const form = document.getElementById('form');
const errorBox = document.getElementById('error');

if (Auth.user() && Auth.token()) location.replace(landingFor(Auth.user()));

function showError(msg) { errorBox.textContent = msg; errorBox.hidden = false; errorBox.scrollIntoView({ block: 'nearest' }); }

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.hidden = true;
  if (!form.reportValidity()) return;
  if (form.matKhau.value !== form.matKhau2.value) {
    showError('Hai mật khẩu chưa giống nhau.');
    form.matKhau2.focus();
    return;
  }
  const body = formData(form);
  delete body.matKhau2;
  const btn = document.getElementById('submit');
  btn.disabled = true;
  try {
    const res = await api('POST', '/api/auth/register', body, { auth: false });
    Auth.save(res.token, res.user);
    location.href = landingFor(res.user);
  } catch (err) {
    showError(errMsg(err));
    btn.disabled = false;
  }
});
