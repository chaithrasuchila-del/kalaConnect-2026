require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const hashedPassword = await bcrypt.hash("Admin@123", 10);

        const admin = new User({
            name: "KalaConnect Admin",
            email: "admin@kalaconnect.com",
            password: hashedPassword,
            phone: "9876543210",
            city: "Dakshina Kannada",
            role: "admin",
            isApproved: true
        });

        await admin.save();

        console.log("Admin account created successfully!");

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();