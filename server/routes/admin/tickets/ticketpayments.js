const express = require("express");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const Razorpay = require("razorpay");

const {
  findTicketByPaymentId,
  createVerifiedTicketBooking
} = require("./ticket");


const router = express.Router();


/* =================================
   SHOWS FILE
================================= */

const showsFile = path.join(
  __dirname,
  "../../../../database/admin/shows/shows.json"
);


/* =================================
   RAZORPAY CONFIGURATION
================================= */

const razorpay = new Razorpay({

  key_id:
    process.env.RAZORPAY_KEY_ID,

  key_secret:
    process.env.RAZORPAY_KEY_SECRET

});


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
      "Ticket payment database read error:",
      error
    );


    return [];

  }

}


/* =================================
   CREATE TICKET PAYMENT ORDER

   POST /api/ticket-payment/create-order
================================= */

router.post(
  "/api/ticket-payment/create-order",
  async (req, res) => {

    try {

      const {
        showId,
        quantity
      } = req.body;


      /* =================================
         VALIDATE REQUEST
      ================================= */

      if (!showId) {

        return res.status(400).json({

          success: false,

          message:
            "Show ID is required."

        });

      }


      const ticketQuantity =
        Number(quantity);


      if (
        !Number.isInteger(ticketQuantity) ||
        ticketQuantity < 1 ||
        ticketQuantity > 10
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid ticket quantity."

        });

      }


      /* =================================
         FIND SHOW
      ================================= */

      const shows =
        readJSON(showsFile);


      const show =
        shows.find(
          currentShow =>
            String(currentShow.id) ===
            String(showId)
        );


      if (!show) {

        return res.status(404).json({

          success: false,

          message:
            "Show not found."

        });

      }


      /* =================================
         TRUSTED SERVER-SIDE PRICE
      ================================= */

      const ticketPrice =
        Number(show.price);


      if (
        !Number.isFinite(ticketPrice) ||
        ticketPrice <= 0
      ) {

        return res.status(400).json({

          success: false,

          message:
            "This show does not have a valid ticket price."

        });

      }


      const totalAmount =
        ticketPrice *
        ticketQuantity;


      const amountInPaise =
        Math.round(
          totalAmount * 100
        );


      /* =================================
         CREATE RAZORPAY ORDER
      ================================= */

      const receipt =
        "VJH_TICKET_" +
        Date.now();


      const order =
        await razorpay.orders.create({

          amount:
            amountInPaise,

          currency:
            "INR",

          receipt:
            receipt,

          notes: {

            type:
              "show_ticket",

            showId:
              String(show.id),

            showTitle:
              show.title || "",

            quantity:
              String(ticketQuantity),

            ticketPrice:
              String(ticketPrice)

          }

        });


      /* =================================
         RETURN ORDER
      ================================= */

      res.json({

        success: true,

        key:
          process.env.RAZORPAY_KEY_ID,

        show: {

          id:
            show.id,

          title:
            show.title,

          price:
            ticketPrice

        },

        quantity:
          ticketQuantity,

        totalAmount:
          totalAmount,

        order: {

          id:
            order.id,

          amount:
            order.amount,

          currency:
            order.currency,

          receipt:
            order.receipt

        }

      });

    }

    catch (error) {

      console.error(
        "Create ticket Razorpay order error:",
        error
      );


      res.status(500).json({

        success: false,

        message:
          "Unable to create ticket payment order."

      });

    }

  }
);


/* =================================
   VERIFY TICKET PAYMENT

   POST /api/ticket-payment/verify
================================= */

router.post(
  "/api/ticket-payment/verify",
  async (req, res) => {

    try {

      const {
        razorpay_payment_id,
        razorpay_order_id,
        razorpay_signature,
        customer
      } = req.body;


      /* =================================
         VALIDATE RAZORPAY RESPONSE
      ================================= */

      if (
        !razorpay_payment_id ||
        !razorpay_order_id ||
        !razorpay_signature
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Missing payment verification information."

        });

      }


      /* =================================
         VALIDATE CUSTOMER
      ================================= */

      if (
        !customer ||
        !customer.showId ||
        !customer.name ||
        !customer.email ||
        !customer.phone ||
        !customer.quantity
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Incomplete ticket customer information."

        });

      }


      /* =================================
         VERIFY RAZORPAY SIGNATURE
      ================================= */

      const signatureBody =
        razorpay_order_id +
        "|" +
        razorpay_payment_id;


      const expectedSignature =
        crypto
          .createHmac(
            "sha256",
            process.env.RAZORPAY_KEY_SECRET
          )
          .update(signatureBody)
          .digest("hex");


      const receivedBuffer =
        Buffer.from(
          razorpay_signature,
          "utf8"
        );


      const expectedBuffer =
        Buffer.from(
          expectedSignature,
          "utf8"
        );


      let signatureValid =
        false;


      if (
        receivedBuffer.length ===
        expectedBuffer.length
      ) {

        signatureValid =
          crypto.timingSafeEqual(
            receivedBuffer,
            expectedBuffer
          );

      }


      if (!signatureValid) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Ticket payment verification failed."

        });

      }


      /* =================================
         PREVENT DUPLICATE TICKET
      ================================= */

      const existingTicket =
        findTicketByPaymentId(
          razorpay_payment_id
        );


      if (existingTicket) {

        return res.json({

          success: true,

          verified: true,

          message:
            "Ticket payment was already verified.",

          ticket:
            existingTicket

        });

      }


      /* =================================
         FIND SHOW
      ================================= */

      const shows =
        readJSON(showsFile);


      const show =
        shows.find(
          currentShow =>
            String(currentShow.id) ===
            String(customer.showId)
        );


      if (!show) {

        return res.status(404).json({

          success: false,

          verified: false,

          message:
            "Show not found."

        });

      }


      /* =================================
         VERIFY QUANTITY
      ================================= */

      const quantity =
        Number(
          customer.quantity
        );


      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 10
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Invalid ticket quantity."

        });

      }


      /* =================================
         TRUSTED SERVER-SIDE PRICE
      ================================= */

      const ticketPrice =
        Number(show.price);


      if (
        !Number.isFinite(ticketPrice) ||
        ticketPrice <= 0
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Invalid ticket price."

        });

      }


      const totalAmount =
        ticketPrice *
        quantity;


      /* =================================
         VERIFY RAZORPAY ORDER
      ================================= */

      const razorpayOrder =
        await razorpay.orders.fetch(
          razorpay_order_id
        );


      if (!razorpayOrder) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Unable to verify Razorpay order."

        });

      }


      const expectedAmountInPaise =
        Math.round(
          totalAmount * 100
        );


      if (
        Number(razorpayOrder.amount) !==
        expectedAmountInPaise
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Ticket payment amount does not match."

        });

      }


      if (
        String(razorpayOrder.currency) !==
        "INR"
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Invalid payment currency."

        });

      }


      if (
        String(
          razorpayOrder.notes?.showId
        ) !==
        String(show.id)
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Payment does not belong to this show."

        });

      }


      if (
        Number(
          razorpayOrder.notes?.quantity
        ) !==
        quantity
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Payment ticket quantity does not match."

        });

      }


      /* =================================
         VERIFY RAZORPAY PAYMENT
      ================================= */

      const razorpayPayment =
        await razorpay.payments.fetch(
          razorpay_payment_id
        );


      if (
        !razorpayPayment ||
        String(
          razorpayPayment.order_id
        ) !==
        String(razorpay_order_id)
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Payment does not belong to this order."

        });

      }


      if (
        ![
          "authorized",
          "captured"
        ].includes(
          String(
            razorpayPayment.status
          ).toLowerCase()
        )
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Razorpay payment is not successful."

        });

      }


      if (
        Number(
          razorpayPayment.amount
        ) !==
        expectedAmountInPaise
      ) {

        return res.status(400).json({

          success: false,

          verified: false,

          message:
            "Verified payment amount does not match."

        });

      }


      /* =================================
         CREATE VERIFIED TICKET
      ================================= */

      const verifiedAt =
        new Date().toISOString();


      const ticket =
        createVerifiedTicketBooking(

          {

            showId:
              show.id,

            name:
              customer.name,

            email:
              customer.email,

            phone:
              customer.phone,

            quantity:
              quantity

          },

          {

            amount:
              totalAmount,

            paymentId:
              razorpay_payment_id,

            orderId:
              razorpay_order_id,

            verifiedAt:
              verifiedAt

          }

        );


      /* =================================
         RETURN SUCCESS
      ================================= */

      res.json({

        success: true,

        verified: true,

        message:
          "Payment verified and ticket created.",

        ticket:
          ticket

      });

    }

    catch (error) {

      console.error(
        "Ticket payment verification error:",
        error
      );


      res.status(500).json({

        success: false,

        verified: false,

        message:
          "Unable to verify ticket payment."

      });

    }

  }
);


/* =================================
   EXPORT
================================= */

module.exports = router;