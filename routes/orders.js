const express = require('express');
const router = express.Router();
const db = require('../db/db');

// ===== ПОЛУЧЕНИЕ ВСЕХ ЗАКАЗОВ =====
router.get('/', async (req, res) => {
    try {
        if (!req.session.user) return res.status(401).json({ error: 'Требуется авторизация' });
        
        const result = await db.query(`
            SELECT 
                o.orderid, 
                o.orderstatus, 
                o.orderpickuppoint, 
                o.orderdeliverydate,
                COUNT(op.productarticlenumber) as products_count
            FROM orders o
            LEFT JOIN orderproduct op ON o.orderid = op.orderid
            GROUP BY o.orderid
            ORDER BY o.orderdeliverydate DESC
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ===== ПОЛУЧЕНИЕ ОДНОГО ЗАКАЗА =====
router.get('/:id', async (req, res) => {
    try {
        if (!req.session.user) return res.status(401).json({ error: 'Требуется авторизация' });
        
        const result = await db.query(`
            SELECT orderid, orderstatus, orderpickuppoint, orderdeliverydate
            FROM orders 
            WHERE orderid = $1
        `, [req.params.id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Заказ не найден' });
        }
        
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ===== ПОЛУЧЕНИЕ ТОВАРОВ ЗАКАЗА =====
router.get('/:id/products', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT op.productarticlenumber, p.productname, p.productcost, p.productdiscountamount
            FROM orderproduct op
            JOIN product p ON op.productarticlenumber = p.productarticlenumber
            WHERE op.orderid = $1
        `, [req.params.id]);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ===== СОЗДАНИЕ =====
router.post('/', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role_id !== 1) {
            return res.status(403).json({ error: 'Только для администратора' });
        }

        const { orderstatus, orderpickuppoint, orderdeliverydate, products } = req.body;
        
        if (!orderstatus || !orderpickuppoint || !orderdeliverydate) {
            return res.status(400).json({ error: 'Заполните все поля' });
        }

        if (!products || products.length === 0) {
            return res.status(400).json({ error: 'Добавьте товары в заказ' });
        }

        const order = await db.query(`
            INSERT INTO orders (orderstatus, orderpickuppoint, orderdeliverydate)
            VALUES ($1, $2, $3)
            RETURNING orderid
        `, [orderstatus, orderpickuppoint, orderdeliverydate]);

        const orderId = order.rows[0].orderid;

        for (const item of products) {
            await db.query(`
                INSERT INTO orderproduct (orderid, productarticlenumber)
                VALUES ($1, $2)
            `, [orderId, item.articul]);
        }

        res.json({ success: true, orderid: orderId });
    } catch (err) {
        console.error('Ошибка создания заказа:', err);
        res.status(500).json({ error: err.message });
    }
});

// ===== ОБНОВЛЕНИЕ =====
router.put('/:id', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role_id !== 1) {
            return res.status(403).json({ error: 'Только для администратора' });
        }

        const { orderstatus, orderpickuppoint, orderdeliverydate, products } = req.body;
        const orderId = req.params.id;

        await db.query(`
            UPDATE orders 
            SET orderstatus = $1, 
                orderpickuppoint = $2, 
                orderdeliverydate = $3
            WHERE orderid = $4
        `, [orderstatus, orderpickuppoint, orderdeliverydate, orderId]);

        await db.query('DELETE FROM orderproduct WHERE orderid = $1', [orderId]);

        for (const item of products) {
            await db.query(`
                INSERT INTO orderproduct (orderid, productarticlenumber)
                VALUES ($1, $2)
            `, [orderId, item.articul]);
        }

        res.json({ success: true });
    } catch (err) {
        console.error('Ошибка обновления заказа:', err);
        res.status(500).json({ error: err.message });
    }
});

// ===== УДАЛЕНИЕ =====
router.delete('/:id', async (req, res) => {
    try {
        if (!req.session.user || req.session.user.role_id !== 1) {
            return res.status(403).json({ error: 'Только для администратора' });
        }

        const orderId = req.params.id;

        // Сначала удаляем все товары из заказа (дочерние записи)
        await db.query('DELETE FROM orderproduct WHERE orderid = $1', [orderId]);
        
        // Потом удаляем сам заказ
        await db.query('DELETE FROM orders WHERE orderid = $1', [orderId]);

        res.json({ success: true, message: 'Заказ удален' });
    } catch (err) {
        console.error('Ошибка удаления заказа:', err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;