const router = require("express").Router();
const User = require("../schemas/userSchema");
const Patient = require("../schemas/patientSchema");

router.get("/", async (req, res) => {
  if (req.user.patient[0] === false) {
    console.log("No patient data");
    return res.render("patient", {
      title: "di Medela",
      user: req.user,
      patientData: null,
    });
  }
  const patientData = await Patient.findById(req.user.patient[1]);
  console.log("found patient", patientData);
  res.render("patient", {
    title: "di Medela",
    user: req.user,
    patientData,
  });
});

router.get("/state", async (req, res) => {
  try {
    if (!req.user.patient || req.user.patient[0] === false) {
      return res.send({
        success: true,
        patientData: null,
      });
    }
    const patientId = req.user.patient[1];
    const patientData = await Patient.findById(patientId);
    res.send({
      success: true,
      patientData,
    });
  } catch (error) {
    console.error("patient state margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to get patient state",
    });
  }
});

router.post("/req", async (req, res) => {
  try {
    const { userId, illness, details } = req.body;
    const reqUser = await User.findById(userId);
    console.log(reqUser);
    if (!reqUser) {
      return res.status(404).send({
        success: false,
        message: "User not found",
      });
    }
    const newPatient = new Patient({
      id: reqUser.id,
      illness,
      details,
      verified: false,
      medication: "Pending",
      doctor: "Pending",
      feedbacks: [],
    });
    await newPatient.save();

    await User.findByIdAndUpdate(reqUser._id, {
      patient: [true, newPatient._id],
    });

    res.send({
      success: true,
      patient: newPatient,
    });
  } catch (error) {
    console.error("patient req margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to create patient request",
    });
  }
});

router.post("/feedback", async (req, res) => {
  try {
    const { feedback } = req.body;
    const patientId = req.user.patient[1];
    const reqPatient = await Patient.findById(patientId);
    if (!reqPatient) {
      return res.status(404).send({
        success: false,
        message: "patient not found",
      });
    }
    const newFeedbacks = [
      [feedback, Date.now()],
      ...(reqPatient.feedbacks || []),
    ];
    const updated = await Patient.findByIdAndUpdate(
      patientId,
      {
        $set: { feedbacks: newFeedbacks },
      },
      { new: true }
    );
    res.send({
      success: true,
      patient: updated,
    });
  } catch (error) {
    console.error("feedback margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to submit feedback",
    });
  }
});

router.get("/doctor", async (req, res) => {
  const pendingPatientsDocs = await Patient.find({ verified: false });
  const admittedPatientsDocs = await Patient.find({ verified: true });

  const pendingPatients = [];
  for (let i = 0; i < pendingPatientsDocs.length; i++) {
    const user = await User.findById(pendingPatientsDocs[i].id);
    pendingPatients.push({ patient: pendingPatientsDocs[i], user });
  }

  const admittedPatients = [];
  for (let i = 0; i < admittedPatientsDocs.length; i++) {
    const user = await User.findById(admittedPatientsDocs[i].id);
    admittedPatients.push({ patient: admittedPatientsDocs[i], user });
  }

  res.render("doctor", {
    title: "di Medela - Doctor Portal",
    user: req.user,
    pendingPatients,
    admittedPatients,
  });
});

router.get("/doctor/state", async (req, res) => {
  try {
    const pendingPatientsDocs = await Patient.find({ verified: false });
    const admittedPatientsDocs = await Patient.find({ verified: true });

    const pendingPatients = [];
    for (let i = 0; i < pendingPatientsDocs.length; i++) {
      const user = await User.findById(pendingPatientsDocs[i].id);
      pendingPatients.push({ patient: pendingPatientsDocs[i], user });
    }

    const admittedPatients = [];
    for (let i = 0; i < admittedPatientsDocs.length; i++) {
      const user = await User.findById(admittedPatientsDocs[i].id);
      admittedPatients.push({ patient: admittedPatientsDocs[i], user });
    }

    res.send({
      success: true,
      pendingPatients,
      admittedPatients,
    });
  } catch (error) {
    console.error("doctor state margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to get doctor state",
    });
  }
});

router.get("/doctor/manage", async (req, res) => {
  const patients = await Patient.find({ verified: true });
  const users = [];
  for (let i = 0; i < patients.length; i++) {
    const user = await User.findById(patients[i].id);
    users.push({ patient: patients[i], user: user });
  }
  res.render("admitted-patients", {
    title: "di Medela - Manage Patients",
    user: req.user,
    patients: users,
  });
});

router.get("/doctor/manage/:id", async (req, res) => {
  const patientId = req.params.id;
  const patient = await Patient.findById(patientId);
  const user = await User.findById(patient.id);
  res.render("patient-details", {
    title: "di Medela - Patient Details",
    user: req.user,
    patient,
    patientUser: user,
  });
});

router.post("/doctor/manage/:id/updateMedication", async (req, res) => {
  const patientId = req.params.id;
  const { medication } = req.body;
  await Patient.findByIdAndUpdate(patientId, { $set: { medication } });
  res.redirect(`/patient/doctor/manage/${patientId}`);
});

router.post("/doctor/verify", async (req, res) => {
  try {
    const { patientId, medication } = req.body;
    if (!patientId || !medication) {
      return res.status(400).send({
        success: false,
        message: "patient id and medication are required",
      });
    }

    const updated = await Patient.findOneAndUpdate(
      { _id: patientId },
      { $set: { verified: true, medication, doctor: req.user.id } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).send({
        success: false,
        message: "patient not found",
      });
    }

    res.send({
      success: true,
      patient: updated,
    });
  } catch (error) {
    console.error("verify margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to verify patient",
    });
  }
});

router.post("/doctor/updateMedication", async (req, res) => {
  try {
    const { patientId, medication } = req.body;
    if (!patientId || !medication) {
      return res.status(400).send({
        success: false,
        message: "patient id and medication are required",
      });
    }

    const updated = await Patient.findByIdAndUpdate(
      patientId,
      { $set: { medication } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).send({
        success: false,
        message: "patient not found",
      });
    }

    res.send({
      success: true,
      patient: updated,
    });
  } catch (error) {
    console.error("update med margya:", error);
    res.status(500).send({
      success: false,
      message: "failed to update medication",
    });
  }
});

module.exports = router;
