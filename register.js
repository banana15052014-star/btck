// Nhập dịch vụ xác thực và các hàm tạo tài khoản từ Firebase.
import { auth, firebaseConfigured } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

// Lấy các phần tử cần thao tác trong giao diện đăng ký.
const form = document.querySelector('#register-form');
const statusMessage = document.querySelector('#status-message');
const passwordInput = document.querySelector('#password');
const passwordToggle = document.querySelector('.password-toggle');
const submitButton = form.querySelector('[type="submit"]');

// Hiển thị thông báo và đánh dấu trạng thái lỗi.
function showMessage(message, isError) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle('is-error', isError);
}

// Chuyển mã lỗi Firebase thành nội dung dễ hiểu bằng tiếng Việt.
function getErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'Email này đã được đăng ký.',
    'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
    'auth/weak-password': 'Mật khẩu chưa đủ mạnh. Hãy dùng ít nhất 6 ký tự.',
    'auth/operation-not-allowed': 'Phương thức Email/Mật khẩu chưa được bật trong Firebase Authentication.'
  };
  return messages[error.code] || 'Không thể tạo tài khoản. Vui lòng thử lại.';
}

// Bật hoặc tắt chế độ hiển thị mật khẩu.
passwordToggle.addEventListener('click', () => {
  const shouldShow = passwordInput.type === 'password';
  passwordInput.type = shouldShow ? 'text' : 'password';
  passwordToggle.textContent = shouldShow ? 'Ẩn' : 'Hiện';
  passwordToggle.setAttribute('aria-label', shouldShow ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
});

// Tạo tài khoản và lưu tên hiển thị người dùng.
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!firebaseConfigured) {
    showMessage('Hãy thêm cấu hình Firebase vào js/firebase-config.js trước.', true);
    return;
  }

  submitButton.disabled = true;
  showMessage('Đang tạo tài khoản...', false);
  try {
    const credential = await createUserWithEmailAndPassword(
      auth,
      form.elements.email.value.trim(),
      passwordInput.value
    );

    try {
      await updateProfile(credential.user, { displayName: form.elements.name.value.trim() });
      showMessage('Tạo tài khoản thành công. Bạn đã được đăng nhập.', false);
    } catch (error) {
      showMessage('Tài khoản đã được tạo nhưng chưa lưu được tên hiển thị. Bạn vẫn đã được đăng nhập.', true);
    }
  } catch (error) {
    showMessage(getErrorMessage(error), true);
  } finally {
    submitButton.disabled = false;
  }
});
