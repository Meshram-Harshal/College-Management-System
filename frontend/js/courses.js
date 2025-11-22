// Course Management JavaScript
// Handles all course-related functionality

class CoursesManager {
    constructor() {
        this.courses = [];
        this.filteredCourses = [];
        this.currentCourse = null;
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadCourses();
        this.setupSearch();
    }

    setupEventListeners() {
        // Form submission
        const courseForm = document.getElementById('courseForm');
        if (courseForm) {
            courseForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // Form toggle
        CommonEvents.setupFormToggle('toggleForm', 'courseFormCard');

        // Refresh button
        CommonEvents.setupRefreshButton('refreshList', () => this.loadCourses());

        // Filters
        const departmentFilter = document.getElementById('departmentFilter');
        const creditsFilter = document.getElementById('creditsFilter');
        
        if (departmentFilter) {
            departmentFilter.addEventListener('change', () => this.applyFilters());
        }
        
        if (creditsFilter) {
            creditsFilter.addEventListener('change', () => this.applyFilters());
        }

        // Modal events
        this.setupCourseModal();
    }

    setupSearch() {
        SearchManager.setupSearch('searchInput', (searchTerm) => {
            this.applyFilters(searchTerm);
        });
    }

    setupCourseModal() {
        // Course modal close handlers
        const closeModalBtn = document.getElementById('closeCourseModal');
        const closeCourseModalBtn = document.getElementById('closeCourseModalBtn');

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                ModalManager.hide('courseModal');
                this.currentCourse = null;
            });
        }

        if (closeCourseModalBtn) {
            closeCourseModalBtn.addEventListener('click', () => {
                ModalManager.hide('courseModal');
                this.currentCourse = null;
            });
        }
    }

    async loadCourses() {
        try {
            LoadingManager.show('coursesTable');
            LoadingManager.show('courseStats');
            LoadingManager.show('departmentDistribution');

            const response = await API.courses.getAll();
            this.courses = response.data || [];
            this.filteredCourses = [...this.courses];

            this.renderCoursesTable();
            this.renderStatistics();
            this.renderDepartmentDistribution();

        } catch (error) {
            console.error('Error loading courses:', error);
            MessageSystem.error('Failed to load courses. Please try again.');
            
            document.getElementById('coursesTable').innerHTML = 
                '<div class="error-message">Failed to load courses</div>';
        }
    }

    renderCoursesTable() {
        const container = document.getElementById('coursesTable');
        
        const columns = [
            { key: 'course_id', title: 'ID', width: '60px' },
            { 
                key: 'course_name', 
                title: 'Course Name',
                render: (course) => `
                    <div>
                        <strong>${Utils.escapeHtml(course.course_name)}</strong>
                        <br>
                        <small class="text-muted">${Utils.escapeHtml(course.department)}</small>
                    </div>
                `
            },
            { 
                key: 'department', 
                title: 'Department',
                render: (course) => `
                    <span class="badge department-badge">${Utils.escapeHtml(course.department)}</span>
                `
            },
            { 
                key: 'credits', 
                title: 'Credits',
                render: (course) => `
                    <div class="credits-display">
                        <span class="credits-number">${course.credits}</span>
                        <small class="credits-type">${course.credit_type || this.getCreditType(course.credits)}</small>
                    </div>
                `
            },
            { 
                key: 'enrolled_students', 
                title: 'Enrolled',
                render: (course) => `
                    <div class="enrollment-display">
                        <span class="enrollment-count">${course.enrolled_students || 0}</span>
                        <small>students</small>
                    </div>
                `
            },
            { 
                key: 'created_at', 
                title: 'Added On',
                render: (course) => Utils.formatDate(course.created_at)
            },
            {
                key: 'actions',
                title: 'Actions',
                render: (course) => `
                    <div class="actions">
                        <button class="btn btn-sm btn-info" onclick="coursesManager.viewCourse(${course.course_id})" title="View Details">
                            👁️ View
                        </button>
                        <button class="btn btn-sm btn-success" onclick="coursesManager.viewEnrollment(${course.course_id})" title="View Enrollment">
                            👥 Students
                        </button>
                    </div>
                `
            }
        ];

        const table = TableBuilder.create(columns, this.filteredCourses, {
            noDataText: 'No courses found. Add some courses to get started.'
        });

        container.innerHTML = '';
        container.appendChild(table);
    }

    renderStatistics() {
        const container = document.getElementById('courseStats');
        
        if (this.courses.length === 0) {
            container.innerHTML = '<div class="no-data">No course data available</div>';
            return;
        }

        // Calculate statistics
        const totalCourses = this.courses.length;
        const totalCredits = this.courses.reduce((sum, course) => sum + course.credits, 0);
        const avgCredits = (totalCredits / totalCourses).toFixed(1);
        const totalEnrolled = this.courses.reduce((sum, course) => sum + (course.enrolled_students || 0), 0);

        // Credit type distribution
        const creditTypes = {
            'Minor': this.courses.filter(c => c.credits <= 2).length,
            'Major': this.courses.filter(c => c.credits >= 3 && c.credits <= 4).length,
            'Advanced': this.courses.filter(c => c.credits >= 5).length
        };

        const statsHtml = `
            <div class="stats-overview">
                <div class="stat-card">
                    <div class="stat-icon">📚</div>
                    <div class="stat-content">
                        <h3>${totalCourses}</h3>
                        <p>Total Courses</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">🎯</div>
                    <div class="stat-content">
                        <h3>${avgCredits}</h3>
                        <p>Avg Credits</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">👥</div>
                    <div class="stat-content">
                        <h3>${totalEnrolled}</h3>
                        <p>Total Enrolled</p>
                    </div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">🏆</div>
                    <div class="stat-content">
                        <h3>${totalCredits}</h3>
                        <p>Total Credits</p>
                    </div>
                </div>
            </div>
            
            <div class="credit-types-section">
                <h3>Course Types Distribution</h3>
                <div class="credit-types-grid">
                    <div class="credit-type-card minor">
                        <div class="credit-type-icon">📝</div>
                        <div class="credit-type-content">
                            <h4>${creditTypes.Minor}</h4>
                            <p>Minor Courses (1-2 Credits)</p>
                        </div>
                    </div>
                    <div class="credit-type-card major">
                        <div class="credit-type-icon">📖</div>
                        <div class="credit-type-content">
                            <h4>${creditTypes.Major}</h4>
                            <p>Major Courses (3-4 Credits)</p>
                        </div>
                    </div>
                    <div class="credit-type-card advanced">
                        <div class="credit-type-icon">🎓</div>
                        <div class="credit-type-content">
                            <h4>${creditTypes.Advanced}</h4>
                            <p>Advanced Courses (5-6 Credits)</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        container.innerHTML = statsHtml;
    }

    renderDepartmentDistribution() {
        const container = document.getElementById('departmentDistribution');
        
        if (this.courses.length === 0) {
            container.innerHTML = '<div class="no-data">No course data available</div>';
            return;
        }

        // Calculate department statistics
        const departmentStats = {};
        this.courses.forEach(course => {
            if (!departmentStats[course.department]) {
                departmentStats[course.department] = {
                    count: 0,
                    credits: 0,
                    enrolled: 0
                };
            }
            departmentStats[course.department].count++;
            departmentStats[course.department].credits += course.credits;
            departmentStats[course.department].enrolled += (course.enrolled_students || 0);
        });

        const departmentHtml = Object.entries(departmentStats)
            .sort((a, b) => b[1].count - a[1].count)
            .map(([dept, stats]) => `
                <div class="department-card">
                    <div class="department-header">
                        <h4>${Utils.escapeHtml(dept)}</h4>
                        <span class="department-count">${stats.count} courses</span>
                    </div>
                    <div class="department-stats">
                        <div class="dept-stat">
                            <span class="dept-stat-value">${stats.credits}</span>
                            <span class="dept-stat-label">Total Credits</span>
                        </div>
                        <div class="dept-stat">
                            <span class="dept-stat-value">${stats.enrolled}</span>
                            <span class="dept-stat-label">Enrolled Students</span>
                        </div>
                    </div>
                </div>
            `).join('');

        container.innerHTML = departmentHtml;
    }

    applyFilters(searchTerm = '') {
        const departmentFilter = document.getElementById('departmentFilter').value;
        const creditsFilter = document.getElementById('creditsFilter').value;
        const searchInput = document.getElementById('searchInput');
        const currentSearchTerm = searchTerm || (searchInput ? searchInput.value : '');

        this.filteredCourses = this.courses.filter(course => {
            // Department filter
            if (departmentFilter && course.department !== departmentFilter) {
                return false;
            }

            // Credits filter
            if (creditsFilter && course.credits.toString() !== creditsFilter) {
                return false;
            }

            // Search filter
            if (currentSearchTerm) {
                const searchLower = currentSearchTerm.toLowerCase();
                return (
                    course.course_name.toLowerCase().includes(searchLower) ||
                    course.department.toLowerCase().includes(searchLower) ||
                    course.course_id.toString().includes(searchLower)
                );
            }

            return true;
        });

        this.renderCoursesTable();
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        // Clear previous errors
        FormValidator.clearFieldErrors(form);

        // Validate form
        const errors = this.validateCourseForm(data);
        if (Object.keys(errors).length > 0) {
            Object.entries(errors).forEach(([field, message]) => {
                FormValidator.showFieldError(field, message);
            });
            MessageSystem.error('Please fix the errors below');
            return;
        }

        try {
            LoadingManager.showButton('submitBtn');

            const response = await API.courses.create(data);

            if (response.success) {
                MessageSystem.success('Course added successfully!');
                form.reset();
                await this.loadCourses();
            } else {
                throw new Error(response.message || 'Failed to add course');
            }

        } catch (error) {
            console.error('Error adding course:', error);
            
            if (error.message.includes('already exists') || error.message.includes('duplicate')) {
                FormValidator.showFieldError('courseName', 'This course already exists in the department');
                MessageSystem.error('A course with this name already exists in the same department');
            } else {
                MessageSystem.error('Failed to add course: ' + error.message);
            }
        } finally {
            LoadingManager.hideButton('submitBtn');
        }
    }

    validateCourseForm(data) {
        const errors = {};

        // Course name validation
        const courseNameError = FormValidator.validateRequired(data.course_name, 'Course name');
        if (courseNameError) {
            errors.courseName = courseNameError;
        } else if (data.course_name.trim().length < 3) {
            errors.courseName = 'Course name must be at least 3 characters long';
        }

        // Department validation
        const departmentError = FormValidator.validateRequired(data.department, 'Department');
        if (departmentError) errors.department = departmentError;

        // Credits validation
        const creditsError = FormValidator.validateNumber(data.credits, 'Credits', 1, 6);
        if (creditsError) errors.credits = creditsError;

        return errors;
    }

    getCreditType(credits) {
        if (credits <= 2) return 'Minor';
        if (credits <= 4) return 'Major';
        return 'Advanced';
    }

    async viewCourse(courseId) {
        try {
            const course = this.courses.find(c => c.course_id === courseId);
            if (!course) return;

            this.currentCourse = course;

            // Load detailed information
            LoadingManager.show('courseDetailsContent');
            ModalManager.show('courseModal');

            const response = await API.courses.getById(courseId);
            const courseDetails = response.data;

            this.renderCourseDetails(courseDetails);

        } catch (error) {
            console.error('Error loading course details:', error);
            MessageSystem.error('Failed to load course details');
            ModalManager.hide('courseModal');
        }
    }

    renderCourseDetails(course) {
        const container = document.getElementById('courseDetailsContent');
        
        const detailsHtml = `
            <div class="course-details">
                <div class="course-header">
                    <h3>${Utils.escapeHtml(course.course_name)}</h3>
                    <span class="badge department-badge">${Utils.escapeHtml(course.department)}</span>
                </div>
                
                <div class="course-info-grid">
                    <div class="info-item">
                        <label>Course ID:</label>
                        <span>${course.course_id}</span>
                    </div>
                    <div class="info-item">
                        <label>Credits:</label>
                        <span>${course.credits} (${this.getCreditType(course.credits)})</span>
                    </div>
                    <div class="info-item">
                        <label>Department:</label>
                        <span>${Utils.escapeHtml(course.department)}</span>
                    </div>
                    <div class="info-item">
                        <label>Enrolled Students:</label>
                        <span>${course.enrolled_students || 0}</span>
                    </div>
                    <div class="info-item">
                        <label>Created:</label>
                        <span>${Utils.formatDate(course.created_at)}</span>
                    </div>
                    <div class="info-item">
                        <label>Last Updated:</label>
                        <span>${Utils.formatDate(course.updated_at)}</span>
                    </div>
                </div>

                ${course.students && course.students.length > 0 ? `
                    <div class="enrolled-students">
                        <h4>Enrolled Students</h4>
                        <div class="students-list">
                            ${course.students.map(student => `
                                <div class="student-item">
                                    <span class="student-name">${Utils.escapeHtml(`${student.first_name} ${student.last_name}`)}</span>
                                    <span class="student-dept">${Utils.escapeHtml(student.student_department)}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : '<div class="no-students">No students enrolled yet</div>'}

                <div class="course-actions">
                    <a href="attendance.html?course_id=${course.course_id}" class="btn btn-primary">
                        View Attendance
                    </a>
                    <a href="results.html?course_id=${course.course_id}" class="btn btn-success">
                        View Results
                    </a>
                </div>
            </div>
        `;

        container.innerHTML = detailsHtml;
    }

    async viewEnrollment(courseId) {
        const course = this.courses.find(c => c.course_id === courseId);
        if (!course) return;

        try {
            const response = await API.courses.getById(courseId);
            const courseDetails = response.data;

            if (courseDetails.students && courseDetails.students.length > 0) {
                const studentsList = courseDetails.students
                    .map(student => `${student.first_name} ${student.last_name} (${student.student_department})`)
                    .join('\n');
                
                alert(`Enrolled Students in ${course.course_name}:\n\n${studentsList}\n\nTotal: ${courseDetails.students.length} students`);
            } else {
                alert(`No students are currently enrolled in ${course.course_name}`);
            }
        } catch (error) {
            console.error('Error loading enrollment:', error);
            MessageSystem.error('Failed to load enrollment information');
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on courses page
    if (document.getElementById('courseForm') || document.getElementById('coursesTable')) {
        window.coursesManager = new CoursesManager();
    }
});

// Add specific CSS for courses
const courseStyle = document.createElement('style');
courseStyle.textContent = `
    .credits-display {
        text-align: center;
    }
    
    .credits-number {
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--primary-color);
        display: block;
    }
    
    .credits-type {
        font-size: 0.75rem;
        color: var(--gray-500);
    }
    
    .enrollment-display {
        text-align: center;
    }
    
    .enrollment-count {
        font-size: 1.25rem;
        font-weight: bold;
        color: var(--success-color);
        display: block;
    }
    
    .credit-types-section {
        margin-top: 2rem;
    }
    
    .credit-types-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
        margin-top: 1rem;
    }
    
    .credit-type-card {
        background: white;
        padding: 1.5rem;
        border-radius: var(--border-radius-lg);
        box-shadow: var(--shadow);
        display: flex;
        align-items: center;
        gap: 1rem;
        border-left: 4px solid;
    }
    
    .credit-type-card.minor {
        border-left-color: var(--info-color);
    }
    
    .credit-type-card.major {
        border-left-color: var(--primary-color);
    }
    
    .credit-type-card.advanced {
        border-left-color: var(--warning-color);
    }
    
    .credit-type-icon {
        font-size: 2rem;
        width: 50px;
        height: 50px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: var(--gray-100);
        border-radius: var(--border-radius);
    }
    
    .credit-type-content h4 {
        font-size: 1.5rem;
        margin: 0;
        color: var(--gray-900);
    }
    
    .credit-type-content p {
        margin: 0;
        color: var(--gray-600);
        font-size: 0.875rem;
    }
    
    .department-card {
        background: white;
        padding: 1.5rem;
        border-radius: var(--border-radius-lg);
        box-shadow: var(--shadow);
        margin-bottom: 1rem;
    }
    
    .department-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
    }
    
    .department-header h4 {
        margin: 0;
        color: var(--gray-900);
    }
    
    .department-count {
        background-color: var(--primary-color);
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
    }
    
    .department-stats {
        display: flex;
        gap: 2rem;
    }
    
    .dept-stat {
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    
    .dept-stat-value {
        font-size: 1.25rem;
        font-weight: bold;
        color: var(--primary-color);
    }
    
    .dept-stat-label {
        font-size: 0.75rem;
        color: var(--gray-500);
    }
    
    .course-details .course-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
    }
    
    .course-info-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
        margin-bottom: 1.5rem;
    }
    
    .info-item {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    
    .info-item label {
        font-weight: 600;
        color: var(--gray-600);
        font-size: 0.875rem;
    }
    
    .info-item span {
        color: var(--gray-900);
    }
    
    .enrolled-students {
        margin: 1.5rem 0;
    }
    
    .students-list {
        max-height: 200px;
        overflow-y: auto;
        background-color: var(--gray-50);
        border-radius: var(--border-radius);
        padding: 1rem;
    }
    
    .student-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.5rem 0;
        border-bottom: 1px solid var(--gray-200);
    }
    
    .student-item:last-child {
        border-bottom: none;
    }
    
    .student-name {
        font-weight: 500;
        color: var(--gray-900);
    }
    
    .student-dept {
        font-size: 0.875rem;
        color: var(--gray-600);
    }
    
    .no-students {
        text-align: center;
        color: var(--gray-500);
        font-style: italic;
        padding: 2rem;
    }
    
    .course-actions {
        display: flex;
        gap: 1rem;
        justify-content: center;
        margin-top: 1.5rem;
    }
    
    @media (max-width: 768px) {
        .course-info-grid {
            grid-template-columns: 1fr;
        }
        
        .department-stats {
            justify-content: space-around;
        }
        
        .credit-types-grid {
            grid-template-columns: 1fr;
        }
        
        .course-actions {
            flex-direction: column;
        }
    }
`;
document.head.appendChild(courseStyle);
