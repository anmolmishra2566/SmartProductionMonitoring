const jwt = require("jsonwebtoken");


// ================= JWT PROTECTION =================

const protect = (req, res, next) => {

    try {

        const authHeader = req.headers.authorization;

        if (!authHeader) {

            return res.status(401).json({
                message: "Not authorized. Please login."
            });

        }


        // Expected:
        // Bearer TOKEN

        const token = authHeader.split(" ")[1];

        if (!token) {

            return res.status(401).json({
                message: "Token missing"
            });

        }


        // Verify JWT

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );


        // Store user information

        req.user = decoded;


        next();


    } catch (error) {

        console.error(error);

        return res.status(401).json({
            message: "Invalid or expired token"
        });

    }

};



// ================= ROLE AUTHORIZATION =================

const authorize = (...roles) => {

    return (req, res, next) => {

        if (!req.user) {

            return res.status(401).json({
                message: "Not authorized"
            });

        }


        if (!roles.includes(req.user.role)) {

            return res.status(403).json({
                message:
                    "Access denied. Insufficient permissions."
            });

        }


        next();

    };

};



module.exports = {
    protect,
    authorize
};