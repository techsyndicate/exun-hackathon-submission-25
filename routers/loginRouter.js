const { ensureAuthenticated } = require("../utils/authenticate");

const router = require("express").Router(),
  passport = require("passport"),
  User = require("../schemas/userSchema");

router.get("/", (req, res) => {
  // res.render("login", { title: "Login", user: req.user });
  res.redirect("/");
});

router.post("/", (req, res, next) =>
  passport.authenticate("local", (err, user, info) => {
    console.log("call hua");
    if (err) {
      return res.render("index", {
        user: null,
        error: "Something went wrong.",
      });
    }
    if (!user) {
      return res.render("index", { user: null, error: "Invalid credentials." });
    }
    req.logIn(user, (err) => {
      if (err) {
        return res.render("index", {
          user: null,
          error: "Something went wrong.",
        });
      }
      return res.redirect("/");
    });
  })(req, res, next)
);

module.exports = router;
