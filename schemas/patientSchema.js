const mongoose = require("mongoose");
const reqString = { type: String, required: true };

const patientSchema = mongoose.Schema({
  id: reqString,
  date: { type: Date, default: Date.now },
  illness: reqString,
  medication: reqString,
  doctor: { type: Object, default: "Pending" },
  verified: { type: Boolean, default: false, required: true },
  details: reqString,
  feedbacks: { type: Array, default: [] },
});

module.exports = mongoose.model("Patient", patientSchema);
