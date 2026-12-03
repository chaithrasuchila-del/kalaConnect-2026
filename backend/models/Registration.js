
const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema({

    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Class",
        required: true
    }

}, { timestamps: true });

// Prevent a student from registering twice for the same class
registrationSchema.index(
    { student: 1, class: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "Registration",
    registrationSchema
);
