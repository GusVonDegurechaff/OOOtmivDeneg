require('dotenv').config();
const db = require('./db/db');
const express = require('express');
const sessions = require('express-session');
const path = require('path')
const session = require('express-session');
const FileStore = require('session-file-store')(session);
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(session({
  secret: 'eft2026GPK', 
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 часа
    httpOnly: true,
    secure: false,               // false для localhost (http), true для https
    sameSite: 'lax'
  }
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

// Настройка multer для загрузки файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/images/');  // папка, куда сохраняем фото
  },
  filename: (req, file, cb) => {
    // Имя файла = артикул + .jpg (берём из req.body.articul)
    const articul = req.body.articul || 'unknown';
    cb(null, `${articul}.jpg`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },  // лимит 5 МБ
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Только изображения!'), false);
    }
  }
});

app.use('/api/auth', require('./routes/auth'));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.use('/api/orders', require('./routes/orders'));

// Подключаем роутер продуктов без upload
app.use('/api/products', require('./routes/products'));

// Но для POST и PUT используем upload
app.post('/api/products', upload.single('photo'), async (req, res) => {
  // Здесь код из твоего POST-роута
  try {
    const { articul, name, description, category, manufacturer, cost, discount, quantity, status } = req.body;

    // Если файл загружен — multer уже сохранил его как АРТИКУЛ.jpg
    // Если нет — req.file undefined

    await db.query(`
      INSERT INTO product (
        productarticlenumber, productname, productdescription, productcategory,
        productmanufacturer, productcost, productdiscountamount,
        productquantityinstock, productstatus
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (productarticlenumber) DO UPDATE SET
        productname = $2, productdescription = $3, productcategory = $4,
        productmanufacturer = $5, productcost = $6, productdiscountamount = $7,
        productquantityinstock = $8, productstatus = $9
    `, [
      articul.trim(), name.trim(), description.trim(), category,
      manufacturer.trim(), parseFloat(cost), parseInt(discount || 0),
      parseInt(quantity || 0), status.trim()
    ]);

    res.json({ success: true, message: 'Товар сохранён' });
  } catch (err) {
    console.error('Ошибка сохранения:', err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:articlenumber', upload.single('photo'), async (req, res) => {
  try {
    const { articul, name, description, category, manufacturer, cost, discount, quantity, status } = req.body;

    // Если файл загружен — multer уже сохранил его как АРТИКУЛ.jpg
    // Если нет — req.file undefined

    await db.query(`
      INSERT INTO product (
        productarticlenumber, productname, productdescription, productcategory,
        productmanufacturer, productcost, productdiscountamount,
        productquantityinstock, productstatus
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (productarticlenumber) DO UPDATE SET
        productname = $2, productdescription = $3, productcategory = $4,
        productmanufacturer = $5, productcost = $6, productdiscountamount = $7,
        productquantityinstock = $8, productstatus = $9
    `, [
      articul.trim(), name.trim(), description.trim(), category,
      manufacturer.trim(), parseFloat(cost), parseInt(discount || 0),
      parseInt(quantity || 0), status.trim()
    ]);

    res.json({ success: true, message: 'Товар сохранён' });
  } catch (err) {
    console.error('Ошибка сохранения:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен -> http://localhost:${PORT}`);
});