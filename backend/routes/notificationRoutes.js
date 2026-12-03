
const express = require("express");
const jwt = require("jsonwebtoken");
const Notification = require("../models/Notification");

const router = express.Router();

// Verify logged-in user
async function verifyUser(req, res, next) {
    try {
        const token = req.headers.authorization?.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Login required"
            });
        }

        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid token"
        });
    }
}

// Get logged-in student's notifications
router.get("/my-notifications", verifyUser, async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({
                message: "Students only"
            });
        }

        const notifications = await Notification.find({
            student: req.user.userId
        })
            .populate("class", "name")
            .sort({ createdAt: -1 });

        res.json(notifications);

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Mark notification as read
router.put("/read/:id", verifyUser, async (req, res) => {
    try {
        if (req.user.role !== "student") {
            return res.status(403).json({
                message: "Students only"
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                student: req.user.userId
            },
            {
                isRead: true
            },
            {
                returnDocument: "after"
            }
        );

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.json({
            message: "Notification marked as read",
            notification
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;
