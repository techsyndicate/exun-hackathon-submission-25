const mongoose = require("mongoose");

const coordinateSchema = new mongoose.Schema(
  {
    x: { type: Number, required: true },
    y: { type: Number, required: true },
  },
  { _id: false }
);

const rideSchema = new mongoose.Schema({
  agentId: { type: String, default: "UNASSIGNED" },
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  pickupLocation: { type: coordinateSchema, required: true },
  dropoffLocation: { type: coordinateSchema, required: true },
  status: {
    type: String,
    default: "Finding you an agent",
  },
  date: { type: Date, default: Date.now },
  reports: { type: String, default: "" },
});

module.exports = mongoose.model("Ride Schema", rideSchema);
