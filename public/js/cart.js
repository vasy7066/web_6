// Утилита для API запросов
async function apiRequest(method, url, body = null) {
  const options = {
    method: method,
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include'
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.message || 'Ошибка запроса');
  }
  
  return data;
}

// Показать уведомление
function showNotification(message, type = 'success') {
  // Удаляем предыдущие уведомления
  const existingNotification = document.querySelector('.notification');
  if (existingNotification) {
    existingNotification.remove();
  }

  // Создаем новое уведомление
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);

  // Показываем с анимацией
  setTimeout(() => notification.classList.add('show'), 10);

  // Убираем через 3 секунды
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// Обновить счетчик корзины в шапке
async function updateCartCount() {
  try {
    const data = await apiRequest('GET', '/api/cart');
    const cartLinks = document.querySelectorAll('.cart-count');
    cartLinks.forEach(link => {
      const countSpan = link.querySelector('.count');
      if (countSpan) {
        countSpan.textContent = data.itemCount;
        if (data.itemCount > 0) {
          countSpan.style.display = 'inline';
        } else {
          countSpan.style.display = 'none';
        }
      }
    });
  } catch (error) {
    console.error('Ошибка обновления счетчика корзины:', error);
  }
}

// Добавить товар в корзину (AJAX)
async function addToCartAjax(productId, quantity = 1) {
  const button = event.target;
  const originalText = button.textContent;
  
  try {
    button.disabled = true;
    button.textContent = 'Добавление...';
    
    const data = await apiRequest('POST', '/api/cart/items', {
      productId: productId,
      quantity: quantity
    });
    
    showNotification('✓ Товар добавлен в корзину', 'success');
    await updateCartCount();
    
    button.textContent = '✓ Добавлено';
    setTimeout(() => {
      button.textContent = originalText;
      button.disabled = false;
    }, 1500);
    
  } catch (error) {
    showNotification('✗ ' + error.message, 'error');
    button.textContent = originalText;
    button.disabled = false;
  }
}

// Обновить количество товара в корзине
async function updateCartItemQuantity(productId, quantity) {
  try {
    await apiRequest('PUT', `/api/cart/items/${productId}`, { quantity });
    await recalculateCartTotals();
    showNotification('Количество обновлено', 'success');
  } catch (error) {
    showNotification('✗ ' + error.message, 'error');
  }
}

// Удалить товар из корзины
async function removeFromCart(productId) {
  if (!confirm('Удалить товар из корзины?')) {
    return;
  }
  
  try {
    await apiRequest('DELETE', `/api/cart/items/${productId}`);
    
    // Удаляем элемент со страницы
    const cartItem = document.querySelector(`[data-product-id="${productId}"]`);
    if (cartItem) {
      cartItem.style.opacity = '0';
      setTimeout(() => {
        cartItem.remove();
        checkEmptyCart();
        recalculateCartTotals();
      }, 300);
    }
    
    await updateCartCount();
    showNotification('Товар удален из корзины', 'success');
    
  } catch (error) {
    showNotification('✗ ' + error.message, 'error');
  }
}

// Очистить корзину
async function clearCart() {
  if (!confirm('Очистить всю корзину?')) {
    return;
  }
  
  try {
    await apiRequest('DELETE', '/api/cart/clear');
    location.reload();
  } catch (error) {
    showNotification('✗ ' + error.message, 'error');
  }
}

// Увеличить количество
function increaseQuantity(productId, currentQuantity) {
  const newQuantity = currentQuantity + 1;
  updateQuantityUI(productId, newQuantity);
  updateCartItemQuantity(productId, newQuantity);
}

// Уменьшить количество
function decreaseQuantity(productId, currentQuantity) {
  if (currentQuantity > 1) {
    const newQuantity = currentQuantity - 1;
    updateQuantityUI(productId, newQuantity);
    updateCartItemQuantity(productId, newQuantity);
  }
}

// Обновить UI количества
function updateQuantityUI(productId, newQuantity) {
  const quantityElement = document.querySelector(`[data-product-id="${productId}"] .quantity-value`);
  if (quantityElement) {
    quantityElement.textContent = newQuantity;
  }
}

// Пересчитать итоги корзины
async function recalculateCartTotals() {
  try {
    const data = await apiRequest('GET', '/api/cart');
    
    // Обновляем итоговую сумму
    const totalSumElement = document.querySelector('.cart-total-price');
    if (totalSumElement) {
      totalSumElement.textContent = data.totalSum.toLocaleString('ru-RU') + ' ₽';
    }
    
    // Обновляем суммы для каждого товара
    data.items.forEach(item => {
      const itemTotalElement = document.querySelector(`[data-product-id="${item.productId}"] .cart-item-total`);
      if (itemTotalElement) {
        itemTotalElement.textContent = item.totalPrice.toLocaleString('ru-RU') + ' ₽';
      }
    });
    
    await updateCartCount();
    
  } catch (error) {
    console.error('Ошибка пересчета:', error);
  }
}

// Проверить пустая ли корзина
function checkEmptyCart() {
  const cartItems = document.querySelectorAll('.cart-item');
  if (cartItems.length === 0) {
    const cartContent = document.querySelector('.cart-content');
    if (cartContent) {
      cartContent.innerHTML = `
        <div class="empty-state">
          <p>Ваша корзина пуста</p>
          <a href="/products" class="btn btn-primary">Перейти к покупкам</a>
        </div>
      `;
    }
  }
}

// Инициализация при загрузке страницы корзины
document.addEventListener('DOMContentLoaded', () => {
  // Обновляем счетчик корзины при загрузке любой страницы
  const isLoggedIn = document.querySelector('[data-user-logged-in]');
  if (isLoggedIn) {
    updateCartCount();
  }
});
