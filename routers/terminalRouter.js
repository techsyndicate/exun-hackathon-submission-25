const router = require("express").Router();

router.post("/", async (req, res) => {
  const { command } = req.body;
  const cmdline = command.split(" ");
  if (cmdline[0] === "echo") {
    return res.end(cmdline.slice(1).join(" "))
  } else if (cmdline[0] === "") {
    return res.end("")
  } else {
    return res.end("Command not found.")
  }
});

module.exports = router;
