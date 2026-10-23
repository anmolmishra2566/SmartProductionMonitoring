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
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Product", productSchema);