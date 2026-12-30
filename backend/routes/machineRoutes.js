
const express = require("express");
const mongoose = require("mongoose");
const Machine = require("../models/Machine");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// ========================================
// GET ALL MACHINES
// All roles can view machines
// ========================================

router.get(
    "/",
    protect,
    authorize(
        "ADMIN",
        "MANAGER",
        "SUPERVISOR",
        "QUALITY_INSPECTOR",
        "OPERATOR"
    ),
    async (req, res) => {
        try {
            const machines = await Machine.find().sort({ createdAt: -1 });
            res.status(200).json(machines);
        } catch (error) {
            console.error("Fetch machines error:", error);
            res.status(500).json({
                message: "Failed to fetch machines"
            });
        }
    }
);

// ========================================
// GET ONE MACHINE
// All roles can view machines
// ========================================

router.get(
    "/:id",
    protect,
    authorize(
        "ADMIN",
        "MANAGER",
        "SUPERVISOR",
        "QUALITY_INSPECTOR",
        "OPERATOR"
    ),
    async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid machine ID"
                });
            }

            const machine = await Machine.findById(req.params.id);

            if (!machine) {
                return res.status(404).json({
                    message: "Machine not found"
                });
            }

            res.status(200).json(machine);
        } catch (error) {
            console.error("Fetch machine error:", error);
            res.status(500).json({
                message: "Failed to fetch machine"
            });
        }
    }
);

// ========================================
// CREATE MACHINE
// ADMIN + MANAGER
// ========================================

router.post(
    "/",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {
        try {
            const machine = await Machine.create(req.body);
            res.status(201).json(machine);
        } catch (error) {
            console.error("Create machine error:", error);

            if (error.name === "ValidationError") {
                return res.status(400).json({
                    message: error.message
                });
            }

            res.status(500).json({
                message: "Failed to create machine"
            });
        }
    }
);

// ========================================
// UPDATE MACHINE
// ADMIN + MANAGER: Full update
// SUPERVISOR: Full update
// OPERATOR: Status only
// ========================================

// ========================================
// UPDATE MACHINE
// ADMIN + MANAGER + SUPERVISOR + OPERATOR
// ========================================

router.put(
    "/:id",
    protect,
    authorize("ADMIN", "MANAGER", "SUPERVISOR", "OPERATOR"),
    async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid machine ID"
                });
            }

            const updates = req.body || {};
            const userRole = req.user.role;

            // Operators may update only the status field.
            if (userRole === "OPERATOR") {
                const fields = Object.keys(updates);

                if (
                    fields.length !== 1 ||
                    fields[0] !== "status" ||
                    typeof updates.status !== "string" ||
                    !updates.status.trim()
                ) {
                    return res.status(403).json({
                        message:
                            "Operators can update only the machine status"
                    });
                }
            }

            // Get existing machine status before updating.
            const existingMachine = await Machine.findById(
                req.params.id
            );

            if (!existingMachine) {
                return res.status(404).json({
                    message: "Machine not found"
                });
            }

            const previousStatus = existingMachine.status;

            // Update machine.
            const machine = await Machine.findByIdAndUpdate(
                req.params.id,
                updates,
                {
                    new: true,
                    runValidators: true
                }
            );

            // Send notification only when status changes to DOWN.
            if (
                previousStatus !== "DOWN" &&
                machine.status === "DOWN"
            ) {
                const io = req.app.get("io");

                io.emit("notification", {
                    id: new mongoose.Types.ObjectId().toString(),
                    type: "MACHINE_FAILURE",
                    title: "Machine Failure Alert",
                    message: `${machine.machineName} is now DOWN.`,
                    machineId: machine._id,
                    createdAt: new Date()
                });

                console.log(
                    `Machine failure notification sent: ${machine.machineName}`
                );
            }

            res.status(200).json({
                message: "Machine updated successfully",
                machine
            });

        } catch (error) {
            console.error("Update machine error:", error);

            if (error.name === "ValidationError") {
                return res.status(400).json({
                    message: error.message
                });
            }

            res.status(500).json({
                message: "Failed to update machine"
            });
        }
    }
);

// ========================================
// DELETE MACHINE
// ADMIN ONLY
// ========================================

router.delete(
    "/:id",
    protect,
    authorize("ADMIN"),
    async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid machine ID"
                });
            }

            const machine = await Machine.findByIdAndDelete(
                req.params.id
            );

            if (!machine) {
                return res.status(404).json({
                    message: "Machine not found"
                });
            }

            res.status(200).json({
                message: "Machine deleted successfully"
            });
        } catch (error) {
            console.error("Delete machine error:", error);

            res.status(500).json({
                message: "Failed to delete machine"
            });
        }
    }
);

module.exports = router;
