const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const QRCode = require("qrcode");

const {
  notifyDatabaseChange
} = require("../../../utils/databasesync");

const router = express.Router();

const ticketsFile = path.join(
  __dirname,
  "../../../../database/admin/tickets/tickets.json"
);


/* =================================
   JSON HELPERS
================================= */

function readJSON(file) {

  try {

    if (!fs.existsSync(file)) {
      return [];
    }

    const data =
      fs.readFileSync(
        file,
        "utf8"
      );

    if (!data.trim()) {
      return [];
    }

    return JSON.parse(data);

  } catch (error) {

    console.error(
      "Ticket database read error:",
      error
    );

    return [];

  }

}


function writeJSON(file, data) {

  fs.writeFileSync(
    file,
    JSON.stringify(data, null, 2),
    {
      encoding: "utf8",
      mode: 0o600
    }
  );

  fs.chmodSync(file, 0o600);

  notifyDatabaseChange("tickets", "updated");

}


/* =================================
   GENERATE BOOKING ID
================================= */

function generateTicketId() {

  return (
    "VJH-" +
    Date.now()
      .toString(36)
      .toUpperCase() +
    "-" +
    crypto
      .randomBytes(4)
      .toString("hex")
      .toUpperCase()
  );

}


/* =================================
   GENERATE ADMISSION TICKET ID
================================= */

function generateAdmissionTicketId() {

  return (
    "VJH-TKT-" +
    Date.now()
      .toString(36)
      .toUpperCase() +
    "-" +
    crypto
      .randomBytes(4)
      .toString("hex")
      .toUpperCase()
  );

}


/* =================================
   GENERATE QR TOKEN
================================= */

function generateQRToken() {

  return crypto
    .randomBytes(32)
    .toString("hex")
    .toUpperCase();

}


/* =================================
   CREATE ADMISSION TICKETS
================================= */

function createAdmissionTickets(
  customer,
  bookingId,
  now
) {

  const quantity =
    Math.max(
      Number(
        customer.quantity
      ) || 1,
      1
    );


  const qrMode =
    quantity === 1
      ? "single"
      : customer.qrMode ===
        "single"
        ? "single"
        : "separate";


  const admissions = [];


  /* =================================
     ONE QR
  ================================= */

  if (
    qrMode === "single"
  ) {

    admissions.push({

      ticketId:
        generateAdmissionTicketId(),

      bookingId,

      holderName:
        customer.name || "",

      phone:
        customer.phone || "",

      admits:
        quantity,

      qrToken:
        generateQRToken(),

      ticketStatus:
        "Valid",

      usedAt:
        null,

      createdAt:
        now,

      updatedAt:
        now

    });


    return {
      qrMode,
      admissions
    };

  }


  /* =================================
     SEPARATE QR
  ================================= */

  const guestWhatsApp =
    Array.isArray(
      customer.guestWhatsApp
    )
      ? customer.guestWhatsApp
      : [];


  admissions.push({

    ticketId:
      generateAdmissionTicketId(),

    bookingId,

    holderName:
      customer.name || "",

    phone:
      customer.phone || "",

    admits:
      1,

    qrToken:
      generateQRToken(),

    ticketStatus:
      "Valid",

    usedAt:
      null,

    createdAt:
      now,

    updatedAt:
      now

  });


  for (
    let index = 1;
    index < quantity;
    index++
  ) {

    admissions.push({

      ticketId:
        generateAdmissionTicketId(),

      bookingId,

      holderName:
        `Guest ${index + 1}`,

      phone:
        guestWhatsApp[
          index - 1
        ] || "",

      admits:
        1,

      qrToken:
        generateQRToken(),

      ticketStatus:
        "Valid",

      usedAt:
        null,

      createdAt:
        now,

      updatedAt:
        now

    });

  }


  return {
    qrMode,
    admissions
  };

}


/* =================================
   FIND TICKET BY PAYMENT ID
================================= */

function findTicketByPaymentId(
  paymentId
) {

  const tickets =
    readJSON(ticketsFile);

  return tickets.find(
    (ticket) =>
      String(
        ticket.paymentId || ""
      ) ===
      String(
        paymentId || ""
      )
  ) || null;

}


/* =================================
   FIND TICKET BY ID
================================= */

function findTicketById(
  ticketId
) {

  const tickets =
    readJSON(ticketsFile);

  return tickets.find(
    (ticket) =>
      String(
        ticket.id || ""
      ) ===
      String(
        ticketId || ""
      )
  ) || null;

}


/* =================================
   CREATE VERIFIED TICKET BOOKING
================================= */

async function createVerifiedTicketBooking(
  customer,
  payment
) {

  const tickets =
    readJSON(ticketsFile);


  const now =
    new Date().toISOString();


  const bookingId =
    generateTicketId();


  const admissionData =
    createAdmissionTickets(
      customer,
      bookingId,
      now
    );

  for (
  const admission of admissionData.admissions
) {

  admission.qrImage =
    await QRCode.toDataURL(
      admission.qrToken,
      {
        errorCorrectionLevel: "H",
        margin: 2,
        width: 320
      }
    );

}


  const booking = {

    id:
      bookingId,

    showId:
      customer.showId,

    name:
      customer.name || "",

    email:
      customer.email || "",

    phone:
      customer.phone || "",

    quantity:
      Number(
        customer.quantity
      ) || 1,

    amount:
      Number(
        payment.amount
      ) || 0,


    /* =================================
       QR TICKETS
    ================================= */

    qrMode:
      admissionData.qrMode,

    guestWhatsApp:
      Array.isArray(
        customer.guestWhatsApp
      )
        ? customer.guestWhatsApp
        : [],

    tickets:
      admissionData.admissions,


    /* =================================
       PAYMENT
    ================================= */

    paymentProvider:
      "razorpay",

    paymentId:
      payment.paymentId,

    paymentOrderId:
      payment.orderId,

    paymentStatus:
      "Paid",

    paymentVerified:
      true,

    paymentVerifiedAt:
      payment.verifiedAt ||
      now,


    /* =================================
       BOOKING STATUS
    ================================= */

    ticketStatus:
      "Valid",

    usedAt:
      null,


    /* =================================
       REFUNDS
    ================================= */

    refundedAmount:
      0,

    remainingAmount:
      Number(
        payment.amount
      ) || 0,

    refunds:
      [],


    /* =================================
       TIMESTAMPS
    ================================= */

    createdAt:
      now,

    updatedAt:
      now

  };


  tickets.push(
    booking
  );


  writeJSON(
    ticketsFile,
    tickets
  );


  return booking;

}


/* =================================
   UPDATE TICKET REFUND
================================= */

function updateTicketRefund(
  ticketId,
  refund
) {

  const tickets =
    readJSON(ticketsFile);


  const ticket =
    tickets.find(
      (item) =>
        String(
          item.id
        ) ===
        String(
          ticketId
        )
    );


  if (!ticket) {
    return null;
  }


  const refundAmount =
    Number(
      refund.amount
    ) || 0;


  const currentRefunded =
    Number(
      ticket.refundedAmount
    ) || 0;


  const originalAmount =
    Number(
      ticket.amount
    ) || 0;


  const newRefundedAmount =
    currentRefunded +
    refundAmount;


  const remainingAmount =
    Math.max(
      originalAmount -
      newRefundedAmount,
      0
    );


  ticket.refundedAmount =
    newRefundedAmount;

  ticket.remainingAmount =
    remainingAmount;


  if (
    !Array.isArray(
      ticket.refunds
    )
  ) {
    ticket.refunds = [];
  }


  ticket.refunds.push({

    refundId:
      refund.refundId || "",

    amount:
      refundAmount,

    status:
      refund.status || "",

    reason:
      refund.reason || "",

    refundType:
      refund.refundType || "",

    adminName:
      refund.adminName || "",

    createdAt:
      refund.createdAt ||
      new Date().toISOString()

  });


  const refundStatus =
    String(
      refund.status || ""
    ).toLowerCase();


  if (
    refundStatus ===
    "processed"
  ) {

    if (
      remainingAmount <= 0
    ) {

      ticket.paymentStatus =
        "Refunded";

      ticket.ticketStatus =
        "Refunded";

    } else {

      ticket.paymentStatus =
        "Partially Refunded";

    }

  } else if (
    refundStatus ===
    "pending"
  ) {

    ticket.paymentStatus =
      "Refund Pending";

  }


  ticket.updatedAt =
    new Date().toISOString();


  writeJSON(
    ticketsFile,
    tickets
  );


  return ticket;

}


/* =================================
   FIND ADMISSION BY QR TOKEN
================================= */

function findAdmissionByQRToken(
  qrToken
) {

  const tickets =
    readJSON(ticketsFile);


  for (
    const booking of tickets
  ) {

    if (
      !Array.isArray(
        booking.tickets
      )
    ) {
      continue;
    }


    const admission =
      booking.tickets.find(
        (ticket) =>
          String(
            ticket.qrToken || ""
          ) ===
          String(
            qrToken || ""
          )
      );


    if (admission) {

      return {
        tickets,
        booking,
        admission
      };

    }

  }


  return null;

}


/* =================================
   GET ALL TICKETS
================================= */

router.get(
  "/",
  (
    req,
    res
  ) => {

    try {

      const tickets =
        readJSON(ticketsFile);

      return res.json(
        tickets
      );

    } catch (error) {

      console.error(
        "Get tickets error:",
        error
      );

      return res
        .status(500)
        .json({
          success: false,
          message:
            "Unable to load tickets."
        });

    }

  }
);


/* =================================
   CREATE TICKET
================================= */

router.post(
  "/",
  (
    req,
    res
  ) => {

    try {

      const tickets =
        readJSON(ticketsFile);

      const now =
        new Date().toISOString();


      const ticket = {

        id:
          req.body.id ||
          generateTicketId(),

        ...req.body,

        createdAt:
          req.body.createdAt ||
          now,

        updatedAt:
          now

      };


      tickets.push(
        ticket
      );


      writeJSON(
        ticketsFile,
        tickets
      );


      return res.json({
        success: true,
        ticket
      });

    } catch (error) {

      console.error(
        "Create ticket error:",
        error
      );

      return res
        .status(500)
        .json({
          success: false,
          message:
            "Unable to create ticket."
        });

    }

  }
);


/* =================================
   UPDATE TICKET
================================= */

router.put(
  "/:id",
  (
    req,
    res
  ) => {

    try {

      const tickets =
        readJSON(ticketsFile);


      const index =
        tickets.findIndex(
          (ticket) =>
            String(
              ticket.id
            ) ===
            String(
              req.params.id
            )
        );


      if (
        index === -1
      ) {

        return res
          .status(404)
          .json({
            success: false,
            message:
              "Ticket not found."
          });

      }

const ticket = tickets[index];

const {
  name,
  email,
  phone,
  usageStatus
} = req.body || {};

if (
  usageStatus !== undefined &&
  !["used", "not-used"].includes(usageStatus)
) {
  return res.status(400).json({
    success: false,
    message: "Invalid usage status."
  });
}

const now = new Date().toISOString();

if (typeof name === "string") {
  ticket.name = name.trim();
}

if (typeof email === "string") {
  ticket.email = email.trim();
}

if (typeof phone === "string") {
  ticket.phone = phone.trim();
}

if (usageStatus !== undefined) {

  const markUsed = usageStatus === "used";

  ticket.usedAt = markUsed
    ? ticket.usedAt || now
    : null;

  if (Array.isArray(ticket.tickets)) {

    ticket.tickets.forEach(admission => {

      admission.usedAt = markUsed
        ? admission.usedAt || now
        : null;

      admission.updatedAt = now;

    });

  }

}

ticket.updatedAt = now;



      writeJSON(
        ticketsFile,
        tickets
      );


      return res.json({
        success: true,
        ticket:
          tickets[index]
      });

    } catch (error) {

      console.error(
        "Update ticket error:",
        error
      );

      return res
        .status(500)
        .json({
          success: false,
          message:
            "Unable to update ticket."
        });

    }

  }
);


/* =================================
   SCAN TICKET
================================= */

router.post(
  "/scan",
  (
    req,
    res
  ) => {

    try {

      const {
        showId,
        qrToken
      } =
        req.body || {};


      if (
        !showId ||
        !qrToken
      ) {

        return res
          .status(400)
          .json({

            success: false,

            status:
              "INVALID",

            message:
              "Show and QR ticket are required."

          });

      }


      const result =
        findAdmissionByQRToken(
          qrToken
        );


      if (!result) {

        return res
          .status(404)
          .json({

            success: false,

            status:
              "INVALID",

            message:
              "Ticket not found."

          });

      }


      const {
        tickets,
        booking,
        admission
      } =
        result;


      /* =================================
         WRONG SHOW
      ================================= */

      if (
        String(
          booking.showId
        ) !==
        String(
          showId
        )
      ) {

        return res
          .status(409)
          .json({

            success: false,

            status:
              "WRONG SHOW",

            bookingId:
              booking.id,

            ticketId:
              admission.ticketId,

            customer:
              admission.holderName ||
              booking.name ||
              "",

            admits:
              admission.admits || 1,

            message:
              "This ticket belongs to another event."

          });

      }


      /* =================================
         PAYMENT VALIDATION
      ================================= */

      if (
        booking.paymentStatus !==
        "Paid"
      ) {

        return res
          .status(403)
          .json({

            success: false,

            status:
              "INVALID",

            bookingId:
              booking.id,

            ticketId:
              admission.ticketId,

            customer:
              admission.holderName ||
              booking.name ||
              "",

            admits:
              admission.admits || 1,

            message:
              "Ticket payment is not valid."

          });

      }


      /* =================================
         BOOKING STATUS
      ================================= */

      const bookingStatus =
        String(
          booking.ticketStatus ||
          ""
        ).toLowerCase();


      if (
        bookingStatus ===
          "cancelled" ||
        bookingStatus ===
          "refunded" ||
        bookingStatus ===
          "expired"
      ) {

        return res
          .status(403)
          .json({

            success: false,

            status:
              "INVALID",

            bookingId:
              booking.id,

            ticketId:
              admission.ticketId,

            customer:
              admission.holderName ||
              booking.name ||
              "",

            admits:
              admission.admits || 1,

            message:
              String(
                booking.ticketStatus
              ).toUpperCase()

          });

      }


      /* =================================
         ADMISSION STATUS
      ================================= */

      const admissionStatus =
        String(
          admission.ticketStatus ||
          ""
        ).toLowerCase();


      if (
        admissionStatus !==
        "valid"
      ) {

        return res
          .status(403)
          .json({

            success: false,

            status:
              "INVALID",

            bookingId:
              booking.id,

            ticketId:
              admission.ticketId,

            customer:
              admission.holderName ||
              booking.name ||
              "",

            admits:
              admission.admits || 1,

            message:
              String(
                admission.ticketStatus ||
                "Ticket invalid"
              ).toUpperCase()

          });

      }


      /* =================================
         ALREADY USED
      ================================= */

      if (
        admission.usedAt
      ) {

        return res
          .status(409)
          .json({

            success: false,

            status:
              "ALREADY USED",

            bookingId:
              booking.id,

            ticketId:
              admission.ticketId,

            customer:
              admission.holderName ||
              booking.name ||
              "",

            admits:
              admission.admits || 1,

            usedAt:
              admission.usedAt,

            message:
              "Ticket has already been used."

          });

      }


      /* =================================
         MARK USED
      ================================= */

      const now =
        new Date()
          .toISOString();


      admission.usedAt =
        now;

      admission.updatedAt =
        now;


      const allAdmissionsUsed =
        booking.tickets.every(
          (ticket) =>
            Boolean(
              ticket.usedAt
            )
        );


      if (
        allAdmissionsUsed
      ) {

        booking.usedAt =
          now;

      }


      booking.updatedAt =
        now;


      writeJSON(
        ticketsFile,
        tickets
      );


      return res.json({

        success: true,

        status:
          "VALID",

        bookingId:
          booking.id,

        ticketId:
          admission.ticketId,

        customer:
          admission.holderName ||
          booking.name ||
          "",

        admits:
          admission.admits || 1,

        usedAt:
          now,

        message:
          "ENTRY APPROVED"

      });


    } catch (error) {

      console.error(
        "Ticket scan error:",
        error
      );


      return res
        .status(500)
        .json({

          success: false,

          status:
            "ERROR",

          message:
            "Unable to verify ticket."

        });

    }

  }
);


/* =================================
   EXPORTS
================================= */

module.exports = {

  router,

  findTicketByPaymentId,

  findTicketById,

  findAdmissionByQRToken,

  createVerifiedTicketBooking,

  updateTicketRefund

};