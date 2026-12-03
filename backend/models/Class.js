const mongoose = require("mongoose");

const classSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },

    description: {
        type: String,
        required: true
    },

    instructorName: {
        type: String,
        required: true,
        trim: true
    },

    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Instructor",
        default: null
    },

    classDate: {
        type: Date,
        required: true
    },

    startTime: {
        type: String,
        required: true
    },

    endTime: {
        type: String,
        required: true
    },

    meetingLink: {
        type: String,
        default: ""
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Class", classSchema);