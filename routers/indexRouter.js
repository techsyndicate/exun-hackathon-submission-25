const router = require("express").Router();
const User = require("../schemas/userSchema");
const Patient = require("../schemas/patientSchema");
const Ride = require("../schemas/rideSchema");
const Agent = require("../schemas/rideInsectSchema");

router.get("/", async (req, res) => {
  try {
    if (!req.user) {
      return res.render("index", { user: null });
    }

    const ride = await Ride.findOne({
      userId: req.user._id,
      status: { $ne: "completed" },
    });

    const agent = await Agent.findOne({ agentId: req.user.id });

    let pendingRides = [];
    let assignedRide = null;
    let rideUser = null;

    if (agent) {
      pendingRides = await Ride.find({
        $or: [
          { agentId: { $exists: false } },
          { agentId: null },
          { agentId: "" },
          { agentId: "UNASSIGNED" },
        ],
        status: "Finding you an agent",
      }).sort({ date: 1 });

      assignedRide = await Ride.findOne({
        agentId: req.user.id,
        status: {
          $in: ["An agent is on their way to pick you up.", "ongoing"],
        },
      });

      if (assignedRide) {
        rideUser = await User.findById(assignedRide.userId);
      }
    }

    let patientData = null;
    let title = "Welcome";

    const patientInfo = Array.isArray(req.user.patient)
      ? req.user.patient
      : null;

    if (ride) {
      console.log("ride required:", ride);
      title = "Ongoing Ride";
    } else if (patientInfo && patientInfo[0] === true && patientInfo[1]) {
      patientData = await Patient.findById(patientInfo[1]);
      console.log("found patient", patientData);
      title = "di Medela";
    } else if (patientInfo && patientInfo[0] === false) {
      console.log("No patient data");
      title = "di Medela";
    } else if (agent) {
      title = "Agent Dashboard";
    }

    const pendingPatients = [];
    const admittedPatients = [];

    return res.render("index", {
      title,
      user: req.user,
      ride: ride || null,
      patientData,
      pendingRides,
      assignedRide,
      rideUser,
      agent,
      pendingPatients,
      admittedPatients,
    });
  } catch (error) {
    console.error("failed to load home page:", error);
    return res.status(500).send("Failed to load home page");
  }
});

module.exports = router;
