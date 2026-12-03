const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema({
    assignmentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Assignment",
        required: true
    },
    studentName: {
        type: String,
        required: true
    },
    studentEmail: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ""
    },
    fileName: {
        type: String,
        required: true
    },
    filePath: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ["Submitted", "Reviewed"],
        default: "Submitted"
    }
}, { timestamps: true });

module.exports = mongoose.model("Submission", submissionSchema);