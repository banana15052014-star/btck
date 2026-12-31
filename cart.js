import { collection, getDocs } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

export const cartStorageKey = 'son-moc-cart';
const validCapacities = new Set([1, 5, 18]);

function isCartItem(item) {
  return item
    && typeof item.code === 'string'
    && typeof item.name === 'string'
    && typeof item.hex === 'string'
    && typeof item.category === 'string'
    && validCapacities.has(item.size)
    && Number.isInteger(item.quantity)
    && item.quantity > 0
    && Number.isFinite(item.unitPrice)
    && item.unitPrice > 0;
}

export async function loadPaintPrices(db) {
  const snapshot = await getDocs(collection(db, 'prices'));
  if (snapshot.empty) {
    throw new Error('Firestore chưa có giá trong collection "prices".');
  }

  const prices = {};
  snapshot.docs.forEach((document) => {
    const { capacity, price } = document.data();
    if (!validCapacities.has(capacity) || !Number.isFinite(price) || price <= 0) {
      throw new Error(`Tài liệu giá ${document.id} cần có capacity (1, 5 hoặc 18) và price hợp lệ.`);
    }
    if (Object.prototype.hasOwnProperty.call(prices, capacity)) {
      throw new Error(`Collection "prices" có nhiều tài liệu cho dung tích ${capacity}L.`);
    }
    prices[capacity] = price;
  });
  return prices;
}

export function loadCart() {
  const storedCart = localStorage.getItem(cartStorageKey);
  if (!storedCart) return [];

  try {
    const items = JSON.parse(storedCart);
    if (!Array.isArray(items) || !items.every(isCartItem)) {
      console.error('Dữ liệu giỏ hàng đã lưu không hợp lệ.');
      return [];
    }
    return items;
  } catch (error) {
    console.error('Không thể đọc dữ liệu giỏ hàng đã lưu:', error);
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem(cartStorageKey, JSON.stringify(cart));
}

export function getCartQuantity(cart) {
  return cart.reduce((quantity, item) => quantity + item.quantity, 0);
}

export function addCartItem(cart, paint, size, unitPrice) {
  const existing = cart.find((item) => item.code === paint.code && item.size === size);
  if (existing) {
    existing.quantity += 1;
    existing.name = paint.name;
    existing.hex = paint.hex;
    existing.category = paint.category;
    existing.unitPrice = unitPrice;
  } else {
    cart.push({
      code: paint.code,
      name: paint.name,
      hex: paint.hex,
      category: paint.category,
      size,
      quantity: 1,
      unitPrice
    });
  }
}
