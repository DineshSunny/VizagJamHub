const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();


/* =================================
   TICKETS FILE
================================= */

const ticketsFile = path.join(
  __dirname,
  "../../../../database/admin/tickets/tickets.json"
);


/* =================================
   HELPER FUNCTIONS
================================= */

function readJSON(file) {

  try {

    if (!fs.existsSync(file)) {
      return [];
    }

    const content =
      fs.readFileSync(
        file,
        "utf-8"
      ).trim();

    if (!content) {
      return [];
    }

    const data =
      JSON.parse(content);

    return Array.isArray(data)
      ? data
      : [];

  }

  catch (error) {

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
    JSON.stringify(
      data,
      null,
      2
    )
  );

}


/* =================================
   GENERATE ID
================================= */

function generateTicketId() {

  return (
    "VJH-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random()
      .toString(36)
      .substring(2, 7)
      .toUpperCase()
  );

}


/* =================================
   GET TICKETS

   GET /api/tickets
   GET /api/tickets?showId=...
================================= */

router.get(
  "/api/tickets",
  (req, res) => {

    try {

      const tickets =
        readJSON(ticketsFile);

      const showId =
        req.query.showId;


      if (!showId) {

        return res.json(
          tickets
        );

      }


      const showTickets =
        tickets.filter(
          ticket =>
            String(ticket.showId) ===
            String(showId)
        );


      res.json(
        showTickets
      );

    }

    catch (error) {

      console.error(
        "Get tickets error:",
        error
      );


      res.status(500).json({

        success: false,

        message:
          "Unable to load tickets."

      });

    }

  }
);


/* =================================
   CREATE TICKET BOOKING

   POST /api/tickets
================================= */

router.post(
  "/api/tickets",
  (req, res) => {

    try {

      const tickets =
        readJSON(ticketsFile);


      const booking = {

        id:
          generateTicketId(),

        showId:
          req.body.showId,

        name:
          req.body.name || "",

        email:
          req.body.email || "",

        phone:
          req.body.phone || "",

        quantity:
          Number(
            req.body.quantity
          ) || 1,

        amount:
          Number(
            req.body.amount
          ) || 0,

        paymentStatus:
          req.body.paymentStatus ||
          "Pending",

        ticketStatus:
          req.body.ticketStatus ||
          "Valid",

        createdAt:
          new Date().toISOString(),

        updatedAt:
          new Date().toISOString()

      };


      tickets.push(
        booking
      );


      writeJSON(
        ticketsFile,
        tickets
      );


      res.status(201).json({

        success: true,

        ticket:
          booking

      });

    }

    catch (error) {

      console.error(
        "Ticket booking error:",
        error
      );


      res.status(500).json({

        success: false,

        message:
          "Unable to save ticket booking."

      });

    }

  }
);


/* =================================
   UPDATE TICKET / CUSTOMER

   PUT /api/tickets/:id
================================= */

router.put(
  "/api/tickets/:id",
  (req, res) => {

    try {

      const tickets =
        readJSON(ticketsFile);


      const index =
        tickets.findIndex(
          ticket =>
            String(ticket.id) ===
            String(req.params.id)
        );


      if (index === -1) {

        return res
          .status(404)
          .json({

            success: false,

            message:
              "Ticket not found."

          });

      }


      const currentTicket =
        tickets[index];


      /*
       * Only allow Ticket Management
       * fields to be updated.
       */

      const allowedFields = [

        "name",
        "email",
        "phone",
        "paymentStatus",
        "ticketStatus"

      ];


      allowedFields.forEach(
        field => {

          if (
            req.body[field] !==
            undefined
          ) {

            currentTicket[field] =
              req.body[field];

          }

        }
      );


      currentTicket.updatedAt =
        new Date().toISOString();


      tickets[index] =
        currentTicket;


      writeJSON(
        ticketsFile,
        tickets
      );


      res.json({

        success: true,

        ticket:
          currentTicket

      });

    }

    catch (error) {

      console.error(
        "Update ticket error:",
        error
      );


      res.status(500).json({

        success: false,

        message:
          "Unable to update ticket."

      });

    }

  }
);


/* =================================
   LEGACY TICKET BOOKING ROUTE

   Keep temporarily so existing
   code does not break.
================================= */

router.post(
  "/tickets",
  (req, res) => {

    try {

      const tickets =
        readJSON(ticketsFile);


      const booking = {

        id:
          generateTicketId(),

        showId:
          req.body.showId ||
          req.body.event ||
          "",

        name:
          req.body.name ||
          "",

        email:
          req.body.email ||
          "",

        phone:
          req.body.phone ||
          "",

        quantity:
          Number(
            req.body.quantity ||
            req.body.tickets
          ) || 1,

        amount:
          Number(
            req.body.amount
          ) || 0,

        paymentStatus:
          req.body.paymentStatus ||
          "Pending",

        ticketStatus:
          req.body.ticketStatus ||
          "Valid",

        createdAt:
          new Date().toISOString(),

        updatedAt:
          new Date().toISOString()

      };


      tickets.push(
        booking
      );


      writeJSON(
        ticketsFile,
        tickets
      );


      res.status(201).json({

        success: true,

        ticket:
          booking

      });

    }

    catch (error) {

      console.error(
        "Ticket booking error:",
        error
      );


      res.status(500).json({

        success: false,

        message:
          "Unable to save ticket booking."

      });

    }

  }
);


/* =================================
   FIND TICKET BY PAYMENT ID
================================= */

function findTicketByPaymentId(
  paymentId
) {

  if (!paymentId) {
    return null;
  }


  const tickets =
    readJSON(ticketsFile);


  return (
    tickets.find(
      ticket =>
        String(ticket.paymentId) ===
        String(paymentId)
    ) || null
  );

}


/* =================================
   CREATE VERIFIED TICKET BOOKING
================================= */

function createVerifiedTicketBooking(
  customer,
  payment
) {

  const tickets =
    readJSON(ticketsFile);


  const booking = {

    id:
      generateTicketId(),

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
      new Date().toISOString(),

    ticketStatus:
      "Valid",

    createdAt:
      new Date().toISOString(),

    updatedAt:
      new Date().toISOString()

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
   EXPORT
================================= */

module.exports = {

  router,

  findTicketByPaymentId,

  createVerifiedTicketBooking

};