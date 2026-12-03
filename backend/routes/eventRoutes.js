
const express = require("express");
const jwt = require("jsonwebtoken");

const Event = require("../models/Event");
const User = require("../models/User");

const router = express.Router();

// ========================================
// VERIFY LOGIN
// ========================================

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

// ========================================
// VERIFY APPROVED INSTRUCTOR
// ========================================

async function verifyInstructor(req, res, next) {
    try {
        if (req.user.role !== "instructor") {
            return res.status(403).json({
                message: "Instructors only"
            });
        }

        const instructor = await User.findById(req.user.userId);

        if (!instructor || !instructor.isApproved) {
            return res.status(403).json({
                message: "Your instructor account is not approved"
            });
        }

        next();

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
}

// ========================================
// INSTRUCTOR ADDS EVENT
// ========================================

router.post(
    "/create",
    verifyUser,
    verifyInstructor,
    async (req, res) => {

        try {

            const {
                title,
                description,
                date,
                time,
                venue,
                totalSeats
            } = req.body;

            if (
                !title ||
                !description ||
                !date ||
                !time ||
                !venue ||
                totalSeats === undefined
            ) {
                return res.status(400).json({
                    message: "Please fill all event details"
                });
            }

            const seats = Number(totalSeats);
            const eventDate = new Date(date);

            if (!Number.isInteger(seats) || seats < 1) {
                return res.status(400).json({
                    message: "Enter a valid number of seats"
                });
            }

            if (isNaN(eventDate.getTime())) {
                return res.status(400).json({
                    message: "Enter a valid event date"
                });
            }

            const event = await Event.create({

                title,
                description,
                date: eventDate,
                time,
                venue,
                totalSeats: seats,
                availableSeats: seats,
                createdBy: req.user.userId

            });

            res.status(201).json({
                message: "Event created successfully",
                event
            });

        } catch (error) {

            res.status(500).json({
                message: error.message
            });

        }

    }
);

// ========================================
// STUDENTS VIEW ALL EVENTS
// ========================================

router.get("/", async (req, res) => {

    try {

        const events = await Event.find()
            .sort({ date: 1 });

        res.json(events);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// ========================================
// STUDENT BOOKS EVENT
// ========================================

router.post("/book/:id", verifyUser, async (req, res) => {

    try {

        if (req.user.role !== "student") {
            return res.status(403).json({
                message: "Only students can book events"
            });
        }

        // Atomically add the student and reduce available seats.
        // This prevents duplicate bookings and overbooking.

        const event = await Event.findOneAndUpdate(

            {
                _id: req.params.id,
                availableSeats: { $gt: 0 },
                bookings: { $ne: req.user.userId }
            },

            {
                $addToSet: {
                    bookings: req.user.userId
                },
                $inc: {
                    availableSeats: -1
                }
            },

            {
                returnDocument: "after"
            }

        );

        if (!event) {

            const existingEvent = await Event.findById(req.params.id);

            if (!existingEvent) {
                return res.status(404).json({
                    message: "Event not found"
                });
            }

            if (existingEvent.bookings.some(
                id => id.toString() === req.user.userId
            )) {
                return res.status(400).json({
                    message: "You have already booked this event"
                });
            }

            if (existingEvent.availableSeats <= 0) {
                return res.status(400).json({
                    message: "Sorry, this event is fully booked"
                });
            }

            return res.status(400).json({
                message: "Unable to book this event"
            });

        }

        res.json({
            message: "Event booked successfully!",
            event
        });

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// ========================================
// STUDENT VIEWS OWN BOOKINGS
// ========================================

router.get("/my-bookings", verifyUser, async (req, res) => {

    try {

        if (req.user.role !== "student") {
            return res.status(403).json({
                message: "Students only"
            });
        }

        const events = await Event.find({
            bookings: req.user.userId
        }).sort({ date: 1 });

        const bookings = events.map(event => ({
            event: event
        }));

        res.json(bookings);

    } catch (error) {

        res.status(500).json({
            message: error.message
        });

    }

});

// ========================================
// INSTRUCTOR VIEWS OWN EVENTS
// ========================================

router.get(
    "/my-events",
    verifyUser,
    verifyInstructor,
    async (req, res) => {

        try {

            const events = await Event.find({
                createdBy: req.user.userId
            })
                .populate("bookings", "name email")
                .sort({ date: 1 });

            res.json(events);

        } catch (error) {

            res.status(500).json({
                message: error.message
            });

        }

    }
);

module.exports = router;
