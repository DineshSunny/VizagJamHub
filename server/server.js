const express = require("express");

const cors = require("cors");

const path = require("path");

const {
  databaseEvents
} = require("./utils/databasesync");

const {
  startDatabaseBackupService
} = require("./utils/databasebackupservice");

/* =================================

   ENVIRONMENT

================================= */

require("dotenv").config({

  path: path.resolve(__dirname, "../.env")

});


/* =================================

   APP CONFIGURATION

================================= */

const app = express();

const port = 3000;


/* =================================

   MIDDLEWARE

================================= */

app.use(cors());

app.use(express.json());

app.use(

  express.urlencoded({

    extended: true

  })

);


/* =================================

   BACKEND ROUTES

================================= */

const lyricsRoutes =

  require("./routes/admin/lyrics");

const chordsRoutes =

  require("./routes/admin/chords");

const showsRoutes =

  require("./routes/admin/shows");


/* =================================
   TICKET ROUTES
================================= */

const {

  router: ticketRoutes

} = require("./routes/admin/tickets/ticket");

const ticketPaymentRoutes =

  require("./routes/admin/tickets/ticketpayments");


/* =================================
   ACADEMY ROUTES
================================= */

const paymentRoutes =

  require("./routes/academy/payment");

const {

  router: enrollmentRoutes

} = require("./routes/academy/enrollment");


/* =================================
   INDEX ROUTES
================================= */

const bandconnectRoutes =

  require("./routes/index/bandconnect");


/* =================================
   REGISTER ROUTES
================================= */

app.use(lyricsRoutes);

app.use(chordsRoutes);

app.use(showsRoutes);

app.use("/api/tickets", ticketRoutes);

/* =================================
   DATABASE LIVE SYNCHRONIZATION
================================= */

app.get("/api/database/events", (req, res) => {

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  res.flushHeaders();

  res.write(": connected\n\n");

  const sendUpdate = (event) => {

    res.write(
      `event: database-change\n` +
      `data: ${JSON.stringify(event)}\n\n`
    );

  };

  databaseEvents.on(
    "database-change",
    sendUpdate
  );

  const heartbeat = setInterval(() => {

    res.write(": heartbeat\n\n");

  }, 25000);

  res.on("close", () => {

    clearInterval(heartbeat);

    databaseEvents.removeListener(
      "database-change",
      sendUpdate
    );

  });

});

app.use(ticketPaymentRoutes);

app.use(paymentRoutes);

app.use(enrollmentRoutes);

app.use(bandconnectRoutes);


/* =================================

   FRONTEND

================================= */

app.use(

  express.static(

    path.join(__dirname, "../public")

  )

);


/* =================================

   HOME PAGE

================================= */

app.get("/", (req, res) => {

  res.sendFile(

    path.join(

      __dirname,

      "../public/pages/index/index.html"

    )

  );

});


/* =================================

   START SERVER

================================= */

const server = app.listen(port);

server.once("listening", () => {

  console.log(
    "vizag jamhub server running on port " + port
  );

  startDatabaseBackupService();

});

server.on("error", (error) => {

  console.error(
    "[Server] Startup failed:",
    error.message
  );

  process.exitCode = 1;

});
