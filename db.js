const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false // Set to true if using a cloud database later
});

pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

module.exports = pool;