const mongoose = require("mongoose");

const productionPlanSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },

        plannedQuantity: {
            type: Number,
            required: true
        },

        startDate: {
            type: Date
        },

        endDate: {
            type: Date
        },

        status: {
            type: String,
            enum: [
                "PLANNED",
                "IN_PROGRESS",
                "COMPLETED",
                "CANCELLED"
            ],
            default: "PLANNED"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "ProductionPlan",
    productionPlanSchema
);