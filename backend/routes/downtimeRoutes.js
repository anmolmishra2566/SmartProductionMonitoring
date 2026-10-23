
const express = require("express");
const mongoose = require("mongoose");

const Downtime = require("../models/Downtime");
const Machine = require("../models/Machine");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// Roles allowed to view downtime records
const READ_ROLES = [
    "ADMIN",
    "MANAGER",
    "SUPERVISOR",
    "OPERATOR",
    "QUALITY_INSPECTOR"
];

// Roles allowed to create and update downtime records
const WRITE_ROLES = [
    "ADMIN",
    "MANAGER",
    "SUPERVISOR"
];

const ALLOWED_CATEGORIES = [
    "BREAKDOWN",
    "MAINTENANCE",
    "MATERIAL_SHORTAGE",
    "POWER_FAILURE",
    "OPERATOR_ISSUE",
    "OTHER"
];

// ========================================
// GET ALL DOWNTIME RECORDS
// ALL ROLES
// ========================================

router.get(
    "/",
    protect,
    authorize(...READ_ROLES),
    async (req, res) => {
        try {
            const records = await Downtime.find()
                .populate("machine")
                .sort({ createdAt: -1 });

            res.status(200).json(records);
        } catch (error) {
            console.error("Fetch downtime records error:", error);

            res.status(500).json({
                message: "Failed to fetch downtime records"
            });
        }
    }
);

// ========================================
// GET MACHINES FOR THE DROPDOWN
// ALL ROLES
// ========================================

router.get(
    "/machines",
    protect,
    authorize(...READ_ROLES),
    async (req, res) => {
        try {
            const machines = await Machine.find()
                .sort({ createdAt: -1 });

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
// GET ONE DOWNTIME RECORD
// ALL ROLES
// ========================================

router.get(
    "/:id",
    protect,
    authorize(...READ_ROLES),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid downtime record ID"
                });
            }

            const record = await Downtime.findById(req.params.id)
                .populate("machine");

            if (!record) {
                return res.status(404).json({
                    message: "Downtime record not found"
                });
            }

            res.status(200).json(record);
        } catch (error) {
            console.error("Fetch downtime record error:", error);

            res.status(500).json({
                message: "Failed to fetch downtime record"
            });
        }
    }
);

// ========================================
// CREATE DOWNTIME RECORD
// ADMIN + MANAGER + SUPERVISOR
// ========================================

router.post(
    "/",
    protect,
    authorize(...WRITE_ROLES),
    async (req, res) => {
        try {
            const {
                machine,
                startTime,
                endTime,
                reason,
                category
            } = req.body;

            if (!machine || !startTime || !reason || !category) {
                return res.status(400).json({
                    message:
                        "Machine, start time, reason and category are required"
                });
            }

            if (!mongoose.isValidObjectId(machine)) {
                return res.status(400).json({
                    message: "Invalid machine ID"
                });
            }

            const machineExists = await Machine.findById(machine);

            if (!machineExists) {
                return res.status(404).json({
                    message: "Machine not found"
                });
            }

            const start = new Date(startTime);
            const end = endTime ? new Date(endTime) : null;

            if (Number.isNaN(start.getTime())) {
                return res.status(400).json({
                    message: "Invalid start time"
                });
            }

            if (end && Number.isNaN(end.getTime())) {
                return res.status(400).json({
                    message: "Invalid end time"
                });
            }

            if (end && end <= start) {
                return res.status(400).json({
                    message: "End time must be after start time"
                });
            }

            if (!ALLOWED_CATEGORIES.includes(category)) {
                return res.status(400).json({
                    message: "Invalid downtime category"
                });
            }

            if (
                typeof reason !== "string" ||
                !reason.trim()
            ) {
                return res.status(400).json({
                    message: "Reason is required"
                });
            }

            const durationMinutes = end
                ? Math.round((end - start) / 60000)
                : null;

            const record = await Downtime.create({
                machine,
                startTime: start,
                endTime: end,
                durationMinutes,
                reason: reason.trim(),
                category
            });

            const populatedRecord = await Downtime
                .findById(record._id)
                .populate("machine");

            res.status(201).json(populatedRecord);
        } catch (error) {
            console.error("Create downtime record error:", error);

            res.status(500).json({
                message: "Failed to create downtime record"
            });
        }
    }
);

// ========================================
// UPDATE DOWNTIME RECORD
// ADMIN + MANAGER + SUPERVISOR
// ========================================

router.put(
    "/:id",
    protect,
    authorize(...WRITE_ROLES),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid downtime record ID"
                });
            }

            const record = await Downtime.findById(req.params.id);

            if (!record) {
                return res.status(404).json({
                    message: "Downtime record not found"
                });
            }

            const {
                machine,
                startTime,
                endTime,
                reason,
                category
            } = req.body;

            const updatedMachine = machine ?? record.machine;

            const updatedStart = startTime !== undefined
                ? new Date(startTime)
                : record.startTime;

            const updatedEnd = endTime !== undefined
                ? (endTime ? new Date(endTime) : null)
                : record.endTime;

            const updatedReason = reason ?? record.reason;
            const updatedCategory = category ?? record.category;

            if (!mongoose.isValidObjectId(updatedMachine)) {
                return res.status(400).json({
                    message: "Invalid machine ID"
                });
            }

            const machineExists = await Machine.findById(updatedMachine);

            if (!machineExists) {
                return res.status(404).json({
                    message: "Machine not found"
                });
            }

            if (
                !updatedStart ||
                Number.isNaN(new Date(updatedStart).getTime())
            ) {
                return res.status(400).json({
                    message: "A valid start time is required"
                });
            }

            if (
                updatedEnd &&
                (
                    Number.isNaN(new Date(updatedEnd).getTime()) ||
                    new Date(updatedEnd) <= new Date(updatedStart)
                )
            ) {
                return res.status(400).json({
                    message:
                        "End time must be valid and after start time"
                });
            }

            if (!ALLOWED_CATEGORIES.includes(updatedCategory)) {
                return res.status(400).json({
                    message: "Invalid downtime category"
                });
            }

            if (
                typeof updatedReason !== "string" ||
                !updatedReason.trim()
            ) {
                return res.status(400).json({
                    message: "Reason is required"
                });
            }

            record.machine = updatedMachine;
            record.startTime = updatedStart;
            record.endTime = updatedEnd;

            record.durationMinutes = updatedEnd
                ? Math.round(
                    (
                        new Date(updatedEnd) -
                        new Date(updatedStart)
                    ) / 60000
                )
                : null;

            record.reason = updatedReason.trim();
            record.category = updatedCategory;

            await record.save();

            const populatedRecord = await Downtime
                .findById(record._id)
                .populate("machine");

            res.status(200).json(populatedRecord);
        } catch (error) {
            console.error("Update downtime record error:", error);

            res.status(500).json({
                message: "Failed to update downtime record"
            });
        }
    }
);

// ========================================
// DELETE DOWNTIME RECORD
// ADMIN ONLY
// ========================================

router.delete(
    "/:id",
    protect,
    authorize("ADMIN"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid downtime record ID"
                });
            }

            const record = await Downtime.findByIdAndDelete(
                req.params.id
            );

            if (!record) {
                return res.status(404).json({
                    message: "Downtime record not found"
                });
            }

            res.status(200).json({
                message: "Downtime record deleted successfully"
            });
        } catch (error) {
            console.error("Delete downtime record error:", error);

            res.status(500).json({
                message: "Failed to delete downtime record"
            });
        }
    }
);

module.exports = router;
