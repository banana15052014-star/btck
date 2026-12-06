// Nhập dịch vụ xác thực và các hàm đăng nhập từ Firebase.
import { auth, firebaseConfigured } from './firebase-config.js';
import {
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

// Lấy các phần tử cần thao tác trong giao diện đăng nhập.
const form = document.querySelector('#login-form');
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
    'auth/invalid-credential': 'Email hoặc mật khẩu không chính xác.',
    'auth/user-not-found': 'Không tìm thấy tài khoản với email này.',
    'auth/wrong-password': 'Mật khẩu không chính xác.',
    'auth/too-many-requests': 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.',
    'auth/popup-closed-by-user': 'Cửa sổ đăng nhập Google đã bị đóng.',
    'auth/popup-blocked': 'Trình duyệt đã chặn cửa sổ Google. Hãy cho phép popup rồi thử lại.',
    'auth/unauthorized-domain': 'Tên miền hiện tại chưa được cho phép trong Firebase Authentication.'
  };
  return messages[error.code] || 'Không thể đăng nhập. Vui lòng thử lại.';
}

// Bật hoặc tắt chế độ hiển thị mật khẩu.
passwordToggle.addEventListener('click', () => {
  const shouldShow = passwordInput.type === 'password';
  passwordInput.type = shouldShow ? 'text' : 'password';
  passwordToggle.setAttribute('aria-label', shouldShow ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
});

// Xử lý đăng nhập bằng email và mật khẩu.
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!firebaseConfigured) {
    showMessage('Hãy thêm cấu hình Firebase vào js/firebase-config.js trước.', true);
    return;
  }

  submitButton.disabled = true;
  showMessage('Đang đăng nhập...', false);
  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      form.elements.email.value.trim(),
      passwordInput.value
    );
    showMessage(`Đăng nhập thành công${credential.user.email ? `: ${credential.user.email}` : '.'}`, false);
  } catch (error) {
    showMessage(getErrorMessage(error), true);
  } finally {
    submitButton.disabled = false;
  }
});

// Xử lý đăng nhập bằng tài khoản Google.
document.querySelector('#google-button').addEventListener('click', async (event) => {
  if (!firebaseConfigured) {
    showMessage('Hãy thêm cấu hình Firebase vào js/firebase-config.js trước.', true);
    return;
  }

  const button = event.currentTarget;
  button.disabled = true;
  showMessage('Đang kết nối với Google...', false);
  try {
    const credential = await signInWithPopup(auth, new GoogleAuthProvider());
    showMessage(`Đăng nhập Google thành công${credential.user.email ? `: ${credential.user.email}` : '.'}`, false);
  } catch (error) {
    showMessage(getErrorMessage(error), true);
  } finally {
    button.disabled = false;
  }
});

// Gửi email đặt lại mật khẩu khi người dùng yêu cầu.
document.querySelector('#forgot-link').addEventListener('click', async (event) => {
  event.preventDefault();
  if (!firebaseConfigured) {
    showMessage('Hãy thêm cấu hình Firebase vào js/firebase-config.js trước.', true);
    return;
  }

  const email = form.elements.email.value.trim();
  if (!email) {
    form.elements.email.focus();
    showMessage('Nhập email để nhận liên kết đặt lại mật khẩu.', true);
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showMessage('Đã gửi email hướng dẫn đặt lại mật khẩu.', false);
  } catch (error) {
    showMessage(getErrorMessage(error), true);
  }
});
