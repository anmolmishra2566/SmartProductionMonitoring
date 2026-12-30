
const express = require("express");
const mongoose = require("mongoose");

const QualityInspection = require("../models/QualityInspection");
const Batch = require("../models/Batch");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

const READ_ROLES = [
    "ADMIN",
    "MANAGER",
    "SUPERVISOR",
    "OPERATOR",
    "QUALITY_INSPECTOR"
];

const WRITE_ROLES = [
    "ADMIN",
    "MANAGER",
    "SUPERVISOR",
    "QUALITY_INSPECTOR"
];

// ========================================
// QUALITY REJECTION NOTIFICATION HELPER
// ========================================

const sendQualityNotification = (req, inspection) => {
    const io = req.app.get("io");

    if (!io) return;

    const batchNumber =
        inspection.batch?.batchNumber ||
        inspection.batch?._id?.toString() ||
        "Unknown Batch";

    io.emit("notification", {
        id: new mongoose.Types.ObjectId().toString(),
        type: "QUALITY_REJECTION",
        title: "Quality Rejection Alert",
        message: `${inspection.rejectedQuantity} products rejected in batch ${batchNumber}. Defect: ${inspection.defectType || "Not specified"}.`,
        batchId: inspection.batch?._id || inspection.batch,
        inspectionId: inspection._id,
        rejectedQuantity: inspection.rejectedQuantity,
        createdAt: new Date()
    });

    console.log(
        `Quality rejection notification sent: Batch ${batchNumber}, Rejected ${inspection.rejectedQuantity}`
    );
};

// GET BATCHES FOR THE INSPECTION FORM
router.get(
    "/batches",
    protect,
    authorize(...READ_ROLES),
    async (req, res) => {
        try {
            const batches = await Batch.find()
                .populate("product", "productName productCode")
                .sort({ createdAt: -1 });

            res.json(batches);
        } catch (error) {
            console.error("Fetch batches error:", error);
            res.status(500).json({
                message: "Failed to fetch batches"
            });
        }
    }
);

// GET ALL QUALITY INSPECTIONS
router.get(
    "/",
    protect,
    authorize(...READ_ROLES),
    async (req, res) => {
        try {
            const inspections = await QualityInspection.find()
                .populate({
                    path: "batch",
                    populate: {
                        path: "product",
                        select: "productName productCode"
                    }
                })
                .populate("inspector", "name email")
                .sort({ createdAt: -1 });

            res.json(inspections);
        } catch (error) {
            console.error("Fetch inspections error:", error);
            res.status(500).json({
                message: "Failed to fetch quality inspections"
            });
        }
    }
);

// GET ONE QUALITY INSPECTION
router.get(
    "/:id",
    protect,
    authorize(...READ_ROLES),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid inspection ID"
                });
            }

            const inspection = await QualityInspection.findById(
                req.params.id
            )
                .populate({
                    path: "batch",
                    populate: {
                        path: "product",
                        select: "productName productCode"
                    }
                })
                .populate("inspector", "name email");

            if (!inspection) {
                return res.status(404).json({
                    message: "Quality inspection not found"
                });
            }

            res.json(inspection);
        } catch (error) {
            console.error("Fetch inspection error:", error);
            res.status(500).json({
                message: "Failed to fetch quality inspection"
            });
        }
    }
);

// CREATE QUALITY INSPECTION
router.post(
    "/",
    protect,
    authorize(...WRITE_ROLES),
    async (req, res) => {
        try {
            const {
                batch,
                inspectedQuantity,
                passedQuantity,
                rejectedQuantity,
                defectType,
                remarks
            } = req.body;

            if (
                !batch ||
                !mongoose.isValidObjectId(batch) ||
                inspectedQuantity == null ||
                passedQuantity == null ||
                rejectedQuantity == null
            ) {
                return res.status(400).json({
                    message: "Batch and all inspection quantities are required"
                });
            }

            const inspected = Number(inspectedQuantity);
            const passed = Number(passedQuantity);
            const rejected = Number(rejectedQuantity);

            if (
                !Number.isFinite(inspected) ||
                !Number.isFinite(passed) ||
                !Number.isFinite(rejected) ||
                inspected <= 0 ||
                passed < 0 ||
                rejected < 0 ||
                passed + rejected !== inspected
            ) {
                return res.status(400).json({
                    message:
                        "Quantities must be valid, and passed + rejected must equal inspected quantity"
                });
            }

            const batchExists = await Batch.findById(batch);

            if (!batchExists) {
                return res.status(404).json({
                    message: "Selected batch not found"
                });
            }

            const inspection = await QualityInspection.create({
                batch,
                inspector: req.user.userId,
                inspectedQuantity: inspected,
                passedQuantity: passed,
                rejectedQuantity: rejected,
                defectType: defectType || "",
                remarks: remarks || ""
            });

            const result = await QualityInspection.findById(inspection._id)
                .populate({
                    path: "batch",
                    populate: {
                        path: "product",
                        select: "productName productCode"
                    }
                })
                .populate("inspector", "name email");

            // Notify when rejected products are recorded.
            if (result.rejectedQuantity > 0) {
                sendQualityNotification(req, result);
            }

            res.status(201).json(result);
        } catch (error) {
            console.error("Create inspection error:", error);
            res.status(500).json({
                message: "Failed to create quality inspection"
            });
        }
    }
);

// UPDATE QUALITY INSPECTION
router.put(
    "/:id",
    protect,
    authorize(...WRITE_ROLES),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid inspection ID"
                });
            }

            const {
                batch,
                inspectedQuantity,
                passedQuantity,
                rejectedQuantity,
                defectType,
                remarks
            } = req.body;

            const inspected = Number(inspectedQuantity);
            const passed = Number(passedQuantity);
            const rejected = Number(rejectedQuantity);

            if (
                !batch ||
                !mongoose.isValidObjectId(batch) ||
                inspectedQuantity == null ||
                passedQuantity == null ||
                rejectedQuantity == null ||
                !Number.isFinite(inspected) ||
                !Number.isFinite(passed) ||
                !Number.isFinite(rejected) ||
                inspected <= 0 ||
                passed < 0 ||
                rejected < 0 ||
                passed + rejected !== inspected
            ) {
                return res.status(400).json({
                    message: "Enter a valid batch and inspection quantities"
                });
            }

            const batchExists = await Batch.findById(batch);

            if (!batchExists) {
                return res.status(404).json({
                    message: "Selected batch not found"
                });
            }

            // Fetch previous inspection before updating.
            const existingInspection = await QualityInspection.findById(
                req.params.id
            );

            if (!existingInspection) {
                return res.status(404).json({
                    message: "Quality inspection not found"
                });
            }

            const previousRejectedQuantity =
                existingInspection.rejectedQuantity;

            const inspection = await QualityInspection.findByIdAndUpdate(
                req.params.id,
                {
                    batch,
                    inspectedQuantity: inspected,
                    passedQuantity: passed,
                    rejectedQuantity: rejected,
                    defectType: defectType || "",
                    remarks: remarks || ""
                },
                {
                    new: true,
                    runValidators: true
                }
            )
                .populate({
                    path: "batch",
                    populate: {
                        path: "product",
                        select: "productName productCode"
                    }
                })
                .populate("inspector", "name email");

            // Notify only when rejected quantity increases.
            if (
                inspection.rejectedQuantity > 0 &&
                inspection.rejectedQuantity > previousRejectedQuantity
            ) {
                sendQualityNotification(req, inspection);
            }

            res.json(inspection);
        } catch (error) {
            console.error("Update inspection error:", error);
            res.status(500).json({
                message: "Failed to update quality inspection"
            });
        }
    }
);

// DELETE QUALITY INSPECTION — ADMIN ONLY
router.delete(
    "/:id",
    protect,
    authorize("ADMIN"),
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid inspection ID"
                });
            }

            const inspection = await QualityInspection.findByIdAndDelete(
                req.params.id
            );

            if (!inspection) {
                return res.status(404).json({
                    message: "Quality inspection not found"
                });
            }

            res.json({
                message: "Quality inspection deleted successfully"
            });
        } catch (error) {
            console.error("Delete inspection error:", error);
            res.status(500).json({
                message: "Failed to delete quality inspection"
            });
        }
    }
);

module.exports = router;
