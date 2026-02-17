const express = require('express');
const router = express.Router();
const db = require('../db/db');
const path = require('path');
const fs = require('fs').promises;

router.get('/', async (req, res) => {
  try {
    const { search, category, sort } = req.query;

    console.log('Получены параметры запроса:', { search, category, sort });

    let queryText = `
      SELECT 
        productarticlenumber,
        productname,
        productdescription,
        productcategory,
        productmanufacturer,
        productcost,
        productdiscountamount,
        productquantityinstock,
        productstatus
      FROM product
      WHERE 1=1
    `;
    const params = [];

    if (search && search.trim() !== '') {
      const like = `%${search.trim()}%`;
      queryText += ` AND (
        productname ILIKE $${params.length + 1} OR
        productdescription ILIKE $${params.length + 1} OR
        productarticlenumber ILIKE $${params.length + 1} OR
        productcategory ILIKE $${params.length + 1} OR
        productmanufacturer ILIKE $${params.length + 1}
      )`;
      params.push(like);
    }

    if (category && category.trim() !== '') {
      queryText += ` AND productcategory = $${params.length + 1}`;
      params.push(category.trim());
    }

    // Сортировка
    if (sort === 'quantity_asc') {
      queryText += ` ORDER BY productquantityinstock ASC`;
    } else if (sort === 'quantity_desc') {
      queryText += ` ORDER BY productquantityinstock DESC`;
    } else {
      queryText += ` ORDER BY productname ASC`;
    }

    console.log('Сформированный SQL:', queryText);
    console.log('Параметры:', params);

    const result = await db.query(queryText, params);

    console.log('Найдено товаров:', result.rowCount);

    res.json(result.rows);
  } catch (err) {
    console.error('Ошибка в /api/products:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.get('/photo/:articlenumber', async (req, res) => {
  try {
    const { articlenumber } = req.params;
    const result = await db.query(
      'SELECT productphoto FROM product WHERE productarticlenumber = $1',
      [articlenumber]
    );

    if (result.rows.length === 0 || !result.rows[0].productphoto || result.rows[0].productphoto.length === 0) {
      return res.sendFile(path.join(__dirname, '../public/images/picture.png'), (err) => {
        if (err) {
          const fallbackBase64 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
          res.set('Content-Type', 'image/png');
          res.send(fallbackBase64);
        }
      });
    }

    const binary = result.rows[0].productphoto;
    res.set('Content-Type', 'image/jpeg');  // поменяй на 'image/png' если нужно
    res.send(binary);
  } catch (err) {
    console.error('Ошибка при отдаче фото:', err.message);
    res.status(500).send('Ошибка сервера');
  }
});

// Получение одного товара
router.get('/:articlenumber', async (req, res) => {
  try {
    const { articlenumber } = req.params;
    const result = await db.query(
      'SELECT * FROM product WHERE productarticlenumber = $1',
      [articlenumber]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Товар не найден' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:articlenumber', async (req, res) => {
  try {
    const { articlenumber } = req.params;

    // 1. Проверяем, есть ли товар в заказах
    const check = await db.query(`
      SELECT 1 FROM orderproduct 
      WHERE productarticlenumber = $1 
      LIMIT 1
    `, [articlenumber]);

    if (check.rowCount > 0) {
      return res.status(400).json({ 
        error: 'Товар используется в заказах, удаление невозможно' 
      });
    }

    // 2. Удаляем товар
    const del = await db.query(`
      DELETE FROM product 
      WHERE productarticlenumber = $1
    `, [articlenumber]);

    if (del.rowCount === 0) {
      return res.status(404).json({ error: 'Товар не найден' });
    }

    // 3. Удаляем фото, если есть
    const fs = require('fs').promises;
    const photoPath = path.join(__dirname, '../public/images', `${articlenumber}.jpg`);
    try {
      await fs.unlink(photoPath);
      console.log(`Фото удалено: ${photoPath}`);
    } catch (e) {
      console.log(`Фото не найдено: ${e.message}`);
    }

    res.json({ success: true, message: 'Товар успешно удалён' });
  } catch (err) {
    console.error('Ошибка удаления:', err.message);
    res.status(500).json({ error: 'Ошибка сервера: ' + err.message });
  }
});

module.exports = router;