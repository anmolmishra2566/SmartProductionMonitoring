
const express = require("express");
const router = express.Router();

const Machine = require("../models/Machine");
const ProductionRecord = require("../models/ProductionRecord");
const Downtime = require("../models/Downtime");

const { protect, authorize } = require("../middleware/authMiddleware");

// GET /api/oee?date=2026-10-15
router.get(
    "/",
    protect,
    authorize("ADMIN", "MANAGER", "SUPERVISOR"),
    async (req, res) => {
        try {
            const selectedDate = req.query.date
                ? new Date(`${req.query.date}T00:00:00.000Z`)
                : new Date();

            if (Number.isNaN(selectedDate.getTime())) {
                return res.status(400).json({
                    message: "Invalid date"
                });
            }

            const startOfDay = new Date(selectedDate);
            startOfDay.setUTCHours(0, 0, 0, 0);

            const endOfDay = new Date(startOfDay);
            endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

            // Eight-hour planned shift per machine.
            const PLANNED_MINUTES = 8 * 60;

            const machines = await Machine.find();

            const productionRecords = await ProductionRecord.find({
                createdAt: {
                    $gte: startOfDay,
                    $lt: endOfDay
                }
            })
                .populate({
                    path: "batch",
                    populate: {
                        path: "product",
                        select: "productName idealCycleTimeSeconds"
                    }
                })
                .populate("machine", "machineName machineCode");

            const downtimeRecords = await Downtime.find({
                startTime: { $lt: endOfDay },
                endTime: { $gt: startOfDay }
            });

            const machineOEE = machines.map((machine) => {
                const records = productionRecords.filter(
                    (record) =>
                        record.machine?._id.toString() === machine._id.toString()
                );

                let totalProduced = 0;
                let totalRejected = 0;
                let idealProductionSeconds = 0;
                let actualProductionMinutes = 0;

                records.forEach((record) => {
                    const produced = Number(record.quantityProduced) || 0;
                    const rejected = Number(record.quantityRejected) || 0;

                    const cycleTime =
                        Number(record.batch?.product?.idealCycleTimeSeconds) || 0;

                    totalProduced += produced;
                    totalRejected += rejected;

                    idealProductionSeconds += produced * cycleTime;

                    actualProductionMinutes +=
                        Number(record.productionTime) || 0;
                });

                // Calculate downtime overlapping the selected day.
                const intervals = downtimeRecords
                    .filter(
                        (record) =>
                            record.machine?.toString() === machine._id.toString()
                    )
                    .map((record) => ({
                        start: Math.max(
                            new Date(record.startTime).getTime(),
                            startOfDay.getTime()
                        ),
                        end: Math.min(
                            new Date(record.endTime).getTime(),
                            endOfDay.getTime()
                        )
                    }))
                    .filter((interval) => interval.end > interval.start)
                    .sort((a, b) => a.start - b.start);

                // Merge overlapping downtime intervals to avoid double counting.
                let downtimeMilliseconds = 0;
                let currentStart = null;
                let currentEnd = null;

                intervals.forEach((interval) => {
                    if (currentStart === null) {
                        currentStart = interval.start;
                        currentEnd = interval.end;
                    } else if (interval.start <= currentEnd) {
                        currentEnd = Math.max(currentEnd, interval.end);
                    } else {
                        downtimeMilliseconds += currentEnd - currentStart;
                        currentStart = interval.start;
                        currentEnd = interval.end;
                    }
                });

                if (currentStart !== null) {
                    downtimeMilliseconds += currentEnd - currentStart;
                }

                const downtimeMinutes = Math.min(
                    PLANNED_MINUTES,
                    downtimeMilliseconds / 60000
                );

                const operatingMinutes = Math.max(
                    0,
                    PLANNED_MINUTES - downtimeMinutes
                );

                const availability =
                    (operatingMinutes / PLANNED_MINUTES) * 100;

                const performance =
                    actualProductionMinutes > 0
                        ? (idealProductionSeconds /
                              (actualProductionMinutes * 60)) *
                          100
                        : 0;

                const goodQuantity = Math.max(
                    0,
                    totalProduced - totalRejected
                );

                const quality =
                    totalProduced > 0
                        ? (goodQuantity / totalProduced) * 100
                        : 0;

                const oee =
                    (availability * performance * quality) / 10000;

                return {
                    machineId: machine._id,
                    machineName: machine.machineName,
                    machineCode: machine.machineCode,
                    totalProduced,
                    totalRejected,
                    goodQuantity,
                    downtimeMinutes: Number(downtimeMinutes.toFixed(2)),
                    operatingMinutes: Number(operatingMinutes.toFixed(2)),
                    availability: Number(availability.toFixed(2)),
                    performance: Number(performance.toFixed(2)),
                    quality: Number(quality.toFixed(2)),
                    oee: Number(oee.toFixed(2))
                };
            });

            // Overall factory OEE: aggregate quantities and times.
            const totals = machineOEE.reduce(
                (acc, item) => {
                    acc.produced += item.totalProduced;
                    acc.rejected += item.totalRejected;
                    acc.downtime += item.downtimeMinutes;
                    acc.operating += item.operatingMinutes;
                    acc.ideal += item.totalProduced;
                    return acc;
                },
                {
                    produced: 0,
                    rejected: 0,
                    downtime: 0,
                    operating: 0,
                    ideal: 0
                }
            );

            const totalIdealSeconds = productionRecords.reduce(
                (sum, record) => {
                    const cycleTime =
                        Number(
                            record.batch?.product?.idealCycleTimeSeconds
                        ) || 0;

                    return (
                        sum +
                        (Number(record.quantityProduced) || 0) * cycleTime
                    );
                },
                0
            );

            const totalPlannedMinutes =
                machines.length * PLANNED_MINUTES;

            const totalOperatingMinutes = Math.max(
                0,
                totalPlannedMinutes - totals.downtime
            );

            const overallAvailability =
                totalPlannedMinutes > 0
                    ? (totalOperatingMinutes / totalPlannedMinutes) * 100
                    : 0;

            const totalProductionMinutes = productionRecords.reduce(
                (sum, record) =>
                    sum + (Number(record.productionTime) || 0),
                0
            );

            const overallPerformance =
                totalProductionMinutes > 0
                    ? (totalIdealSeconds / (totalProductionMinutes * 60)) *
                      100
                    : 0;

            const overallQuality =
                totals.produced > 0
                    ? ((totals.produced - totals.rejected) /
                          totals.produced) *
                      100
                    : 0;

            const overallOEE =
                (overallAvailability *
                    overallPerformance *
                    overallQuality) /
                10000;

            res.json({
                date: startOfDay,
                plannedMinutesPerMachine: PLANNED_MINUTES,
                overall: {
                    totalMachines: machines.length,
                    totalProduced: totals.produced,
                    totalRejected: totals.rejected,
                    totalGood: totals.produced - totals.rejected,
                    availability: Number(overallAvailability.toFixed(2)),
                    performance: Number(overallPerformance.toFixed(2)),
                    quality: Number(overallQuality.toFixed(2)),
                    oee: Number(overallOEE.toFixed(2))
                },
                machines: machineOEE
            });
        } catch (error) {
            console.error("OEE calculation error:", error);

            res.status(500).json({
                message: "Failed to calculate OEE",
                error: error.message
            });
        }
    }
);

module.exports = router;
