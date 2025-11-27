const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

// Railway requires SSL + rejectUnauthorized:false
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 20000, // 20 seconds to avoid ETIMEDOUT
  ssl: {
    rejectUnauthorized: false,
  },
});

// Initialize database tables
async function initializeDatabase() {
  try {
    console.log("Connecting to database...");

    const connection = await pool.getConnection();
    console.log('✅ Database connection successful');

    // Create users table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create sessions table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id VARCHAR(255) UNIQUE NOT NULL,
        user_id INT NULL,
        message_count INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create messages table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id VARCHAR(255) NOT NULL,
        user_id INT NULL,
        role ENUM('user', 'assistant') NOT NULL,
        content TEXT NOT NULL,
        is_code BOOLEAN DEFAULT FALSE,
        code_output TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    connection.release();
    console.log('✅ Database tables initialized successfully');

  } catch (error) {
    console.error('❌ Database initialization error:', error.message);
    console.error('⚠️ Check your Railway DB credentials in server/.env');
    console.error('⚠️ Ensure Railway Public Networking is ENABLED');
  }
}

module.exports = {
  pool,
  initializeDatabase,
};
