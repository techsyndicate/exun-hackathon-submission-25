const router = require("express").Router();

router.get("/", async (req, res) => {
  res.render("receive", { title: "Receive", user: req.user });
});

module.exports = router;
