
const express = require("express");
const jwt = require("jsonwebtoken");

const Assignment = require("../models/Assignment");
const AssignmentSubmission = require("../models/AssignmentSubmission");
const User = require("../models/User");
const Instructor = require("../models/Instructor");
const upload = require("../middleware/upload");

const router = express.Router();

// STUDENT LOGIN VERIFICATION
async function verifyStudent(req, res, next) {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Please login first."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);

        if (!user || user.role !== "student") {
            return res.status(403).json({
                message: "Only students can submit assignments."
            });
        }

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }
}

// INSTRUCTOR LOGIN VERIFICATION
async function verifyInstructor(req, res, next) {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Please login first."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);

        if (!user || user.role !== "instructor" || !user.isApproved) {
            return res.status(403).json({
                message: "Only approved instructors can access this."
            });
        }

        const instructor = await Instructor.findOne({
            user: user._id
        });

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor profile not found."
            });
        }

        req.user = user;
        req.instructor = instructor;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }
}

// 1. STUDENT SUBMITS ASSIGNMENT
router.post(
    "/submit",
    verifyStudent,
    upload.single("assignmentFile"),
    async (req, res) => {
        try {
            const { assignmentId } = req.body;

            if (!assignmentId || !req.file) {
                return res.status(400).json({
                    message: "Please select an assignment and upload a file."
                });
            }

            const assignment = await Assignment.findById(assignmentId);

            if (!assignment) {
                return res.status(404).json({
                    message: "Assignment not found."
                });
            }

            const existingSubmission = await AssignmentSubmission.findOne({
                assignment: assignmentId,
                student: req.user._id
            });

            if (existingSubmission) {
                return res.status(409).json({
                    message: "You have already submitted this assignment."
                });
            }

            const submission = new AssignmentSubmission({
                assignment: assignmentId,
                student: req.user._id,
                fileUrl: "/uploads/assignments/" + req.file.filename,
                originalFileName: req.file.originalname
            });

            await submission.save();

            res.status(201).json({
                message: "Assignment submitted successfully!",
                submission
            });

        } catch (error) {
            console.error("Submission error:", error);

            res.status(500).json({
                message: "Error submitting assignment."
            });
        }
    }
);

// 2. INSTRUCTOR VIEWS SUBMISSIONS FOR OWN ASSIGNMENTS
router.get(
    "/instructor",
    verifyInstructor,
    async (req, res) => {
        try {
            const assignments = await Assignment.find({
                instructor: req.instructor._id
            }).select("_id");

            const assignmentIds = assignments.map(item => item._id);

            const submissions = await AssignmentSubmission.find({
                assignment: { $in: assignmentIds }
            })
            .populate("student", "name email")
            .populate("assignment", "title className dueDate")
            .sort({ submittedAt: -1 });

            res.json(submissions);

        } catch (error) {
            console.error("Fetch submissions error:", error);

            res.status(500).json({
                message: "Error fetching submissions."
            });
        }
    }
);

// 3. INSTRUCTOR GIVES RATING AND COMMENT
router.put(
    "/review/:id",
    verifyInstructor,
    async (req, res) => {
        try {
            const { rating, comment } = req.body;

            if (
                !Number.isInteger(rating) ||
                rating < 1 ||
                rating > 5
            ) {
                return res.status(400).json({
                    message: "Rating must be between 1 and 5."
                });
            }

            if (typeof comment !== "string" || !comment.trim()) {
                return res.status(400).json({
                    message: "Please enter a comment."
                });
            }

            const submission = await AssignmentSubmission.findById(req.params.id)
                .populate("assignment");

            if (!submission || !submission.assignment) {
                return res.status(404).json({
                    message: "Submission not found."
                });
            }

            if (
                submission.assignment.instructor.toString() !==
                req.instructor._id.toString()
            ) {
                return res.status(403).json({
                    message: "You cannot review another instructor's assignment."
                });
            }

            submission.rating = rating;
            submission.comment = comment.trim();
            submission.status = "Reviewed";

            await submission.save();

            res.json({
                message: "Rating and comment saved successfully!",
                submission
            });

        } catch (error) {
            console.error("Review error:", error);

            res.status(500).json({
                message: "Error saving review."
            });
        }
    }
);

// 4. STUDENT VIEWS OWN SUBMISSIONS AND FEEDBACK
router.get(
    "/my-submissions",
    verifyStudent,
    async (req, res) => {
        try {
            const submissions = await AssignmentSubmission.find({
                student: req.user._id
            })
            .populate("assignment", "title className dueDate")
            .sort({ submittedAt: -1 });

            res.json(submissions);

        } catch (error) {
            console.error("Student submissions error:", error);

            res.status(500).json({
                message: "Error fetching your submissions."
            });
        }
    }
);

module.exports = router;
