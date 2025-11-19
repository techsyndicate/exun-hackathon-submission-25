const router = require("express").Router();

router.get("/", async (req, res) => {
  res.render("desktop", { title: "Desktop", user: req.user });
});

module.exports = router;
