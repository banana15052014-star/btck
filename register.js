// Nhập dịch vụ xác thực và các hàm tạo tài khoản từ Firebase.
import { auth, db, firebaseConfigured } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  doc,
  serverTimestamp,
  setDoc
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

// Lấy các phần tử cần thao tác trong giao diện đăng ký.
// form chứa tên, email, mật khẩu, điều khoản và nút đăng ký.
const form = document.querySelector('#register-form');
// statusMessage hiển thị kết quả tạo tài khoản hoặc lỗi Firebase.
const statusMessage = document.querySelector('#status-message');
// passwordInput là ô nhập mật khẩu chính.
const passwordInput = document.querySelector('#password');
// passwordToggle đổi ô mật khẩu giữa dạng ẩn và dạng hiện chữ.
const passwordToggle = document.querySelector('.password-toggle');
// submitButton bị vô hiệu hóa tạm thời trong quá trình tạo tài khoản.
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
    'auth/operation-not-allowed': 'Firebase chưa bật đăng ký bằng Email/Mật khẩu. Vào Firebase Console → Authentication → Sign-in method và bật Email/Password.',
    'auth/configuration-not-found': 'Firebase Authentication chưa được thiết lập cho project này. Hãy mở Firebase Console → Authentication và hoàn tất thiết lập.',
    'auth/invalid-api-key': 'API key Firebase không hợp lệ. Hãy kiểm tra cấu hình trong js/firebase-config.js.',
    'auth/network-request-failed': 'Không kết nối được Firebase. Hãy kiểm tra mạng và thử lại.'
  };
  return messages[error.code] || `Không thể tạo tài khoản (mã lỗi Firebase: ${error.code || 'không xác định'}).`;
}

// Bật hoặc tắt chế độ hiển thị mật khẩu.
passwordToggle.addEventListener('click', () => {
  const shouldShow = passwordInput.type === 'password';
  passwordInput.type = shouldShow ? 'text' : 'password';
  passwordToggle.textContent = shouldShow ? 'Ẩn' : 'Hiện';
  passwordToggle.setAttribute('aria-label', shouldShow ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  passwordToggle.setAttribute('aria-pressed', String(shouldShow));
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

    const displayName = form.elements.name.value.trim();
    try {
      await updateProfile(credential.user, { displayName });
    } catch (error) {
      console.error('Tạo tài khoản thành công nhưng không lưu được tên hiển thị:', error);
      showMessage(
        `Tài khoản đã được tạo nhưng không lưu được tên hiển thị (${error.code || 'lỗi không xác định'}).`,
        true
      );
      return;
    }

    try {
      // Chỉ lưu thông tin hồ sơ cần thiết; tuyệt đối không lưu mật khẩu vào Firestore.
      await setDoc(doc(db, 'users', credential.user.uid), {
        uid: credential.user.uid,
        displayName,
        email: credential.user.email,
        createdAt: serverTimestamp()
      });
      showMessage('Tạo tài khoản thành công. Đang chuyển đến trang chủ...', false);
      // Điều hướng sang trang chủ sau khi đăng ký và lưu hồ sơ thành công.
      window.setTimeout(() => {
        window.location.href = 'index.html';
      }, 700);
    } catch (error) {
      console.error('Tài khoản đã được tạo nhưng không lưu được hồ sơ Firestore:', error);
      showMessage(
        `Tài khoản đã được tạo nhưng không lưu được hồ sơ Firestore (${error.code || 'lỗi không xác định'}). Kiểm tra Firestore Rules.`,
        true
      );
    }
  } catch (error) {
    showMessage(getErrorMessage(error), true);
  } finally {
    submitButton.disabled = false;
  }
});
