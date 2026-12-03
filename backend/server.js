
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
    console.log("REQUEST RECEIVED:", req.method, req.url);
    next();
});

// Uploads folder
const uploadPath = path.join(__dirname, "uploads");
app.use("/uploads", express.static(uploadPath));

// ========================================
// EXISTING ROUTES
// ========================================

// Assignment routes
const assignmentRoutes = require("./routes/assignmentRoutes");
app.use("/api/assignments", assignmentRoutes);

// Assignment submission routes
const submissionRoutes = require("./routes/submissionRoutes");
app.use("/api/submissions", submissionRoutes);

// Authentication routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// Instructor routes
const instructorRoutes = require("./routes/instructorRoutes");
app.use("/api/instructors", instructorRoutes);

// Class routes
const classRoutes = require("./routes/classRoutes");
app.use("/api/classes", classRoutes);

// Attendance routes
const attendanceRoutes = require("./routes/attendanceRoutes");
app.use("/api/attendance", attendanceRoutes);

// Notification routes
const notificationRoutes = require("./routes/notificationRoutes");
app.use("/api/notifications", notificationRoutes);

// Event routes
const eventRoutes = require("./routes/eventRoutes");
app.use("/api/events", eventRoutes);

// Payment routes
const paymentRoutes = require("./routes/paymentRoutes");
app.use("/api/payments", paymentRoutes);

// Admin routes
const adminRoutes = require("./routes/adminRoutes");
app.use("/api/admin", adminRoutes);

// ========================================
// TEMPORARY ADMIN TEST ROUTE
// ========================================

app.get("/api/admin/test", (req, res) => {
    res.json({
        message: "Admin API is working!"
    });
});

console.log("ADMIN ROUTES LOADED SUCCESSFULLY");

// ========================================
// ROOT TEST ROUTE
// ========================================

app.get("/", (req, res) => {
    res.send("KalaConnect Backend is Running!");
});

// ========================================
// MONGODB CONNECTION
// ========================================

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected Successfully");
    })
    .catch(error => {
        console.error("MongoDB Error:", error.message);
    });

// ========================================
// START SERVER
// ========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
