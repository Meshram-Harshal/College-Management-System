-- College Management System - Analytical SQL Queries
-- Database: college_management
-- 10 Complex queries for data analysis and reporting

USE college_management;

-- 1. Join students with courses (showing enrolled students and their courses)
SELECT 
    CONCAT(s.first_name, ' ', s.last_name) AS student_name,
    s.email,
    s.department AS student_dept,
    c.course_name,
    c.department AS course_dept,
    c.credits
FROM students s
JOIN results r ON s.student_id = r.student_id
JOIN courses c ON r.course_id = c.course_id
ORDER BY s.last_name, c.course_name;

-- 2. Attendance percentage per student
SELECT 
    s.student_id,
    CONCAT(s.first_name, ' ', s.last_name) AS student_name,
    s.department,
    COUNT(a.attendance_id) AS total_classes,
    SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS classes_attended,
    ROUND(
        (SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.attendance_id)), 
        2
    ) AS attendance_percentage
FROM students s
LEFT JOIN attendance a ON s.student_id = a.student_id
GROUP BY s.student_id, s.first_name, s.last_name, s.department
HAVING COUNT(a.attendance_id) > 0
ORDER BY attendance_percentage DESC;

-- 3. Highest marks per course
SELECT 
    c.course_name,
    c.department,
    c.credits,
    MAX(r.marks) AS highest_marks,
    CONCAT(s.first_name, ' ', s.last_name) AS top_student,
    r.grade
FROM courses c
JOIN results r ON c.course_id = r.course_id
JOIN students s ON r.student_id = s.student_id
WHERE r.marks = (
    SELECT MAX(marks) 
    FROM results r2 
    WHERE r2.course_id = c.course_id
)
GROUP BY c.course_id, c.course_name, c.department, c.credits, s.first_name, s.last_name, r.grade
ORDER BY highest_marks DESC;

-- 4. Students who failed (marks < 60)
SELECT 
    CONCAT(s.first_name, ' ', s.last_name) AS student_name,
    s.email,
    s.department,
    c.course_name,
    r.marks,
    r.grade,
    CASE 
        WHEN r.marks < 40 THEN 'Critical Failure'
        WHEN r.marks < 50 THEN 'Severe Failure'
        ELSE 'Failure'
    END AS failure_level
FROM students s
JOIN results r ON s.student_id = r.student_id
JOIN courses c ON r.course_id = c.course_id
WHERE r.marks < 60
ORDER BY r.marks ASC, s.last_name;

-- 5. Courses without any attendance records
SELECT 
    c.course_id,
    c.course_name,
    c.department,
    c.credits,
    'No attendance recorded' AS status
FROM courses c
LEFT JOIN attendance a ON c.course_id = a.course_id
WHERE a.course_id IS NULL
ORDER BY c.department, c.course_name;

-- 6. Students per department with statistics
SELECT 
    department,
    COUNT(*) AS total_students,
    MIN(admission_year) AS earliest_admission,
    MAX(admission_year) AS latest_admission,
    ROUND(AVG(admission_year), 0) AS avg_admission_year,
    GROUP_CONCAT(
        CONCAT(first_name, ' ', last_name) 
        ORDER BY last_name 
        SEPARATOR ', '
    ) AS students_list
FROM students
GROUP BY department
ORDER BY total_students DESC, department;

-- 7. Average marks in each course with grade distribution
SELECT 
    c.course_name,
    c.department,
    c.credits,
    COUNT(r.result_id) AS total_students,
    ROUND(AVG(r.marks), 2) AS average_marks,
    MIN(r.marks) AS min_marks,
    MAX(r.marks) AS max_marks,
    SUM(CASE WHEN r.grade = 'A' THEN 1 ELSE 0 END) AS grade_A_count,
    SUM(CASE WHEN r.grade = 'B' THEN 1 ELSE 0 END) AS grade_B_count,
    SUM(CASE WHEN r.grade = 'C' THEN 1 ELSE 0 END) AS grade_C_count,
    SUM(CASE WHEN r.grade = 'D' THEN 1 ELSE 0 END) AS grade_D_count,
    SUM(CASE WHEN r.grade = 'F' THEN 1 ELSE 0 END) AS grade_F_count
FROM courses c
LEFT JOIN results r ON c.course_id = r.course_id
GROUP BY c.course_id, c.course_name, c.department, c.credits
ORDER BY average_marks DESC;

-- 8. List of absent students for today (using current date)
SELECT 
    a.date,
    CONCAT(s.first_name, ' ', s.last_name) AS student_name,
    s.email,
    s.department,
    c.course_name,
    a.status
FROM attendance a
JOIN students s ON a.student_id = s.student_id
JOIN courses c ON a.course_id = c.course_id
WHERE a.status = 'Absent' 
    AND a.date = CURDATE()  -- Today's date
ORDER BY s.department, s.last_name;

-- Alternative query for recent absences (last 7 days) if no data for today
SELECT 
    a.date,
    CONCAT(s.first_name, ' ', s.last_name) AS student_name,
    s.email,
    s.department,
    c.course_name,
    a.status,
    DATEDIFF(CURDATE(), a.date) AS days_ago
FROM attendance a
JOIN students s ON a.student_id = s.student_id
JOIN courses c ON a.course_id = c.course_id
WHERE a.status = 'Absent' 
    AND a.date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
ORDER BY a.date DESC, s.department, s.last_name;

-- 9. Result summary - Grade distribution across all courses
SELECT 
    'Grade Distribution Summary' AS report_type,
    COUNT(*) AS total_results,
    SUM(CASE WHEN grade = 'A' THEN 1 ELSE 0 END) AS grade_A,
    SUM(CASE WHEN grade = 'B' THEN 1 ELSE 0 END) AS grade_B,
    SUM(CASE WHEN grade = 'C' THEN 1 ELSE 0 END) AS grade_C,
    SUM(CASE WHEN grade = 'D' THEN 1 ELSE 0 END) AS grade_D,
    SUM(CASE WHEN grade = 'F' THEN 1 ELSE 0 END) AS grade_F,
    ROUND(AVG(marks), 2) AS overall_average,
    ROUND(
        (SUM(CASE WHEN marks >= 60 THEN 1 ELSE 0 END) * 100.0 / COUNT(*)), 
        2
    ) AS pass_percentage
FROM results

UNION ALL

SELECT 
    department AS report_type,
    COUNT(r.*) AS total_results,
    SUM(CASE WHEN r.grade = 'A' THEN 1 ELSE 0 END) AS grade_A,
    SUM(CASE WHEN r.grade = 'B' THEN 1 ELSE 0 END) AS grade_B,
    SUM(CASE WHEN r.grade = 'C' THEN 1 ELSE 0 END) AS grade_C,
    SUM(CASE WHEN r.grade = 'D' THEN 1 ELSE 0 END) AS grade_D,
    SUM(CASE WHEN r.grade = 'F' THEN 1 ELSE 0 END) AS grade_F,
    ROUND(AVG(r.marks), 2) AS overall_average,
    ROUND(
        (SUM(CASE WHEN r.marks >= 60 THEN 1 ELSE 0 END) * 100.0 / COUNT(r.*)), 
        2
    ) AS pass_percentage
FROM results r
JOIN students s ON r.student_id = s.student_id
GROUP BY s.department
ORDER BY report_type;

-- 10. Student progress report (comprehensive view)
SELECT 
    s.student_id,
    CONCAT(s.first_name, ' ', s.last_name) AS student_name,
    s.email,
    s.department,
    s.admission_year,
    -- Academic Performance
    COUNT(r.result_id) AS courses_taken,
    ROUND(AVG(r.marks), 2) AS average_marks,
    MAX(r.marks) AS best_marks,
    MIN(r.marks) AS worst_marks,
    GROUP_CONCAT(
        CONCAT(c.course_name, ': ', r.marks, ' (', r.grade, ')')
        ORDER BY r.marks DESC
        SEPARATOR '; '
    ) AS detailed_results,
    -- Attendance Statistics
    COUNT(a.attendance_id) AS total_classes,
    SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS classes_attended,
    ROUND(
        CASE 
            WHEN COUNT(a.attendance_id) > 0 
            THEN (SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) * 100.0 / COUNT(a.attendance_id))
            ELSE 0
        END, 
        2
    ) AS attendance_percentage,
    -- Performance Category
    CASE 
        WHEN AVG(r.marks) >= 90 THEN 'Excellent'
        WHEN AVG(r.marks) >= 80 THEN 'Very Good'
        WHEN AVG(r.marks) >= 70 THEN 'Good'
        WHEN AVG(r.marks) >= 60 THEN 'Satisfactory'
        ELSE 'Needs Improvement'
    END AS performance_category
FROM students s
LEFT JOIN results r ON s.student_id = r.student_id
LEFT JOIN courses c ON r.course_id = c.course_id
LEFT JOIN attendance a ON s.student_id = a.student_id
GROUP BY s.student_id, s.first_name, s.last_name, s.email, s.department, s.admission_year
ORDER BY average_marks DESC, attendance_percentage DESC;
