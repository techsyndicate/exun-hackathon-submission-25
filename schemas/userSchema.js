const mongoose = require("mongoose");
const reqString = { type: String, required: true };
const nonReqString = { type: String, required: false };

const userSchema = mongoose.Schema({
  fname: reqString,
  lname: reqString,
  email: reqString,
  password: reqString,
  date: { type: Date, default: Date.now },
  company: nonReqString,
  patient: { type: Array, default: [false] },
  rides: { type: Array, default: [] },
});

module.exports = mongoose.model("User", userSchema);
