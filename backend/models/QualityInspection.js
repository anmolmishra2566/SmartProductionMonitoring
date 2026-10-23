const mongoose = require("mongoose");

const qualityInspectionSchema = new mongoose.Schema(
    {
        batch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Batch",
            required: true
        },

        inspector: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        },

        inspectedQuantity: Number,

        passedQuantity: Number,

        rejectedQuantity: Number,

        defectType: String,

        remarks: String
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "QualityInspection",
    qualityInspectionSchema
);