const mongoose = require("mongoose");

const inventorySchema = new mongoose.Schema(
    {
        materialName: {
            type: String,
            required: true
        },

        materialCode: {
            type: String,
            unique: true
        },

        category: String,

        quantity: {
            type: Number,
            default: 0
        },

        unit: String,

        minimumStock: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Inventory",
    inventorySchema
);