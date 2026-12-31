import { db } from './firebase-config.js';
// collection lấy tham chiếu collection; getDocs đọc toàn bộ tài liệu trong collection.
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { addCartItem, getCartQuantity, loadCart, loadPaintPrices, saveCart } from './cart.js';

// Đây là bộ màu mẫu để trang vẫn dùng được khi Firestore chưa có dữ liệu.
// category phải là một trong các nhóm green, earth, blue, warm hoặc neutral.
const fallbackColors = [
  { code: 'SM-01', name: 'Rêu Rừng', hex: '#2F5147', category: 'green' },
  { code: 'SM-02', name: 'Lá Thông Đậm', hex: '#6F8F82', category: 'green' },
  { code: 'SM-03', name: 'Bạch Đàn Mơ', hex: '#A9CFC0', category: 'green' },
  { code: 'SM-04', name: 'Sương Mai', hex: '#AFCFC4', category: 'green' },
  { code: 'SM-05', name: 'Đất Nung', hex: '#C9674B', category: 'earth' },
  { code: 'SM-06', name: 'Gạch Chín', hex: '#9B4229', category: 'earth' },
  { code: 'SM-07', name: 'Hổ Phách Nồng', hex: '#D79A37', category: 'warm' },
  { code: 'SM-08', name: 'Mật Ong Rừng', hex: '#A87500', category: 'earth' },
  { code: 'SM-09', name: 'Chàm Cổ', hex: '#293D5B', category: 'blue' },
  { code: 'SM-10', name: 'Biển Sâu', hex: '#345977', category: 'blue' },
  { code: 'SM-11', name: 'Sương Biển', hex: '#7FA2B3', category: 'blue' },
  { code: 'SM-12', name: 'Bầu Trời Nhạt', hex: '#C4DCE3', category: 'blue' },
  { code: 'SM-13', name: 'Hồng Đất Sét', hex: '#C98B7B', category: 'warm' },
  { code: 'SM-14', name: 'Cánh Hoa Khô', hex: '#A15D55', category: 'warm' },
  { code: 'SM-15', name: 'Vải Lanh Thô', hex: '#E9DFC9', category: 'neutral' },
  { code: 'SM-16', name: 'Cỏ Khô', hex: '#C2B58B', category: 'neutral' },
  { code: 'SM-17', name: 'Giấy Dó', hex: '#F8F8F4', category: 'neutral' },
  { code: 'SM-18', name: 'Đá Vôi Ấm', hex: '#E8EBE4', category: 'neutral' },
  { code: 'SM-19', name: 'Xám Đá Cuội', hex: '#858D88', category: 'neutral' },
  { code: 'SM-20', name: 'Than Mộc', hex: '#313633', category: 'neutral' },
  { code: 'SM-21', name: 'Gỗ Sồi Nhạt', hex: '#D2C0A2', category: 'neutral' },
  { code: 'SM-22', name: 'Mùi Tết Mộc', hex: '#B38D3D', category: 'earth' },
  { code: 'SM-23', name: 'Rêu Đá', hex: '#405E53', category: 'green' },
  { code: 'SM-24', name: 'Cát Hồng', hex: '#E7C8BE', category: 'warm' }
];

let colors = fallbackColors;
// Grid chứa toàn bộ thẻ màu được tạo bằng DOM.
const grid = document.querySelector('#color-grid');
// Vùng xem trước màu lớn ở phía trên.
const featuredSwatch = document.querySelector('#featured-swatch');
// Vùng hiển thị mã sản phẩm của màu đang chọn.
const featuredCode = document.querySelector('#featured-code');
// Vùng hiển thị tên màu đang chọn.
const featuredName = document.querySelector('#featured-name');
// Vùng hiển thị mã HEX để sao chép.
const copyCodeValue = document.querySelector('#copy-code-value');
// Vùng hiển thị tổng số màu trong lưới.
const resultCount = document.querySelector('#result-count');
// Ô chọn dung tích sơn.
const volumeSelect = document.querySelector('#volume-select');
// Vùng hiển thị giá tương ứng dung tích.
const price = document.querySelector('#price');
const priceStatus = document.querySelector('#price-status');
const addToCartButton = document.querySelector('#add-to-cart');
// Huy hiệu số lượng trong giỏ hàng.
const cartCount = document.querySelector('#cart-count');
// Nút mở/trình bày trạng thái giỏ hàng.
const cartButton = document.querySelector('#cart-button');
// Thông báo nhỏ nổi ở góc dưới trang.
const toast = document.querySelector('#toast');
// Thông báo trạng thái tải dữ liệu Firebase.
const dataStatus = document.querySelector('#data-status');

// Lưu trạng thái tương tác hiện tại của trang.
let selectedColor = colors[0];
let toastTimeout;
let cart = loadCart();
let paintPrices = {};

// Hiện thông báo tạm thời cho các thao tác như thêm giỏ hoặc sao chép mã.
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 2600);
}

// Định dạng số tiền theo cách viết tiền Việt Nam.
function formatPrice(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;
}

function getFirebaseErrorDetails(error) {
  if (error.code === 'permission-denied') {
    return 'Firestore từ chối quyền đọc. Hãy cấp quyền read cho collection "colors" và "prices" trong Firestore Rules.';
  }
  return error.code || error.message;
}

// Cập nhật giá tương ứng với dung tích sơn đã chọn.
function updatePrice() {
  const selectedPrice = paintPrices[volumeSelect.value];
  const hasPrice = Number.isFinite(selectedPrice);
  price.textContent = hasPrice ? formatPrice(selectedPrice) : 'Chưa có giá';
  addToCartButton.disabled = !hasPrice;
}

function updatePriceOptions() {
  let firstAvailableSize = '';
  Array.from(volumeSelect.options).forEach((option) => {
    const available = Number.isFinite(paintPrices[option.value]);
    option.disabled = !available;
    if (available && !firstAvailableSize) firstAvailableSize = option.value;
  });

  if (!Number.isFinite(paintPrices[volumeSelect.value])) {
    volumeSelect.value = firstAvailableSize;
  }
  updatePrice();
}

function updateCartCount() {
  const quantity = getCartQuantity(cart);
  cartCount.textContent = String(quantity);
  cartButton.setAttribute('aria-label', `Giỏ hàng, ${quantity} sản phẩm`);
}

// Đồng bộ màu được chọn lên thẻ xem trước và đánh dấu lại thẻ trong lưới.
function selectColor(color) {
  selectedColor = color;
  featuredSwatch.style.backgroundColor = color.hex;
  featuredSwatch.setAttribute('aria-label', `Màu ${color.name}, mã ${color.hex}`);
  featuredCode.textContent = color.code;
  featuredName.textContent = color.name;
  copyCodeValue.textContent = color.hex;
  renderColors();
}

// Tạo một thẻ màu bằng DOM và gắn thao tác chọn màu.
function createColorCard(color) {
  const card = document.createElement('button');
  card.className = `color-card${color.code === selectedColor.code ? ' selected' : ''}`;
  card.type = 'button';
  card.setAttribute('aria-pressed', String(color.code === selectedColor.code));
  card.setAttribute('aria-label', `Chọn màu ${color.name}, mã ${color.hex}`);

  const chip = document.createElement('span');
  chip.className = 'color-chip';
  chip.style.setProperty('--swatch', color.hex);

  const code = document.createElement('span');
  code.className = 'color-code';
  code.textContent = color.code;

  const check = document.createElement('span');
  check.className = 'color-check';
  check.setAttribute('aria-hidden', 'true');
  check.innerHTML = '<svg viewBox="0 0 16 16"><path d="m3 8 3.2 3.2L13 4.5"/></svg>';
  chip.append(code, check);

  const info = document.createElement('span');
  info.className = 'color-info';
  const name = document.createElement('span');
  name.className = 'color-name';
  name.textContent = color.name;
  const hex = document.createElement('span');
  hex.className = 'color-hex';
  hex.textContent = color.hex;
  info.append(name, hex);
  card.append(chip, info);
  card.addEventListener('click', () => selectColor(color));
  return card;
}

// Vẽ lại lưới màu dựa trên nhóm lọc đang được chọn.
function renderColors() {
  grid.replaceChildren();
  if (colors.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Chưa có màu sơn nào.';
    grid.append(empty);
  } else {
    colors.forEach((color) => grid.append(createColorCard(color)));
  }
  resultCount.textContent = `${colors.length} màu sắc`;
}

// Gọi Firestore collection "colors"; mỗi tài liệu cần có code, name, hex và category.
// Nếu API lỗi hoặc collection trống, giữ bộ màu mẫu và báo trạng thái ngay trên trang.
async function loadPricesFromFirebase() {
  if (!db) {
    priceStatus.textContent = 'Firebase chưa được cấu hình nên không thể tải giá.';
    return;
  }

  try {
    paintPrices = await loadPaintPrices(db);
    priceStatus.textContent = 'Đã tải giá từ Firestore.';
    updatePriceOptions();
  } catch (error) {
    console.error('Không thể tải giá từ Firestore:', error);
    priceStatus.textContent = `Không tải được giá: ${getFirebaseErrorDetails(error)}`;
    updatePriceOptions();
  }
}

async function loadColorsFromFirebase() {
  if (!db) {
    dataStatus.textContent = 'Firebase chưa được cấu hình. Đang hiển thị bảng màu mẫu.';
    return;
  }

  try {
    const snapshot = await getDocs(collection(db, 'colors'));
    if (snapshot.empty) {
      dataStatus.textContent = 'Firestore chưa có màu trong collection "colors". Đang hiển thị bảng màu mẫu.';
      return;
    }

    const allowedCategories = new Set(['green', 'earth', 'blue', 'warm', 'neutral']);
    const firebaseColors = snapshot.docs.map((document) => {
      const color = document.data();
      const isValid = typeof color.code === 'string'
        && typeof color.name === 'string'
        && /^#[0-9A-Fa-f]{6}$/.test(color.hex)
        && allowedCategories.has(color.category);

      if (!isValid) {
        throw new Error(`Tài liệu ${document.id} cần có code, name, hex hợp lệ và category hợp lệ.`);
      }

      return {
        code: color.code,
        name: color.name,
        hex: color.hex.toUpperCase(),
        category: color.category
      };
    });

    colors = firebaseColors;
    selectedColor = colors[0];
    dataStatus.textContent = `Đã tải ${colors.length} màu từ Firebase.`;
    selectColor(selectedColor);
  } catch (error) {
    console.error('Không thể tải bảng màu từ Firestore:', error);
    dataStatus.textContent = `Không tải được bảng màu: ${getFirebaseErrorDetails(error)} Đang hiển thị bảng màu mẫu.`;
  }
}

// Trong từng nhóm tùy chọn, chỉ cho phép chọn một nút tại một thời điểm.
document.querySelectorAll('.option-button').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll(`[data-option-group="${button.dataset.optionGroup}"]`).forEach((option) => {
      option.classList.toggle('selected', option === button);
      option.setAttribute('aria-pressed', String(option === button));
    });
  });
});

volumeSelect.addEventListener('change', updatePrice);

// Lưu thông tin từng sản phẩm để trang thanh toán có thể dựng lại giỏ.
addToCartButton.addEventListener('click', () => {
  const size = Number(volumeSelect.value);
  addCartItem(cart, selectedColor, size, paintPrices[size]);
  saveCart(cart);
  updateCartCount();
  showToast(`Đã thêm ${selectedColor.name} (${volumeSelect.value}L) vào giỏ hàng.`);
});

cartButton.addEventListener('click', () => {
  window.location.href = 'payment.html';
});

// Sao chép mã HEX của màu đang chọn vào clipboard.
document.querySelector('#copy-code').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(selectedColor.hex);
    showToast(`Đã sao chép mã màu ${selectedColor.hex}.`);
  } catch (error) {
    showToast('Không thể sao chép mã màu. Vui lòng chọn và sao chép mã hiển thị.');
  }
});

// Khởi tạo giao diện trước, sau đó tải dữ liệu Firestore nếu khả dụng.
updateCartCount();
updatePrice();
renderColors();
loadColorsFromFirebase();
loadPricesFromFirebase();
