let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    
    if (!data.loggedIn) {
        window.location.href = '/';
        return;
    }
    
    currentUser = data.user;
    document.getElementById('userInfo').textContent = `Привет, ${data.user.full_name}`;
    
    if (data.user.role_id !== 1 && data.user.role_id !== 2) {
        window.location.href = '/products.html';
        return;
    }
    
    if (data.user.role_id === 1) {
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');
    }
    
    document.getElementById('logoutBtn').style.display = 'block';
    document.getElementById('logoutBtn').onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/';
    };
    
    document.getElementById('addOrderBtn').onclick = () => {
        window.location.href = '/order-form.html';
    };
    
    loadOrders();
    document.getElementById('statusFilter').addEventListener('change', loadOrders);
});

async function loadOrders() {
    const status = document.getElementById('statusFilter').value;
    const url = status ? `/api/orders?status=${status}` : '/api/orders';
    
    const res = await fetch(url);
    const orders = await res.json();
    
    const container = document.getElementById('ordersList');
    container.innerHTML = '';
    
    for (const order of orders) {
        const productsRes = await fetch(`/api/orders/${order.orderid}/products`);
        const products = await productsRes.json();
        
        const card = document.createElement('div');
        card.className = 'order-card';
        
        let statusClass = 'status-new';
        if (order.orderstatus === 'В обработке') statusClass = 'status-processing';
        if (order.orderstatus === 'Готов к выдаче') statusClass = 'status-ready';
        if (order.orderstatus === 'Выдан') statusClass = 'status-completed';
        
        const date = new Date(order.orderdeliverydate).toLocaleDateString('ru-RU');
        
        let productsHtml = '<div class="products-list"><strong>Товары:</strong><ul>';
        products.forEach(p => {
            productsHtml += `<li>${p.productname} - ${Number(p.productcost).toFixed(2)} ₽</li>`;
        });
        productsHtml += '</ul></div>';
        
        let actionsHtml = '';
        if (currentUser.role_id === 1) {
            actionsHtml = `
                <div style="margin-top:15px; border-top:1px solid #eee; padding-top:10px;">
                    <button class="btn btn-edit" onclick="editOrder(${order.orderid})">✏️ Редактировать</button>
                    <button class="btn btn-delete" onclick="deleteOrder(${order.orderid})">🗑️ Удалить</button>
                </div>
            `;
        }
        
        card.innerHTML = `
            <div class="order-header">
                <span style="font-weight:bold;">Заказ #${order.orderid}</span>
                <span class="status ${statusClass}">${order.orderstatus}</span>
            </div>
            <div style="margin-top:10px;">
                <div>📅 Дата доставки: ${date}</div>
                <div>📍 Код ПВЗ: ${order.orderpickuppoint}</div>
                <div>📦 Товаров: ${order.products_count || 0}</div>
                ${productsHtml}
                ${actionsHtml}
            </div>
        `;
        
        container.appendChild(card);
    }
}

window.editOrder = function(orderId) {
    window.location.href = `/order-form.html?id=${orderId}`;
};

window.deleteOrder = async function(orderId) {
    if (!confirm(`Удалить заказ #${orderId}?`)) return;
    
    try {
        const res = await fetch(`/api/orders/${orderId}`, { method: 'DELETE' });
        const data = await res.json();
        
        if (data.success) {
            alert('✅ Заказ удален');
            loadOrders();
        }
    } catch (err) {
        alert('❌ Ошибка: ' + err.message);
    }
};