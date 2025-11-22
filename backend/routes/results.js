// Results API Routes
// Handles CRUD operations for student results/grades

const express = require('express');
const router = express.Router();
const { query, queryOne } = require('../config/database');

// Grade calculation helper
const calculateGrade = (marks) => {
    if (marks >= 90) return 'A';
    if (marks >= 80) return 'B';
    if (marks >= 70) return 'C';
    if (marks >= 60) return 'D';
    return 'F';
};

// Input validation helper
const validateResultInput = (data) => {
    const errors = [];
    
    if (!data.student_id || isNaN(data.student_id)) {
        errors.push('Valid student ID is required');
    }
    
    if (!data.course_id || isNaN(data.course_id)) {
        errors.push('Valid course ID is required');
    }
    
    if (data.marks === undefined || data.marks === null || isNaN(data.marks)) {
        errors.push('Valid marks are required');
    } else {
        const marks = parseInt(data.marks);
        if (marks < 0 || marks > 100) {
            errors.push('Marks must be between 0 and 100');
        }
    }
    
    return errors;
};

// GET /api/results - Get all results with filtering
router.get('/', async (req, res) => {
    try {
        const { student_id, course_id, grade, min_marks, max_marks, limit = 100 } = req.query;
        
        let sql = `
            SELECT 
                r.result_id,
                r.student_id,
                r.course_id,
                r.marks,
                r.grade,
                r.created_at,
                r.updated_at,
                CONCAT(s.first_name, ' ', s.last_name) AS student_name,
                s.email,
                s.department AS student_department,
                c.course_name,
                c.department AS course_department,
                c.credits
            FROM results r
            JOIN students s ON r.student_id = s.student_id
            JOIN courses c ON r.course_id = c.course_id
            WHERE 1=1
        `;
        
        const params = [];
        
        // Add filters
        if (student_id) {
            sql += ' AND r.student_id = ?';
            params.push(parseInt(student_id));
        }
        
        if (course_id) {
            sql += ' AND r.course_id = ?';
            params.push(parseInt(course_id));
        }
        
        if (grade) {
            sql += ' AND r.grade = ?';
            params.push(grade);
        }
        
        if (min_marks) {
            sql += ' AND r.marks >= ?';
            params.push(parseInt(min_marks));
        }
        
        if (max_marks) {
            sql += ' AND r.marks <= ?';
            params.push(parseInt(max_marks));
        }
        
        sql += ' ORDER BY r.marks DESC, s.last_name, c.course_name';
        sql += ' LIMIT ?';
        params.push(parseInt(limit));
        
        const results = await query(sql, params);
        
        // Add computed fields
        const enhancedResults = results.map(result => ({
            ...result,
            performance_level: result.marks >= 90 ? 'Excellent' : 
                             result.marks >= 80 ? 'Very Good' :
                             result.marks >= 70 ? 'Good' :
                             result.marks >= 60 ? 'Satisfactory' : 'Needs Improvement',
            pass_status: result.marks >= 60 ? 'Pass' : 'Fail'
        }));
        
        res.json({
            success: true,
            count: results.length,
            filters: {
                student_id: student_id || null,
                course_id: course_id || null,
                grade: grade || null,
                min_marks: min_marks || null,
                max_marks: max_marks || null,
                limit: parseInt(limit)
            },
            data: enhancedResults
        });
        
    } catch (error) {
        console.error('Error fetching results:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch results',
            message: error.message
        });
    }
});

// GET /api/results/student/:id - Get results for specific student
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
        
        // Get student results
        const results = await query(`
            SELECT 
                r.result_id,
                r.course_id,
                r.marks,
                r.grade,
                r.created_at,
                c.course_name,
                c.department,
                c.credits
            FROM results r
            JOIN courses c ON r.course_id = c.course_id
            WHERE r.student_id = ?
            ORDER BY r.marks DESC, c.course_name
        `, [studentId]);
        
        // Calculate student statistics
        let stats = {
            total_courses: 0,
            average_marks: 0,
            highest_marks: 0,
            lowest_marks: 0,
            total_credits: 0,
            passed_courses: 0,
            failed_courses: 0,
            gpa: 0
        };
        
        if (results.length > 0) {
            stats.total_courses = results.length;
            stats.average_marks = Math.round(results.reduce((sum, r) => sum + r.marks, 0) / results.length * 100) / 100;
            stats.highest_marks = Math.max(...results.map(r => r.marks));
            stats.lowest_marks = Math.min(...results.map(r => r.marks));
            stats.total_credits = results.reduce((sum, r) => sum + r.credits, 0);
            stats.passed_courses = results.filter(r => r.marks >= 60).length;
            stats.failed_courses = results.filter(r => r.marks < 60).length;
            
            // Simple GPA calculation (4.0 scale)
            const gradePoints = results.reduce((sum, r) => {
                const points = r.marks >= 90 ? 4.0 : 
                              r.marks >= 80 ? 3.0 :
                              r.marks >= 70 ? 2.0 :
                              r.marks >= 60 ? 1.0 : 0.0;
                return sum + (points * r.credits);
            }, 0);
            stats.gpa = Math.round((gradePoints / stats.total_credits) * 100) / 100;
        }
        
        res.json({
            success: true,
            student: {
                id: student.student_id,
                name: `${student.first_name} ${student.last_name}`,
                email: student.email,
                department: student.department,
                admission_year: student.admission_year
            },
            statistics: stats,
            data: results.map(result => ({
                ...result,
                performance_level: result.marks >= 90 ? 'Excellent' : 
                                 result.marks >= 80 ? 'Very Good' :
                                 result.marks >= 70 ? 'Good' :
                                 result.marks >= 60 ? 'Satisfactory' : 'Needs Improvement',
                pass_status: result.marks >= 60 ? 'Pass' : 'Fail'
            }))
        });
        
    } catch (error) {
        console.error('Error fetching student results:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch student results',
            message: error.message
        });
    }
});

// POST /api/results - Add new result
router.post('/', async (req, res) => {
    try {
        const { student_id, course_id, marks } = req.body;
        
        // Validate input
        const validationErrors = validateResultInput(req.body);
        if (validationErrors.length > 0) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                errors: validationErrors
            });
        }
        
        const marksInt = parseInt(marks);
        const grade = calculateGrade(marksInt);
        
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
        
        // Check if result already exists for this student and course
        const existingResult = await queryOne(
            'SELECT result_id FROM results WHERE student_id = ? AND course_id = ?',
            [parseInt(student_id), parseInt(course_id)]
        );
        
        if (existingResult) {
            // Update existing result
            await query(
                'UPDATE results SET marks = ?, grade = ?, updated_at = CURRENT_TIMESTAMP WHERE result_id = ?',
                [marksInt, grade, existingResult.result_id]
            );
            
            const updatedResult = await queryOne(`
                SELECT 
                    r.*,
                    CONCAT(s.first_name, ' ', s.last_name) as student_name,
                    c.course_name,
                    c.credits
                FROM results r
                JOIN students s ON r.student_id = s.student_id
                JOIN courses c ON r.course_id = c.course_id
                WHERE r.result_id = ?
            `, [existingResult.result_id]);
            
            return res.json({
                success: true,
                message: 'Result updated successfully',
                action: 'updated',
                data: {
                    ...updatedResult,
                    performance_level: updatedResult.marks >= 90 ? 'Excellent' : 
                                     updatedResult.marks >= 80 ? 'Very Good' :
                                     updatedResult.marks >= 70 ? 'Good' :
                                     updatedResult.marks >= 60 ? 'Satisfactory' : 'Needs Improvement',
                    pass_status: updatedResult.marks >= 60 ? 'Pass' : 'Fail'
                }
            });
        }
        
        // Insert new result
        const sql = `
            INSERT INTO results (student_id, course_id, marks, grade)
            VALUES (?, ?, ?, ?)
        `;
        
        const result = await query(sql, [
            parseInt(student_id),
            parseInt(course_id),
            marksInt,
            grade
        ]);
        
        // Fetch the created result
        const newResult = await queryOne(`
            SELECT 
                r.*,
                CONCAT(s.first_name, ' ', s.last_name) as student_name,
                c.course_name,
                c.credits
            FROM results r
            JOIN students s ON r.student_id = s.student_id
            JOIN courses c ON r.course_id = c.course_id
            WHERE r.result_id = ?
        `, [result.insertId]);
        
        res.status(201).json({
            success: true,
            message: 'Result added successfully',
            action: 'created',
            data: {
                ...newResult,
                performance_level: newResult.marks >= 90 ? 'Excellent' : 
                                 newResult.marks >= 80 ? 'Very Good' :
                                 newResult.marks >= 70 ? 'Good' :
                                 newResult.marks >= 60 ? 'Satisfactory' : 'Needs Improvement',
                pass_status: newResult.marks >= 60 ? 'Pass' : 'Fail'
            }
        });
        
    } catch (error) {
        console.error('Error adding result:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to add result',
            message: error.message
        });
    }
});

// GET /api/results/course/:id - Get results for specific course
router.get('/course/:id', async (req, res) => {
    try {
        const courseId = parseInt(req.params.id);
        
        if (isNaN(courseId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid course ID',
                message: 'Course ID must be a number'
            });
        }
        
        // Check if course exists
        const course = await queryOne(
            'SELECT * FROM courses WHERE course_id = ?',
            [courseId]
        );
        
        if (!course) {
            return res.status(404).json({
                success: false,
                error: 'Course not found',
                message: `No course found with ID ${courseId}`
            });
        }
        
        // Get course results
        const results = await query(`
            SELECT 
                r.result_id,
                r.student_id,
                r.marks,
                r.grade,
                r.created_at,
                CONCAT(s.first_name, ' ', s.last_name) as student_name,
                s.department as student_department
            FROM results r
            JOIN students s ON r.student_id = s.student_id
            WHERE r.course_id = ?
            ORDER BY r.marks DESC, s.last_name
        `, [courseId]);
        
        // Calculate course statistics
        let stats = {
            total_students: 0,
            average_marks: 0,
            highest_marks: 0,
            lowest_marks: 0,
            passed_students: 0,
            failed_students: 0,
            pass_percentage: 0,
            grade_distribution: { A: 0, B: 0, C: 0, D: 0, F: 0 }
        };
        
        if (results.length > 0) {
            stats.total_students = results.length;
            stats.average_marks = Math.round(results.reduce((sum, r) => sum + r.marks, 0) / results.length * 100) / 100;
            stats.highest_marks = Math.max(...results.map(r => r.marks));
            stats.lowest_marks = Math.min(...results.map(r => r.marks));
            stats.passed_students = results.filter(r => r.marks >= 60).length;
            stats.failed_students = results.filter(r => r.marks < 60).length;
            stats.pass_percentage = Math.round((stats.passed_students / stats.total_students) * 100 * 100) / 100;
            
            // Grade distribution
            results.forEach(r => {
                stats.grade_distribution[r.grade]++;
            });
        }
        
        res.json({
            success: true,
            course: {
                id: course.course_id,
                name: course.course_name,
                department: course.department,
                credits: course.credits
            },
            statistics: stats,
            data: results.map(result => ({
                ...result,
                performance_level: result.marks >= 90 ? 'Excellent' : 
                                 result.marks >= 80 ? 'Very Good' :
                                 result.marks >= 70 ? 'Good' :
                                 result.marks >= 60 ? 'Satisfactory' : 'Needs Improvement',
                pass_status: result.marks >= 60 ? 'Pass' : 'Fail'
            }))
        });
        
    } catch (error) {
        console.error('Error fetching course results:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch course results',
            message: error.message
        });
    }
});

// DELETE /api/results/:id - Delete result
router.delete('/:id', async (req, res) => {
    try {
        const resultId = parseInt(req.params.id);
        
        if (isNaN(resultId)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid result ID',
                message: 'Result ID must be a number'
            });
        }
        
        // Check if result exists
        const result = await queryOne(`
            SELECT 
                r.*,
                CONCAT(s.first_name, ' ', s.last_name) as student_name,
                c.course_name
            FROM results r
            JOIN students s ON r.student_id = s.student_id
            JOIN courses c ON r.course_id = c.course_id
            WHERE r.result_id = ?
        `, [resultId]);
        
        if (!result) {
            return res.status(404).json({
                success: false,
                error: 'Result not found',
                message: `No result found with ID ${resultId}`
            });
        }
        
        // Delete result
        await query('DELETE FROM results WHERE result_id = ?', [resultId]);
        
        res.json({
            success: true,
            message: 'Result deleted successfully',
            data: {
                deleted_result: result
            }
        });
        
    } catch (error) {
        console.error('Error deleting result:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to delete result',
            message: error.message
        });
    }
});

// GET /api/results/stats - Get overall results statistics
router.get('/stats/overview', async (req, res) => {
    try {
        const overallStats = await queryOne(`
            SELECT 
                COUNT(*) as total_results,
                AVG(marks) as average_marks,
                MIN(marks) as lowest_marks,
                MAX(marks) as highest_marks,
                COUNT(CASE WHEN marks >= 60 THEN 1 END) as passed_results,
                COUNT(CASE WHEN marks < 60 THEN 1 END) as failed_results
            FROM results
        `);
        
        const gradeDistribution = await query(`
            SELECT 
                grade,
                COUNT(*) as count,
                ROUND((COUNT(*) * 100.0 / (SELECT COUNT(*) FROM results)), 2) as percentage
            FROM results
            GROUP BY grade
            ORDER BY grade
        `);
        
        const departmentStats = await query(`
            SELECT 
                s.department,
                COUNT(r.result_id) as total_results,
                AVG(r.marks) as average_marks,
                COUNT(CASE WHEN r.marks >= 60 THEN 1 END) as passed_results,
                ROUND((COUNT(CASE WHEN r.marks >= 60 THEN 1 END) * 100.0 / COUNT(r.result_id)), 2) as pass_percentage
            FROM results r
            JOIN students s ON r.student_id = s.student_id
            GROUP BY s.department
            ORDER BY average_marks DESC
        `);
        
        // Calculate pass percentage
        const passPercentage = overallStats.total_results > 0 ? 
            Math.round((overallStats.passed_results / overallStats.total_results) * 100 * 100) / 100 : 0;
        
        res.json({
            success: true,
            overall: {
                ...overallStats,
                average_marks: Math.round(overallStats.average_marks * 100) / 100,
                pass_percentage: passPercentage
            },
            grade_distribution: gradeDistribution,
            department_statistics: departmentStats
        });
        
    } catch (error) {
        console.error('Error fetching results statistics:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch results statistics',
            message: error.message
        });
    }
});

module.exports = router;
