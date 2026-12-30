require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");

const Machine = require("./models/Machine");
const Product = require("./models/Product");
const ProductionPlan = require("./models/ProductionPlan");
const Batch = require("./models/Batch");
const ProductionRecord = require("./models/ProductionRecord");
const Inventory = require("./models/Inventory");
const QualityInspection = require("./models/QualityInspection");
const Downtime = require("./models/Downtime");

// Demonstration records only. This script does not delete existing records or users.
// Dates are fixed for repeatable upserts; change them if you want a newer demo period.
const dateAt = (day, hour = 8, minute = 0) =>
  new Date(`2026-10-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00.000Z`);

const machineSeed = [
  ["Washing Machine", "MCH-001", "RUNNING", "Washing Section"],
  ["Vegetable Cutter", "MCH-002", "RUNNING", "Preparation Section"],
  ["Industrial Mixer", "MCH-003", "IDLE", "Mixing Section"],
  ["Steam Cooker", "MCH-004", "RUNNING", "Cooking Section"],
  ["Filling Machine", "MCH-005", "RUNNING", "Filling Section"],
  ["Sealing Machine", "MCH-006", "DOWN", "Packaging Section"],
  ["Labeling Machine", "MCH-007", "RUNNING", "Packaging Section"],
  ["Packaging Conveyor", "MCH-008", "IDLE", "Packaging Section"],
  ["Cold Storage Unit", "MCH-009", "MAINTENANCE", "Storage Area"],
  ["Weighing Machine", "MCH-010", "RUNNING", "Quality Control"]
];

const productSeed = [
  ["Tomato Sauce", "PRD-001", "Sauces", "bottles", 2.5],
  ["Mango Pulp", "PRD-002", "Fruit Processing", "pouches", 1.8],
  ["Mixed Fruit Jam", "PRD-003", "Spreads", "jars", 3.0],
  ["Potato Chips", "PRD-004", "Snacks", "packets", 1.5],
  ["Wheat Flour", "PRD-005", "Grains", "bags", 2.8],
  ["Pickle Mix", "PRD-006", "Pickles", "jars", 3.2],
  ["Apple Juice", "PRD-007", "Beverages", "bottles", 2.2],
  ["Chilli Sauce", "PRD-008", "Sauces", "bottles", 2.5]
];

const inventorySeed = [
  ["Tomatoes", "RAW-001", "Raw Material", 850, "kg", 200],
  ["Mangoes", "RAW-002", "Raw Material", 140, "kg", 180],
  ["Potatoes", "RAW-003", "Raw Material", 620, "kg", 150],
  ["Wheat Grain", "RAW-004", "Raw Material", 1200, "kg", 300],
  ["Apples", "RAW-005", "Raw Material", 95, "kg", 120],
  ["Sugar", "RAW-006", "Ingredient", 260, "kg", 100],
  ["Salt", "RAW-007", "Ingredient", 180, "kg", 50],
  ["Cooking Oil", "RAW-008", "Ingredient", 75, "litres", 100],
  ["Glass Bottles", "PKG-001", "Packaging", 2400, "pieces", 500],
  ["Plastic Pouches", "PKG-002", "Packaging", 420, "pieces", 600],
  ["Labels", "PKG-003", "Packaging", 3600, "pieces", 800],
  ["Cartons", "PKG-004", "Packaging", 950, "pieces", 200]
];

async function upsertBy(Model, filter, values) {
  return Model.findOneAndUpdate(filter, { $set: values }, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
    runValidators: true
  });
}

async function seed() {
  try {
    await connectDB();

    const machines = {};
    for (const [machineName, machineCode, status, location] of machineSeed) {
      machines[machineCode] = await upsertBy(Machine, { machineCode }, { machineName, machineCode, status, location });
    }

    const products = {};
    for (const [productName, productCode, category, unit, idealCycleTimeSeconds] of productSeed) {
      products[productCode] = await upsertBy(Product, { productCode }, { productName, productCode, category, unit,idealCycleTimeSeconds });
    }

    for (const [materialName, materialCode, category, quantity, unit, minimumStock] of inventorySeed) {
      await upsertBy(Inventory, { materialCode }, { materialName, materialCode, category, quantity, unit, minimumStock });
    }

    const machineCodes = Object.keys(machines);
    const productCodes = Object.keys(products);
    const planStatuses = ["COMPLETED", "COMPLETED", "IN_PROGRESS", "PLANNED", "COMPLETED"];
    const batchStatuses = ["COMPLETED", "COMPLETED", "RUNNING", "PLANNED", "COMPLETED"];
    const downtimeReasons = [
      ["Seal jaw temperature below target", "BREAKDOWN", 65],
      ["Scheduled preventive service", "MAINTENANCE", 90],
      ["Packaging film replenishment", "MATERIAL_SHORTAGE", 35],
      ["Brief power interruption", "POWER_FAILURE", 22],
      ["Operator changeover", "OPERATOR_ISSUE", 18]
    ];

    for (let i = 1; i <= 25; i++) {
      const day = ((i - 1) % 25) + 1;
      const productCode = productCodes[(i - 1) % productCodes.length];
      const machineCode = machineCodes[(i - 1) % machineCodes.length];
      const product = products[productCode];
      const machine = machines[machineCode];
      const plannedQuantity = 800 + ((i * 137) % 1200);
      const producedQuantity = i % 5 === 0 ? Math.round(plannedQuantity * 0.72) : Math.round(plannedQuantity * (0.88 + (i % 9) / 100));
      const rejectedQuantity = Math.max(4, Math.round(producedQuantity * (i % 4 === 0 ? 0.055 : 0.018)));
      const startTime = dateAt(day, 7 + (i % 3), (i * 7) % 60);
      const endTime = dateAt(day, 13 + (i % 4), (i * 11) % 60);
      const planStatus = planStatuses[(i - 1) % planStatuses.length];
      const batchStatus = batchStatuses[(i - 1) % batchStatuses.length];
      const batchNumber = `DEMO-B${String(i).padStart(3, "0")}`;

      await upsertBy(ProductionPlan,
        { product: product._id, startDate: startTime },
        { product: product._id, plannedQuantity, startDate: startTime, endDate: endTime, status: planStatus }
      );

      const batch = await upsertBy(Batch, { batchNumber }, {
    batchNumber,
    product: product._id,
    machine: machine._id,
    plannedQuantity,
    producedQuantity: batchStatus === "PLANNED" ? 0 : producedQuantity,
    rejectedQuantity: batchStatus === "PLANNED" ? 0 : rejectedQuantity,
    status: batchStatus,
    startTime: batchStatus === "PLANNED" ? undefined : startTime,
    endTime: batchStatus === "COMPLETED" ? endTime : undefined
});

      await upsertBy(ProductionRecord, { batch: batch._id, machine: machine._id }, {
        batch: batch._id,
        machine: machine._id,
        quantityProduced: batchStatus === "PLANNED" ? 0 : producedQuantity,
        quantityRejected: batchStatus === "PLANNED" ? 0 : rejectedQuantity,
        productionTime: batchStatus === "PLANNED" ? 0 : Math.round((endTime - startTime) / 60000)
      });

      if (i <= 20) {
        const inspectedQuantity = Math.max(0, producedQuantity - rejectedQuantity);
        await upsertBy(QualityInspection, { batch: batch._id }, {
          batch: batch._id,
          inspectedQuantity,
          passedQuantity: Math.max(0, inspectedQuantity - Math.round(inspectedQuantity * (i % 6 === 0 ? 0.04 : 0.012))),
          rejectedQuantity,
          defectType: i % 6 === 0 ? "Packaging defect" : i % 4 === 0 ? "Weight variation" : "No major defect",
          remarks: i % 6 === 0 ? "Sample batch flagged for follow-up" : "Demo inspection record"
        });
      }

      if (i <= 20) {
        const [reason, category, durationMinutes] = downtimeReasons[(i - 1) % downtimeReasons.length];
        const downtimeStart = dateAt(day, 9 + (i % 5), (i * 13) % 60);
        const downtimeEnd = new Date(downtimeStart.getTime() + durationMinutes * 60000);
        await upsertBy(Downtime, { machine: machine._id, startTime: downtimeStart }, {
          machine: machine._id,
          startTime: downtimeStart,
          endTime: downtimeEnd,
          durationMinutes,
          reason,
          category
        });
      }
    }

    const counts = await Promise.all([
      Machine.countDocuments(), Product.countDocuments(), ProductionPlan.countDocuments(),
      Batch.countDocuments(), ProductionRecord.countDocuments(), QualityInspection.countDocuments(),
      Downtime.countDocuments(), Inventory.countDocuments()
    ]);

    console.log("\nDemo data upsert completed. Existing records and users were not deleted.");
    console.log({
      machines: counts[0], products: counts[1], productionPlans: counts[2], batches: counts[3],
      productionRecords: counts[4], qualityInspections: counts[5], downtimeRecords: counts[6], inventoryItems: counts[7]
    });
  } catch (error) {
    console.error("Demo data seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
