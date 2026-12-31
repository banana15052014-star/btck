import { db } from './firebase-config.js';
import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { addCartItem, getCartQuantity, loadCart, loadPaintPrices, saveCart } from './cart.js';

const allowedCategories = new Set(['green', 'earth', 'blue', 'warm', 'neutral']);
let paints = [];
let cart = loadCart();
let toastTimeout;
let paintPrices = {};

const paintList = document.querySelector('#paint-list');
const cartList = document.querySelector('#cart-list');
const cartTotal = document.querySelector('#cart-total');
const itemCount = document.querySelector('#item-count');
const searchInput = document.querySelector('#paint-search');
const paintStatus = document.querySelector('#paint-status');
const priceStatus = document.querySelector('#price-status');
const toast = document.querySelector('#toast');

function formatPrice(amount) {
  return `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove('visible'), 2200);
}

function renderPaints(filter = 'all', query = '') {
  paintList.replaceChildren();
  const normalizedQuery = query.trim().toLowerCase();
  const filteredPaints = paints
    .filter((paint) => filter === 'all' || paint.category === filter)
    .filter((paint) => !normalizedQuery
      || `${paint.name} ${paint.code}`.toLowerCase().includes(normalizedQuery));

  if (!filteredPaints.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = paints.length ? 'Không tìm thấy màu sơn phù hợp.' : 'Chưa có màu sơn để hiển thị.';
    paintList.append(empty);
    return;
  }

  filteredPaints.forEach((paint) => paintList.append(createPaintCard(paint)));
}

function createPaintCard(paint) {
  const card = document.createElement('article');
  card.className = 'paint-card';

  const swatch = document.createElement('span');
  swatch.className = 'swatch';
  swatch.style.setProperty('--swatch', paint.hex);
  swatch.setAttribute('aria-label', `Màu ${paint.name}`);

  const info = document.createElement('div');
  info.className = 'paint-info';
  const name = document.createElement('strong');
  name.className = 'paint-name';
  name.textContent = paint.name;
  const code = document.createElement('span');
  code.className = 'paint-code';
  code.textContent = `${paint.code} - ${paint.hex}`;
  info.append(name, code);

  const sizes = document.createElement('div');
  sizes.className = 'size-options';
  const sizesAvailable = Object.keys(paintPrices).map(Number).sort((a, b) => a - b);
  let selectedSize = sizesAvailable[0];
  const price = document.createElement('strong');
  price.className = 'price';
  price.textContent = selectedSize ? formatPrice(paintPrices[selectedSize]) : 'Chưa có giá';

  sizesAvailable.forEach((size) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `size-button${size === selectedSize ? ' selected' : ''}`;
    button.textContent = `${size}L`;
    button.setAttribute('aria-pressed', String(size === selectedSize));
    button.addEventListener('click', () => {
      selectedSize = size;
      sizes.querySelectorAll('.size-button').forEach((item) => {
        const selected = item === button;
        item.classList.toggle('selected', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      price.textContent = formatPrice(paintPrices[size]);
    });
    sizes.append(button);
  });

  const buyCell = document.createElement('div');
  buyCell.className = 'buy-cell';
  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'add-button';
  addButton.textContent = '+ Thêm';
  addButton.disabled = !selectedSize;
  addButton.addEventListener('click', () => {
    addCartItem(cart, paint, selectedSize, paintPrices[selectedSize]);
    saveCart(cart);
    renderCart();
    showToast(`Đã thêm ${paint.name} - ${selectedSize}L vào giỏ.`);
  });
  buyCell.append(price, addButton);

  card.append(swatch, info, sizes, buyCell);
  return card;
}

function renderCart() {
  cartList.replaceChildren();

  if (!cart.length) {
    const empty = document.createElement('p');
    empty.className = 'cart-empty';
    empty.textContent = 'Giỏ sơn đang trống.';
    cartList.append(empty);
  } else {
    cart.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'cart-item';

      const info = document.createElement('span');
      info.className = 'cart-item-name';
      info.textContent = item.name;
      const details = document.createElement('small');
      details.className = 'cart-item-volume';
      details.textContent = `${item.code} - ${item.size}L x ${item.quantity}`;
      info.append(details);

      const price = document.createElement('strong');
      price.className = 'cart-item-price';
      price.textContent = formatPrice(item.unitPrice * item.quantity);

      const removeButton = document.createElement('button');
      removeButton.className = 'cart-remove';
      removeButton.type = 'button';
      removeButton.textContent = 'Xóa';
      removeButton.setAttribute('aria-label', `Xóa ${item.name} ${item.size}L khỏi giỏ`);
      removeButton.addEventListener('click', () => {
        cart.splice(index, 1);
        saveCart(cart);
        renderCart();
      });
      row.append(info, price, removeButton);
      cartList.append(row);
    });
  }

  const total = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const quantity = getCartQuantity(cart);
  cartTotal.textContent = formatPrice(total);
  itemCount.textContent = `${quantity} món`;
  document.querySelector('#header-cart-count').textContent = String(quantity);
}

async function loadPaintsFromFirestore() {
  if (!db) {
    paintStatus.textContent = 'Firebase chưa được cấu hình nên không thể tải bảng màu.';
    return;
  }

  try {
    const snapshot = await getDocs(collection(db, 'colors'));
    paints = snapshot.docs.map((document) => {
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
    paintStatus.textContent = snapshot.empty
      ? 'Firestore chưa có màu trong collection "colors".'
      : `Đã tải ${paints.length} màu từ Firestore.`;
    renderPaints();
  } catch (error) {
    console.error('Không thể tải bảng màu từ Firestore:', error);
    paints = [];
    paintStatus.textContent = `Không tải được bảng màu (${error.code || error.message}).`;
    renderPaints();
  }
}

async function loadPricesFromFirestore() {
  if (!db) {
    priceStatus.textContent = 'Firebase chưa được cấu hình nên không thể tải giá.';
    return;
  }

  try {
    paintPrices = await loadPaintPrices(db);
    cart.forEach((item) => {
      if (Number.isFinite(paintPrices[item.size])) {
        item.unitPrice = paintPrices[item.size];
      }
    });
    saveCart(cart);
    renderCart();
    priceStatus.textContent = 'Đã tải giá từ Firestore.';
    const activeFilter = document.querySelector('.filter-chip.active');
    renderPaints(activeFilter?.dataset.filter || 'all', searchInput.value);
  } catch (error) {
    console.error('Không thể tải giá từ Firestore:', error);
    priceStatus.textContent = `Không tải được giá (${error.code || error.message}).`;
  }
}

document.querySelectorAll('.filter-chip').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.filter-chip').forEach((item) => item.classList.remove('active'));
    button.classList.add('active');
    renderPaints(button.dataset.filter, searchInput.value);
  });
});

document.querySelector('#search-button').addEventListener('click', () => {
  const activeFilter = document.querySelector('.filter-chip.active');
  renderPaints(activeFilter?.dataset.filter || 'all', searchInput.value);
});

searchInput.addEventListener('input', () => {
  const activeFilter = document.querySelector('.filter-chip.active');
  renderPaints(activeFilter?.dataset.filter || 'all', searchInput.value);
});

document.querySelector('#header-cart-button').addEventListener('click', () => {
  document.querySelector('.cart-panel').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

document.querySelector('#checkout-button').addEventListener('click', () => {
  showToast(cart.length ? 'Giỏ hàng của bạn đã sẵn sàng.' : 'Vui lòng chọn ít nhất một loại sơn.');
});

renderCart();
loadPaintsFromFirestore();
loadPricesFromFirestore();
