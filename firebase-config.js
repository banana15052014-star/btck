// Dùng CDN để các trang HTML tĩnh có thể nạp Firebase mà không cần bundler.
// Module App khởi tạo và liên kết ứng dụng web với project Firebase.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
// Module Authentication tạo cổng đăng nhập/đăng ký cho các trang auth.
import { getAuth } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
// Module Firestore tạo kết nối đọc/ghi dữ liệu cho bảng màu và hồ sơ người dùng.
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

// Cấu hình Firebase được lấy từ Firebase Console của project beobeo-c8851.
const firebaseConfig = {
  // API key xác thực các yêu cầu Firebase từ ứng dụng web.
  apiKey: 'AIzaSyC7KN5d3fIVss0YBxCuyjZ0obzLngkyHVo',
  // Miền auth dùng để mở Google hoặc xử lý luồng chuyển hướng.
  authDomain: 'beobeo-c8851.firebaseapp.com',
  // ID project dùng để truy cập các dịch vụ Firebase.
  projectId: 'beobeo-c8851',
  // Bucket lưu trữ tệp trên Firebase Storage.
  storageBucket: 'beobeo-c8851.firebasestorage.app',
  // ID gửi tin nhắn dùng cho cấu hình Firebase.
  messagingSenderId: '24150338250',
  // ID duy nhất nhận diện ứng dụng web trong project.
  appId: '1:24150338250:web:1c97db688045bd9125e233',
  // ID Measurement dùng Analytics để thống kê lượt truy cập.
  measurementId: 'G-C8V4512J3B'
};

// Cho các trang JavaScript biết cấu hình Firebase có đủ dữ liệu tối thiểu hay chưa.
export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

// Khởi tạo một instance Firebase App dùng chung.
const app = initializeApp(firebaseConfig);

// Chia sẻ cùng một ứng dụng Firebase với các trang đăng nhập, đăng ký và bảng màu.
export const auth = getAuth(app);
export const db = getFirestore(app);
