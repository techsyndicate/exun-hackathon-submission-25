const router = require("express").Router();

router.get("/", async (req, res) => {
  res.render("send", { title: "Send", user: req.user });
});

module.exports = router;
