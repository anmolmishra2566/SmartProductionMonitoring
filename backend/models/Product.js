
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        productName: {
            type: String,
            required: true,
            trim: true
        },

        productCode: {
            type: String,
            required: true,
            unique: true
        },

        category: {
            type: String
        },

        unit: {
            type: String,
            default: "units"
        },

        // Ideal time required to produce one unit
        idealCycleTimeSeconds: {
            type: Number,
            required: true,
            min: 0.01,
            default: 1
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Product", productSchema);
