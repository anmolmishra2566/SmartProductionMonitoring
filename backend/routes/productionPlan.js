
const express = require("express");
const ProductionPlan = require("../models/ProductionPlan");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// ========================================
// GET ALL PRODUCTION PLANS
// ADMIN + MANAGER + SUPERVISOR + OPERATOR
// ========================================

router.get(
    "/",
    protect,
    authorize("ADMIN", "MANAGER", "SUPERVISOR", "QUALITY_INSPECTOR", "OPERATOR"),
    async (req, res) => {
        try {
            const plans = await ProductionPlan.find();

            res.status(200).json(plans);
        } catch (error) {
            console.error("Fetch production plans error:", error);

            res.status(500).json({
                message: "Failed to fetch production plans"
            });
        }
    }
);

// ========================================
// GET ONE PRODUCTION PLAN
// ADMIN + MANAGER + SUPERVISOR + OPERATOR
// ========================================

router.get(
    "/:id",
    protect,
    authorize("ADMIN", "MANAGER", "SUPERVISOR", "QUALITY_INSPECTOR", "OPERATOR"),
    async (req, res) => {
        try {
            const plan = await ProductionPlan.findById(req.params.id);

            if (!plan) {
                return res.status(404).json({
                    message: "Production plan not found"
                });
            }

            res.status(200).json(plan);
        } catch (error) {
            console.error("Fetch production plan error:", error);

            res.status(500).json({
                message: "Failed to fetch production plan"
            });
        }
    }
);

// ========================================
// CREATE PRODUCTION PLAN
// ADMIN + MANAGER
// ========================================

router.post(
    "/",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {
        try {
            const plan = await ProductionPlan.create(req.body);

            res.status(201).json(plan);
        } catch (error) {
            console.error("Create production plan error:", error);

            res.status(500).json({
                message: "Failed to create production plan"
            });
        }
    }
);

// ========================================
// UPDATE PRODUCTION PLAN
// ADMIN + MANAGER
// ========================================

router.put(
    "/:id",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {
        try {
            const plan = await ProductionPlan.findByIdAndUpdate(
                req.params.id,
                req.body,
                {
                    new: true,
                    runValidators: true
                }
            );

            if (!plan) {
                return res.status(404).json({
                    message: "Production plan not found"
                });
            }

            res.status(200).json(plan);
        } catch (error) {
            console.error("Update production plan error:", error);

            res.status(500).json({
                message: "Failed to update production plan"
            });
        }
    }
);

// ========================================
// DELETE PRODUCTION PLAN
// ADMIN ONLY
// ========================================

router.delete(
    "/:id",
    protect,
    authorize("ADMIN"),
    async (req, res) => {
        try {
            const plan = await ProductionPlan.findByIdAndDelete(
                req.params.id
            );

            if (!plan) {
                return res.status(404).json({
                    message: "Production plan not found"
                });
            }

            res.status(200).json({
                message: "Production plan deleted successfully",
                plan
            });
        } catch (error) {
            console.error("Delete production plan error:", error);

            res.status(500).json({
                message: "Failed to delete production plan"
            });
        }
    }
);

module.exports = router;
