const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'OOOTmivDeneg',
    max: 20,          // максимум соединений
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

pool.on('error', (err, client) => {
    console.error('Ошибка в пуле соединений с PostgreSQL:', err.message);
});

// Тестовый запрос — чтобы проверить, что база доступна
async function testConnection() {
    try {
        const client = await pool.connect();
        console.log('Подключение к PostgreSQL успешно!');
        const res = await client.query('SELECT NOW()');
        console.log('Текущее время сервера БД:', res.rows[0].now);
        client.release();
    } catch (err) {
        console.error('Ошибка подключения к БД:', err.message);
    }
}

testConnection(); // вызовется один раз при старте сервера

module.exports = {
    query: (text, params) => pool.query(text, params),
    pool,
};