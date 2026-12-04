
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const readline = require("readline");

const User = require("./models/User");

dotenv.config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function ask(question) {
    return new Promise(resolve => {
        rl.question(question, resolve);
    });
}

async function createAdmin() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Connected Successfully");

        const email = (await ask("Enter admin email: "))
            .trim().toLowerCase();

        const password = await ask("Enter a new admin password: ");

        if (!email || password.length < 8) {
            throw new Error("Enter an email and a password of at least 8 characters.");
        }

        let admin = await User.findOne({ email });

        if (admin && admin.role !== "admin") {
            throw new Error(
                "This email belongs to a non-admin account. Choose another email."
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        if (admin) {
            admin.password = hashedPassword;
            admin.isApproved = true;
            await admin.save();
            console.log("Existing admin password updated!");
        } else {
            admin = new User({
                name: "KalaConnect Admin",
                email,
                password: hashedPassword,
                phone: "9999999999",
                city: "Dakshina Kannada",
                role: "admin",
                isApproved: true
            });

            await admin.save();
            console.log("Admin account created successfully!");
        }

        console.log("Admin email:", email);

    } catch (error) {
        console.error("ERROR:", error.message);
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

createAdmin();
