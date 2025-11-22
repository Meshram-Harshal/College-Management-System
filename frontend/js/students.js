// Students Management JavaScript
// Handles all student-related functionality

class StudentsManager {
    constructor() {
        this.students = [];
        this.filteredStudents = [];
        this.currentStudent = null;
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadStudents();
        this.setupSearch();
    }

    setupEventListeners() {
        // Form submission
        const studentForm = document.getElementById('studentForm');
        if (studentForm) {
            studentForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // Form toggle
        CommonEvents.setupFormToggle('toggleForm', 'studentFormCard');

        // Refresh button
        CommonEvents.setupRefreshButton('refreshList', () => this.loadStudents());

        // Filters
        const departmentFilter = document.getElementById('departmentFilter');
        if (departmentFilter) {
            departmentFilter.addEventListener('change', () => this.applyFilters());
        }

        // Modal events
        this.setupDeleteModal();

        // Set current year as default for admission year
        const admissionYearInput = document.getElementById('admissionYear');
        if (admissionYearInput && !admissionYearInput.value) {
            admissionYearInput.value = new Date().getFullYear();
        }
    }

    setupSearch() {
        SearchManager.setupSearch('searchInput', (searchTerm) => {
            this.applyFilters(searchTerm);
        });
    }

    setupDeleteModal() {
        // Delete modal close handlers
        const closeModalBtn = document.getElementById('closeModal');
        const cancelDeleteBtn = document.getElementById('cancelDelete');
        const confirmDeleteBtn = document.getElementById('confirmDelete');

        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                ModalManager.hide('deleteModal');
                this.currentStudent = null;
            });
        }

        if (cancelDeleteBtn) {
            cancelDeleteBtn.addEventListener('click', () => {
                ModalManager.hide('deleteModal');
                this.currentStudent = null;
            });
        }

        if (confirmDeleteBtn) {
            confirmDeleteBtn.addEventListener('click', () => this.confirmDelete());
        }
    }

    async loadStudents() {
        try {
            LoadingManager.show('studentsTable');
            LoadingManager.show('studentStats');

            const response = await API.students.getAll();
            this.students = response.data || [];
            this.filteredStudents = [...this.students];

            this.renderStudentsTable();
            this.renderStatistics();

        } catch (error) {
            console.error('Error loading students:', error);
            MessageSystem.error('Failed to load students. Please try again.');
            
            document.getElementById('studentsTable').innerHTML = 
                '<div class="error-message">Failed to load students</div>';
        }
    }

    renderStudentsTable() {
        const container = document.getElementById('studentsTable');
        
        const columns = [
            { key: 'student_id', title: 'ID', width: '60px' },
            { 
                key: 'full_name', 
                title: 'Name',
                render: (student) => `
                    <div>
                        <strong>${Utils.escapeHtml(student.full_name)}</strong>
                        <br>
                        <small class="text-muted">${Utils.escapeHtml(student.email)}</small>
                    </div>
                `
            },
            { 
                key: 'department', 
                title: 'Department',
                render: (student) => `
                    <span class="badge department-badge">${Utils.escapeHtml(student.department)}</span>
                `
            },
            { 
                key: 'admission_year', 
                title: 'Admission Year',
                render: (student) => `
                    <div>
                        ${student.admission_year}
                        <br>
                        <small class="text-muted">${student.years_in_college} years</small>
                    </div>
                `
            },
            { 
                key: 'created_at', 
                title: 'Added On',
                render: (student) => Utils.formatDate(student.created_at)
            },
            {
                key: 'actions',
                title: 'Actions',
                render: (student) => `
                    <div class="actions">
                        <button class="btn btn-sm btn-info" onclick="studentsManager.viewStudent(${student.student_id})" title="View Details">
                            👁️ View
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="studentsManager.showDeleteModal(${student.student_id})" title="Delete Student">
                            🗑️ Delete
                        </button>
                    </div>
                `
            }
        ];

        const table = TableBuilder.create(columns, this.filteredStudents, {
            noDataText: 'No students found. Add some students to get started.'
        });

        container.innerHTML = '';
        container.appendChild(table);
    }

    renderStatistics() {
        const container = document.getElementById('studentStats');
        
        if (this.students.length === 0) {
            container.innerHTML = '<div class="no-data">No student data available</div>';
            return;
        }

        // Calculate statistics
        const totalStudents = this.students.length;
        const departmentStats = {};
        const yearStats = {};

        this.students.forEach(student => {
            // Department stats
            if (!departmentStats[student.department]) {
                departmentStats[student.department] = 0;
            }
            departmentStats[student.department]++;

            // Year stats
            if (!yearStats[student.admission_year]) {
                yearStats[student.admission_year] = 0;
            }
            yearStats[student.admission_year]++;
        });

        // Render department statistics
        const departmentStatsHtml = Object.entries(departmentStats)
            .sort((a, b) => b[1] - a[1])
            .map(([dept, count]) => `
                <div class="stat-card">
                    <div class="stat-icon">🏢</div>
                    <div class="stat-content">
                        <h3>${count}</h3>
                        <p>${Utils.escapeHtml(dept)}</p>
                    </div>
                </div>
            `).join('');

        // Render year statistics
        const yearStatsHtml = Object.entries(yearStats)
            .sort((a, b) => b[0] - a[0])
            .slice(0, 4) // Show only last 4 years
            .map(([year, count]) => `
                <div class="stat-card">
                    <div class="stat-icon">📅</div>
                    <div class="stat-content">
                        <h3>${count}</h3>
                        <p>Class of ${year}</p>
                    </div>
                </div>
            `).join('');

        container.innerHTML = `
            <div class="stats-section">
                <h3>Department Distribution</h3>
                <div class="stats-grid">
                    ${departmentStatsHtml}
                </div>
            </div>
            <div class="stats-section">
                <h3>Admission Year Distribution</h3>
                <div class="stats-grid">
                    ${yearStatsHtml}
                </div>
            </div>
        `;
    }

    applyFilters(searchTerm = '') {
        const departmentFilter = document.getElementById('departmentFilter').value;
        const searchInput = document.getElementById('searchInput');
        const currentSearchTerm = searchTerm || (searchInput ? searchInput.value : '');

        this.filteredStudents = this.students.filter(student => {
            // Department filter
            if (departmentFilter && student.department !== departmentFilter) {
                return false;
            }

            // Search filter
            if (currentSearchTerm) {
                const searchLower = currentSearchTerm.toLowerCase();
                return (
                    student.full_name.toLowerCase().includes(searchLower) ||
                    student.email.toLowerCase().includes(searchLower) ||
                    student.department.toLowerCase().includes(searchLower) ||
                    student.student_id.toString().includes(searchLower)
                );
            }

            return true;
        });

        this.renderStudentsTable();
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        // Clear previous errors
        FormValidator.clearFieldErrors(form);

        // Validate form
        const errors = this.validateStudentForm(data);
        if (Object.keys(errors).length > 0) {
            Object.entries(errors).forEach(([field, message]) => {
                FormValidator.showFieldError(field, message);
            });
            MessageSystem.error('Please fix the errors below');
            return;
        }

        try {
            LoadingManager.showButton('submitBtn');

            const response = await API.students.create(data);

            if (response.success) {
                MessageSystem.success('Student added successfully!');
                form.reset();
                await this.loadStudents();
                
                // Set current year as default again
                const admissionYearInput = document.getElementById('admissionYear');
                if (admissionYearInput) {
                    admissionYearInput.value = new Date().getFullYear();
                }
            } else {
                throw new Error(response.message || 'Failed to add student');
            }

        } catch (error) {
            console.error('Error adding student:', error);
            
            if (error.message.includes('already exists') || error.message.includes('duplicate')) {
                FormValidator.showFieldError('email', 'This email address is already registered');
                MessageSystem.error('A student with this email already exists');
            } else {
                MessageSystem.error('Failed to add student: ' + error.message);
            }
        } finally {
            LoadingManager.hideButton('submitBtn');
        }
    }

    validateStudentForm(data) {
        const errors = {};

        // First name validation
        const firstNameError = FormValidator.validateRequired(data.first_name, 'First name');
        if (firstNameError) errors.firstName = firstNameError;

        // Last name validation
        const lastNameError = FormValidator.validateRequired(data.last_name, 'Last name');
        if (lastNameError) errors.lastName = lastNameError;

        // Email validation
        const emailRequiredError = FormValidator.validateRequired(data.email, 'Email');
        if (emailRequiredError) {
            errors.email = emailRequiredError;
        } else {
            const emailFormatError = FormValidator.validateEmail(data.email);
            if (emailFormatError) errors.email = emailFormatError;
        }

        // Department validation
        const departmentError = FormValidator.validateRequired(data.department, 'Department');
        if (departmentError) errors.department = departmentError;

        // Admission year validation
        const yearRequiredError = FormValidator.validateRequired(data.admission_year, 'Admission year');
        if (yearRequiredError) {
            errors.admissionYear = yearRequiredError;
        } else {
            const yearError = FormValidator.validateYear(parseInt(data.admission_year));
            if (yearError) errors.admissionYear = yearError;
        }

        return errors;
    }

    showDeleteModal(studentId) {
        const student = this.students.find(s => s.student_id === studentId);
        if (!student) return;

        this.currentStudent = student;
        
        const studentNameElement = document.getElementById('deleteStudentName');
        if (studentNameElement) {
            studentNameElement.textContent = student.full_name;
        }

        ModalManager.show('deleteModal');
    }

    async confirmDelete() {
        if (!this.currentStudent) return;

        try {
            LoadingManager.showButton('confirmDelete');

            const response = await API.students.delete(this.currentStudent.student_id);

            if (response.success) {
                MessageSystem.success('Student deleted successfully!');
                ModalManager.hide('deleteModal');
                await this.loadStudents();
            } else {
                throw new Error(response.message || 'Failed to delete student');
            }

        } catch (error) {
            console.error('Error deleting student:', error);
            MessageSystem.error('Failed to delete student: ' + error.message);
        } finally {
            LoadingManager.hideButton('confirmDelete');
            this.currentStudent = null;
        }
    }

    viewStudent(studentId) {
        const student = this.students.find(s => s.student_id === studentId);
        if (!student) return;

        // Create a simple view modal or navigate to a details page
        const detailsHtml = `
            <div class="student-details">
                <h3>${Utils.escapeHtml(student.full_name)}</h3>
                <div class="details-grid">
                    <div class="detail-item">
                        <label>Student ID:</label>
                        <span>${student.student_id}</span>
                    </div>
                    <div class="detail-item">
                        <label>Email:</label>
                        <span>${Utils.escapeHtml(student.email)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Department:</label>
                        <span>${Utils.escapeHtml(student.department)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Admission Year:</label>
                        <span>${student.admission_year}</span>
                    </div>
                    <div class="detail-item">
                        <label>Years in College:</label>
                        <span>${student.years_in_college} years</span>
                    </div>
                    <div class="detail-item">
                        <label>Added On:</label>
                        <span>${Utils.formatDate(student.created_at)}</span>
                    </div>
                </div>
                <div class="detail-actions">
                    <a href="attendance.html?student_id=${student.student_id}" class="btn btn-primary">
                        View Attendance
                    </a>
                    <a href="results.html?student_id=${student.student_id}" class="btn btn-success">
                        View Results
                    </a>
                </div>
            </div>
        `;

        // For now, show an alert with basic info
        // In a full implementation, you'd show a modal or navigate to a details page
        alert(`Student Details:\n\nName: ${student.full_name}\nEmail: ${student.email}\nDepartment: ${student.department}\nAdmission Year: ${student.admission_year}\nYears in College: ${student.years_in_college}`);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Only initialize on students page
    if (document.getElementById('studentForm') || document.getElementById('studentsTable')) {
        window.studentsManager = new StudentsManager();
    }
});

// Add some CSS for better styling
const style = document.createElement('style');
style.textContent = `
    .department-badge {
        background-color: var(--primary-color);
        color: white;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 500;
    }
    
    .text-muted {
        color: var(--gray-500);
    }
    
    .student-details .details-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
        margin: 1rem 0;
    }
    
    .student-details .detail-item {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    
    .student-details .detail-item label {
        font-weight: 600;
        color: var(--gray-700);
        font-size: 0.875rem;
    }
    
    .student-details .detail-item span {
        color: var(--gray-900);
    }
    
    .detail-actions {
        display: flex;
        gap: 1rem;
        margin-top: 1.5rem;
        justify-content: center;
    }
    
    @media (max-width: 768px) {
        .student-details .details-grid {
            grid-template-columns: 1fr;
        }
        
        .detail-actions {
            flex-direction: column;
        }
    }
`;
document.head.appendChild(style);
