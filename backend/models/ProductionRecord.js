const mongoose = require("mongoose");

const productionRecordSchema = new mongoose.Schema(
    {
        batch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Batch",
            required: true
        },

        machine: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Machine",
            required: true
        },

        operator: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },

        quantityProduced: {
            type: Number,
            required: true
        },

        quantityRejected: {
            type: Number,
            default: 0
        },

        productionTime: {
            type: Number
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "ProductionRecord",
    productionRecordSchema
);