// Attendance API Routes
// Handles CRUD operations for attendance records

const express = require('express');
const router = express.Router();
const { query, queryOne } = require('../config/database');

// Input validation helper
const validateAttendanceInput = (data) => {
    const errors = [];
    
    if (!data.student_id || isNaN(data.student_id)) {
        errors.push('Valid student ID is required');
    }
    
    if (!data.course_id || isNaN(data.course_id)) {
        errors.push('Valid course ID is required');
    }
    
    if (!data.date) {
        errors.push('Date is required');
    } else {
        // Validate date format (YYYY-MM-DD)
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(data.date)) {
            errors.push('Date must be in YYYY-MM-DD format');
        } else {
            const inputDate = new Date(data.date);
            const today = new Date();
            today.setHours(23, 59, 59, 999); // End of today
            
            if (inputDate > today) {
                errors.push('Cannot mark attendance for future dates');
            }
        }
    }
    
    if (!data.status || !['Present', 'Absent'].includes(data.status)) {
        errors.push('Status must be either "Present" or "Absent"');
    }
    
    return errors;
};

// GET /api/attendance - Get attendance records with filtering
router.get('/', async (req, res) => {
    try {
        const { student_id, course_id, date, status, limit = 100 } = req.query;
        
        let sql = `
            SELECT 
                a.attendance_id,
                a.student_id,
                a.course_id,
                a.date,
                a.status,
                a.created_at,
                CONCAT(s.first_name, ' ', s.last_name) AS student_name,
                s.department AS student_department,
                c.course_name,
                c.department AS course_department
            FROM attendance a
            JOIN students s ON a.student_id = s.student_id
            JOIN courses c ON a.course_id = c.course_id
            WHERE 1=1
        `;
        
        const params = [];
        
        // Add filters
        if (student_id) {
            sql += ' AND a.student_id = ?';
            params.push(parseInt(student_id));
        }
        
        if (course_id) {
            sql += ' AND a.course_id = ?';
            params.push(parseInt(course_id));
        }
        
        if (date) {
            sql += ' AND a.date = ?';
            params.push(date);
        }
        
        if (status) {
            sql += ' AND a.status = ?';
            params.push(status);
        }
        
        sql += ' ORDER BY a.date DESC, s.last_name, c.course_name';
        sql += ' LIMIT ?';
        params.push(parseInt(limit));
        
        const attendance = await query(sql, params);
        
        res.json({
            success: true,
            count: attendance.length,
            filters: {
                student_id: student_id || null,
                course_id: course_id || null,
                date: date || null,
                status: status || null,
                limit: parseInt(limit)
            },
            data: attendance
        });
        
    } catch (error) {
        console.error('Error fetching attendance:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch attendance records',
            message: error.message
        });
    }
});

// GET /api/attendance/student/:id - Get attendance for specific student
router.get('/student/:id', async (req, res) => {
    try {
        const studentId = parseInt(req.params.id);
        
        if (isNaN(studentId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid student ID',
                message: 'Student ID must be a number'
            });
        }
        
        // Check if student exists
        const student = await queryOne(
            'SELECT * FROM students WHERE student_id = ?',
            [studentId]
        );
        
        if (!student) {
            return res.status(404).json({
                success: false,
                error: 'Student not found',
                message: `No student found with ID ${studentId}`
            });
        }
        
        // Get attendance records
        const attendance = await query(`
            SELECT 
                a.attendance_id,
                a.course_id,
                a.date,
                a.status,
                c.course_name,
                c.department
            FROM attendance a
            JOIN courses c ON a.course_id = c.course_id
            WHERE a.student_id = ?
            ORDER BY a.date DESC, c.course_name
        `, [studentId]);
        
        // Calculate attendance statistics
        const stats = await query(`
            SELECT 
                c.course_name,
                COUNT(*) as total_classes,
                SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) as classes_attended,
                ROUND(
                    (SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 
                    2
                ) as attendance_percentage
            FROM attendance a
            JOIN courses c ON a.course_id = c.course_id
            WHERE a.student_id = ?
            GROUP BY c.course_id, c.course_name
            ORDER BY attendance_percentage DESC
        `, [studentId]);
        
        res.json({
            success: true,
            student: {
                id: student.student_id,
                name: `${student.first_name} ${student.last_name}`,
                department: student.department
            },
            total_records: attendance.length,
            statistics: stats,
            data: attendance
        });
        
    } catch (error) {
        console.error('Error fetching student attendance:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch student attendance',
            message: error.message
        });
    }
});

// POST /api/attendance - Mark attendance
router.post('/', async (req, res) => {
    try {
        const { student_id, course_id, date, status } = req.body;
        
        // Validate input
        const validationErrors = validateAttendanceInput(req.body);
        if (validationErrors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                errors: validationErrors
            });
        }
        
        // Check if student exists
        const student = await queryOne(
            'SELECT student_id, first_name, last_name FROM students WHERE student_id = ?',
            [parseInt(student_id)]
        );
        
        if (!student) {
            return res.status(404).json({
                success: false,
                error: 'Student not found',
                message: `No student found with ID ${student_id}`
            });
        }
        
        // Check if course exists
        const course = await queryOne(
            'SELECT course_id, course_name FROM courses WHERE course_id = ?',
            [parseInt(course_id)]
        );
        
        if (!course) {
            return res.status(404).json({
                success: false,
                error: 'Course not found',
                message: `No course found with ID ${course_id}`
            });
        }
        
        // Check if attendance already exists for this student, course, and date
        const existingAttendance = await queryOne(
            'SELECT attendance_id FROM attendance WHERE student_id = ? AND course_id = ? AND date = ?',
            [parseInt(student_id), parseInt(course_id), date]
        );
        
        if (existingAttendance) {
            // Update existing attendance
            await query(
                'UPDATE attendance SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE attendance_id = ?',
                [status, existingAttendance.attendance_id]
            );
            
            const updatedAttendance = await queryOne(`
                SELECT 
                    a.*,
                    CONCAT(s.first_name, ' ', s.last_name) as student_name,
                    c.course_name
                FROM attendance a
                JOIN students s ON a.student_id = s.student_id
                JOIN courses c ON a.course_id = c.course_id
                WHERE a.attendance_id = ?
            `, [existingAttendance.attendance_id]);
            
            return res.json({
                success: true,
                message: 'Attendance updated successfully',
                action: 'updated',
                data: updatedAttendance
            });
        }
        
        // Insert new attendance record
        const sql = `
            INSERT INTO attendance (student_id, course_id, date, status)
            VALUES (?, ?, ?, ?)
        `;
        
        const result = await query(sql, [
            parseInt(student_id),
            parseInt(course_id),
            date,
            status
        ]);
        
        // Fetch the created attendance record
        const newAttendance = await queryOne(`
            SELECT 
                a.*,
                CONCAT(s.first_name, ' ', s.last_name) as student_name,
                c.course_name
            FROM attendance a
            JOIN students s ON a.student_id = s.student_id
            JOIN courses c ON a.course_id = c.course_id
            WHERE a.attendance_id = ?
        `, [result.insertId]);
        
        res.status(201).json({
            success: true,
            message: 'Attendance marked successfully',
            action: 'created',
            data: newAttendance
        });
        
    } catch (error) {
        console.error('Error marking attendance:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to mark attendance',
            message: error.message
        });
    }
});

// GET /api/attendance/date/:date - Get attendance for specific date
router.get('/date/:date', async (req, res) => {
    try {
        const date = req.params.date;
        
        // Validate date format
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(date)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid date format',
                message: 'Date must be in YYYY-MM-DD format'
            });
        }
        
        const attendance = await query(`
            SELECT 
                a.attendance_id,
                a.student_id,
                a.course_id,
                a.status,
                CONCAT(s.first_name, ' ', s.last_name) AS student_name,
                s.department AS student_department,
                c.course_name,
                c.department AS course_department
            FROM attendance a
            JOIN students s ON a.student_id = s.student_id
            JOIN courses c ON a.course_id = c.course_id
            WHERE a.date = ?
            ORDER BY s.last_name, c.course_name
        `, [date]);
        
        // Get summary statistics for the date
        const summary = await queryOne(`
            SELECT 
                COUNT(*) as total_records,
                SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present_count,
                SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent_count,
                ROUND(
                    (SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 
                    2
                ) as attendance_percentage
            FROM attendance
            WHERE date = ?
        `, [date]);
        
        res.json({
            success: true,
            date: date,
            summary: summary || {
                total_records: 0,
                present_count: 0,
                absent_count: 0,
                attendance_percentage: 0
            },
            data: attendance
        });
        
    } catch (error) {
        console.error('Error fetching attendance by date:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch attendance by date',
            message: error.message
        });
    }
});

// DELETE /api/attendance/:id - Delete attendance record
router.delete('/:id', async (req, res) => {
    try {
        const attendanceId = parseInt(req.params.id);
        
        if (isNaN(attendanceId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid attendance ID',
                message: 'Attendance ID must be a number'
            });
        }
        
        // Check if attendance record exists
        const attendance = await queryOne(`
            SELECT 
                a.*,
                CONCAT(s.first_name, ' ', s.last_name) as student_name,
                c.course_name
            FROM attendance a
            JOIN students s ON a.student_id = s.student_id
            JOIN courses c ON a.course_id = c.course_id
            WHERE a.attendance_id = ?
        `, [attendanceId]);
        
        if (!attendance) {
            return res.status(404).json({
                success: false,
                error: 'Attendance record not found',
                message: `No attendance record found with ID ${attendanceId}`
            });
        }
        
        // Delete attendance record
        await query('DELETE FROM attendance WHERE attendance_id = ?', [attendanceId]);
        
        res.json({
            success: true,
            message: 'Attendance record deleted successfully',
            data: {
                deleted_record: attendance
            }
        });
        
    } catch (error) {
        console.error('Error deleting attendance record:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete attendance record',
            message: error.message
        });
    }
});

module.exports = router;
