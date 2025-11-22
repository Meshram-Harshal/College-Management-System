// Results Management JavaScript
// Handles all results-related functionality

class ResultsManager {
    constructor() {
        this.results = [];
        this.filteredResults = [];
        this.students = [];
        this.courses = [];
        this.currentResult = null;
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadInitialData();
        this.setupSearch();
    }

    setupEventListeners() {
        // Form submission
        const resultForm = document.getElementById('resultForm');
        if (resultForm) {
            resultForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // Form toggle
        CommonEvents.setupFormToggle('toggleForm', 'resultFormCard');

        // Refresh button
        CommonEvents.setupRefreshButton('refreshList', () => this.loadResults());

        // Marks input for real-time grade calculation
        const marksInput = document.getElementById('marks');
        if (marksInput) {
            marksInput.addEventListener('input', (e) => this.updateGradeDisplay(e.target.value));
        }

        // Filters and stats selectors
        this.setupFilters();
        this.setupStatsSelectors();

        // Modal events
        this.setupReportModal();
    }

    setupFilters() {
        const filters = ['studentFilter', 'courseFilter', 'gradeFilter', 'performanceFilter'];
        SearchManager.setupFilters(filters, () => this.applyFilters());
    }

    setupStatsSelectors() {
        const statsStudentSelect = document.getElementById('statsStudentSelect');
        const statsCourseSelect = document.getElementById('statsCourseSelect');

        if (statsStudentSelect) {
            statsStudentSelect.addEventListener('change', (e) => {
                if (e.target.value) {
                    this.loadStudentSpecificStats(e.target.value);
                } else {
                    this.loadOverallStats();
                }
            });
        }

        if (statsCourseSelect) {
            statsCourseSelect.addEventListener('change', (e) => {
                if (e.target.value) {
                    this.loadCourseSpecificStats(e.target.value);
                } else {
                    this.loadOverallStats();
                }
            });
        }
    }

    setupSearch() {
        SearchManager.setupSearch('searchInput', (searchTerm) => {
            this.applyFilters(searchTerm);
        });
    }

    setupReportModal() {
        // Report modal close handlers
        const closeModalBtn = document.getElementById('closeReportModal');
        const closeReportModalBtn = document.getElementById('closeReportModalBtn');
        const printReportBtn = document.getElementById('printReport');

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                ModalManager.hide('reportModal');
                this.currentResult = null;
            });
        }

        if (closeReportModalBtn) {
            closeReportModalBtn.addEventListener('click', () => {
                ModalManager.hide('reportModal');
                this.currentResult = null;
            });
        }

        if (printReportBtn) {
            printReportBtn.addEventListener('click', () => this.printReport());
        }
    }

    async loadInitialData() {
        try {
            // Load students and courses for dropdowns
            const [studentsResponse, coursesResponse] = await Promise.all([
                API.students.getAll(),
                API.courses.getAll()
            ]);

            this.students = studentsResponse.data || [];
            this.courses = coursesResponse.data || [];

            this.populateDropdowns();
            await this.loadResults();
            await this.loadTopPerformers();

        } catch (error) {
            console.error('Error loading initial data:', error);
            MessageSystem.error('Failed to load initial data. Please refresh the page.');
        }
    }

    populateDropdowns() {
        // Populate student dropdowns
        const studentSelect = document.getElementById('studentSelect');
        const studentFilter = document.getElementById('studentFilter');
        const statsStudentSelect = document.getElementById('statsStudentSelect');

        [studentSelect, studentFilter, statsStudentSelect].forEach(select => {
            if (select) {
                const isFilter = select.id.includes('Filter') || select.id.includes('Stats');
                select.innerHTML = isFilter ? 
                    `<option value="">${select.id.includes('Stats') ? 'Overall Statistics' : 'All Students'}</option>` :
                    '<option value="">Select Student</option>';
                
                this.students.forEach(student => {
                    const option = document.createElement('option');
                    option.value = student.student_id;
                    option.textContent = isFilter ? 
                        student.full_name : 
                        `${student.full_name} (${student.department})`;
                    select.appendChild(option);
                });
            }
        });

        // Populate course dropdowns
        const courseSelect = document.getElementById('courseSelect');
        const courseFilter = document.getElementById('courseFilter');
        const statsCourseSelect = document.getElementById('statsCourseSelect');

        [courseSelect, courseFilter, statsCourseSelect].forEach(select => {
            if (select) {
                const isFilter = select.id.includes('Filter') || select.id.includes('Stats');
                select.innerHTML = isFilter ? 
                    '<option value="">All Courses</option>' :
                    '<option value="">Select Course</option>';
                
                this.courses.forEach(course => {
                    const option = document.createElement('option');
                    option.value = course.course_id;
                    option.textContent = isFilter ? 
                        course.course_name : 
                        `${course.course_name} (${course.department})`;
                    select.appendChild(option);
                });
            }
        });
    }

    async loadResults() {
        try {
            LoadingManager.show('resultsTable');

            const response = await API.results.getAll({ limit: 500 });
            this.results = response.data || [];
            this.filteredResults = [...this.results];

            this.renderResultsTable();
            this.loadOverallStats();

        } catch (error) {
            console.error('Error loading results:', error);
            MessageSystem.error('Failed to load results.');
            
            document.getElementById('resultsTable').innerHTML = 
                '<div class="error-message">Failed to load results</div>';
        }
    }

    renderResultsTable() {
        const container = document.getElementById('resultsTable');
        
        const columns = [
            { 
                key: 'student_name', 
                title: 'Student',
                render: (result) => `
                    <div>
                        <strong>${Utils.escapeHtml(result.student_name)}</strong>
                        <br>
                        <small class="text-muted">${Utils.escapeHtml(result.student_department)}</small>
                    </div>
                `
            },
            { 
                key: 'course_name', 
                title: 'Course',
                render: (result) => `
                    <div>
                        <strong>${Utils.escapeHtml(result.course_name)}</strong>
                        <br>
                        <small class="text-muted">${result.credits} credits</small>
                    </div>
                `
            },
            { 
                key: 'marks', 
                title: 'Marks',
                render: (result) => `
                    <div class="marks-display">
                        <span class="marks-value">${result.marks}</span>
                        <small class="marks-total">/100</small>
                    </div>
                `
            },
            { 
                key: 'grade', 
                title: 'Grade',
                render: (result) => `
                    <span class="grade-badge ${Utils.getGradeClass(result.grade)}">
                        ${result.grade}
                    </span>
                `
            },
            { 
                key: 'performance_level', 
                title: 'Performance',
                render: (result) => `
                    <span class="performance-badge ${result.pass_status.toLowerCase()}">
                        ${result.performance_level}
                    </span>
                `
            },
            { 
                key: 'created_at', 
                title: 'Added On',
                render: (result) => Utils.formatDate(result.created_at)
            },
            {
                key: 'actions',
                title: 'Actions',
                render: (result) => `
                    <div class="actions">
                        <button class="btn btn-sm btn-info" onclick="resultsManager.viewStudentReport(${result.student_id})" title="View Report">
                            📊 Report
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="resultsManager.deleteResult(${result.result_id})" title="Delete Result">
                            🗑️ Delete
                        </button>
                    </div>
                `
            }
        ];

        const table = TableBuilder.create(columns, this.filteredResults, {
            noDataText: 'No results found. Add some student results to get started.'
        });

        container.innerHTML = '';
        container.appendChild(table);
    }

    loadOverallStats() {
        if (this.results.length === 0) {
            this.clearStats();
            return;
        }

        // Calculate overall statistics
        const totalResults = this.results.length;
        const totalMarks = this.results.reduce((sum, result) => sum + result.marks, 0);
        const averageMarks = Math.round((totalMarks / totalResults) * 100) / 100;
        const passCount = this.results.filter(result => result.marks >= 60).length;
        const failCount = totalResults - passCount;

        // Update overview stats
        document.getElementById('totalResults').textContent = totalResults.toString();
        document.getElementById('averageMarks').textContent = averageMarks.toString();
        document.getElementById('passCount').textContent = passCount.toString();
        document.getElementById('failCount').textContent = failCount.toString();

        // Update grade distribution
        this.updateGradeDistribution();

        // Hide specific stats
        document.getElementById('specificStats').style.display = 'none';
    }

    async loadStudentSpecificStats(studentId) {
        try {
            LoadingManager.show('specificStats');
            document.getElementById('specificStats').style.display = 'block';

            const response = await API.results.getByStudent(studentId);
            const student = this.students.find(s => s.student_id == studentId);

            this.renderStudentSpecificStats(response, student);

        } catch (error) {
            console.error('Error loading student stats:', error);
            MessageSystem.error('Failed to load student statistics');
            document.getElementById('specificStats').style.display = 'none';
        }
    }

    async loadCourseSpecificStats(courseId) {
        try {
            LoadingManager.show('specificStats');
            document.getElementById('specificStats').style.display = 'block';

            const response = await API.results.getByCourse(courseId);
            const course = this.courses.find(c => c.course_id == courseId);

            this.renderCourseSpecificStats(response, course);

        } catch (error) {
            console.error('Error loading course stats:', error);
            MessageSystem.error('Failed to load course statistics');
            document.getElementById('specificStats').style.display = 'none';
        }
    }

    renderStudentSpecificStats(response, student) {
        const container = document.getElementById('specificStatsContent');
        
        if (!response.data || response.data.length === 0) {
            container.innerHTML = '<div class="no-data">No results found for this student</div>';
            return;
        }

        const stats = response.statistics;
        
        const statsHtml = `
            <div class="specific-stats-header">
                <h4>${Utils.escapeHtml(student.full_name)} - Academic Report</h4>
                <span class="student-dept">${Utils.escapeHtml(student.department)}</span>
            </div>
            
            <div class="student-summary">
                <div class="summary-item">
                    <span class="summary-value">${stats.total_courses}</span>
                    <span class="summary-label">Courses</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${stats.average_marks}</span>
                    <span class="summary-label">Average</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${stats.highest_marks}</span>
                    <span class="summary-label">Highest</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${stats.gpa}</span>
                    <span class="summary-label">GPA</span>
                </div>
            </div>
            
            <div class="course-results-list">
                <h5>Course-wise Results</h5>
                ${response.data.map(result => `
                    <div class="course-result-item">
                        <div class="course-result-header">
                            <strong>${Utils.escapeHtml(result.course_name)}</strong>
                            <span class="grade-badge ${Utils.getGradeClass(result.grade)}">${result.grade}</span>
                        </div>
                        <div class="course-result-details">
                            <span class="marks">${result.marks}/100</span>
                            <span class="performance ${result.pass_status.toLowerCase()}">${result.performance_level}</span>
                            <span class="credits">${result.credits} credits</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        container.innerHTML = statsHtml;
    }

    renderCourseSpecificStats(response, course) {
        const container = document.getElementById('specificStatsContent');
        
        if (!response.data || response.data.length === 0) {
            container.innerHTML = '<div class="no-data">No results found for this course</div>';
            return;
        }

        const stats = response.statistics;
        
        const statsHtml = `
            <div class="specific-stats-header">
                <h4>${Utils.escapeHtml(course.course_name)} - Course Report</h4>
                <span class="course-dept">${Utils.escapeHtml(course.department)}</span>
            </div>
            
            <div class="course-summary">
                <div class="summary-item">
                    <span class="summary-value">${stats.total_students}</span>
                    <span class="summary-label">Students</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${stats.average_marks}</span>
                    <span class="summary-label">Average</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${stats.pass_percentage}%</span>
                    <span class="summary-label">Pass Rate</span>
                </div>
                <div class="summary-item">
                    <span class="summary-value">${stats.highest_marks}</span>
                    <span class="summary-label">Highest</span>
                </div>
            </div>
            
            <div class="student-results-list">
                <h5>Student Results</h5>
                ${response.data.map(result => `
                    <div class="student-result-item">
                        <div class="student-result-header">
                            <strong>${Utils.escapeHtml(result.student_name)}</strong>
                            <span class="grade-badge ${Utils.getGradeClass(result.grade)}">${result.grade}</span>
                        </div>
                        <div class="student-result-details">
                            <span class="marks">${result.marks}/100</span>
                            <span class="performance ${result.pass_status.toLowerCase()}">${result.performance_level}</span>
                            <span class="department">${Utils.escapeHtml(result.student_department)}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        container.innerHTML = statsHtml;
    }

    updateGradeDistribution() {
        if (this.results.length === 0) {
            ['A', 'B', 'C', 'D', 'F'].forEach(grade => {
                document.getElementById(`grade${grade}`).style.width = '0%';
                document.getElementById(`grade${grade}Count`).textContent = '0';
            });
            return;
        }

        // Count grades
        const gradeCounts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
        this.results.forEach(result => {
            gradeCounts[result.grade]++;
        });

        const total = this.results.length;

        // Update grade bars and counts
        Object.entries(gradeCounts).forEach(([grade, count]) => {
            const percentage = (count / total) * 100;
            document.getElementById(`grade${grade}`).style.width = `${percentage}%`;
            document.getElementById(`grade${grade}Count`).textContent = count.toString();
        });
    }

    clearStats() {
        document.getElementById('totalResults').textContent = '0';
        document.getElementById('averageMarks').textContent = '0';
        document.getElementById('passCount').textContent = '0';
        document.getElementById('failCount').textContent = '0';
        
        ['A', 'B', 'C', 'D', 'F'].forEach(grade => {
            document.getElementById(`grade${grade}`).style.width = '0%';
            document.getElementById(`grade${grade}Count`).textContent = '0';
        });
    }

    updateGradeDisplay(marks) {
        const gradeDisplay = document.getElementById('gradeDisplay');
        if (!gradeDisplay) return;

        const gradeLetter = gradeDisplay.querySelector('.grade-letter');
        const gradeDescription = gradeDisplay.querySelector('.grade-description');

        if (marks === '' || isNaN(marks)) {
            gradeLetter.textContent = '-';
            gradeLetter.className = 'grade-letter';
            gradeDescription.textContent = 'Enter marks to see grade';
            return;
        }

        const marksNum = parseInt(marks);
        const grade = Utils.calculateGrade(marksNum);
        const gradeClass = Utils.getGradeClass(grade);

        gradeLetter.textContent = grade;
        gradeLetter.className = `grade-letter ${gradeClass}`;

        // Grade descriptions
        const descriptions = {
            'A': 'Excellent (90-100)',
            'B': 'Very Good (80-89)',
            'C': 'Good (70-79)',
            'D': 'Satisfactory (60-69)',
            'F': 'Needs Improvement (0-59)'
        };

        gradeDescription.textContent = descriptions[grade];
        gradeDescription.className = `grade-description ${marksNum >= 60 ? 'pass' : 'fail'}`;
    }

    applyFilters(searchTerm = '') {
        const studentFilter = document.getElementById('studentFilter').value;
        const courseFilter = document.getElementById('courseFilter').value;
        const gradeFilter = document.getElementById('gradeFilter').value;
        const performanceFilter = document.getElementById('performanceFilter').value;
        const searchInput = document.getElementById('searchInput');
        const currentSearchTerm = searchTerm || (searchInput ? searchInput.value : '');

        this.filteredResults = this.results.filter(result => {
            // Student filter
            if (studentFilter && result.student_id.toString() !== studentFilter) {
                return false;
            }

            // Course filter
            if (courseFilter && result.course_id.toString() !== courseFilter) {
                return false;
            }

            // Grade filter
            if (gradeFilter && result.grade !== gradeFilter) {
                return false;
            }

            // Performance filter
            if (performanceFilter) {
                if (performanceFilter === 'pass' && result.marks < 60) return false;
                if (performanceFilter === 'fail' && result.marks >= 60) return false;
            }

            // Search filter
            if (currentSearchTerm) {
                const searchLower = currentSearchTerm.toLowerCase();
                return (
                    result.student_name.toLowerCase().includes(searchLower) ||
                    result.course_name.toLowerCase().includes(searchLower) ||
                    result.student_department.toLowerCase().includes(searchLower) ||
                    result.course_department.toLowerCase().includes(searchLower) ||
                    result.grade.toLowerCase().includes(searchLower)
                );
            }

            return true;
        });

        this.renderResultsTable();
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        // Clear previous errors
        FormValidator.clearFieldErrors(form);

        // Validate form
        const errors = this.validateResultForm(data);
        if (Object.keys(errors).length > 0) {
            Object.entries(errors).forEach(([field, message]) => {
                FormValidator.showFieldError(field, message);
            });
            MessageSystem.error('Please fix the errors below');
            return;
        }

        try {
            LoadingManager.showButton('submitBtn');

            const response = await API.results.create(data);

            if (response.success) {
                MessageSystem.success(`Result ${response.action} successfully!`);
                form.reset();
                this.updateGradeDisplay(''); // Reset grade display
                await this.loadResults();
                await this.loadTopPerformers();
            } else {
                throw new Error(response.message || 'Failed to add result');
            }

        } catch (error) {
            console.error('Error adding result:', error);
            MessageSystem.error('Failed to add result: ' + error.message);
        } finally {
            LoadingManager.hideButton('submitBtn');
        }
    }

    validateResultForm(data) {
        const errors = {};

        // Student validation
        if (!data.student_id) {
            errors.studentSelect = 'Please select a student';
        }

        // Course validation
        if (!data.course_id) {
            errors.courseSelect = 'Please select a course';
        }

        // Marks validation
        const marksError = FormValidator.validateNumber(data.marks, 'Marks', 0, 100);
        if (marksError) {
            errors.marks = marksError;
        }

        return errors;
    }

    async loadTopPerformers() {
        try {
            LoadingManager.show('topPerformers');

            // Get top performers from current results
            const topResults = [...this.results]
                .sort((a, b) => b.marks - a.marks)
                .slice(0, 6);

            this.renderTopPerformers(topResults);

        } catch (error) {
            console.error('Error loading top performers:', error);
            document.getElementById('topPerformers').innerHTML = 
                '<div class="error-message">Failed to load top performers</div>';
        }
    }

    renderTopPerformers(topResults) {
        const container = document.getElementById('topPerformers');
        
        if (topResults.length === 0) {
            container.innerHTML = '<div class="no-data">No results available</div>';
            return;
        }

        const performersHtml = topResults.map((result, index) => `
            <div class="performer-card">
                <div class="performer-rank">${index + 1}</div>
                <div class="performer-name">${Utils.escapeHtml(result.student_name)}</div>
                <div class="performer-details">
                    ${Utils.escapeHtml(result.course_name)}<br>
                    <small>${Utils.escapeHtml(result.student_department)}</small>
                </div>
                <div class="performer-grade">
                    <span class="grade-badge ${Utils.getGradeClass(result.grade)}">${result.grade}</span>
                    <span class="marks-display">${result.marks}/100</span>
                </div>
            </div>
        `).join('');

        container.innerHTML = performersHtml;
    }

    async viewStudentReport(studentId) {
        try {
            const student = this.students.find(s => s.student_id == studentId);
            if (!student) return;

            LoadingManager.show('reportContent');
            ModalManager.show('reportModal');

            const response = await API.results.getByStudent(studentId);
            
            this.renderStudentReport(response, student);

        } catch (error) {
            console.error('Error loading student report:', error);
            MessageSystem.error('Failed to load student report');
            ModalManager.hide('reportModal');
        }
    }

    renderStudentReport(response, student) {
        const container = document.getElementById('reportContent');
        
        if (!response.data || response.data.length === 0) {
            container.innerHTML = '<div class="no-data">No results found for this student</div>';
            return;
        }

        const stats = response.statistics;
        
        const reportHtml = `
            <div class="report-card">
                <div class="report-header">
                    <h2>Student Report Card</h2>
                    <div class="student-info">
                        <h3>${Utils.escapeHtml(student.full_name)}</h3>
                        <p>Student ID: ${student.student_id} | Department: ${Utils.escapeHtml(student.department)}</p>
                        <p>Email: ${Utils.escapeHtml(student.email)} | Admission Year: ${student.admission_year}</p>
                    </div>
                </div>
                
                <div class="report-summary">
                    <div class="summary-stats">
                        <div class="summary-stat">
                            <span class="stat-value">${stats.total_courses}</span>
                            <span class="stat-label">Total Courses</span>
                        </div>
                        <div class="summary-stat">
                            <span class="stat-value">${stats.average_marks}</span>
                            <span class="stat-label">Average Marks</span>
                        </div>
                        <div class="summary-stat">
                            <span class="stat-value">${stats.gpa}</span>
                            <span class="stat-label">GPA (4.0)</span>
                        </div>
                        <div class="summary-stat">
                            <span class="stat-value">${stats.total_credits}</span>
                            <span class="stat-label">Total Credits</span>
                        </div>
                    </div>
                </div>
                
                <div class="report-results">
                    <h4>Course Results</h4>
                    <table class="report-table">
                        <thead>
                            <tr>
                                <th>Course</th>
                                <th>Department</th>
                                <th>Credits</th>
                                <th>Marks</th>
                                <th>Grade</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${response.data.map(result => `
                                <tr>
                                    <td>${Utils.escapeHtml(result.course_name)}</td>
                                    <td>${Utils.escapeHtml(result.department)}</td>
                                    <td>${result.credits}</td>
                                    <td>${result.marks}/100</td>
                                    <td><span class="grade-badge ${Utils.getGradeClass(result.grade)}">${result.grade}</span></td>
                                    <td><span class="status-badge ${result.pass_status.toLowerCase()}">${result.pass_status}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                
                <div class="report-footer">
                    <p>Report generated on: ${new Date().toLocaleDateString()}</p>
                    <p>Overall Performance: ${stats.average_marks >= 90 ? 'Excellent' : stats.average_marks >= 80 ? 'Very Good' : stats.average_marks >= 70 ? 'Good' : stats.average_marks >= 60 ? 'Satisfactory' : 'Needs Improvement'}</p>
                </div>
            </div>
        `;

        container.innerHTML = reportHtml;
    }

    printReport() {
        const reportContent = document.getElementById('reportContent').innerHTML;
        const printWindow = window.open('', '_blank');
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Student Report Card</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 20px; }
                    .report-card { max-width: 800px; margin: 0 auto; }
                    .report-header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
                    .student-info h3 { margin: 10px 0; }
                    .summary-stats { display: flex; justify-content: space-around; margin: 20px 0; }
                    .summary-stat { text-align: center; }
                    .stat-value { font-size: 24px; font-weight: bold; display: block; }
                    .report-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                    .report-table th, .report-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                    .report-table th { background-color: #f5f5f5; }
                    .grade-badge { padding: 4px 8px; border-radius: 4px; color: white; font-weight: bold; }
                    .grade-a { background-color: #10b981; }
                    .grade-b { background-color: #3b82f6; }
                    .grade-c { background-color: #f59e0b; }
                    .grade-d { background-color: #ef4444; }
                    .grade-f { background-color: #991b1b; }
                    .status-badge.pass { color: green; font-weight: bold; }
                    .status-badge.fail { color: red; font-weight: bold; }
                    .report-footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; }
                </style>
            </head>
            <body>
                ${reportContent}
            </body>
            </html>
        `);
        
        printWindow.document.close();
        printWindow.print();
    }

    async deleteResult(resultId) {
        const result = this.results.find(r => r.result_id === resultId);
        if (!result) return;

        const confirmDelete = confirm(`Are you sure you want to delete this result?\n\nStudent: ${result.student_name}\nCourse: ${result.course_name}\nMarks: ${result.marks}\nGrade: ${result.grade}`);
        
        if (!confirmDelete) return;

        try {
            const response = await API.results.delete(resultId);

            if (response.success) {
                MessageSystem.success('Result deleted successfully!');
                await this.loadResults();
                await this.loadTopPerformers();
            } else {
                throw new Error(response.message || 'Failed to delete result');
            }

        } catch (error) {
            console.error('Error deleting result:', error);
            MessageSystem.error('Failed to delete result: ' + error.message);
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on results page
    if (document.getElementById('resultForm') || document.getElementById('resultsTable')) {
        window.resultsManager = new ResultsManager();
    }
});

// Add specific CSS for results
const resultsStyle = document.createElement('style');
resultsStyle.textContent = `
    .marks-display {
        text-align: center;
    }
    
    .marks-value {
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--primary-color);
    }
    
    .marks-total {
        color: var(--gray-500);
        font-size: 0.875rem;
    }
    
    .performance-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 500;
    }
    
    .performance-badge.pass {
        background-color: rgba(16, 185, 129, 0.1);
        color: var(--success-color);
    }
    
    .performance-badge.fail {
        background-color: rgba(239, 68, 68, 0.1);
        color: var(--danger-color);
    }
    
    .grade-description.pass {
        color: var(--success-color);
    }
    
    .grade-description.fail {
        color: var(--danger-color);
    }
    
    .specific-stats-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid var(--gray-200);
    }
    
    .specific-stats-header h4 {
        margin: 0;
        color: var(--gray-900);
    }
    
    .student-dept, .course-dept {
        background-color: var(--primary-color);
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
    }
    
    .student-summary, .course-summary {
        display: flex;
        justify-content: space-around;
        margin: 1.5rem 0;
        background-color: var(--gray-50);
        padding: 1rem;
        border-radius: var(--border-radius);
    }
    
    .summary-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
    }
    
    .summary-value {
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--primary-color);
    }
    
    .summary-label {
        font-size: 0.75rem;
        color: var(--gray-600);
        margin-top: 0.25rem;
    }
    
    .course-results-list, .student-results-list {
        margin-top: 1.5rem;
    }
    
    .course-result-item, .student-result-item {
        background: white;
        border: 1px solid var(--gray-200);
        border-radius: var(--border-radius);
        padding: 1rem;
        margin-bottom: 0.5rem;
    }
    
    .course-result-header, .student-result-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.5rem;
    }
    
    .course-result-details, .student-result-details {
        display: flex;
        gap: 1rem;
        font-size: 0.875rem;
        color: var(--gray-600);
    }
    
    .marks {
        font-weight: 500;
        color: var(--gray-900);
    }
    
    .performance.pass {
        color: var(--success-color);
    }
    
    .performance.fail {
        color: var(--danger-color);
    }
    
    .report-card {
        max-width: 800px;
        margin: 0 auto;
    }
    
    .report-header {
        text-align: center;
        margin-bottom: 2rem;
        padding-bottom: 1rem;
        border-bottom: 2px solid var(--gray-300);
    }
    
    .report-header h2 {
        color: var(--primary-color);
        margin-bottom: 1rem;
    }
    
    .student-info h3 {
        margin: 0.5rem 0;
        color: var(--gray-900);
    }
    
    .student-info p {
        margin: 0.25rem 0;
        color: var(--gray-600);
    }
    
    .report-summary {
        margin: 2rem 0;
        background-color: var(--gray-50);
        padding: 1.5rem;
        border-radius: var(--border-radius-lg);
    }
    
    .summary-stats {
        display: flex;
        justify-content: space-around;
        gap: 1rem;
    }
    
    .summary-stat {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
    }
    
    .summary-stat .stat-value {
        font-size: 2rem;
        font-weight: bold;
        color: var(--primary-color);
        margin-bottom: 0.25rem;
    }
    
    .summary-stat .stat-label {
        font-size: 0.875rem;
        color: var(--gray-600);
    }
    
    .report-results {
        margin: 2rem 0;
    }
    
    .report-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 1rem;
    }
    
    .report-table th,
    .report-table td {
        border: 1px solid var(--gray-300);
        padding: 0.75rem;
        text-align: left;
    }
    
    .report-table th {
        background-color: var(--gray-100);
        font-weight: 600;
        color: var(--gray-700);
    }
    
    .report-footer {
        margin-top: 2rem;
        padding-top: 1rem;
        border-top: 1px solid var(--gray-300);
        text-align: center;
        color: var(--gray-600);
        font-size: 0.875rem;
    }
    
    @media (max-width: 768px) {
        .student-summary, .course-summary {
            flex-direction: column;
            gap: 1rem;
        }
        
        .summary-stats {
            flex-direction: column;
            gap: 1rem;
        }
        
        .course-result-details, .student-result-details {
            flex-direction: column;
            gap: 0.25rem;
        }
        
        .report-table {
            font-size: 0.875rem;
        }
        
        .report-table th,
        .report-table td {
            padding: 0.5rem;
        }
    }
`;
document.head.appendChild(resultsStyle);
