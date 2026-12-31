// Nhập dịch vụ xác thực và các hàm đăng nhập từ Firebase.
import { auth, db, firebaseConfigured } from './firebase-config.js';
import {
  GoogleAuthProvider,
  getRedirectResult,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  doc,
  getDoc
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

// Lấy các phần tử cần thao tác trong giao diện đăng nhập.
// form chứa toàn bộ ô nhập và nút đăng nhập bằng email.
const form = document.querySelector('#login-form');
// statusMessage hiển thị thông báo thành công, thất bại hoặc hướng dẫn.
const statusMessage = document.querySelector('#status-message');
// passwordInput lưu ô nhập mật khẩu để đổi kiểu password/text.
const passwordInput = document.querySelector('#password');
// passwordToggle là nút con mắt bật/tắt hiển thị mật khẩu.
const passwordToggle = document.querySelector('.password-toggle');
// submitButton được khóa trong lúc xử lý để tránh gửi biểu mẫu nhiều lần.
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
    'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
    'auth/wrong-password': 'Mật khẩu không chính xác.',
    'auth/too-many-requests': 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.',
    'auth/popup-closed-by-user': 'Cửa sổ đăng nhập Google đã bị đóng.',
    'auth/popup-blocked': 'Trình duyệt đã chặn cửa sổ Google. Hãy cho phép popup rồi thử lại.',
    'auth/unauthorized-domain': 'Tên miền hiện tại chưa được cho phép trong Firebase Authentication.',
    'auth/operation-not-allowed': 'Google chưa được bật trong Firebase Authentication. Vào Firebase Console → Authentication → Sign-in method và bật Google.',
    'auth/cancelled-popup-request': 'Yêu cầu đăng nhập Google trước đó đã bị hủy.',
    'auth/account-exists-with-different-credential': 'Email này đã được đăng ký bằng phương thức đăng nhập khác.',
    'auth/network-request-failed': 'Không kết nối được Firebase. Hãy kiểm tra mạng và thử lại.',
    'auth/operation-not-supported-in-this-environment': 'Hãy mở trang bằng localhost hoặc HTTPS để đăng nhập Google.',
    'auth/web-storage-unsupported': 'Trình duyệt đang chặn bộ nhớ cần thiết cho đăng nhập Google. Hãy bật cookie và bộ nhớ trang web.'
  };
  return messages[error.code] || 'Không thể đăng nhập. Vui lòng thử lại.';
}

// Đọc hồ sơ của người dùng đã đăng nhập từ Firestore.
async function showSignedInProfile(user) {
  try {
    const profileSnapshot = await getDoc(doc(db, 'users', user.uid));
    const profile = profileSnapshot.exists() ? profileSnapshot.data() : null;
    const displayName = profile?.displayName || user.displayName;
    const greeting = displayName ? `, ${displayName}` : '';
    showMessage(`Đăng nhập thành công${greeting}! Đang chuyển đến trang chủ...`, false);
    // Chuyển về trang chủ sau khi xác thực và đọc hồ sơ thành công.
    window.setTimeout(() => {
      window.location.href = 'index.html';
    }, 700);
  } catch (error) {
    console.error('Đăng nhập thành công nhưng không đọc được hồ sơ Firestore:', error);
    showMessage(
      `Đăng nhập thành công nhưng không tải được hồ sơ Firestore (${error.code || 'lỗi không xác định'}).`,
      true
    );
  }
}

// Bật hoặc tắt chế độ hiển thị mật khẩu.
passwordToggle.addEventListener('click', () => {
  const shouldShow = passwordInput.type === 'password';
  passwordInput.type = shouldShow ? 'text' : 'password';
  passwordToggle.setAttribute('aria-label', shouldShow ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  passwordToggle.setAttribute('aria-pressed', String(shouldShow));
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
    await showSignedInProfile(credential.user);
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
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    await showSignedInProfile(credential.user);
  } catch (error) {
    if (error.code === 'auth/popup-blocked') {
      showMessage('Trình duyệt chặn cửa sổ Google. Đang chuyển sang trang đăng nhập Google...', false);
      try {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        await signInWithRedirect(auth, provider);
        return;
      } catch (redirectError) {
        showMessage(getErrorMessage(redirectError), true);
      }
    } else {
      showMessage(getErrorMessage(error), true);
    }
  } finally {
    if (button.isConnected) {
      button.disabled = false;
    }
  }
});

// Hiển thị kết quả khi đăng nhập Google dùng luồng chuyển hướng.
if (firebaseConfigured) {
  getRedirectResult(auth)
    .then(async (credential) => {
      if (credential?.user) {
        await showSignedInProfile(credential.user);
      }
    })
    .catch((error) => {
      showMessage(getErrorMessage(error), true);
    });
}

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
  if (!form.elements.email.validity.valid) {
    form.elements.email.focus();
    showMessage('Địa chỉ email không hợp lệ.', true);
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    showMessage('Đã gửi email hướng dẫn đặt lại mật khẩu.', false);
  } catch (error) {
    showMessage(getErrorMessage(error), true);
  }
});
