const mongoose = require("mongoose");

const downtimeSchema = new mongoose.Schema(
    {
        machine: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Machine",
            required: true
        },

        startTime: Date,

        endTime: Date,

        durationMinutes: Number,

        reason: String,

        category: {
            type: String,
            enum: [
                "BREAKDOWN",
                "MAINTENANCE",
                "MATERIAL_SHORTAGE",
                "POWER_FAILURE",
                "OPERATOR_ISSUE",
                "OTHER"
            ]
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    "Downtime",
    downtimeSchema
);