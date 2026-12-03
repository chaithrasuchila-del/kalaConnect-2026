
const mongoose = require("mongoose");

const assignmentSubmissionSchema = new mongoose.Schema({

    assignment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Assignment",
        required: true
    },

    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    fileUrl: {
        type: String,
        required: true
    },

    originalFileName: {
        type: String,
        required: true
    },

    submittedAt: {
        type: Date,
        default: Date.now
    },

    status: {
        type: String,
        enum: ["Submitted", "Reviewed"],
        default: "Submitted"
    },

    rating: {
        type: Number,
        min: 1,
        max: 5,
        default: null
    },

    comment: {
        type: String,
        default: ""
    }

}, {
    timestamps: true
});

module.exports = mongoose.model(
    "AssignmentSubmission",
    assignmentSubmissionSchema
);
