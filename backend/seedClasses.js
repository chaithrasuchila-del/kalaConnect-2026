const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Class = require("./models/Class");

dotenv.config();

const classes = [
    {
        name: "Craft",
        description: "Explore creativity through handmade crafts and beautiful artistic projects.",
        instructorName: "Chaithra.s"
    },
    {
        name: "Bharatanatyam",
        description: "Learn classical dance, expressions, rhythm, and traditional movements.",
        instructorName: "Manasa"
    },
    {
        name: "Singing",
        description: "Improve your voice, musical rhythm, and singing skills.",
        instructorName: "Sashikala"
    }
];

async function seedClasses() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        for (const classData of classes) {
            await Class.updateOne(
                { name: classData.name },
                { $set: classData },
                { upsert: true }
            );
        }

        console.log("Three classes added successfully!");
    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

seedClasses();