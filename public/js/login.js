document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const login = document.getElementById('login').value.trim();
    const password = document.getElementById('password').value.trim();
    const errorMsg = document.getElementById('errorMsg');

    errorMsg.textContent = '';

    if (!login || !password) {
        errorMsg.textContent = 'Введите логин и пароль';
        return;
    }

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify({ login, password})
        });

        const data = await response.json();

        if (!response.ok) {
            errorMsg.textContent = data.error || 'Ошибка входа';
            return;
        }

        window.location.href = '/products.html';
    } catch (err) {
        errorMsg.textContent = 'Ошибка соединения с сервером';
        console.error(err)
    }
});

document.getElementById('guestBtn').addEventListener('click', function() {
    window.location.href = '/products.html';
});