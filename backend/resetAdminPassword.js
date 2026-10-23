
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function resetAdminPassword() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected successfully");

        const email = "admin@production.com";
        const newPassword = "Admin@12345";

        const user = await User.findOne({ email });

        if (!user) {
            console.log("Admin user not found:", email);
            return;
        }

        if (user.role !== "ADMIN") {
            console.log("The specified user does not have the ADMIN role.");
            return;
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        console.log("Admin password reset successfully.");
        console.log("Email:", email);
        console.log("New password:", newPassword);
    } catch (error) {
        console.error("Password reset failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
}

resetAdminPassword();
