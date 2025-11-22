// Database configuration for College Management System
// MySQL connection setup using mysql2

const mysql = require('mysql2');

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '', // Update with your MySQL password
    database: process.env.DB_NAME || 'college_management',
    port: process.env.DB_PORT || 3306,
    connectionLimit: 10,
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true
};

// Create connection pool for better performance
const pool = mysql.createPool(dbConfig);

// Get promisified version for async/await support
const promisePool = pool.promise();

// Test database connection
const testConnection = async () => {
    try {
        const connection = await promisePool.getConnection();
        console.log('✅ Database connected successfully');
        console.log(`📊 Connected to database: ${dbConfig.database}`);
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        console.error('💡 Please check your MySQL server and credentials');
        return false;
    }
};

// Execute query helper function
const query = async (sql, params = []) => {
    try {
        const [results] = await promisePool.execute(sql, params);
        return results;
    } catch (error) {
        console.error('Database query error:', error);
        throw error;
    }
};

// Get single result helper
const queryOne = async (sql, params = []) => {
    try {
        const results = await query(sql, params);
        return results.length > 0 ? results[0] : null;
    } catch (error) {
        throw error;
    }
};

// Close connection pool
const closePool = () => {
    pool.end();
    console.log('🔌 Database connection pool closed');
};

module.exports = {
    pool: promisePool,
    query,
    queryOne,
    testConnection,
    closePool,
    dbConfig
};
