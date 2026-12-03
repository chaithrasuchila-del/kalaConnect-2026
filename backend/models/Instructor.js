const mongoose = require("mongoose");

const instructorSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true
    },
    phone: { type: String, required: true },
    specialization: { type: String, required: true },
    experience: { type: Number, default: 0 },
    qualification: { type: String },
    bio: { type: String },

    classFee: { type: Number, default: 0, min: 0 },
    upiId: { type: String, trim: true, default: "" }

}, { timestamps: true });

module.exports = mongoose.model("Instructor", instructorSchema);