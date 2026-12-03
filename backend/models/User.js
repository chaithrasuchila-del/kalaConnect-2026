
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        required: true
    },

    city: {
        type: String,
        required: true,
        trim: true
    },

    // Optional parent email for payment notifications
    parentEmail: {
        type: String,
        lowercase: true,
        trim: true,
        required: false,
        default: undefined
    },

    role: {
        type: String,
        enum: ["student", "instructor", "admin"],
        default: "student"
    },

    selectedClass: {
        type: String,
        enum: ["Bharatanatyam", "Craft", "Singing"],
        required: function () {
            return this.role === "student";
        }
    },

    isApproved: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
