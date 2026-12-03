
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const User = require("./models/User");

dotenv.config();

async function createInstructor() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const hashedPassword = await bcrypt.hash(
            "Anitha@123",
            10
        );

        const existingUser = await User.findOne({
            email: "anitha@gmail.com"
        });

        if (existingUser) {
            console.log("This email is already registered.");
            return;
        }

        const instructor = new User({
            name: "SHASHIKALA K",
            email: "Shashikayyur@gmail.com",
            password:"Shashi12@",
            phone: "9481141379",
            city: "Dakshina Kannada",
            role: "instructor"
        });

        await instructor.save();

        console.log("Instructor account created successfully!");

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

createInstructor();
