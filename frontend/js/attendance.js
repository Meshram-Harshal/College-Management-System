// Attendance Management JavaScript
// Handles all attendance-related functionality

class AttendanceManager {
    constructor() {
        this.attendance = [];
        this.filteredAttendance = [];
        this.students = [];
        this.courses = [];
        this.currentAttendance = null;
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadInitialData();
        this.setupSearch();
        this.updateTodayDate();
    }

    setupEventListeners() {
        // Form submission
        const attendanceForm = document.getElementById('attendanceForm');
        if (attendanceForm) {
            attendanceForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // Form toggle
        CommonEvents.setupFormToggle('toggleForm', 'attendanceFormCard');

        // Refresh buttons
        CommonEvents.setupRefreshButton('refreshList', () => this.loadAttendance());
        CommonEvents.setupRefreshButton('refreshQuickAttendance', () => this.loadQuickAttendance());

        // Set today button
        const setTodayBtn = document.getElementById('setTodayBtn');
        if (setTodayBtn) {
            setTodayBtn.addEventListener('click', () => this.setTodayDate());
        }

        // Filters
        this.setupFilters();

        // Student stats selector
        const statsStudentSelect = document.getElementById('statsStudentSelect');
        if (statsStudentSelect) {
            statsStudentSelect.addEventListener('change', (e) => {
                if (e.target.value) {
                    this.loadStudentStats(e.target.value);
                } else {
                    this.hideStudentStats();
                }
            });
        }

        // Modal events
        this.setupAttendanceModal();
    }

    setupFilters() {
        const filters = ['studentFilter', 'courseFilter', 'statusFilter', 'dateFilter'];
        SearchManager.setupFilters(filters, () => this.applyFilters());
    }

    setupSearch() {
        SearchManager.setupSearch('searchInput', (searchTerm) => {
            this.applyFilters(searchTerm);
        });
    }

    setupAttendanceModal() {
        // Attendance modal close handlers
        const closeModalBtn = document.getElementById('closeAttendanceModal');
        const closeAttendanceModalBtn = document.getElementById('closeAttendanceModalBtn');

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                ModalManager.hide('attendanceModal');
                this.currentAttendance = null;
            });
        }

        if (closeAttendanceModalBtn) {
            closeAttendanceModalBtn.addEventListener('click', () => {
                ModalManager.hide('attendanceModal');
                this.currentAttendance = null;
            });
        }
    }

    updateTodayDate() {
        const todayElement = document.getElementById('todayDate');
        if (todayElement) {
            const today = new Date();
            todayElement.textContent = today.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
    }

    setTodayDate() {
        const dateInput = document.getElementById('attendanceDate');
        if (dateInput) {
            dateInput.value = Utils.getTodayDate();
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
            await this.loadAttendance();
            await this.loadQuickAttendance();

        } catch (error) {
            console.error('Error loading initial data:', error);
            MessageSystem.error('Failed to load initial data. Please refresh the page.');
        }
    }

    populateDropdowns() {
        // Populate student dropdown
        const studentSelect = document.getElementById('studentSelect');
        const studentFilter = document.getElementById('studentFilter');
        const statsStudentSelect = document.getElementById('statsStudentSelect');

        if (studentSelect) {
            studentSelect.innerHTML = '<option value="">Select Student</option>';
            this.students.forEach(student => {
                const option = document.createElement('option');
                option.value = student.student_id;
                option.textContent = `${student.full_name} (${student.department})`;
                studentSelect.appendChild(option);
            });
        }

        if (studentFilter) {
            studentFilter.innerHTML = '<option value="">All Students</option>';
            this.students.forEach(student => {
                const option = document.createElement('option');
                option.value = student.student_id;
                option.textContent = student.full_name;
                studentFilter.appendChild(option);
            });
        }

        if (statsStudentSelect) {
            statsStudentSelect.innerHTML = '<option value="">Select Student for Details</option>';
            this.students.forEach(student => {
                const option = document.createElement('option');
                option.value = student.student_id;
                option.textContent = `${student.full_name} (${student.department})`;
                statsStudentSelect.appendChild(option);
            });
        }

        // Populate course dropdown
        const courseSelect = document.getElementById('courseSelect');
        const courseFilter = document.getElementById('courseFilter');

        if (courseSelect) {
            courseSelect.innerHTML = '<option value="">Select Course</option>';
            this.courses.forEach(course => {
                const option = document.createElement('option');
                option.value = course.course_id;
                option.textContent = `${course.course_name} (${course.department})`;
                courseSelect.appendChild(option);
            });
        }

        if (courseFilter) {
            courseFilter.innerHTML = '<option value="">All Courses</option>';
            this.courses.forEach(course => {
                const option = document.createElement('option');
                option.value = course.course_id;
                option.textContent = course.course_name;
                courseFilter.appendChild(option);
            });
        }
    }

    async loadAttendance() {
        try {
            LoadingManager.show('attendanceTable');

            const response = await API.attendance.getAll({ limit: 500 });
            this.attendance = response.data || [];
            this.filteredAttendance = [...this.attendance];

            this.renderAttendanceTable();
            this.updateOverallStats();

        } catch (error) {
            console.error('Error loading attendance:', error);
            MessageSystem.error('Failed to load attendance records.');
            
            document.getElementById('attendanceTable').innerHTML = 
                '<div class="error-message">Failed to load attendance records</div>';
        }
    }

    async loadQuickAttendance() {
        try {
            LoadingManager.show('quickAttendanceGrid');

            const today = Utils.getTodayDate();
            const response = await API.attendance.getByDate(today);
            
            this.renderQuickAttendance(response.data || [], response.summary);

        } catch (error) {
            console.error('Error loading quick attendance:', error);
            document.getElementById('quickAttendanceGrid').innerHTML = 
                '<div class="no-data">Failed to load today\'s attendance</div>';
        }
    }

    renderAttendanceTable() {
        const container = document.getElementById('attendanceTable');
        
        const columns = [
            { 
                key: 'student_name', 
                title: 'Student',
                render: (record) => `
                    <div>
                        <strong>${Utils.escapeHtml(record.student_name)}</strong>
                        <br>
                        <small class="text-muted">${Utils.escapeHtml(record.student_department)}</small>
                    </div>
                `
            },
            { 
                key: 'course_name', 
                title: 'Course',
                render: (record) => `
                    <div>
                        <strong>${Utils.escapeHtml(record.course_name)}</strong>
                        <br>
                        <small class="text-muted">${Utils.escapeHtml(record.course_department)}</small>
                    </div>
                `
            },
            { 
                key: 'date', 
                title: 'Date',
                render: (record) => Utils.formatDate(record.date)
            },
            { 
                key: 'status', 
                title: 'Status',
                render: (record) => `
                    <span class="status-badge ${record.status.toLowerCase()}">
                        ${record.status === 'Present' ? '✓' : '✗'} ${record.status}
                    </span>
                `
            },
            { 
                key: 'created_at', 
                title: 'Marked On',
                render: (record) => Utils.formatDate(record.created_at)
            },
            {
                key: 'actions',
                title: 'Actions',
                render: (record) => `
                    <div class="actions">
                        <button class="btn btn-sm btn-info" onclick="attendanceManager.viewAttendance(${record.attendance_id})" title="View Details">
                            👁️ View
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="attendanceManager.deleteAttendance(${record.attendance_id})" title="Delete Record">
                            🗑️ Delete
                        </button>
                    </div>
                `
            }
        ];

        const table = TableBuilder.create(columns, this.filteredAttendance, {
            noDataText: 'No attendance records found. Start marking attendance to see records here.'
        });

        container.innerHTML = '';
        container.appendChild(table);
    }

    renderQuickAttendance(todayAttendance, summary) {
        const container = document.getElementById('quickAttendanceGrid');
        
        if (this.students.length === 0 || this.courses.length === 0) {
            container.innerHTML = '<div class="no-data">Please add students and courses first</div>';
            return;
        }

        // Create quick attendance cards for each student-course combination
        const quickCards = [];

        // For demonstration, show combinations where there are results or recent attendance
        const recentCombinations = new Set();
        todayAttendance.forEach(att => {
            recentCombinations.add(`${att.student_id}-${att.course_id}`);
        });

        // Add some recent/active combinations
        this.attendance.slice(0, 20).forEach(att => {
            recentCombinations.add(`${att.student_id}-${att.course_id}`);
        });

        if (recentCombinations.size === 0 && this.students.length > 0 && this.courses.length > 0) {
            // If no recent combinations, show first few students with first course
            this.students.slice(0, 5).forEach(student => {
                if (this.courses.length > 0) {
                    recentCombinations.add(`${student.student_id}-${this.courses[0].course_id}`);
                }
            });
        }

        Array.from(recentCombinations).slice(0, 12).forEach(combination => {
            const [studentId, courseId] = combination.split('-');
            const student = this.students.find(s => s.student_id == studentId);
            const course = this.courses.find(c => c.course_id == courseId);
            
            if (student && course) {
                const todayRecord = todayAttendance.find(att => 
                    att.student_id == studentId && att.course_id == courseId
                );

                quickCards.push(this.createQuickAttendanceCard(student, course, todayRecord));
            }
        });

        if (quickCards.length === 0) {
            container.innerHTML = '<div class="no-data">No active student-course combinations found</div>';
            return;
        }

        // Add summary if available
        let summaryHtml = '';
        if (summary && summary.total_records > 0) {
            summaryHtml = `
                <div class="quick-summary">
                    <h4>Today's Summary</h4>
                    <div class="summary-stats">
                        <span class="stat-present">Present: ${summary.present_count}</span>
                        <span class="stat-absent">Absent: ${summary.absent_count}</span>
                        <span class="stat-percentage">Attendance: ${summary.attendance_percentage}%</span>
                    </div>
                </div>
            `;
        }

        container.innerHTML = summaryHtml + quickCards.join('');
    }

    createQuickAttendanceCard(student, course, todayRecord) {
        const today = Utils.getTodayDate();
        const status = todayRecord ? todayRecord.status : null;
        
        return `
            <div class="quick-attendance-item ${status ? status.toLowerCase() : ''}">
                <div class="quick-attendance-header">
                    <div class="student-info">
                        <strong>${Utils.escapeHtml(student.full_name)}</strong>
                        <small>${Utils.escapeHtml(course.course_name)}</small>
                    </div>
                    ${status ? `<span class="status-indicator ${status.toLowerCase()}">${status}</span>` : ''}
                </div>
                <div class="quick-attendance-body">
                    <button class="quick-btn present" 
                            onclick="attendanceManager.quickMarkAttendance(${student.student_id}, ${course.course_id}, 'Present')"
                            ${status === 'Present' ? 'disabled' : ''}>
                        ✓ Present
                    </button>
                    <button class="quick-btn absent" 
                            onclick="attendanceManager.quickMarkAttendance(${student.student_id}, ${course.course_id}, 'Absent')"
                            ${status === 'Absent' ? 'disabled' : ''}>
                        ✗ Absent
                    </button>
                </div>
            </div>
        `;
    }

    async quickMarkAttendance(studentId, courseId, status) {
        try {
            const today = Utils.getTodayDate();
            
            const attendanceData = {
                student_id: studentId,
                course_id: courseId,
                date: today,
                status: status
            };

            const response = await API.attendance.create(attendanceData);

            if (response.success) {
                MessageSystem.success(`Attendance marked: ${status}`);
                await this.loadQuickAttendance();
                await this.loadAttendance();
            } else {
                throw new Error(response.message || 'Failed to mark attendance');
            }

        } catch (error) {
            console.error('Error marking quick attendance:', error);
            MessageSystem.error('Failed to mark attendance: ' + error.message);
        }
    }

    updateOverallStats() {
        if (this.attendance.length === 0) {
            document.getElementById('totalRecords').textContent = '0';
            document.getElementById('totalPresent').textContent = '0';
            document.getElementById('totalAbsent').textContent = '0';
            document.getElementById('overallPercentage').textContent = '0%';
            return;
        }

        const totalRecords = this.attendance.length;
        const presentCount = this.attendance.filter(att => att.status === 'Present').length;
        const absentCount = totalRecords - presentCount;
        const percentage = Math.round((presentCount / totalRecords) * 100);

        document.getElementById('totalRecords').textContent = totalRecords.toString();
        document.getElementById('totalPresent').textContent = presentCount.toString();
        document.getElementById('totalAbsent').textContent = absentCount.toString();
        document.getElementById('overallPercentage').textContent = `${percentage}%`;
    }

    applyFilters(searchTerm = '') {
        const studentFilter = document.getElementById('studentFilter').value;
        const courseFilter = document.getElementById('courseFilter').value;
        const statusFilter = document.getElementById('statusFilter').value;
        const dateFilter = document.getElementById('dateFilter').value;
        const searchInput = document.getElementById('searchInput');
        const currentSearchTerm = searchTerm || (searchInput ? searchInput.value : '');

        this.filteredAttendance = this.attendance.filter(record => {
            // Student filter
            if (studentFilter && record.student_id.toString() !== studentFilter) {
                return false;
            }

            // Course filter
            if (courseFilter && record.course_id.toString() !== courseFilter) {
                return false;
            }

            // Status filter
            if (statusFilter && record.status !== statusFilter) {
                return false;
            }

            // Date filter
            if (dateFilter && record.date !== dateFilter) {
                return false;
            }

            // Search filter
            if (currentSearchTerm) {
                const searchLower = currentSearchTerm.toLowerCase();
                return (
                    record.student_name.toLowerCase().includes(searchLower) ||
                    record.course_name.toLowerCase().includes(searchLower) ||
                    record.student_department.toLowerCase().includes(searchLower) ||
                    record.course_department.toLowerCase().includes(searchLower)
                );
            }

            return true;
        });

        this.renderAttendanceTable();
        this.updateOverallStats();
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        // Clear previous errors
        FormValidator.clearFieldErrors(form);

        // Validate form
        const errors = this.validateAttendanceForm(data);
        if (Object.keys(errors).length > 0) {
            Object.entries(errors).forEach(([field, message]) => {
                FormValidator.showFieldError(field, message);
            });
            MessageSystem.error('Please fix the errors below');
            return;
        }

        try {
            LoadingManager.showButton('submitBtn');

            const response = await API.attendance.create(data);

            if (response.success) {
                MessageSystem.success(`Attendance marked successfully! (${response.action})`);
                form.reset();
                this.setTodayDate(); // Reset to today's date
                await this.loadAttendance();
                await this.loadQuickAttendance();
            } else {
                throw new Error(response.message || 'Failed to mark attendance');
            }

        } catch (error) {
            console.error('Error marking attendance:', error);
            MessageSystem.error('Failed to mark attendance: ' + error.message);
        } finally {
            LoadingManager.hideButton('submitBtn');
        }
    }

    validateAttendanceForm(data) {
        const errors = {};

        // Student validation
        if (!data.student_id) {
            errors.studentSelect = 'Please select a student';
        }

        // Course validation
        if (!data.course_id) {
            errors.courseSelect = 'Please select a course';
        }

        // Date validation
        const dateError = FormValidator.validateRequired(data.date, 'Date');
        if (dateError) {
            errors.attendanceDate = dateError;
        } else {
            // Check if date is not in the future
            const selectedDate = new Date(data.date);
            const today = new Date();
            today.setHours(23, 59, 59, 999);
            
            if (selectedDate > today) {
                errors.attendanceDate = 'Cannot mark attendance for future dates';
            }
        }

        // Status validation
        if (!data.status) {
            errors.status = 'Please select attendance status';
        }

        return errors;
    }

    async loadStudentStats(studentId) {
        try {
            LoadingManager.show('studentSpecificStats');
            document.getElementById('studentSpecificStats').style.display = 'block';

            const response = await API.attendance.getByStudent(studentId);
            const student = this.students.find(s => s.student_id == studentId);

            this.renderStudentStats(response, student);

        } catch (error) {
            console.error('Error loading student stats:', error);
            MessageSystem.error('Failed to load student attendance statistics');
            this.hideStudentStats();
        }
    }

    renderStudentStats(response, student) {
        const container = document.getElementById('studentStatsContent');
        
        if (!response.statistics || response.statistics.length === 0) {
            container.innerHTML = '<div class="no-data">No attendance data found for this student</div>';
            return;
        }

        const statsHtml = `
            <div class="student-attendance-header">
                <h4>${Utils.escapeHtml(student.full_name)}</h4>
                <span class="student-dept">${Utils.escapeHtml(student.department)}</span>
            </div>
            
            <div class="course-attendance-list">
                ${response.statistics.map(stat => `
                    <div class="course-attendance-item">
                        <div class="course-info">
                            <strong>${Utils.escapeHtml(stat.course_name)}</strong>
                        </div>
                        <div class="attendance-stats">
                            <div class="stat-item">
                                <span class="stat-value">${stat.classes_attended}</span>
                                <span class="stat-label">Present</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-value">${stat.total_classes - stat.classes_attended}</span>
                                <span class="stat-label">Absent</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-value">${stat.attendance_percentage}%</span>
                                <span class="stat-label">Attendance</span>
                            </div>
                        </div>
                        <div class="attendance-bar">
                            <div class="attendance-fill" style="width: ${stat.attendance_percentage}%"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        container.innerHTML = statsHtml;
    }

    hideStudentStats() {
        document.getElementById('studentSpecificStats').style.display = 'none';
        document.getElementById('statsStudentSelect').value = '';
    }

    async viewAttendance(attendanceId) {
        const record = this.attendance.find(att => att.attendance_id === attendanceId);
        if (!record) return;

        this.currentAttendance = record;

        const detailsHtml = `
            <div class="attendance-details">
                <h4>Attendance Record Details</h4>
                
                <div class="details-grid">
                    <div class="detail-item">
                        <label>Student:</label>
                        <span>${Utils.escapeHtml(record.student_name)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Course:</label>
                        <span>${Utils.escapeHtml(record.course_name)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Date:</label>
                        <span>${Utils.formatDate(record.date)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Status:</label>
                        <span class="status-badge ${record.status.toLowerCase()}">
                            ${record.status === 'Present' ? '✓' : '✗'} ${record.status}
                        </span>
                    </div>
                    <div class="detail-item">
                        <label>Marked On:</label>
                        <span>${Utils.formatDate(record.created_at)}</span>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('attendanceDetailsContent').innerHTML = detailsHtml;
        ModalManager.show('attendanceModal');
    }

    async deleteAttendance(attendanceId) {
        const record = this.attendance.find(att => att.attendance_id === attendanceId);
        if (!record) return;

        const confirmDelete = confirm(`Are you sure you want to delete this attendance record?\n\nStudent: ${record.student_name}\nCourse: ${record.course_name}\nDate: ${Utils.formatDate(record.date)}\nStatus: ${record.status}`);
        
        if (!confirmDelete) return;

        try {
            const response = await API.attendance.delete(attendanceId);

            if (response.success) {
                MessageSystem.success('Attendance record deleted successfully!');
                await this.loadAttendance();
                await this.loadQuickAttendance();
            } else {
                throw new Error(response.message || 'Failed to delete attendance record');
            }

        } catch (error) {
            console.error('Error deleting attendance:', error);
            MessageSystem.error('Failed to delete attendance record: ' + error.message);
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on attendance page
    if (document.getElementById('attendanceForm') || document.getElementById('attendanceTable')) {
        window.attendanceManager = new AttendanceManager();
    }
});

// Add specific CSS for attendance
const attendanceStyle = document.createElement('style');
attendanceStyle.textContent = `
    .quick-attendance-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 1rem;
    }
    
    .quick-summary {
        grid-column: 1 / -1;
        background: var(--primary-color);
        color: white;
        padding: 1rem;
        border-radius: var(--border-radius-lg);
        text-align: center;
        margin-bottom: 1rem;
    }
    
    .quick-summary h4 {
        margin: 0 0 0.5rem 0;
    }
    
    .quick-attendance-item {
        background: white;
        border: 1px solid var(--gray-200);
        border-radius: var(--border-radius-lg);
        padding: 1rem;
        transition: all 0.3s ease;
    }
    
    .quick-attendance-item.present {
        border-left: 4px solid var(--success-color);
    }
    
    .quick-attendance-item.absent {
        border-left: 4px solid var(--danger-color);
    }
    
    .quick-attendance-header {
        display: flex;
        justify-content: space-between;
        align-items: start;
        margin-bottom: 1rem;
    }
    
    .student-info strong {
        display: block;
        color: var(--gray-900);
        font-size: 0.9rem;
    }
    
    .student-info small {
        color: var(--gray-600);
        font-size: 0.8rem;
    }
    
    .status-indicator {
        padding: 0.25rem 0.5rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 500;
    }
    
    .status-indicator.present {
        background-color: var(--success-color);
        color: white;
    }
    
    .status-indicator.absent {
        background-color: var(--danger-color);
        color: white;
    }
    
    .quick-attendance-body {
        display: flex;
        gap: 0.5rem;
    }
    
    .quick-btn {
        flex: 1;
        padding: 0.5rem;
        border: none;
        border-radius: var(--border-radius);
        cursor: pointer;
        font-weight: 500;
        font-size: 0.875rem;
        transition: all 0.3s ease;
    }
    
    .quick-btn:disabled {
        opacity: 0.7;
        cursor: not-allowed;
        transform: none;
    }
    
    .quick-btn.present {
        background-color: var(--success-color);
        color: white;
    }
    
    .quick-btn.absent {
        background-color: var(--danger-color);
        color: white;
    }
    
    .quick-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: var(--shadow);
    }
    
    .course-attendance-list {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }
    
    .course-attendance-item {
        background: white;
        border: 1px solid var(--gray-200);
        border-radius: var(--border-radius);
        padding: 1rem;
    }
    
    .course-info strong {
        color: var(--gray-900);
        font-size: 1rem;
    }
    
    .attendance-stats {
        display: flex;
        gap: 2rem;
        margin: 1rem 0 0.5rem 0;
        justify-content: space-around;
    }
    
    .stat-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
    }
    
    .stat-value {
        font-size: 1.25rem;
        font-weight: bold;
        color: var(--primary-color);
    }
    
    .stat-label {
        font-size: 0.75rem;
        color: var(--gray-600);
    }
    
    .attendance-bar {
        height: 8px;
        background-color: var(--gray-200);
        border-radius: 4px;
        overflow: hidden;
    }
    
    .attendance-fill {
        height: 100%;
        background-color: var(--success-color);
        transition: width 0.5s ease;
    }
    
    .student-attendance-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid var(--gray-200);
    }
    
    .student-attendance-header h4 {
        margin: 0;
        color: var(--gray-900);
    }
    
    .student-dept {
        background-color: var(--primary-color);
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
    }
    
    .attendance-details .details-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
    }
    
    .attendance-details .detail-item {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    
    .attendance-details .detail-item label {
        font-weight: 600;
        color: var(--gray-600);
        font-size: 0.875rem;
    }
    
    @media (max-width: 768px) {
        .quick-attendance-grid {
            grid-template-columns: 1fr;
        }
        
        .attendance-stats {
            gap: 1rem;
        }
        
        .attendance-details .details-grid {
            grid-template-columns: 1fr;
        }
    }
`;
document.head.appendChild(attendanceStyle);
