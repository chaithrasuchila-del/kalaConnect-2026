
const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

const router = express.Router();

const Instructor = require("../models/Instructor");
const User = require("../models/User");

// =====================================
// VERIFY APPROVED INSTRUCTOR
// =====================================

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

        req.user = user;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }
}

// =====================================
// GET OWN INSTRUCTOR PROFILE
// =====================================

router.get("/my-profile", verifyInstructor, async (req, res) => {
    try {
        const instructor = await Instructor.findOne({
            user: req.user._id
        });

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor profile not found. Please contact Admin."
            });
        }

        res.json(instructor);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// =====================================
// UPDATE CLASS FEE
// =====================================

router.put("/my-fee", verifyInstructor, async (req, res) => {
    try {
        const { classFee } = req.body;

        if (
            classFee === undefined ||
            classFee === null ||
            classFee === "" ||
            !Number.isFinite(Number(classFee)) ||
            Number(classFee) <= 0
        ) {
            return res.status(400).json({
                message: "Please enter a valid class fee."
            });
        }

        const instructor = await Instructor.findOne({
            user: req.user._id
        });

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor profile not found."
            });
        }

        instructor.classFee = Number(classFee);
        await instructor.save();

        res.json({
            message: "Class fee updated successfully.",
            classFee: instructor.classFee
        });

    } catch (error) {
        console.error("Update class fee error:", error);

        res.status(500).json({
            message: "Failed to update class fee."
        });
    }
});

// =====================================
// UPDATE UPI PAYMENT DETAILS
// =====================================

router.put("/my-payment-details", verifyInstructor, async (req, res) => {
    try {
        const { upiId } = req.body;

        if (!upiId || !upiId.trim()) {
            return res.status(400).json({
                message: "Please enter your UPI ID."
            });
        }

        const validUpi = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;

        if (!validUpi.test(upiId.trim())) {
            return res.status(400).json({
                message: "Please enter a valid UPI ID."
            });
        }

        const instructor = await Instructor.findOne({
            user: req.user._id
        });

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor profile not found."
            });
        }

        instructor.upiId = upiId.trim();
        await instructor.save();

        res.json({
            message: "UPI ID updated successfully.",
            upiId: instructor.upiId
        });

    } catch (error) {
        console.error("Update UPI details error:", error);

        res.status(500).json({
            message: "Failed to update UPI details."
        });
    }
});

// =====================================
// GET ALL INSTRUCTOR PROFILES
// =====================================

router.get("/", async (req, res) => {
    try {
        const instructors = await Instructor.find().sort({
            createdAt: -1
        });

        res.json(instructors);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// =====================================
// GET INSTRUCTOR BY ID
// =====================================

router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid instructor ID"
            });
        }

        const instructor = await Instructor.findById(req.params.id);

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor not found"
            });
        }

        res.json(instructor);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
