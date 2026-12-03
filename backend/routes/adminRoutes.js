
const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Instructor = require("../models/Instructor");
const Payment = require("../models/Payment");

const router = express.Router();

// =====================================
// ADMIN AUTHENTICATION
// =====================================
async function verifyAdmin(req, res, next) {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Access denied. Please login."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const admin = await User.findById(decoded.userId);

        if (!admin || admin.role !== "admin") {
            return res.status(403).json({
                message: "Only admin can access this page."
            });
        }

        req.admin = admin;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired token."
        });
    }
}

// =====================================
// GET PENDING INSTRUCTOR REQUESTS
// =====================================
router.get("/pending-instructors", verifyAdmin, async (req, res) => {
    try {
        const instructors = await User.find({
            role: "instructor",
            isApproved: false
        }).select("-password");

        res.json(instructors);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// =====================================
// APPROVE INSTRUCTOR
// =====================================
router.put("/approve/:id", verifyAdmin, async (req, res) => {
    try {
        const instructor = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                role: "instructor"
            },
            {
                isApproved: true
            },
            {
                new: true
            }
        ).select("-password");

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor not found."
            });
        }

        res.json({
            message: "Instructor approved successfully!",
            instructor
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// =====================================
// REJECT INSTRUCTOR
// =====================================
router.put("/reject/:id", verifyAdmin, async (req, res) => {
    try {
        const instructor = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                role: "instructor"
            },
            {
                isApproved: false
            },
            {
                new: true
            }
        ).select("-password");

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor not found."
            });
        }

        res.json({
            message: "Instructor rejected successfully!"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// =====================================
// ADMIN ADDS OR UPDATES INSTRUCTOR
// =====================================
router.post("/add-instructor", verifyAdmin, async (req, res) => {
    let newUser = null;

    try {
        const {
            name,
            email,
            password,
            phone,
            city,
            specialization,
            experience,
            qualification,
            bio
        } = req.body;

        if (
            !name ||
            !email ||
            !phone ||
            !city ||
            !specialization
        ) {
            return res.status(400).json({
                message: "Please fill all required fields."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        let user = await User.findOne({
            email: normalizedEmail
        });

        if (user) {

            if (user.role !== "instructor") {
                return res.status(400).json({
                    message: "This email belongs to a non-instructor account."
                });
            }

            user.isApproved = true;
            await user.save();

        } else {

            if (!password || password.length < 6) {
                return res.status(400).json({
                    message: "Password must contain at least 6 characters for a new instructor."
                });
            }

            const hashedPassword = await bcrypt.hash(password, 10);

            newUser = await User.create({
                name: name.trim(),
                email: normalizedEmail,
                password: hashedPassword,
                phone: phone.trim(),
                city: city.trim(),
                role: "instructor",
                isApproved: true
            });

            user = newUser;
        }

        let instructor = await Instructor.findOne({
            user: user._id
        });

        if (!instructor) {

            instructor = await Instructor.create({
                user: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                specialization: specialization.trim(),
                experience: Number(experience) || 0,
                qualification: qualification || "",
                bio: bio || ""
            });

        } else {

            instructor.name = user.name;
            instructor.email = user.email;
            instructor.phone = user.phone;
            instructor.specialization = specialization.trim();
            instructor.experience = Number(experience) || 0;
            instructor.qualification = qualification || "";
            instructor.bio = bio || "";

            await instructor.save();
        }

        res.status(201).json({
            message: "Instructor approved and profile saved successfully!",
            instructor
        });

    } catch (error) {

        if (newUser) {
            await User.findByIdAndDelete(newUser._id);
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "An instructor with this email already exists."
            });
        }

        console.error("Add instructor error:", error);

        res.status(500).json({
            message: error.message
        });
    }
});

// =====================================
// GET ALL INSTRUCTOR PROFILES
// =====================================
router.get("/all-instructors", verifyAdmin, async (req, res) => {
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
// GET PENDING STUDENT PAYMENTS
// =====================================
router.get("/pending-payments", verifyAdmin, async (req, res) => {
    try {
        const payments = await Payment.find({
            status: "Pending"
        })
        .populate("student", "name email phone")
        .populate("class", "name")
        .sort({ createdAt: -1 });

        res.json(payments);

    } catch (error) {
        console.error("Fetch pending payments error:", error);

        res.status(500).json({
            message: "Unable to fetch pending payments."
        });
    }
});

// =====================================
// APPROVE STUDENT PAYMENT
// =====================================
router.put("/approve-payment/:id", verifyAdmin, async (req, res) => {
    try {
        const payment = await Payment.findOne({
            _id: req.params.id,
            status: "Pending"
        });

        if (!payment) {
            return res.status(404).json({
                message: "Pending payment not found. It may already be processed."
            });
        }

        // Admin should verify the actual UPI transaction
        // before approving this payment.

        payment.status = "Approved";
        payment.verifiedBy = req.admin._id;
        payment.verifiedAt = new Date();

        await payment.save();

        res.json({
            message: "Payment approved successfully!",
            payment
        });

    } catch (error) {
        console.error("Approve payment error:", error);

        res.status(500).json({
            message: "Unable to approve payment."
        });
    }
});

// =====================================
// REJECT STUDENT PAYMENT
// =====================================
router.put("/reject-payment/:id", verifyAdmin, async (req, res) => {
    try {
        const payment = await Payment.findOne({
            _id: req.params.id,
            status: "Pending"
        });

        if (!payment) {
            return res.status(404).json({
                message: "Pending payment not found. It may already be processed."
            });
        }

        payment.status = "Rejected";
        payment.verifiedBy = req.admin._id;
        payment.verifiedAt = new Date();

        await payment.save();

        res.json({
            message: "Payment rejected successfully!",
            payment
        });

    } catch (error) {
        console.error("Reject payment error:", error);

        res.status(500).json({
            message: "Unable to reject payment."
        });
    }
});

module.exports = router;
