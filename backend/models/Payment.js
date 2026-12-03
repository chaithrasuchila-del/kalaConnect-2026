
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({

    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Class",
        required: true
    },

    amount: {
        type: Number,
        required: true,
        min: 0
    },

    transactionId: {
        type: String,
        required: true,
        trim: true
    },

    status: {
        type: String,
        enum: ["Pending", "Approved", "Rejected"],
        default: "Pending"
    },

    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },

    verifiedAt: {
        type: Date
    }

}, { timestamps: true });

// Prevent duplicate payment submissions for the same UTR
paymentSchema.index(
    { transactionId: 1 },
    { unique: true }
);

module.exports = mongoose.model("Payment", paymentSchema);
