// Nhập SDK Firebase dùng cho xác thực người dùng.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

// Kiểm tra các giá trị cấu hình trước khi khởi tạo Firebase.
export const firebaseConfigured = Object.values(firebaseConfig)
  .every((value) => value && !value.startsWith(''));

// Chỉ tạo dịch vụ Authentication khi cấu hình Firebase đã hợp lệ.
export const auth = firebaseConfigured
  ? getAuth(initializeApp(firebaseConfig))
  : null;
