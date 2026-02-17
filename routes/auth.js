// routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../db/db');

router.post('/login', async (req, res) => {
    const { login, password } = req.body;

    if (!login || !password) {
        return res.status(400).json({ error: 'Введите логин и пароль' });
    }

    try {
        const result = await db.query(`
            SELECT 
                userid,
                usersurname || ' ' || username || ' ' || userpatronymic AS full_name,
                userrole AS role_id
            FROM users
            WHERE userlogin = $1 
              AND userpassword = $2
        `, [login, password]);

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Неверный логин или пароль' });
        }

        const user = result.rows[0];

        // Сохраняем в сессию
        req.session.user = {
            id: user.userid,
            full_name: user.full_name.trim(),
            role_id: user.role_id
        };

        res.json({
            success: true,
            user: {
                full_name: user.full_name.trim(),
                role_id: user.role_id
            }
        });
    } catch (err) {
        console.error('Ошибка авторизации:', err.message);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// Проверка, кто сейчас залогинен
router.get('/me', (req, res) => {
    if (req.session.user) {
        res.json({ loggedIn: true, user: req.session.user });
    } else {
        res.json({ loggedIn: false });
    }
});

// Выход
router.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.json({ success: true });
    });
});

module.exports = router;