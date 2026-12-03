# KalaConnect – Discover Your Art. Connect Through Kala.

## About the Project

KalaConnect is a web-based platform designed to connect students and instructors through traditional Indian art forms. It brings Bharatanatyam, Craft, Singing, and Cultural Event Registration together in one platform.

The website provides an interactive learning environment where students can explore classes, submit assignments, check attendance, and participate in cultural events.

## Features

### Student
- Student registration and login
- Student dashboard
- Explore and register for art classes
- View class schedules
- Join online classes
- Submit assignments
- View assignment ratings and instructor comments
- Check attendance
- Book cultural events
- Manage profile

### Instructor
- Instructor registration and approval
- Instructor dashboard
- Manage classes and class schedules
- Create assignments
- Review student submissions
- Provide ratings and comments
- Manage attendance
- Create and manage cultural events

### Admin
- Admin login
- Admin dashboard
- Approve or reject instructor registrations
- Manage platform activities

## Art Categories

- Bharatanatyam
- Craft
- Singing

## Technologies Used

### Frontend
- HTML
- CSS
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB

### Other Tools
- JSON Web Token (JWT) for authentication
- bcryptjs for password hashing
- Multer for assignment file uploads

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Open the Project

```bash
cd KalaConnect
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend folder.

Add your own configuration:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Never upload your `.env` file or private credentials to GitHub.

### 5. Start the Backend

```bash
npm start
```

The backend runs locally on:

```text
http://localhost:5000
```

### 6. Open the Frontend

Open `frontend/index.html` using Live Server in VS Code.

## Project Objective

The main objective of KalaConnect is to promote traditional Indian art forms through a digital learning platform. It simplifies communication between students and instructors and supports online learning, assignment evaluation, attendance tracking, and cultural event management.

## Future Enhancements

- Online payment integration
- Live online classes
- Improved event management
- Enhanced learning analytics
- Mobile-responsive improvements

## Developed As

Computer Science and Engineering Mini Project.

**KalaConnect – Discover Your Art. Connect Through Kala.**
