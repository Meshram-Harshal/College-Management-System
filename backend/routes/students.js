// Students API Routes
// Handles CRUD operations for students

const express = require('express');
const router = express.Router();
const { query, queryOne } = require('../config/database');

// Input validation helper
const validateStudentInput = (data) => {
    const errors = [];
    
    if (!data.first_name || data.first_name.trim().length === 0) {
        errors.push('First name is required');
    }
    
    if (!data.last_name || data.last_name.trim().length === 0) {
        errors.push('Last name is required');
    }
    
    if (!data.email || data.email.trim().length === 0) {
        errors.push('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        errors.push('Invalid email format');
    }
    
    if (!data.department || data.department.trim().length === 0) {
        errors.push('Department is required');
    }
    
    if (!data.admission_year || isNaN(data.admission_year)) {
        errors.push('Valid admission year is required');
    } else {
        const year = parseInt(data.admission_year);
        const currentYear = new Date().getFullYear();
        if (year < 2000 || year > currentYear + 1) {
            errors.push(`Admission year must be between 2000 and ${currentYear + 1}`);
        }
    }
    
    return errors;
};

// GET /api/students - Get all students
router.get('/', async (req, res) => {
    try {
        const sql = `
            SELECT 
                student_id,
                first_name,
                last_name,
                email,
                department,
                admission_year,
                created_at,
                updated_at
            FROM students 
            ORDER BY last_name, first_name
        `;
        
        const students = await query(sql);
        
        // Add computed fields
        const studentsWithExtras = students.map(student => ({
            ...student,
            full_name: `${student.first_name} ${student.last_name}`,
            years_in_college: new Date().getFullYear() - student.admission_year
        }));
        
        res.json({
            success: true,
            count: students.length,
            data: studentsWithExtras
        });
        
    } catch (error) {
        console.error('Error fetching students:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch students',
            message: error.message
        });
    }
});

// GET /api/students/:id - Get single student
router.get('/:id', async (req, res) => {
    try {
        const studentId = parseInt(req.params.id);
        
        if (isNaN(studentId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid student ID',
                message: 'Student ID must be a number'
            });
        }
        
        const sql = `
            SELECT 
                student_id,
                first_name,
                last_name,
                email,
                department,
                admission_year,
                created_at,
                updated_at
            FROM students 
            WHERE student_id = ?
        `;
        
        const student = await queryOne(sql, [studentId]);
        
        if (!student) {
            return res.status(404).json({
                success: false,
                error: 'Student not found',
                message: `No student found with ID ${studentId}`
            });
        }
        
        res.json({
            success: true,
            data: {
                ...student,
                full_name: `${student.first_name} ${student.last_name}`,
                years_in_college: new Date().getFullYear() - student.admission_year
            }
        });
        
    } catch (error) {
        console.error('Error fetching student:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch student',
            message: error.message
        });
    }
});

// POST /api/students - Add new student
router.post('/', async (req, res) => {
    try {
        const { first_name, last_name, email, department, admission_year } = req.body;
        
        // Validate input
        const validationErrors = validateStudentInput(req.body);
        if (validationErrors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                errors: validationErrors
            });
        }
        
        // Check if email already exists
        const existingStudent = await queryOne(
            'SELECT student_id FROM students WHERE email = ?',
            [email.trim()]
        );
        
        if (existingStudent) {
            return res.status(409).json({
                success: false,
                error: 'Email already exists',
                message: 'A student with this email address is already registered'
            });
        }
        
        // Insert new student
        const sql = `
            INSERT INTO students (first_name, last_name, email, department, admission_year)
            VALUES (?, ?, ?, ?, ?)
        `;
        
        const result = await query(sql, [
            first_name.trim(),
            last_name.trim(),
            email.trim(),
            department.trim(),
            parseInt(admission_year)
        ]);
        
        // Fetch the created student
        const newStudent = await queryOne(
            'SELECT * FROM students WHERE student_id = ?',
            [result.insertId]
        );
        
        res.status(201).json({
            success: true,
            message: 'Student added successfully',
            data: {
                ...newStudent,
                full_name: `${newStudent.first_name} ${newStudent.last_name}`,
                years_in_college: new Date().getFullYear() - newStudent.admission_year
            }
        });
        
    } catch (error) {
        console.error('Error adding student:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add student',
            message: error.message
        });
    }
});

// DELETE /api/students/:id - Delete student
router.delete('/:id', async (req, res) => {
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
        
        // Delete student (cascading deletes will handle related records)
        await query('DELETE FROM students WHERE student_id = ?', [studentId]);
        
        res.json({
            success: true,
            message: 'Student deleted successfully',
            data: {
                deleted_student: {
                    ...student,
                    full_name: `${student.first_name} ${student.last_name}`
                }
            }
        });
        
    } catch (error) {
        console.error('Error deleting student:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete student',
            message: error.message
        });
    }
});

// GET /api/students/department/:dept - Get students by department
router.get('/department/:dept', async (req, res) => {
    try {
        const department = req.params.dept;
        
        const sql = `
            SELECT 
                student_id,
                first_name,
                last_name,
                email,
                department,
                admission_year,
                created_at
            FROM students 
            WHERE department = ?
            ORDER BY admission_year DESC, last_name
        `;
        
        const students = await query(sql, [department]);
        
        res.json({
            success: true,
            department: department,
            count: students.length,
            data: students.map(student => ({
                ...student,
                full_name: `${student.first_name} ${student.last_name}`,
                years_in_college: new Date().getFullYear() - student.admission_year
            }))
        });
        
    } catch (error) {
        console.error('Error fetching students by department:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch students by department',
            message: error.message
        });
    }
});

module.exports = router;
