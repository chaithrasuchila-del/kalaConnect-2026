
const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();

const Payment = require("../models/Payment");
const User = require("../models/User");
const Class = require("../models/Class");
const Registration = require("../models/Registration");
const Instructor = require("../models/Instructor");

// =====================================
// VERIFY STUDENT
// =====================================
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
                message: "Only students can access payments."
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
// SUBMIT STUDENT PAYMENT
// =====================================
router.post("/submit/:classId", verifyStudent, async (req, res) => {
    try {
        const { transactionId } = req.body;

        // Validate transaction ID
        if (
            typeof transactionId !== "string" ||
            !transactionId.trim()
        ) {
            return res.status(400).json({
                message: "Please enter your UPI transaction ID."
            });
        }

        const cleanTransactionId = transactionId.trim();

        if (cleanTransactionId.length < 6) {
            return res.status(400).json({
                message: "Please enter a valid transaction ID."
            });
        }

        // Find class
        if (!require("mongoose").Types.ObjectId.isValid(req.params.classId)) {
            return res.status(400).json({
                message: "Invalid class ID."
            });
        }

        const classItem = await Class.findById(req.params.classId);

        if (!classItem) {
            return res.status(404).json({
                message: "Class not found."
            });
        }

        // Check student registration
        const registration = await Registration.findOne({
            student: req.user._id,
            class: classItem._id
        });

        if (!registration) {
            return res.status(403).json({
                message: "Please register for this class first."
            });
        }

        // Find instructor profile
        const instructor = await Instructor.findOne({
            user: classItem.instructor
        });

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor profile not found."
            });
        }

        // Check UPI details
        if (!instructor.upiId) {
            return res.status(400).json({
                message: "Instructor UPI details are not available."
            });
        }

        // Get class fee
        const amount = Number(instructor.classFee);

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Class fee has not been set by the instructor."
            });
        }

        // Prevent another pending or approved payment
        const existingPayment = await Payment.findOne({
            student: req.user._id,
            class: classItem._id,
            status: { $in: ["Pending", "Approved"] }
        });

        if (existingPayment) {
            return res.status(409).json({
                message:
                    existingPayment.status === "Approved"
                        ? "Your payment is already approved."
                        : "Your payment is already submitted and awaiting verification."
            });
        }

        // Prevent duplicate transaction ID
        const duplicateTransaction = await Payment.findOne({
            transactionId: cleanTransactionId
        });

        if (duplicateTransaction) {
            return res.status(409).json({
                message: "This transaction ID has already been submitted."
            });
        }

        // Create payment
        const payment = new Payment({
            student: req.user._id,
            class: classItem._id,
            amount: amount,
            transactionId: cleanTransactionId,
            status: "Pending"
        });

        await payment.save();

        res.status(201).json({
            message: "Payment submitted successfully. Await admin verification.",
            payment
        });

    } catch (error) {
        console.error("Payment submission error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "This transaction ID has already been submitted."
            });
        }

        res.status(500).json({
            message: "Payment submission failed."
        });
    }
});

// =====================================
// GET STUDENT PAYMENT HISTORY
// =====================================
router.get("/my-payments", verifyStudent, async (req, res) => {
    try {
        const payments = await Payment.find({
            student: req.user._id
        })
        .populate("class", "name")
        .sort({ createdAt: -1 });

        res.json(payments);

    } catch (error) {
        console.error("My payments error:", error);

        res.status(500).json({
            message: "Unable to fetch payment history."
        });
    }
});

module.exports = router;
