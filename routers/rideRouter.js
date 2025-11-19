const router = require("express").Router();
const mongoose = require("mongoose");
const User = require("../schemas/userSchema");
const Ride = require("../schemas/rideSchema");
const Agent = require("../schemas/rideInsectSchema");

router.get("/", async (req, res) => {
  const reqRide = await Ride.findOne({
    userId: req.user._id,
    status: { $ne: "completed" },
  });
  if (reqRide && reqRide.status !== "completed") {
    console.log("ride required:", reqRide);
    return res.render("ride", {
      title: "Ongoing Ride",
      user: req.user,
      ride: reqRide,
    });
  }
  const reqAgent = await Agent.findOne({ agentId: req.user.id });
  if (reqAgent) {
    const pendingRides = await Ride.find({
      $or: [
        { agentId: { $exists: false } },
        { agentId: null },
        { agentId: "" },
        { agentId: "UNASSIGNED" },
      ],
      status: "Finding you an agent",
    }).sort({ date: 1 });

    const assignedRide = await Ride.findOne({
      agentId: req.user.id,
      status: {
        $in: ["An agent is on their way to pick you up.", "ongoing"],
      },
    });

    const rideUser = assignedRide
      ? await User.findById(assignedRide.userId)
      : null;

    return res.render("ride-agent", {
      title: "Agent Dashboard",
      user: req.user,
      rideUser,
      agent: reqAgent,
      pendingRides,
      assignedRide,
    });
  }
  res.render("ride", { title: "Ride Service", user: req.user, ride: null });
});

router.get("/become-agent", async (req, res) => {
  try {
    const existingAgent = await Agent.findOne({ agentId: req.user.id });
    if (existingAgent) {
      return res.redirect("/ride");
    }

    await Agent.create({ agentId: req.user.id, company: "Vectura" });
    res.redirect("/ride");
  } catch (error) {
    console.error("margya:", error);
    res.status(500).send("scene hogya.");
  }
});

router.post("/request", async (req, res) => {
  const { pickupX, pickupY, dropoffX, dropoffY } = req.body;

  if (
    pickupX === undefined ||
    pickupY === undefined ||
    dropoffX === undefined ||
    dropoffY === undefined
  ) {
    return res.status(400).send({
      success: false,
      message: "pickup and dropoff not selected",
    });
  }

  try {
    const ongoingRide = await Ride.findOne({
      userId: req.user.id,
      status: {
        $in: [
          "ongoing",
          "An agent is on their way to pick you up.",
          "Finding you an agent",
        ],
      },
    });

    if (ongoingRide) {
      return res.status(400).send({
        success: false,
        message: "you already have an ongoing ride bro",
      });
    }

    const newRide = new Ride({
      userId: req.user.id,
      pickupLocation: { x: Number(pickupX), y: Number(pickupY) },
      dropoffLocation: { x: Number(dropoffX), y: Number(dropoffY) },
    });

    await newRide.save();

    res.send({
      success: true,
      message: "Finding you an agent",
      newRide,
    });
  } catch (error) {
    console.error("failed to create ride:", error);
    res.status(500).send({
      success: false,
      message: "failed to request ride",
    });
  }
});

router.post("/accept", async (req, res) => {
  try {
    const { rideId } = req.body;
    if (!rideId) {
      return res.status(400).send({
        success: false,
        message: "ride id is required",
      });
    }

    const agent = await Agent.findOne({ agentId: req.user.id });
    if (!agent) {
      return res.status(403).send({
        success: false,
        message: "you aren't regged as an agent",
      });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).send({
        success: false,
        message: "ride not found",
      });
    }

    if (ride.agentId && ride.agentId !== "UNASSIGNED" && ride.agentId !== "") {
      return res.status(400).send({
        success: false,
        message: "ride already assigned",
      });
    }

    ride.agentId = req.user.id;
    ride.status = "An agent is on their way to pick you up.";
    await ride.save();

    res.send({
      success: true,
      ride,
    });
  } catch (error) {
    console.error("accept ride margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to accept ride",
    });
  }
});

router.post("/start", async (req, res) => {
  try {
    const { rideId, agentX, agentY, pickupX, pickupY } = req.body;
    if (!rideId) {
      return res.status(400).send({
        success: false,
        message: "ride id is required",
      });
    }

    const ride = await Ride.findOne({ _id: rideId, agentId: req.user.id });
    if (!ride) {
      return res.status(404).send({
        success: false,
        message: "ride not found",
      });
    }

    let px = ride.pickupLocation.x;
    let py = ride.pickupLocation.y;

    if (agentX !== undefined && agentY !== undefined) {
      px = pickupX !== undefined ? Number(pickupX) : ride.pickupLocation.x;
      py = pickupY !== undefined ? Number(pickupY) : ride.pickupLocation.y;
      const distance = Math.hypot(Number(agentX) - px, Number(agentY) - py);
      if (distance > 20) {
        return res.status(400).send({
          success: false,
          message: "reach the user before starting the ride.",
        });
      }
    }

    ride.status = "ongoing";
    ride.pickupLocation = { x: px, y: py };
    await ride.save();

    res.send({
      success: true,
      ride,
    });
  } catch (error) {
    console.error("start ride margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to start ride",
    });
  }
});

router.post("/complete", async (req, res) => {
  try {
    const { rideId, agentX, agentY } = req.body;
    if (!rideId) {
      return res.status(400).send({
        success: false,
        message: "ride id is req",
      });
    }

    const ride = await Ride.findOne({ _id: rideId, agentId: req.user.id });
    if (!ride) {
      return res.status(404).send({
        success: false,
        message: "ride not found",
      });
    }

    if (ride.status !== "ongoing") {
      return res.status(400).send({
        success: false,
        message: "ride not started",
      });
    }

    if (agentX === undefined || agentY === undefined) {
      return res.status(400).send({
        success: false,
        message: "agent position is not provided",
      });
    }

    const distance = Math.hypot(
      Number(agentX) - ride.dropoffLocation.x,
      Number(agentY) - ride.dropoffLocation.y
    );

    if (distance > 20) {
      return res.status(400).send({
        success: false,
        message: "reach the dropoff bro.",
      });
    }

    ride.status = "completed";
    await ride.save();

    res.send({
      success: true,
      ride,
    });
  } catch (error) {
    console.error("complete ride margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to complete ride",
    });
  }
});

router.get("/user/state", async (req, res) => {
  try {
    const ride = await Ride.findOne({
      userId: req.user.id,
      status: { $ne: "completed" },
    });

    if (!ride) {
      return res.send({
        success: true,
        ride: null,
        assignedAgent: null,
      });
    }

    let assignedAgent = null;
    if (
      ride.agentId &&
      ride.agentId !== "UNASSIGNED" &&
      mongoose.isValidObjectId(ride.agentId)
    ) {
      assignedAgent = await User.findById(ride.agentId).select("fname lname");
    }

    res.send({
      success: true,
      ride,
      assignedAgent,
    });
  } catch (error) {
    console.error("user state margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to get user state",
    });
  }
});

router.get("/agent/state", async (req, res) => {
  try {
    const agent = await Agent.findOne({ agentId: req.user.id });
    if (!agent) {
      return res.status(403).send({
        success: false,
        message: "you aren't regged as an agent",
      });
    }

    const pendingRides = await Ride.find({
      $or: [
        { agentId: { $exists: false } },
        { agentId: null },
        { agentId: "" },
        { agentId: "UNASSIGNED" },
      ],
      status: "Finding you an agent",
    }).sort({ date: 1 });

    const assignedRide = await Ride.findOne({
      agentId: req.user.id,
      status: {
        $in: ["An agent is on their way to pick you up.", "ongoing"],
      },
    });

    let rideUser = null;
    if (assignedRide) {
      rideUser = await User.findById(assignedRide.userId);
    }

    res.send({
      success: true,
      pendingRides,
      assignedRide,
      rideUser,
    });
  } catch (error) {
    console.error("agent state margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to get agent state",
    });
  }
});

router.get("/manage", async (req, res) => {
  const agents = await Agent.find({});
  if (req.user.company !== "Vectura") {
    return res.status(403).send("Access denied");
  }
  res.render("manage-agents", {
    title: "Manage Agents",
    user: req.user,
    agents,
  });
});

module.exports = router;
