let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
  const productsList = document.getElementById('productsList');
  const userInfo = document.getElementById('userInfo');
  const logoutBtn = document.getElementById('logoutBtn');
  const filtersPanel = document.getElementById('filtersPanel');
  const searchInput = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');
  const sortSelect = document.getElementById('sortSelect');

  // Проверяем авторизацию
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();

    if (data.loggedIn) {
      currentUser = data.user;
      userInfo.textContent = `Привет, ${data.user.full_name} (${roleName(data.user.role_id)})`;
      logoutBtn.style.display = 'block';
      logoutBtn.onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
      };

      // Показываем фильтры только менеджеру (2) и админу (1)
      if (data.user.role_id === 1 || data.user.role_id === 2) {
        filtersPanel.style.display = 'flex';
      }
      // Показываем кнопку "Заказы" менеджеру и администратору
        if (data.user.role_id === 1 || data.user.role_id === 2) {
            const ordersBtn = document.getElementById('ordersBtn');
            if (ordersBtn) {
                ordersBtn.style.display = 'block';
                ordersBtn.onclick = () => {
                    window.location.href = '/orders.html';
                };
            }
        }
      if (currentUser.role_id === 1) {
        const addBtn = document.getElementById('addProductBtn');
        if (addBtn) {
            addBtn.style.display = 'block';
            addBtn.onclick = () => {
            window.location.href = '/product-form.html';
            };
        } else {
            console.error('Кнопка addProductBtn не найдена в HTML');
        }
    }
    } else {
      userInfo.textContent = 'Гость';
    }
  } catch (err) {
    userInfo.textContent = 'Гость';
  }

  // Загрузка товаров при старте
  loadProducts();

  // События для фильтров (реальное время)
if (searchInput) {
  console.log('Поиск привязан');
  searchInput.addEventListener('input', () => {
    console.log('Ввод в поиск:', searchInput.value);
    loadProducts();
  });
}

if (categoryFilter) {
  console.log('Фильтр категории привязан');
  categoryFilter.addEventListener('change', () => {
    console.log('Выбрана категория:', categoryFilter.value);
    loadProducts();
  });
}

if (sortSelect) {
  console.log('Сортировка привязана');
  sortSelect.addEventListener('change', () => {
    console.log('Выбрана сортировка:', sortSelect.value);
    loadProducts();
  });
}
// Удаляем все предыдущие обработчики клика (если они были)
document.removeEventListener('click', handleClick); // на всякий случай

function handleClick(e) {
  if (e.target.classList.contains('edit-btn')) {
  const articul = e.target.dataset.articul;
  if (articul) {
    window.location.href = `/product-form.html?articul=${encodeURIComponent(articul)}`;
  } else {
    console.error('Артикул не найден для редактирования');
  }
}

  if (e.target.classList.contains('delete-btn')) {
    const articul = e.target.dataset.articul;
    if (!articul) {
      console.error('Артикул не найден в кнопке');
      return;
    }

    if (!confirm(`Удалить товар с артикулом ${articul}?`)) return;

    fetch(`/api/products/${encodeURIComponent(articul)}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    .then(res => res.json().catch(() => ({ error: 'Сервер вернул HTML' })))
    .then(data => {
      if (data.error) {
        alert(data.error);
      } else {
        alert(data.message || 'Товар удалён!');
        loadProducts();
      }
    })
    .catch(err => {
      alert('Ошибка: ' + err.message);
      console.error(err);
    });
  }
}

document.addEventListener('click', handleClick);});

// Функция загрузки товаров с параметрами
async function loadProducts() {
  const productsList = document.getElementById('productsList');
  const search = document.getElementById('searchInput')?.value?.trim() || '';
  const category = document.getElementById('categoryFilter')?.value || '';
  const sort = document.getElementById('sortSelect')?.value || '';

  let url = '/api/products?';
  if (search) url += `search=${encodeURIComponent(search)}&`;
  if (category) url += `category=${encodeURIComponent(category)}&`;
  if (sort) url += `sort=${sort}&`;

  console.log('Загрузка товаров с URL:', url);  // ← теперь после определения url

  try {
    const res = await fetch(url);
    const products = await res.json();

    console.log('Товары получены:', products.length);  // ← лог для проверки

    productsList.innerHTML = '';

    products.forEach(p => {
      const card = document.createElement('div');
      card.className = 'product-card';

      let bgClass = '';
      if (p.productquantityinstock === 0) bgClass = 'no-stock';
      else if ((p.productdiscountamount || 0) > 15) bgClass = 'discount-highlight';

      let priceHtml = '';
      const discount = p.productdiscountamount || 0;
      if (discount > 0) {
        const oldPrice = p.productcost;
        const newPrice = p.productcost * (1 - discount / 100);
        priceHtml = `
          <span class="old-price">${Number(oldPrice).toFixed(2)} ₽</span>
          <span>${Number(newPrice).toFixed(2)} ₽</span>
        `;
      } else {
        priceHtml = `${Number(p.productcost).toFixed(2)} ₽`;
      }

      const articlenumber = p.productarticlenumber;

      card.innerHTML = `
        <img 
            src="/images/${articlenumber}.jpg" 
            alt="${p.productname}" 
            class="product-image" 
            onerror="this.onerror=null; this.src='/images/picture.png';"
        >
        <div class="product-info ${bgClass}">
        
          <div class="product-name">${p.productname}</div>
          <div>Артикул: ${p.productarticlenumber}</div>
          <div>Категория: ${p.productcategory}</div>
          <div>Производитель: ${p.productmanufacturer}</div>
          <div class="product-price">${priceHtml}</div>
          <div>На складе: ${p.productquantityinstock} шт</div>
          <div>Скидка: ${discount}%</div>
          ${p.productdescription ? `<p>${p.productdescription.substring(0, 120)}...</p>` : ''}
          <div>Статус: ${p.productstatus}</div>
        </div>
      `;

      if (currentUser && currentUser.role_id === 1) {  // только админ
        const actions = document.createElement('div');
        actions.className = 'product-actions';
        actions.innerHTML = `
            <button class="edit-btn" data-articul="${p.productarticlenumber}">Редактировать</button>
            <button class="delete-btn" data-articul="${p.productarticlenumber}">Удалить</button>
        `;
        card.appendChild(actions);
        }
      
      productsList.appendChild(card);
    });
  } catch (err) {
    productsList.innerHTML = '<p style="color:red; text-align:center;">Ошибка загрузки товаров</p>';
    console.error('Ошибка fetch:', err);
  }
}

// Debounce функция
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function roleName(id) {
  const roles = { 1: 'Администратор', 2: 'Менеджер', 3: 'Клиент' };
  return roles[id] || 'Неизвестно';
}