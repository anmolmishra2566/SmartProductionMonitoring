const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

console.log("AUTH ROUTES FILE LOADED");


// ===============================
// REGISTER USER
// ===============================

router.post("/register", async (req, res) => {

    try {

        const {
            name,
            email,
            password
        } = req.body;


        // Check required fields
        if (!name || !email || !password) {

            return res.status(400).json({
                message: "Please provide name, email and password"
            });

        }


        // Check if user already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {

            return res.status(400).json({
                message: "User already exists"
            });

        }


        // Hash password
        const hashedPassword = await bcrypt.hash(
            password,
            10
        );


        // Create user
        const user = await User.create({

            name,

            email,

            password: hashedPassword,

            // Public registration always creates a least-privilege account.
            // An untrusted client must never choose its own privileged role.
            role: "OPERATOR"

        });


        res.status(201).json({

            message: "User registered successfully",

            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }

        });


    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Server error"
        });

    }

});


// ===============================
// LOGIN USER
// ===============================

router.post("/login", async (req, res) => {

    try {

        const {
            email,
            password
        } = req.body;


        // Check fields
        if (!email || !password) {

            return res.status(400).json({
                message: "Please provide email and password"
            });

        }


        // Find user
        const user = await User.findOne({ email });

        if (!user) {

            return res.status(401).json({
                message: "Invalid email or password"
            });

        }


        // Compare password
        const isPasswordCorrect =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!isPasswordCorrect) {

            return res.status(401).json({
                message: "Invalid email or password"
            });

        }


        // Create JWT token
        const token = jwt.sign(

            {
                userId: user._id,
                role: user.role
            },

            process.env.JWT_SECRET,

            {
                expiresIn: "1d"
            }

        );


        res.json({

            message: "Login successful",

            token,

            user: {

                id: user._id,

                name: user.name,

                email: user.email,

                role: user.role

            }

        });


    } catch (error) {

        console.error(error);

        res.status(500).json({
            message: "Server error"
        });

    }

});


// ===============================
// PROTECTED PROFILE
// ===============================

router.get(
    "/profile",
    protect,
    (req, res) => {

        res.json({

            message: "You accessed a protected route",

            user: req.user

        });

    }
);


// ===============================
// ADMIN ONLY PROFILE
// ===============================

router.get(
    "/admin-profile",
    protect,
    authorize("ADMIN"),
    (req, res) => {

        res.json({

            message: "Welcome Admin",

            user: req.user

        });

    }
);


module.exports = router;