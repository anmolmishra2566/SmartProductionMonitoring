const mongoose = require("mongoose");

const machineSchema = new mongoose.Schema(
    {
        machineName: {
            type: String,
            required: true
        },

        machineCode: {
            type: String,
            required: true,
            unique: true
        },

        status: {
            type: String,
            enum: [
                "RUNNING",
                "IDLE",
                "DOWN",
                "MAINTENANCE"
            ],
            default: "IDLE"
        },

        location: {
            type: String
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Machine", machineSchema);