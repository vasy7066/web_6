// Быстрый просмотр товара
async function quickViewProduct(productId) {
  try {
    const product = await apiRequest('GET', `/api/products/${productId}`);
    showQuickViewModal(product);
  } catch (error) {
    showNotification('✗ Ошибка загрузки товара', 'error');
  }
}

// Показать модальное окно с товаром
function showQuickViewModal(product) {
  // Создаем модальное окно
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal-content quick-view-modal">
      <button class="modal-close" onclick="closeQuickView()">&times;</button>
      <div class="modal-body">
        <div class="quick-view-image">
          <img src="${product.image}" alt="${product.name}">
        </div>
        <div class="quick-view-info">
          <h2>${product.name}</h2>
          <div class="quick-view-price">${product.price.toLocaleString('ru-RU')} ₽</div>
          <p class="quick-view-description">${product.description}</p>
          
          <div class="quick-view-specs">
            <h3>Характеристики:</h3>
            <table>
              ${Object.entries(product.specifications).map(([key, value]) => `
                <tr>
                  <td><strong>${key}:</strong></td>
                  <td>${value}</td>
                </tr>
              `).join('')}
            </table>
          </div>
          
          <div class="quick-view-actions">
            ${product.inStock ? 
              `<button class="btn btn-primary" onclick="addToCartAjax(${product.id}); closeQuickView();">
                🛒 Добавить в корзину
              </button>` :
              `<button class="btn btn-primary" disabled>Нет в наличии</button>`
            }
            <a href="/product/${product.id}" class="btn btn-secondary">Подробнее</a>
          </div>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Показываем с анимацией
  setTimeout(() => modal.classList.add('show'), 10);
  
  // Закрытие по клику вне модального окна
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeQuickView();
    }
  });
  
  // Закрытие по ESC
  document.addEventListener('keydown', function escHandler(e) {
    if (e.key === 'Escape') {
      closeQuickView();
      document.removeEventListener('keydown', escHandler);
    }
  });
}

// Закрыть модальное окно
function closeQuickView() {
  const modal = document.querySelector('.modal-overlay');
  if (modal) {
    modal.classList.remove('show');
    setTimeout(() => modal.remove(), 300);
  }
}

// Функция для apiRequest (если не подключен cart.js)
if (typeof apiRequest === 'undefined') {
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
}

// Функция для уведомлений (если не подключен cart.js)
if (typeof showNotification === 'undefined') {
  function showNotification(message, type = 'success') {
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
      existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => notification.classList.add('show'), 10);

    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
}
