// College Management System - Main JavaScript File
// Common functionality and utilities

// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Utility Functions
const Utils = {
    // Format date for display
    formatDate: (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    },

    // Format date for input fields
    formatDateForInput: (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toISOString().split('T')[0];
    },

    // Get today's date in YYYY-MM-DD format
    getTodayDate: () => {
        return new Date().toISOString().split('T')[0];
    },

    // Calculate grade from marks
    calculateGrade: (marks) => {
        if (marks >= 90) return 'A';
        if (marks >= 80) return 'B';
        if (marks >= 70) return 'C';
        if (marks >= 60) return 'D';
        return 'F';
    },

    // Get grade color class
    getGradeClass: (grade) => {
        const gradeClasses = {
            'A': 'grade-a',
            'B': 'grade-b',
            'C': 'grade-c',
            'D': 'grade-d',
            'F': 'grade-f'
        };
        return gradeClasses[grade] || 'grade-f';
    },

    // Validate email format
    isValidEmail: (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },

    // Debounce function for search
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Escape HTML to prevent XSS
    escapeHtml: (text) => {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, (m) => map[m]);
    },

    // Generate random ID
    generateId: () => {
        return Math.random().toString(36).substr(2, 9);
    }
};

// API Service
const API = {
    // Generic GET request
    get: async (endpoint, params = {}) => {
        try {
            const url = new URL(`${API_BASE_URL}${endpoint}`);
            Object.keys(params).forEach(key => {
                if (params[key] !== null && params[key] !== undefined && params[key] !== '') {
                    url.searchParams.append(key, params[key]);
                }
            });

            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error(`API GET Error (${endpoint}):`, error);
            throw error;
        }
    },

    // Generic POST request
    post: async (endpoint, data) => {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || `HTTP error! status: ${response.status}`);
            }

            return result;
        } catch (error) {
            console.error(`API POST Error (${endpoint}):`, error);
            throw error;
        }
    },

    // Generic DELETE request
    delete: async (endpoint) => {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || `HTTP error! status: ${response.status}`);
            }

            return result;
        } catch (error) {
            console.error(`API DELETE Error (${endpoint}):`, error);
            throw error;
        }
    },

    // Specific API methods
    students: {
        getAll: () => API.get('/students'),
        getById: (id) => API.get(`/students/${id}`),
        create: (data) => API.post('/students', data),
        delete: (id) => API.delete(`/students/${id}`)
    },

    courses: {
        getAll: () => API.get('/courses'),
        getById: (id) => API.get(`/courses/${id}`),
        create: (data) => API.post('/courses', data)
    },

    attendance: {
        getAll: (params) => API.get('/attendance', params),
        getByStudent: (studentId) => API.get(`/attendance/student/${studentId}`),
        getByDate: (date) => API.get(`/attendance/date/${date}`),
        create: (data) => API.post('/attendance', data),
        delete: (id) => API.delete(`/attendance/${id}`)
    },

    results: {
        getAll: (params) => API.get('/results', params),
        getByStudent: (studentId) => API.get(`/results/student/${studentId}`),
        getByCourse: (courseId) => API.get(`/results/course/${courseId}`),
        create: (data) => API.post('/results', data),
        delete: (id) => API.delete(`/results/${id}`)
    }
};

// Message Display System
const MessageSystem = {
    show: (message, type = 'info', duration = 5000) => {
        const messageElement = document.getElementById('statusMessage');
        if (!messageElement) return;

        messageElement.textContent = message;
        messageElement.className = `status-message ${type}`;
        messageElement.style.display = 'block';

        // Auto-hide after duration
        setTimeout(() => {
            MessageSystem.hide();
        }, duration);
    },

    hide: () => {
        const messageElement = document.getElementById('statusMessage');
        if (messageElement) {
            messageElement.style.display = 'none';
        }
    },

    success: (message) => MessageSystem.show(message, 'success'),
    error: (message) => MessageSystem.show(message, 'error'),
    warning: (message) => MessageSystem.show(message, 'warning'),
    info: (message) => MessageSystem.show(message, 'info')
};

// Global message function for backward compatibility
window.showMessage = MessageSystem.show;

// Form Validation
const FormValidator = {
    validateRequired: (value, fieldName) => {
        if (!value || value.toString().trim() === '') {
            return `${fieldName} is required`;
        }
        return null;
    },

    validateEmail: (email) => {
        if (!Utils.isValidEmail(email)) {
            return 'Please enter a valid email address';
        }
        return null;
    },

    validateNumber: (value, fieldName, min = null, max = null) => {
        const num = parseInt(value);
        if (isNaN(num)) {
            return `${fieldName} must be a valid number`;
        }
        if (min !== null && num < min) {
            return `${fieldName} must be at least ${min}`;
        }
        if (max !== null && num > max) {
            return `${fieldName} must be at most ${max}`;
        }
        return null;
    },

    validateYear: (year) => {
        const currentYear = new Date().getFullYear();
        if (year < 2000 || year > currentYear + 1) {
            return `Year must be between 2000 and ${currentYear + 1}`;
        }
        return null;
    },

    showFieldError: (fieldId, message) => {
        const errorElement = document.getElementById(`${fieldId}Error`);
        const inputElement = document.getElementById(fieldId);
        
        if (errorElement) {
            errorElement.textContent = message || '';
        }
        
        if (inputElement) {
            if (message) {
                inputElement.classList.add('error');
            } else {
                inputElement.classList.remove('error');
            }
        }
    },

    clearFieldErrors: (form) => {
        const errorElements = form.querySelectorAll('.error-message');
        errorElements.forEach(el => el.textContent = '');
        
        const inputElements = form.querySelectorAll('input, select, textarea');
        inputElements.forEach(el => el.classList.remove('error'));
    }
};

// Loading State Management
const LoadingManager = {
    show: (elementId, text = 'Loading...') => {
        const element = document.getElementById(elementId);
        if (element) {
            element.innerHTML = `<div class="loading">${text}</div>`;
        }
    },

    hide: (elementId) => {
        const element = document.getElementById(elementId);
        if (element) {
            const loading = element.querySelector('.loading');
            if (loading) {
                loading.remove();
            }
        }
    },

    showButton: (buttonId) => {
        const button = document.getElementById(buttonId);
        if (button) {
            button.disabled = true;
            const textSpan = button.querySelector('.btn-text');
            const loadingSpan = button.querySelector('.btn-loading');
            if (textSpan) textSpan.style.display = 'none';
            if (loadingSpan) loadingSpan.style.display = 'inline';
        }
    },

    hideButton: (buttonId) => {
        const button = document.getElementById(buttonId);
        if (button) {
            button.disabled = false;
            const textSpan = button.querySelector('.btn-text');
            const loadingSpan = button.querySelector('.btn-loading');
            if (textSpan) textSpan.style.display = 'inline';
            if (loadingSpan) loadingSpan.style.display = 'none';
        }
    }
};

// Modal Management
const ModalManager = {
    show: (modalId) => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        }
    },

    hide: (modalId) => {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = '';
        }
    },

    setupCloseHandlers: (modalId) => {
        const modal = document.getElementById(modalId);
        if (!modal) return;

        // Close on backdrop click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                ModalManager.hide(modalId);
            }
        });

        // Close on X button
        const closeBtn = modal.querySelector('.modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                ModalManager.hide(modalId);
            });
        }

        // Close on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.style.display === 'flex') {
                ModalManager.hide(modalId);
            }
        });
    }
};

// Table Builder
const TableBuilder = {
    create: (columns, data, options = {}) => {
        const table = document.createElement('table');
        table.className = 'table';

        // Create header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        
        columns.forEach(col => {
            const th = document.createElement('th');
            th.textContent = col.title;
            if (col.width) th.style.width = col.width;
            headerRow.appendChild(th);
        });
        
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Create body
        const tbody = document.createElement('tbody');
        
        if (data.length === 0) {
            const row = document.createElement('tr');
            const cell = document.createElement('td');
            cell.colSpan = columns.length;
            cell.className = 'no-data';
            cell.textContent = options.noDataText || 'No data available';
            row.appendChild(cell);
            tbody.appendChild(row);
        } else {
            data.forEach(item => {
                const row = document.createElement('tr');
                
                columns.forEach(col => {
                    const cell = document.createElement('td');
                    
                    if (col.render) {
                        cell.innerHTML = col.render(item);
                    } else {
                        const value = item[col.key];
                        cell.textContent = value !== null && value !== undefined ? value : '';
                    }
                    
                    if (col.className) {
                        cell.className = col.className;
                    }
                    
                    row.appendChild(cell);
                });
                
                tbody.appendChild(row);
            });
        }
        
        table.appendChild(tbody);
        return table;
    }
};

// Search and Filter Management
const SearchManager = {
    debounceTime: 300,
    
    setupSearch: (inputId, callback) => {
        const input = document.getElementById(inputId);
        if (!input) return;

        const debouncedCallback = Utils.debounce(callback, SearchManager.debounceTime);
        
        input.addEventListener('input', (e) => {
            debouncedCallback(e.target.value);
        });
    },

    setupFilters: (filterIds, callback) => {
        filterIds.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) {
                filter.addEventListener('change', callback);
            }
        });
    }
};

// Common Event Handlers
const CommonEvents = {
    setupFormToggle: (toggleButtonId, formCardId) => {
        const toggleBtn = document.getElementById(toggleButtonId);
        const formCard = document.getElementById(formCardId);
        
        if (toggleBtn && formCard) {
            toggleBtn.addEventListener('click', () => {
                const isVisible = formCard.style.display !== 'none';
                formCard.style.display = isVisible ? 'none' : 'block';
                toggleBtn.textContent = isVisible ? 'Show Form' : 'Hide Form';
            });
        }
    },

    setupRefreshButton: (buttonId, callback) => {
        const button = document.getElementById(buttonId);
        if (button) {
            button.addEventListener('click', callback);
        }
    }
};

// Initialize common functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Set current year in footer if present
    const currentYear = new Date().getFullYear();
    const yearElements = document.querySelectorAll('.current-year');
    yearElements.forEach(el => el.textContent = currentYear);

    // Setup common modals
    const modals = ['deleteModal', 'courseModal', 'attendanceModal', 'reportModal'];
    modals.forEach(modalId => {
        ModalManager.setupCloseHandlers(modalId);
    });

    // Auto-hide messages on click
    const statusMessage = document.getElementById('statusMessage');
    if (statusMessage) {
        statusMessage.addEventListener('click', MessageSystem.hide);
    }

    // Set today's date as default for date inputs
    const dateInputs = document.querySelectorAll('input[type="date"]');
    dateInputs.forEach(input => {
        if (!input.value) {
            input.value = Utils.getTodayDate();
        }
    });

    // Add smooth scrolling to anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    console.log('College Management System - Frontend initialized');
});

// Export for use in other files
window.Utils = Utils;
window.API = API;
window.MessageSystem = MessageSystem;
window.FormValidator = FormValidator;
window.LoadingManager = LoadingManager;
window.ModalManager = ModalManager;
window.TableBuilder = TableBuilder;
window.SearchManager = SearchManager;
window.CommonEvents = CommonEvents;
