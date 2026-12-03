
const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();

const Assignment = require("../models/Assignment");
const Instructor = require("../models/Instructor");
const User = require("../models/User");
const Class = require("../models/Class");

// Verify approved instructor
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

// Create assignment
router.post("/add", verifyInstructor, async (req, res) => {
    try {
        const { title, description, className, dueDate, fileUrl } = req.body;

        if (!title || !description || !className || !dueDate) {
            return res.status(400).json({
                message: "Please fill all required fields."
            });
        }

        // Check whether this class belongs to the instructor
        const classData = await Class.findOne({
            name: className,
            instructor: req.instructor._id
        });

        if (!classData) {
            return res.status(403).json({
                message: "You can only create assignments for your own classes."
            });
        }

        const assignment = new Assignment({
            title,
            description,
            className,
            instructor: req.instructor._id,
            dueDate,
            fileUrl: fileUrl || ""
        });

        await assignment.save();

        res.status(201).json({
            message: "Assignment created successfully!",
            assignment
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// Get assignments for students
router.get("/", async (req, res) => {
    try {
        const assignments = await Assignment.find()
            .populate("instructor", "name");

        res.json(assignments);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Get assignments created by logged-in instructor
router.get("/my-assignments", verifyInstructor, async (req, res) => {
    try {
        const assignments = await Assignment.find({
            instructor: req.instructor._id
        });

        res.json(assignments);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
