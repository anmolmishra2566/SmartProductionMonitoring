
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function resetAdminPassword() {
    try {
        const newPassword = process.env.ADMIN_RESET_PASSWORD;

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from .env");
        }

        if (!newPassword) {
            throw new Error("ADMIN_RESET_PASSWORD is missing from .env");
        }

        if (newPassword.length < 12) {
            throw new Error("Password must contain at least 12 characters");
        }

        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected successfully");

        const email = "admin@production.com";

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

    } catch (error) {
        console.error("Password reset failed:", error.message);
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
}

resetAdminPassword();
