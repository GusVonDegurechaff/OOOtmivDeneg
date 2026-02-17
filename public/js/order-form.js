let currentUser = null;
let products = [];
let selectedProducts = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Проверка авторизации
    const auth = await fetch('/api/auth/me');
    const data = await auth.json();
    
    if (!data.loggedIn || data.user.role_id !== 1) {
        window.location.href = '/orders.html';
        return;
    }
    
    currentUser = data.user;
    document.getElementById('userInfo').textContent = `Привет, ${data.user.full_name}`;
    document.getElementById('logoutBtn').style.display = 'block';
    document.getElementById('logoutBtn').onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
    };

    // Загружаем товары
    try {
        const productsRes = await fetch('/api/products');
        products = await productsRes.json();
        
        const select = document.getElementById('productSelect');
        products.forEach(p => {
            const option = document.createElement('option');
            option.value = p.productarticlenumber;
            option.textContent = `${p.productname} - ${Number(p.productcost).toFixed(2)} ₽ (ост: ${p.productquantityinstock})`;
            select.appendChild(option);
        });
    } catch (err) {
        console.error('Ошибка загрузки товаров:', err);
    }

    // Проверяем редактирование
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('id');
    
    if (orderId) {
        document.getElementById('formTitle').textContent = 'Редактирование заказа';
        await loadOrder(orderId);
    } else {
        // Дата по умолчанию - завтра
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('orderdeliverydate').value = tomorrow.toISOString().split('T')[0];
    }

    // Обработчики
    document.getElementById('addProductBtn').onclick = addProduct;
    document.getElementById('orderForm').onsubmit = saveOrder;
});

async function loadOrder(orderId) {
    try {
        const orderRes = await fetch(`/api/orders/${orderId}`);
        const order = await orderRes.json();
        
        document.getElementById('orderstatus').value = order.orderstatus || 'Новый';
        document.getElementById('orderpickuppoint').value = order.orderpickuppoint || '';
        
        // Форматируем дату
        if (order.orderdeliverydate) {
            const date = new Date(order.orderdeliverydate).toISOString().split('T')[0];
            document.getElementById('orderdeliverydate').value = date;
        }
        
        const productsRes = await fetch(`/api/orders/${orderId}/products`);
        selectedProducts = await productsRes.json();
        
        renderProducts();
    } catch (err) {
        console.error('Ошибка загрузки заказа:', err);
        alert('Не удалось загрузить заказ');
    }
}

function addProduct() {
    const articul = document.getElementById('productSelect').value;
    if (!articul) {
        alert('Выберите товар');
        return;
    }
    
    const product = products.find(p => p.productarticlenumber === articul);
    if (!product) return;
    
    // Проверяем, нет ли уже такого товара
    if (selectedProducts.find(p => p.productarticlenumber === articul)) {
        alert('Этот товар уже добавлен в заказ');
        return;
    }
    
    selectedProducts.push({
        productarticlenumber: articul,
        productname: product.productname,
        productcost: product.productcost
    });
    
    renderProducts();
}

function removeProduct(articul) {
    selectedProducts = selectedProducts.filter(p => p.productarticlenumber !== articul);
    renderProducts();
}

function renderProducts() {
    const container = document.getElementById('productsContainer');
    container.innerHTML = '';
    
    if (selectedProducts.length === 0) {
        container.innerHTML = '<p style="color: #999; text-align: center;">Нет товаров в заказе</p>';
        return;
    }
    
    selectedProducts.forEach(p => {
        const div = document.createElement('div');
        div.className = 'product-row';
        div.innerHTML = `
            <span style="flex:2;">${p.productname}</span>
            <span style="flex:1;">${Number(p.productcost).toFixed(2)} ₽</span>
            <button type="button" class="btn btn-remove" onclick="removeProduct('${p.productarticlenumber}')">✕</button>
        `;
        container.appendChild(div);
    });
}

async function saveOrder(e) {
    e.preventDefault();
    
    // Валидация
    if (!document.getElementById('orderstatus').value) {
        alert('Выберите статус заказа');
        return;
    }
    
    if (!document.getElementById('orderpickuppoint').value.trim()) {
        alert('Введите код ПВЗ');
        return;
    }
    
    if (!document.getElementById('orderdeliverydate').value) {
        alert('Выберите дату доставки');
        return;
    }
    
    if (selectedProducts.length === 0) {
        alert('Добавьте хотя бы один товар в заказ');
        return;
    }
    
    const orderData = {
        orderstatus: document.getElementById('orderstatus').value,
        orderpickuppoint: document.getElementById('orderpickuppoint').value.trim(),
        orderdeliverydate: document.getElementById('orderdeliverydate').value,
        products: selectedProducts.map(p => ({ articul: p.productarticlenumber }))
    };

    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('id');
    
    const url = orderId ? `/api/orders/${orderId}` : '/api/orders';
    const method = orderId ? 'PUT' : 'POST';
    
    try {
        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        
        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.error || 'Ошибка сервера');
        }
        
        if (data.success) {
            alert(orderId ? '✅ Заказ обновлен' : '✅ Заказ создан');
            window.location.href = '/orders.html';
        }
    } catch (err) {
        console.error('Ошибка:', err);
        alert('❌ Ошибка: ' + err.message);
    }
}

// Глобальная функция для удаления
window.removeProduct = removeProduct;