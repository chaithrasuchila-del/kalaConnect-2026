
const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();

const Class = require("../models/Class");
const Instructor = require("../models/Instructor");
const User = require("../models/User");
const Registration = require("../models/Registration");
const Notification = require("../models/Notification");

// ==================================
// VERIFY APPROVED INSTRUCTOR
// ==================================

async function verifyInstructor(req, res, next) {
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

        if (!user || user.role !== "instructor") {
            return res.status(403).json({
                message: "Only instructors can access this feature"
            });
        }

        if (!user.isApproved) {
            return res.status(403).json({
                message: "Your instructor account is not approved"
            });
        }

        const instructor = await Instructor.findOne({
            user: user._id
        });

        if (!instructor) {
            return res.status(404).json({
                message: "Instructor profile not found"
            });
        }

        req.user = user;
        req.instructor = instructor;

        next();

    } catch (error) {
        console.error("Instructor verification error:", error);

        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

// ==================================
// VALIDATE CLASS SCHEDULE
// ==================================

function validSchedule(classDate, startTime, endTime) {
    if (!classDate || !startTime || !endTime) {
        return false;
    }

    const date = new Date(classDate);

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (isNaN(date.getTime())) {
        return false;
    }

    if (
        !timePattern.test(startTime) ||
        !timePattern.test(endTime)
    ) {
        return false;
    }

    return startTime < endTime;
}

// ==================================
// SEND CLASS NOTIFICATIONS
// ==================================

async function sendClassNotifications(classItem, message) {
    const registrations = await Registration.find({
        class: classItem._id
    });

    if (registrations.length === 0) {
        console.log("No registered students to notify.");
        return;
    }

    const notifications = registrations.map(registration => ({
        student: registration.student,
        class: classItem._id,
        title: "Class Schedule Notification",
        message: message
    }));

    await Notification.insertMany(notifications);

    console.log("Class notifications sent successfully.");
}

// ==================================
// ADD NEW CLASS
// ==================================

router.post("/add", verifyInstructor, async (req, res) => {
    try {
        const {
            name,
            description,
            classDate,
            startTime,
            endTime,
            meetingLink
        } = req.body;

        if (!name || !description) {
            return res.status(400).json({
                message: "Class name and description are required"
            });
        }

        if (!validSchedule(classDate, startTime, endTime)) {
            return res.status(400).json({
                message: "Please provide a valid date and time"
            });
        }

        const newClass = new Class({
            name,
            description,
            instructorName: req.instructor.name,
            instructor: req.instructor._id,
            classDate: new Date(classDate),
            startTime,
            endTime,
            meetingLink: meetingLink || ""
        });

        await newClass.save();

        await sendClassNotifications(
            newClass,
            `${newClass.name} class is scheduled for ${newClass.classDate.toDateString()} from ${newClass.startTime} to ${newClass.endTime}.`
        );

        res.status(201).json({
            message: "Class added successfully",
            class: newClass
        });

    } catch (error) {
        console.error("Add class error:", error);

        res.status(500).json({
            message: "Failed to add class",
            error: error.message
        });
    }
});

// ==================================
// GET ALL CLASSES
// ==================================

router.get("/", async (req, res) => {
    try {
        const classes = await Class.find()
            .populate("instructor", "name email specialization")
            .sort({
                classDate: 1,
                startTime: 1
            });

        res.json(classes);

    } catch (error) {
        console.error("Get classes error:", error);

        res.status(500).json({
            message: "Failed to fetch classes"
        });
    }
});

// ==================================
// GET LOGGED-IN INSTRUCTOR'S CLASSES
// INCLUDING REGISTERED STUDENT COUNT
// ==================================

router.get("/my-classes", verifyInstructor, async (req, res) => {
    try {
        const classes = await Class.find({
            instructor: req.instructor._id
        })
        .populate("instructor", "name email specialization")
        .sort({
            classDate: 1,
            startTime: 1
        });

        const classesWithStudentCount = await Promise.all(
            classes.map(async (classItem) => {

                const registeredStudentsCount =
                    await Registration.countDocuments({
                        class: classItem._id
                    });

                return {
                    ...classItem.toObject(),
                    registeredStudentsCount
                };
            })
        );

        res.json(classesWithStudentCount);

    } catch (error) {
        console.error("My classes error:", error);

        res.status(500).json({
            message: "Failed to fetch your classes"
        });
    }
});

// ==================================
// UPDATE CLASS DATE AND TIME
// ==================================

router.put("/schedule/:id", verifyInstructor, async (req, res) => {
    try {
        const {
            classDate,
            startTime,
            endTime
        } = req.body;

        if (!validSchedule(classDate, startTime, endTime)) {
            return res.status(400).json({
                message: "Please provide a valid date and time"
            });
        }

        const classItem = await Class.findOne({
            _id: req.params.id,
            instructor: req.instructor._id
        });

        if (!classItem) {
            return res.status(404).json({
                message: "Class not found or you are not authorized"
            });
        }

        classItem.classDate = new Date(classDate);
        classItem.startTime = startTime;
        classItem.endTime = endTime;

        await classItem.save();

        const message = `${classItem.name} class is scheduled for ${classItem.classDate.toDateString()} from ${classItem.startTime} to ${classItem.endTime}.`;

        await sendClassNotifications(classItem, message);

        res.json({
            message: "Class schedule updated and students notified successfully",
            class: classItem
        });

    } catch (error) {
        console.error("Schedule update error:", error);

        res.status(500).json({
            message: "Failed to update class schedule",
            error: error.message
        });
    }
});

// ==================================
// UPDATE GOOGLE MEET LINK
// ==================================

router.put("/meeting-link/:id", verifyInstructor, async (req, res) => {
    try {
        const { meetingLink } = req.body;

        if (meetingLink && !/^https:\/\/.+/i.test(meetingLink)) {
            return res.status(400).json({
                message: "Please enter a valid HTTPS meeting link"
            });
        }

        const classItem = await Class.findOne({
            _id: req.params.id,
            instructor: req.instructor._id
        });

        if (!classItem) {
            return res.status(404).json({
                message: "Class not found or you are not authorized"
            });
        }

        classItem.meetingLink = meetingLink || "";

        await classItem.save();

        res.json({
            message: "Meeting link updated successfully",
            class: classItem
        });

    } catch (error) {
        console.error("Meeting link update error:", error);

        res.status(500).json({
            message: "Failed to update meeting link",
            error: error.message
        });
    }
});

// ==================================
// STUDENT: REGISTER FOR A CLASS
// ==================================

router.post("/register/:classId", async (req, res) => {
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

        if (!user || user.role !== "student") {
            return res.status(403).json({
                message: "Only students can register for classes"
            });
        }

        const classItem = await Class.findById(
            req.params.classId
        );

        if (!classItem) {
            return res.status(404).json({
                message: "Class not found"
            });
        }

        const existing = await Registration.findOne({
            student: user._id,
            class: classItem._id
        });

        if (existing) {
            return res.status(409).json({
                message: "You have already registered for this class"
            });
        }

        const registration = new Registration({
            student: user._id,
            class: classItem._id
        });

        await registration.save();

        res.status(201).json({
            message: "Class registration successful",
            registration
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You have already registered for this class"
            });
        }

        console.error("Class registration error:", error);

        res.status(500).json({
            message: "Registration failed",
            error: error.message
        });
    }
});

// ========================================
// GET STUDENT'S SELECTED CLASS
// ========================================

router.get("/my-registrations", async (req, res) => {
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

        if (!user || user.role !== "student") {
            return res.status(403).json({
                message: "Only students can view their registered classes"
            });
        }

        if (!user.selectedClass) {
            return res.status(400).json({
                message: "No class selected for your account. Please update your class selection."
            });
        }

        const classItem = await Class.findOne({
            name: user.selectedClass
        });

        if (!classItem) {
            return res.status(404).json({
                message: "Selected class not found"
            });
        }

        const registrations = await Registration.find({
            student: user._id,
            class: classItem._id
        }).populate("class");

        res.status(200).json(registrations);

    } catch (error) {
        console.error("My registrations error:", error);

        res.status(500).json({
            message: "Unable to load registered classes",
            error: error.message
        });
    }
});

module.exports = router;
