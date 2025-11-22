// Courses API Routes
// Handles CRUD operations for courses

const express = require('express');
const router = express.Router();
const { query, queryOne } = require('../config/database');

// Input validation helper
const validateCourseInput = (data) => {
    const errors = [];
    
    if (!data.course_name || data.course_name.trim().length === 0) {
        errors.push('Course name is required');
    } else if (data.course_name.trim().length < 3) {
        errors.push('Course name must be at least 3 characters long');
    }
    
    if (!data.department || data.department.trim().length === 0) {
        errors.push('Department is required');
    }
    
    if (!data.credits || isNaN(data.credits)) {
        errors.push('Valid credits value is required');
    } else {
        const credits = parseInt(data.credits);
        if (credits < 1 || credits > 6) {
            errors.push('Credits must be between 1 and 6');
        }
    }
    
    return errors;
};

// GET /api/courses - Get all courses
router.get('/', async (req, res) => {
    try {
        const sql = `
            SELECT 
                course_id,
                course_name,
                department,
                credits,
                created_at,
                updated_at
            FROM courses 
            ORDER BY department, course_name
        `;
        
        const courses = await query(sql);
        
        // Add computed fields and student count
        const coursesWithExtras = await Promise.all(courses.map(async (course) => {
            // Get enrolled student count
            const enrollmentCount = await queryOne(
                'SELECT COUNT(*) as student_count FROM results WHERE course_id = ?',
                [course.course_id]
            );
            
            return {
                ...course,
                enrolled_students: enrollmentCount.student_count || 0,
                credit_type: course.credits <= 2 ? 'Minor' : course.credits <= 4 ? 'Major' : 'Advanced'
            };
        }));
        
        res.json({
            success: true,
            count: courses.length,
            data: coursesWithExtras
        });
        
    } catch (error) {
        console.error('Error fetching courses:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch courses',
            message: error.message
        });
    }
});

// GET /api/courses/:id - Get single course
router.get('/:id', async (req, res) => {
    try {
        const courseId = parseInt(req.params.id);
        
        if (isNaN(courseId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid course ID',
                message: 'Course ID must be a number'
            });
        }
        
        const sql = `
            SELECT 
                course_id,
                course_name,
                department,
                credits,
                created_at,
                updated_at
            FROM courses 
            WHERE course_id = ?
        `;
        
        const course = await queryOne(sql, [courseId]);
        
        if (!course) {
            return res.status(404).json({
                success: false,
                error: 'Course not found',
                message: `No course found with ID ${courseId}`
            });
        }
        
        // Get enrolled students for this course
        const enrolledStudents = await query(`
            SELECT 
                s.student_id,
                s.first_name,
                s.last_name,
                s.email,
                s.department as student_department
            FROM students s
            JOIN results r ON s.student_id = r.student_id
            WHERE r.course_id = ?
            ORDER BY s.last_name, s.first_name
        `, [courseId]);
        
        res.json({
            success: true,
            data: {
                ...course,
                enrolled_students: enrolledStudents.length,
                credit_type: course.credits <= 2 ? 'Minor' : course.credits <= 4 ? 'Major' : 'Advanced',
                students: enrolledStudents
            }
        });
        
    } catch (error) {
        console.error('Error fetching course:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch course',
            message: error.message
        });
    }
});

// POST /api/courses - Add new course
router.post('/', async (req, res) => {
    try {
        const { course_name, department, credits } = req.body;
        
        // Validate input
        const validationErrors = validateCourseInput(req.body);
        if (validationErrors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                errors: validationErrors
            });
        }
        
        // Check if course already exists in the same department
        const existingCourse = await queryOne(
            'SELECT course_id FROM courses WHERE course_name = ? AND department = ?',
            [course_name.trim(), department.trim()]
        );
        
        if (existingCourse) {
            return res.status(409).json({
                success: false,
                error: 'Course already exists',
                message: 'A course with this name already exists in the same department'
            });
        }
        
        // Insert new course
        const sql = `
            INSERT INTO courses (course_name, department, credits)
            VALUES (?, ?, ?)
        `;
        
        const result = await query(sql, [
            course_name.trim(),
            department.trim(),
            parseInt(credits)
        ]);
        
        // Fetch the created course
        const newCourse = await queryOne(
            'SELECT * FROM courses WHERE course_id = ?',
            [result.insertId]
        );
        
        res.status(201).json({
            success: true,
            message: 'Course added successfully',
            data: {
                ...newCourse,
                enrolled_students: 0,
                credit_type: newCourse.credits <= 2 ? 'Minor' : newCourse.credits <= 4 ? 'Major' : 'Advanced'
            }
        });
        
    } catch (error) {
        console.error('Error adding course:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add course',
            message: error.message
        });
    }
});

// PUT /api/courses/:id - Update course
router.put('/:id', async (req, res) => {
    try {
        const courseId = parseInt(req.params.id);
        const { course_name, department, credits } = req.body;
        
        if (isNaN(courseId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid course ID',
                message: 'Course ID must be a number'
            });
        }
        
        // Validate input
        const validationErrors = validateCourseInput(req.body);
        if (validationErrors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                errors: validationErrors
            });
        }
        
        // Check if course exists
        const existingCourse = await queryOne(
            'SELECT * FROM courses WHERE course_id = ?',
            [courseId]
        );
        
        if (!existingCourse) {
            return res.status(404).json({
                success: false,
                error: 'Course not found',
                message: `No course found with ID ${courseId}`
            });
        }
        
        // Update course
        const sql = `
            UPDATE courses 
            SET course_name = ?, department = ?, credits = ?, updated_at = CURRENT_TIMESTAMP
            WHERE course_id = ?
        `;
        
        await query(sql, [
            course_name.trim(),
            department.trim(),
            parseInt(credits),
            courseId
        ]);
        
        // Fetch updated course
        const updatedCourse = await queryOne(
            'SELECT * FROM courses WHERE course_id = ?',
            [courseId]
        );
        
        res.json({
            success: true,
            message: 'Course updated successfully',
            data: updatedCourse
        });
        
    } catch (error) {
        console.error('Error updating course:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update course',
            message: error.message
        });
    }
});

// GET /api/courses/department/:dept - Get courses by department
router.get('/department/:dept', async (req, res) => {
    try {
        const department = req.params.dept;
        
        const sql = `
            SELECT 
                course_id,
                course_name,
                department,
                credits,
                created_at
            FROM courses 
            WHERE department = ?
            ORDER BY course_name
        `;
        
        const courses = await query(sql, [department]);
        
        res.json({
            success: true,
            department: department,
            count: courses.length,
            data: courses.map(course => ({
                ...course,
                credit_type: course.credits <= 2 ? 'Minor' : course.credits <= 4 ? 'Major' : 'Advanced'
            }))
        });
        
    } catch (error) {
        console.error('Error fetching courses by department:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch courses by department',
            message: error.message
        });
    }
});

// GET /api/courses/stats - Get course statistics
router.get('/stats/overview', async (req, res) => {
    try {
        const stats = await query(`
            SELECT 
                department,
                COUNT(*) as total_courses,
                AVG(credits) as avg_credits,
                MIN(credits) as min_credits,
                MAX(credits) as max_credits,
                SUM(credits) as total_credits
            FROM courses
            GROUP BY department
            ORDER BY total_courses DESC, department
        `);
        
        const totalCourses = await queryOne('SELECT COUNT(*) as total FROM courses');
        
        res.json({
            success: true,
            total_courses: totalCourses.total,
            data: stats
        });
        
    } catch (error) {
        console.error('Error fetching course statistics:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch course statistics',
            message: error.message
        });
    }
});

module.exports = router;
