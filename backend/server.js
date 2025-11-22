// College Management System - Backend Server
// Node.js + Express + MySQL API Server

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

// Import database configuration
const { testConnection, closePool } = require('./config/database');

// Import route modules
const studentsRoutes = require('./routes/students');
const coursesRoutes = require('./routes/courses');
const attendanceRoutes = require('./routes/attendance');
const resultsRoutes = require('./routes/results');

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware setup
app.use(cors({
    origin: ['http://localhost:8080', 'http://127.0.0.1:8080', 'http://localhost:3001'],
    credentials: true
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Health check endpoint
app.get('/', (req, res) => {
    res.json({
        message: '🎓 College Management System API',
        status: 'Active',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
            students: '/api/students',
            courses: '/api/courses',
            attendance: '/api/attendance',
            results: '/api/results'
        }
    });
});

// API Routes
app.use('/api/students', studentsRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/results', resultsRoutes);

// 404 handler for undefined routes
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Route not found',
        message: `The requested endpoint ${req.method} ${req.originalUrl} does not exist`,
        availableEndpoints: [
            'GET /',
            'GET /api/students',
            'POST /api/students',
            'DELETE /api/students/:id',
            'GET /api/courses',
            'POST /api/courses',
            'GET /api/attendance',
            'POST /api/attendance',
            'GET /api/results',
            'POST /api/results'
        ]
    });
});

// Global error handler
app.use((error, req, res, next) => {
    console.error('Global Error Handler:', error);
    
    // Database errors
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            error: 'Duplicate entry',
            message: 'This record already exists in the database'
        });
    }
    
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({
            error: 'Invalid reference',
            message: 'Referenced record does not exist'
        });
    }
    
    // Validation errors
    if (error.name === 'ValidationError') {
        return res.status(400).json({
            error: 'Validation failed',
            message: error.message
        });
    }
    
    // Default server error
    res.status(500).json({
        error: 'Internal server error',
        message: 'Something went wrong on our end',
        ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
});

// Graceful shutdown handlers
process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

function gracefulShutdown(signal) {
    console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
    
    server.close(() => {
        console.log('📡 HTTP server closed');
        
        closePool();
        
        console.log('✅ Graceful shutdown completed');
        process.exit(0);
    });
    
    // Force close after 10 seconds
    setTimeout(() => {
        console.error('⚠️  Forced shutdown after timeout');
        process.exit(1);
    }, 10000);
}

// Start server after database connection test
const startServer = async () => {
    try {
        // Test database connection
        const dbConnected = await testConnection();
        
        if (!dbConnected) {
            console.error('❌ Cannot start server without database connection');
            process.exit(1);
        }
        
        // Start HTTP server
        const server = app.listen(PORT, () => {
            console.log('\n🚀 College Management System API Server');
            console.log(`📡 Server running on http://localhost:${PORT}`);
            console.log(`📅 Started at: ${new Date().toISOString()}`);
            console.log('\n📋 Available Endpoints:');
            console.log('   GET  /                     - API information');
            console.log('   GET  /api/students         - Get all students');
            console.log('   POST /api/students         - Add new student');
            console.log('   DEL  /api/students/:id     - Delete student');
            console.log('   GET  /api/courses          - Get all courses');
            console.log('   POST /api/courses          - Add new course');
            console.log('   GET  /api/attendance       - Get attendance records');
            console.log('   POST /api/attendance       - Mark attendance');
            console.log('   GET  /api/results          - Get all results');
            console.log('   POST /api/results          - Add result');
            console.log('\n✨ Ready to handle requests!\n');
        });
        
        // Store server reference for graceful shutdown
        global.server = server;
        
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

// Start the server
startServer();
