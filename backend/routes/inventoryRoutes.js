
const express = require("express");
const mongoose = require("mongoose");
const Inventory = require("../models/Inventory");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// ========================================
// LOW STOCK NOTIFICATION HELPER
// ========================================

const sendLowStockNotification = (req, item) => {
    const io = req.app.get("io");

    if (!io) return;

    io.emit("notification", {
        id: new mongoose.Types.ObjectId().toString(),
        type: "LOW_STOCK",
        title: "Low Inventory Alert",
        message: `${item.materialName} is running low. Available quantity: ${item.quantity} ${item.unit || ""}. Minimum required: ${item.minimumStock}.`,
        inventoryId: item._id,
        createdAt: new Date()
    });

    console.log(
        `Low stock notification sent: ${item.materialName}`
    );
};

// GET: Fetch all inventory items
router.get(
    "/",
    protect,
    authorize("ADMIN", "MANAGER", "SUPERVISOR", "OPERATOR", "QUALITY_INSPECTOR"),
    async (req, res) => {
        try {
            const items = await Inventory.find().sort({ createdAt: -1 });
            res.status(200).json(items);
        } catch (error) {
            res.status(500).json({
                message: "Failed to fetch inventory",
                error: error.message
            });
        }
    }
);

// GET: Fetch one inventory item
router.get(
    "/:id",
    protect,
    authorize("ADMIN", "MANAGER", "SUPERVISOR", "OPERATOR", "QUALITY_INSPECTOR"),
    async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid inventory ID"
                });
            }

            const item = await Inventory.findById(req.params.id);

            if (!item) {
                return res.status(404).json({
                    message: "Inventory item not found"
                });
            }

            res.status(200).json(item);
        } catch (error) {
            res.status(500).json({
                message: "Failed to fetch inventory item",
                error: error.message
            });
        }
    }
);

// POST: Add a new inventory item
router.post(
    "/",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {
        try {
            const {
                materialName,
                materialCode,
                category,
                quantity,
                unit,
                minimumStock
            } = req.body;

            if (!materialName || !materialName.trim()) {
                return res.status(400).json({
                    message: "Material name is required"
                });
            }

            const item = await Inventory.create({
                materialName: materialName.trim(),
                materialCode: materialCode?.trim() || undefined,
                category,
                quantity,
                unit,
                minimumStock
            });

            // Check whether newly created item is below minimum stock.
            if (item.quantity < item.minimumStock) {
                sendLowStockNotification(req, item);
            }

            res.status(201).json({
                message: "Inventory item added successfully",
                item
            });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    message: "Material code already exists"
                });
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({
                    message: error.message
                });
            }

            res.status(500).json({
                message: "Failed to add inventory item",
                error: error.message
            });
        }
    }
);

// PUT: Update an inventory item
router.put(
    "/:id",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid inventory ID"
                });
            }

            const allowedFields = [
                "materialName",
                "materialCode",
                "category",
                "quantity",
                "unit",
                "minimumStock"
            ];

            const updates = {};

            for (const field of allowedFields) {
                if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                    updates[field] = req.body[field];
                }
            }

            if (updates.materialName !== undefined) {
                if (
                    typeof updates.materialName !== "string" ||
                    !updates.materialName.trim()
                ) {
                    return res.status(400).json({
                        message: "Material name cannot be empty"
                    });
                }

                updates.materialName = updates.materialName.trim();
            }

            if (updates.materialCode !== undefined) {
                updates.materialCode =
                    typeof updates.materialCode === "string"
                        ? updates.materialCode.trim() || undefined
                        : updates.materialCode;
            }

            for (const field of ["quantity", "minimumStock"]) {
                if (updates[field] !== undefined) {
                    const number = Number(updates[field]);

                    if (!Number.isFinite(number) || number < 0) {
                        return res.status(400).json({
                            message: `${field} must be a non-negative number`
                        });
                    }

                    updates[field] = number;
                }
            }

            // Fetch existing inventory before updating.
            const existingItem = await Inventory.findById(req.params.id);

            if (!existingItem) {
                return res.status(404).json({
                    message: "Inventory item not found"
                });
            }

            const wasBelowMinimum =
                existingItem.quantity < existingItem.minimumStock;

            const item = await Inventory.findByIdAndUpdate(
                req.params.id,
                updates,
                { new: true, runValidators: true }
            );

            // Notify only when an item newly enters low-stock condition.
            const isBelowMinimum =
                item.quantity < item.minimumStock;

            if (!wasBelowMinimum && isBelowMinimum) {
                sendLowStockNotification(req, item);
            }

            res.status(200).json({
                message: "Inventory item updated successfully",
                item
            });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    message: "Material code already exists"
                });
            }

            if (error.name === "ValidationError") {
                return res.status(400).json({
                    message: error.message
                });
            }

            res.status(500).json({
                message: "Failed to update inventory item",
                error: error.message
            });
        }
    }
);

// DELETE: Remove an inventory item
router.delete(
    "/:id",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid inventory ID"
                });
            }

            const item = await Inventory.findByIdAndDelete(req.params.id);

            if (!item) {
                return res.status(404).json({
                    message: "Inventory item not found"
                });
            }

            res.status(200).json({
                message: "Inventory item deleted successfully"
            });
        } catch (error) {
            res.status(500).json({
                message: "Failed to delete inventory item",
                error: error.message
            });
        }
    }
);

module.exports = router;
