
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Class = require("../models/Class");
const Registration = require("../models/Registration");

const router = express.Router();

// ========================================
// REGISTER API
// ========================================

router.post("/register", async (req, res) => {

    let createdUser = null;

    try {

        const {
            name,
            email,
            password,
            phone,
            city,
            role,
            selectedClass,
            parentEmail
        } = req.body;

        console.log("REGISTERED ROLE:", role);
        console.log("SELECTED CLASS:", selectedClass);

        // CHECK REQUIRED FIELDS
        if (!name || !email || !password || !phone || !city || !role) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        // CHECK ACCOUNT TYPE
        if (!["student", "instructor"].includes(role)) {
            return res.status(400).json({
                message: "Invalid account type"
            });
        }

        // CHECK PASSWORD
        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        // OPTIONAL PARENT EMAIL
        let normalizedParentEmail = undefined;

        if (role === "student" && parentEmail && parentEmail.trim()) {

            normalizedParentEmail = parentEmail.trim().toLowerCase();

            if (!emailRegex.test(normalizedParentEmail)) {
                return res.status(400).json({
                    message: "Please enter a valid parent email"
                });
            }
        }

        // CHECK DUPLICATE EMAIL
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // CHECK STUDENT CLASS SELECTION
        let classItem = null;

        if (role === "student") {

            const allowedClasses = [
                "Bharatanatyam",
                "Craft",
                "Singing"
            ];

            if (!selectedClass || !allowedClasses.includes(selectedClass)) {
                return res.status(400).json({
                    message: "Please select a valid class"
                });
            }

            classItem = await Class.findOne({
                name: selectedClass
            });

            if (!classItem) {
                return res.status(404).json({
                    message: "Selected class was not found"
                });
            }
        }

        // CREATE USER
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({

            name: name.trim(),

            email: normalizedEmail,

            password: hashedPassword,

            phone: phone.trim(),

            city: city.trim(),

            role: role,

            parentEmail: normalizedParentEmail,

            selectedClass: role === "student"
                ? selectedClass
                : undefined,

            isApproved: role === "student"

        });

        await newUser.save();

        createdUser = newUser;

        // AUTOMATICALLY REGISTER STUDENT
        if (role === "student") {

            const newRegistration = new Registration({
                student: newUser._id,
                class: classItem._id
            });

            await newRegistration.save();
        }

        return res.status(201).json({

            message: role === "instructor"
                ? "Instructor registration submitted. Please wait for approval."
                : `Student registration successful! You are registered for ${selectedClass}.`

        });

    } catch (error) {

        console.error("Registration error:", error);

        if (createdUser) {
            try {
                await User.deleteOne({
                    _id: createdUser._id
                });
            } catch (deleteError) {
                console.error(
                    "Unable to clean up incomplete registration:",
                    deleteError
                );
            }
        }

        return res.status(500).json({
            message: "Server error during registration"
        });
    }
});


// ========================================
// LOGIN API
// ========================================

router.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password"
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Authentication configuration error"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        console.log("LOGIN EMAIL:", email.trim().toLowerCase());
console.log("USER FOUND:", !!user);

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        console.log("LOGIN EMAIL FOUND:", !!user);
console.log("PASSWORD MATCH:", isMatch);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // INSTRUCTOR APPROVAL CHECK
        if (user.role === "instructor" && !user.isApproved) {
            return res.status(403).json({
                message: "Your instructor account is awaiting approval."
            });
        }

        // CREATE JWT TOKEN
        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        return res.status(200).json({

            message: "Login successful",

            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                city: user.city,
                role: user.role,
                selectedClass: user.selectedClass,
                isApproved: user.isApproved
            }

        });

    } catch (error) {

        console.error("Login error:", error);

        return res.status(500).json({
            message: "Server error during login"
        });
    }
});

module.exports = router;
