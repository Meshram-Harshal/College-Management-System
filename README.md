# College Management System

A complete full-stack web application for managing college operations including student management, courses, attendance tracking, and results management.

## 🚀 Technologies Used

- **Frontend**: HTML, CSS, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Architecture**: RESTful API

## 📋 Features

1. **Student Management**
   - Add new students
   - View all students
   - Delete students
   - Student information includes: name, email, department, admission year

2. **Course Management**
   - Add new courses
   - View all courses
   - Course details: name, department, credits

3. **Attendance Management**
   - Mark student attendance (Present/Absent)
   - View attendance records by student
   - Date-wise attendance tracking

4. **Results Management**
   - Add student marks
   - View results by student
   - Automatic grade calculation

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- MySQL Server
- Web browser

### Database Setup
1. Start MySQL server
2. Create a database named `college_management`
3. Run the SQL scripts in order:
   ```bash
   mysql -u root -p college_management < database/schema.sql
   mysql -u root -p college_management < database/sample_data.sql
   ```

### Backend Setup
1. Navigate to backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Update database credentials in `config/database.js`
4. Start the server:
   ```bash
   npm start
   ```
   Backend will run on http://localhost:3000

### Frontend Setup
1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```
2. Open `index.html` in a web browser or use a simple HTTP server:
   ```bash
   # Using Python 3
   python -m http.server 8080
   
   # Using Node.js http-server (install with: npm install -g http-server)
   http-server -p 8080
   ```
3. Access the application at http://localhost:8080

## 📁 Project Structure

```
college-management-system/
├── frontend/                 # Frontend files
│   ├── index.html           # Main dashboard
│   ├── students.html        # Student management
│   ├── courses.html         # Course management
│   ├── attendance.html      # Attendance tracking
│   ├── results.html         # Results management
│   ├── css/
│   │   └── style.css        # Styling
│   └── js/
│       ├── app.js           # Common utilities
│       ├── students.js      # Student operations
│       ├── courses.js       # Course operations
│       ├── attendance.js    # Attendance operations
│       └── results.js       # Results operations
├── backend/                 # Backend API
│   ├── server.js            # Main server file
│   ├── package.json         # Dependencies
│   ├── routes/              # API routes
│   └── config/              # Database configuration
├── database/                # Database files
│   ├── schema.sql           # Database schema
│   ├── sample_data.sql      # Sample data
│   └── queries.sql          # Analytical queries
└── README.md               # Project documentation
```

## 🔌 API Endpoints

### Students
- `GET /api/students` - Get all students
- `POST /api/students` - Add new student
- `DELETE /api/students/:id` - Delete student

### Courses
- `GET /api/courses` - Get all courses
- `POST /api/courses` - Add new course

### Attendance
- `GET /api/attendance` - Get attendance records
- `GET /api/attendance?student_id=1` - Get attendance by student
- `POST /api/attendance` - Mark attendance

### Results
- `GET /api/results` - Get all results
- `GET /api/results?student_id=1` - Get results by student
- `POST /api/results` - Add result

## 📊 Database Schema

The system uses 4 main tables:
- `students` - Student information
- `courses` - Course details
- `attendance` - Attendance records
- `results` - Student results and grades

## 🎯 Future Enhancements

- User authentication and authorization
- Email notifications
- Report generation (PDF)
- Advanced search and filtering
- Dashboard analytics
- Mobile responsive improvements

## 👨‍💻 Author

This project is perfect for fresher portfolios and demonstrates full-stack development skills with CRUD operations, database design, and modern web technologies.
