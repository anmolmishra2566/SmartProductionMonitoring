
const mongoose = require("mongoose");

const batchSchema = new mongoose.Schema(
    {
        batchNumber: {
            type: String,
            required: true,
            unique: true
        },

        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },

        // Machine assigned to this production batch
        machine: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Machine",
            required: true
        },

        plannedQuantity: {
            type: Number,
            required: true
        },

        producedQuantity: {
            type: Number,
            default: 0
        },

        rejectedQuantity: {
            type: Number,
            default: 0
        },

        status: {
            type: String,
            enum: [
                "PLANNED",
                "RUNNING",
                "COMPLETED",
                "REJECTED"
            ],
            default: "PLANNED"
        },

        startTime: Date,

        endTime: Date
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Batch", batchSchema);
