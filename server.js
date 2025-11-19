require("dotenv").config();

const express = require("express"),
  mongoose = require("mongoose"),
  passport = require("passport"),
  session = require("express-session"),
  flash = require("express-flash"),
  app = express(),
  passportInit = require("./utils/passport-config"),
  {
    ensureAuthenticated,
    forwardAuthenticated,
  } = require("./utils/authenticate"),
  PORT = process.env.PORT || 5000,
  bodyParser = require("body-parser"),
  http = require("http"),
  path = require("path"),
  { Server } = require("socket.io");

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

server.listen(5000);
const indexRouter = require("./routers/indexRouter"),
  loginRouter = require("./routers/loginRouter"),
  regRouter = require("./routers/regRouter"),
  receiveRouter = require("./routers/receiveRouter"),
  sendRouter = require("./routers/sendRouter"),
  patientRouter = require("./routers/patientRouter"),
  desktopRouter = require("./routers/desktopRouter"),
  rideRouter = require("./routers/rideRouter"),
  terminalRouter = require("./routers/terminalRouter");

app.use(express.static("public"));
app.use(
  session({
    secret: process.env.SESSION_SECRET,
  })
);
app.set("view engine", "ejs");
app.use(express.json());
app.use(
  "/socket.io",
  express.static(path.join(__dirname, "node_modules/socket.io/client-dist"))
);
app.use(express.urlencoded({ extended: false }));
app.use(bodyParser.urlencoded({ extended: true }));
passportInit(passport);
app.use(flash());
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: true,
    saveUninitialized: true,
  })
);
app.use(passport.initialize());
app.use(passport.session());

mongoose.connect(process.env.MONGO_URI, console.log("MONGODB CONNECTED"));

app.use("/", indexRouter);
app.use("/login", forwardAuthenticated, loginRouter);
app.use("/register", forwardAuthenticated, regRouter);
app.use("/desktop", ensureAuthenticated, desktopRouter);
app.use("/send", ensureAuthenticated, sendRouter);
app.use("/patient", ensureAuthenticated, patientRouter);
app.use("/receive", ensureAuthenticated, receiveRouter);
app.use("/ride", ensureAuthenticated, rideRouter);
app.use("/terminal", terminalRouter);

app.get("/logout", (req, res) => {
  req.logout((err) => {
    if (err) console.log(err);
    return res.redirect("/login");
  });
});

io.on("connection", (socket) => {
  socket.on("join", (room) => {
    const roomInfo = io.sockets.adapter.rooms.get(room);
    const clients = roomInfo?.size ?? 0;
    if (clients >= 2) {
      socket.emit("full");
      return;
    }
    socket.join(room);
    if (clients === 0) {
      socket.emit("created");
    } else {
      io.in(room).emit("ready");
    }
  });

  socket.on("signal", ({ room, data }) => {
    socket.to(room).emit("signal", data);
  });

  socket.on("disconnecting", () => {
    const rooms = socket.rooms;
    rooms.forEach((r) => {
      if (r !== socket.id) {
        socket.to(r).emit("peer-left");
      }
    });
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
