
const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();

// Models
const User = require("../models/User");
const Class = require("../models/Class");
const Instructor = require("../models/Instructor");
const Registration = require("../models/Registration");
const Attendance = require("../models/Attendance");

// ==================================
// AUTHENTICATION
// ==================================

async function verifyUser(req, res, next) {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({
                message: "User not found"
            });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

// ==================================
// VERIFY APPROVED INSTRUCTOR
// ==================================

async function verifyInstructor(req, res, next) {
    try {
        if (
            req.user.role !== "instructor" ||
            !req.user.isApproved
        ) {
            return res.status(403).json({
                message: "Only approved instructors can perform this action"
            });
        }

        const instructor = await Instructor.findOne({
            user: req.user._id
        });

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor profile not found"
            });
        }

        req.instructor = instructor;
        next();

    } catch (error) {
        return res.status(500).json({
            message: "Instructor verification failed"
        });
    }
}

// ==================================
// INSTRUCTOR: VIEW REGISTERED STUDENTS
// ==================================

router.get(
    "/students/:classId",
    verifyUser,
    verifyInstructor,
    async (req, res) => {
        try {
            const classItem = await Class.findOne({
                _id: req.params.classId,
                instructor: req.instructor._id
            });

            if (!classItem) {
                return res.status(404).json({
                    message: "Class not found or not assigned to you"
                });
            }

            const registrations = await Registration.find({
                class: classItem._id
            }).populate(
                "student",
                "name email phone"
            );

            const students = registrations
                .filter(item => item.student)
                .map(item => item.student);

            res.json({
                className: classItem.name,
                totalStudents: students.length,
                students
            });

        } catch (error) {
            res.status(500).json({
                message: "Could not load students",
                error: error.message
            });
        }
    }
);

// ==================================
// INSTRUCTOR: MARK ATTENDANCE
// ==================================

router.post(
    "/mark",
    verifyUser,
    verifyInstructor,
    async (req, res) => {
        try {
            const { classId, date, attendance } = req.body;

            // Validate request
            if (
                !classId ||
                !date ||
                !Array.isArray(attendance) ||
                attendance.length === 0
            ) {
                return res.status(400).json({
                    message: "Please provide class, date and attendance"
                });
            }

            // Validate date
            const selectedDate = new Date(date);

            if (isNaN(selectedDate.getTime())) {
                return res.status(400).json({
                    message: "Invalid attendance date"
                });
            }

            // Store date at midnight UTC
            selectedDate.setUTCHours(0, 0, 0, 0);

            // Verify class belongs to instructor
            const classItem = await Class.findOne({
                _id: classId,
                instructor: req.instructor._id
            });

            if (!classItem) {
                return res.status(404).json({
                    message: "Class not found or not assigned to you"
                });
            }

            // Get registered students
            const registrations = await Registration.find({
                class: classId
            }).select("student");

            const registeredIds = registrations.map(item =>
                item.student.toString()
            );

            // Check all students are included
            if (attendance.length !== registeredIds.length) {
                return res.status(400).json({
                    message: "Please mark attendance for every registered student"
                });
            }

            const submittedIds = new Set();

            // Validate every attendance entry
            for (const item of attendance) {
                const studentId = item.studentId?.toString();

                if (
                    !studentId ||
                    !["Present", "Absent"].includes(item.status) ||
                    !registeredIds.includes(studentId) ||
                    submittedIds.has(studentId)
                ) {
                    return res.status(400).json({
                        message: "Invalid or duplicate student attendance"
                    });
                }

                submittedIds.add(studentId);
            }

            // Save or update attendance
            for (const item of attendance) {
                await Attendance.findOneAndUpdate(
                    {
                        student: item.studentId,
                        class: classId,
                        date: selectedDate
                    },
                    {
                        $set: {
                            status: item.status,
                            instructor: req.instructor._id
                        }
                    },
                    {
                        upsert: true,
                        new: true,
                        runValidators: true
                    }
                );
            }

            res.json({
                message: "Attendance saved successfully"
            });

        } catch (error) {
            res.status(500).json({
                message: "Could not save attendance",
                error: error.message
            });
        }
    }
);

// ==================================
// STUDENT: VIEW OWN ATTENDANCE
// ==================================

router.get(
    "/my-attendance",
    verifyUser,
    async (req, res) => {
        try {
            if (req.user.role !== "student") {
                return res.status(403).json({
                    message: "Only students can view this attendance"
                });
            }

            const records = await Attendance.find({
                student: req.user._id
            })
                .populate("class", "name")
                .sort({ date: -1 });

            const total = records.length;

            const present = records.filter(
                item => item.status === "Present"
            ).length;

            const absent = records.filter(
                item => item.status === "Absent"
            ).length;

            const percentage = total > 0
                ? ((present / total) * 100).toFixed(2)
                : "0.00";

            res.json({
                totalClasses: total,
                present,
                absent,
                percentage,
                records
            });

        } catch (error) {
            res.status(500).json({
                message: "Could not load attendance",
                error: error.message
            });
        }
    }
);

// ==================================
// EXPORT ROUTER
// ==================================

module.exports = router;
