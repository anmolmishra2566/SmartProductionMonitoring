
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const connectDB = require("./config/db");

const machineRoutes = require("./routes/machineRoutes");
const productRoutes = require("./routes/productRoutes");
const productionPlanRoutes = require("./routes/productionPlan");
const authRoutes = require("./routes/authRoutes");
const qualityInspectionRoutes = require("./routes/qualityInspectionRoutes");
const downtimeRoutes = require("./routes/downtimeRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const oeeRoutes = require("./routes/oeeRoutes");
const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/oee", oeeRoutes);

// Socket.IO setup
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"]
    }
});

// Make Socket.IO available inside route files
app.set("io", io);

// Socket connection
io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
    });
});

// Home Route
app.get("/", (req, res) => {
    res.json({
        message: "Smart Production Monitoring API is running"
    });
});

// API Routes
app.use("/api/machines", machineRoutes);
app.use("/api/products", productRoutes);
app.use("/api/production-plans", productionPlanRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/quality-inspections", qualityInspectionRoutes);
app.use("/api/downtime", downtimeRoutes);
app.use("/api/inventory", inventoryRoutes);

// Start Server after MongoDB connects
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
