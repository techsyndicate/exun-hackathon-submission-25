const mongoose = require("mongoose");
const reqString = { type: String, required: true };

const rideInsectSchema = mongoose.Schema({
  agentId: reqString,
  ongoingRide: { type: Object, default: {} },
  rideHistory: { type: Array, default: [] },
});

module.exports = mongoose.model("Ride Insect", rideInsectSchema);
