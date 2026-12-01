const mysql = require('mysql2/promise');
const { DB } = require('./env');

const ssl = DB.host && DB.host !== 'localhost' ? { rejectUnauthorized: false } : undefined;

const pool = mysql.createPool({
  ...DB,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  charset: 'utf8mb4',
  ssl,
});

module.exports = pool;
