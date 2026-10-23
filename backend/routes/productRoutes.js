const express = require("express");
const Product = require("../models/Product");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

const router = express.Router();


// ========================================
// GET ALL PRODUCTS
// ALL ROLES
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

            const products = await Product.find();

            res.json(products);

        } catch (error) {

            console.error(error);

            res.status(500).json({
                message: "Failed to fetch products"
            });

        }

    }
);


// ========================================
// GET ONE PRODUCT
// ALL ROLES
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

            const product = await Product.findById(
                req.params.id
            );

            if (!product) {

                return res.status(404).json({
                    message: "Product not found"
                });

            }

            res.json(product);

        } catch (error) {

            console.error(error);

            res.status(500).json({
                message: "Failed to fetch product"
            });

        }

    }
);


// ========================================
// CREATE PRODUCT
// ADMIN + MANAGER
// ========================================

router.post(
    "/",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {

        try {

            const product = await Product.create(
                req.body
            );

            res.status(201).json(product);

        } catch (error) {

            console.error(error);

            res.status(500).json({
                message: "Failed to create product"
            });

        }

    }
);


// ========================================
// UPDATE PRODUCT
// ADMIN + MANAGER
// ========================================

router.put(
    "/:id",
    protect,
    authorize("ADMIN", "MANAGER"),
    async (req, res) => {

        try {

            const product =
                await Product.findByIdAndUpdate(
                    req.params.id,
                    req.body,
                    {
                        new: true,
                        runValidators: true
                    }
                );

            if (!product) {

                return res.status(404).json({
                    message: "Product not found"
                });

            }

            res.json(product);

        } catch (error) {

            console.error(error);

            res.status(500).json({
                message: "Failed to update product"
            });

        }

    }
);


// ========================================
// DELETE PRODUCT
// ADMIN ONLY
// ========================================

router.delete(
    "/:id",
    protect,
    authorize("ADMIN"),
    async (req, res) => {

        try {

            const product =
                await Product.findByIdAndDelete(
                    req.params.id
                );

            if (!product) {

                return res.status(404).json({
                    message: "Product not found"
                });

            }

            res.json({

                message: "Product deleted successfully",

                product: product

            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                message: "Failed to delete product"
            });

        }

    }
);


module.exports = router;