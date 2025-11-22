-- College Management System Sample Data
-- Run this after schema.sql
-- Database: college_management

USE college_management;

-- Insert sample students
INSERT INTO students (first_name, last_name, email, department, admission_year) VALUES
('John', 'Doe', 'john.doe@college.edu', 'Computer Science', 2022),
('Jane', 'Smith', 'jane.smith@college.edu', 'Electronics', 2021),
('Mike', 'Wilson', 'mike.wilson@college.edu', 'Mechanical', 2023),
('Sarah', 'Brown', 'sarah.brown@college.edu', 'Computer Science', 2022),
('David', 'Johnson', 'david.johnson@college.edu', 'Civil', 2021);

-- Insert sample courses
INSERT INTO courses (course_name, department, credits) VALUES
('Data Structures and Algorithms', 'Computer Science', 4),
('Digital Electronics', 'Electronics', 3),
('Thermodynamics', 'Mechanical', 3),
('Object Oriented Programming', 'Computer Science', 4),
('Structural Engineering', 'Civil', 4);

-- Insert sample attendance records (using various dates)
INSERT INTO attendance (student_id, course_id, date, status) VALUES
-- John Doe (student_id: 1) attendance
(1, 1, '2025-11-20', 'Present'),
(1, 1, '2025-11-19', 'Present'),
(1, 1, '2025-11-18', 'Absent'),
(1, 4, '2025-11-20', 'Present'),
(1, 4, '2025-11-19', 'Present'),

-- Jane Smith (student_id: 2) attendance
(2, 2, '2025-11-20', 'Present'),
(2, 2, '2025-11-19', 'Absent'),
(2, 2, '2025-11-18', 'Present'),

-- Mike Wilson (student_id: 3) attendance
(3, 3, '2025-11-20', 'Absent'),
(3, 3, '2025-11-19', 'Present'),

-- Sarah Brown (student_id: 4) attendance
(4, 1, '2025-11-20', 'Present'),
(4, 4, '2025-11-20', 'Present'),

-- David Johnson (student_id: 5) attendance
(5, 5, '2025-11-20', 'Present'),
(5, 5, '2025-11-19', 'Present'),
(5, 5, '2025-11-18', 'Absent');

-- Insert sample results with grades
INSERT INTO results (student_id, course_id, marks, grade) VALUES
-- Grades: A (90-100), B (80-89), C (70-79), D (60-69), F (0-59)
(1, 1, 85, 'B'),  -- John Doe - Data Structures
(1, 4, 92, 'A'),  -- John Doe - OOP
(2, 2, 78, 'C'),  -- Jane Smith - Digital Electronics
(3, 3, 88, 'B'),  -- Mike Wilson - Thermodynamics
(4, 1, 95, 'A'),  -- Sarah Brown - Data Structures
(4, 4, 82, 'B'),  -- Sarah Brown - OOP
(5, 5, 76, 'C');  -- David Johnson - Structural Engineering

-- Display inserted data for verification
SELECT 'STUDENTS' as 'TABLE';
SELECT * FROM students;

SELECT 'COURSES' as 'TABLE';
SELECT * FROM courses;

SELECT 'ATTENDANCE' as 'TABLE';
SELECT a.*, 
       CONCAT(s.first_name, ' ', s.last_name) as student_name,
       c.course_name
FROM attendance a
JOIN students s ON a.student_id = s.student_id
JOIN courses c ON a.course_id = c.course_id
ORDER BY a.date DESC, a.student_id;

SELECT 'RESULTS' as 'TABLE';
SELECT r.*, 
       CONCAT(s.first_name, ' ', s.last_name) as student_name,
       c.course_name
FROM results r
JOIN students s ON r.student_id = s.student_id
JOIN courses c ON r.course_id = c.course_id
ORDER BY r.marks DESC;
