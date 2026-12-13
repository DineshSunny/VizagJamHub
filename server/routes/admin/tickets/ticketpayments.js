const express = require("express");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const Razorpay = require("razorpay");

const {
  sendTicketConfirmationEmail
} = require("./ticketemailnotify");

const {
  findTicketByPaymentId,
  findTicketById,
  createVerifiedTicketBooking,
  updateTicketRefund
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
   ADMIN VERIFICATION
================================= */

function verifyAdmin(
  adminName,
  adminPassword
) {

  if (
    !process.env.VJH_ADMIN_NAME ||
    !process.env.VJH_ADMIN_PASSWORD
  ) {

    return false;

  }


  return (
    String(adminName) ===
      String(
        process.env.VJH_ADMIN_NAME
      ) &&
    String(adminPassword) ===
      String(
        process.env.VJH_ADMIN_PASSWORD
      )
  );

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
       await createVerifiedTicketBooking(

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
         SEND TICKET EMAIL
      ================================= */

      let emailSent =
        false;


      try {

        await sendTicketConfirmationEmail(
          ticket,
          show
        );


        emailSent =
          true;

      }

      catch (emailError) {

        console.error(
          "Ticket confirmation email error:",
          emailError
        );

      }



      /* =================================
         RETURN SUCCESS
      ================================= */

      res.json({

        success: true,

        verified: true,

        message:
          "Payment verified and ticket created.",

        ticket:
          ticket,

        delivery: {

          email: {
            sent:
              emailSent
          },

          whatsapp: {
            sent:
              false
          }

        }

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
   ADMIN VERIFY

   POST /api/ticket-payment/admin-verify
================================= */

router.post(
  "/api/ticket-payment/admin-verify",
  (req, res) => {

    try {

      const {
        adminName,
        adminPassword
      } = req.body;


      if (
        !adminName ||
        !adminPassword
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Admin name and password are required."

        });

      }


      if (
        !process.env.VJH_ADMIN_NAME ||
        !process.env.VJH_ADMIN_PASSWORD
      ) {

        console.error(
          "Refund admin credentials are not configured."
        );


        return res.status(500).json({

          success: false,

          message:
            "Refund authorization is not configured."

        });

      }


      if (
        !verifyAdmin(
          adminName,
          adminPassword
        )
      ) {

        return res.status(401).json({

          success: false,

          message:
            "Invalid admin credentials."

        });

      }


      return res.json({

        success: true,

        verified: true

      });

    }

    catch (error) {

      console.error(
        "Admin verification error:",
        error
      );


      return res.status(500).json({

        success: false,

        message:
          "Unable to verify admin credentials."

      });

    }

  }
);


/* =================================
   REFUND TICKET PAYMENT

   POST /api/ticket-payment/refund
================================= */

router.post(
  "/api/ticket-payment/refund",
  async (req, res) => {

    try {

      const {
        ticketId,
        refundType,
        amount,
        reason,
        adminName,
        adminPassword
      } = req.body;


      /* =================================
         REVERIFY ADMIN
      ================================= */

      if (
        !adminName ||
        !adminPassword
      ) {

        return res.status(401).json({

          success: false,

          message:
            "Admin authorization is required."

        });

      }


      if (
        !process.env.VJH_ADMIN_NAME ||
        !process.env.VJH_ADMIN_PASSWORD
      ) {

        console.error(
          "Refund admin credentials are not configured."
        );


        return res.status(500).json({

          success: false,

          message:
            "Refund authorization is not configured."

        });

      }


      if (
        !verifyAdmin(
          adminName,
          adminPassword
        )
      ) {

        return res.status(401).json({

          success: false,

          message:
            "Admin authorization failed."

        });

      }


      /* =================================
         VALIDATE REQUEST
      ================================= */

      if (!ticketId) {

        return res.status(400).json({

          success: false,

          message:
            "Ticket ID is required."

        });

      }


      if (
        ![
          "full",
          "partial"
        ].includes(
          String(
            refundType || ""
          ).toLowerCase()
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid refund type."

        });

      }


      /* =================================
         FIND TICKET
      ================================= */

      const ticket =
        findTicketById(
          ticketId
        );


      if (!ticket) {

        return res.status(404).json({

          success: false,

          message:
            "Ticket not found."

        });

      }


      if (!ticket.paymentId) {

        return res.status(400).json({

          success: false,

          message:
            "This ticket does not have a Razorpay payment ID."

        });

      }


      /* =================================
         VERIFY PAYMENT WITH RAZORPAY
      ================================= */

      const razorpayPayment =
        await razorpay.payments.fetch(
          ticket.paymentId
        );


      if (!razorpayPayment) {

        return res.status(400).json({

          success: false,

          message:
            "Unable to verify the Razorpay payment."

        });

      }


      if (
        String(
          razorpayPayment.status
        ).toLowerCase() !==
        "captured"
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Only captured Razorpay payments can be refunded."

        });

      }


      if (
        ticket.paymentOrderId &&
        String(
          razorpayPayment.order_id
        ) !==
        String(
          ticket.paymentOrderId
        )
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Razorpay payment does not match this booking."

        });

      }


      /* =================================
         REFUNDABLE AMOUNT
      ================================= */

      const originalAmount =
        Number(
          ticket.amount
        ) || 0;


      const refundedAmount =
        Number(
          ticket.refundedAmount
        ) || 0;


      const remainingAmount =
        Math.max(
          originalAmount -
          refundedAmount,
          0
        );


      if (
        originalAmount <= 0
      ) {

        return res.status(400).json({

          success: false,

          message:
            "This booking does not have a valid payment amount."

        });

      }


      if (
        remainingAmount <= 0
      ) {

        return res.status(400).json({

          success: false,

          message:
            "This payment has already been fully refunded."

        });

      }


      let refundAmount =
        remainingAmount;


      if (
        String(
          refundType
        ).toLowerCase() ===
        "partial"
      ) {

        refundAmount =
          Number(amount);


        if (
          !Number.isFinite(
            refundAmount
          ) ||
          refundAmount <= 0
        ) {

          return res.status(400).json({

            success: false,

            message:
              "Enter a valid partial refund amount."

          });

        }


        if (
          refundAmount >=
          remainingAmount
        ) {

          return res.status(400).json({

            success: false,

            message:
              "Partial refund must be less than the remaining amount."

          });

        }

      }


      const amountInPaise =
        Math.round(
          refundAmount * 100
        );


      if (
        amountInPaise <= 0
      ) {

        return res.status(400).json({

          success: false,

          message:
            "Invalid refund amount."

        });

      }


      /* =================================
         CREATE REAL RAZORPAY REFUND
      ================================= */

      const refund =
        await razorpay.payments.refund(
          ticket.paymentId,
          {

            amount:
              amountInPaise,

            notes: {

              ticketId:
                String(ticket.id),

              bookingId:
                String(ticket.id),

              reason:
                String(
                  reason ||
                  "Admin refund"
                ),

              refundType:
                String(refundType),

              adminName:
                String(adminName)

            }

          }
        );


      if (
        !refund ||
        !refund.id
      ) {

        return res.status(500).json({

          success: false,

          message:
            "Razorpay did not return a valid refund."

        });

      }


      /* =================================
         REFUND STATUS
      ================================= */

      const refundStatus =
        String(
          refund.status ||
          "pending"
        ).toLowerCase();


      if (
        ![
          "pending",
          "processed"
        ].includes(
          refundStatus
        )
      ) {

        console.error(
          "Unexpected Razorpay refund status:",
          refundStatus
        );

      }


      const refundCreatedAt =
        refund.created_at
          ? new Date(
              Number(
                refund.created_at
              ) * 1000
            ).toISOString()
          : new Date().toISOString();


      /* =================================
         UPDATE LOCAL TICKET
      ================================= */

      const updatedTicket =
        updateTicketRefund(
          ticket.id,
          {

            refundId:
              refund.id,

            amount:
              refundAmount,

            status:
              refundStatus,

            reason:
              reason ||
              "Admin refund",

            adminName:
              adminName,

            createdAt:
              refundCreatedAt

          }
        );


      if (!updatedTicket) {

        console.error(
          "Razorpay refund created but local ticket update failed.",
          {
            ticketId:
              ticket.id,

            refundId:
              refund.id
          }
        );


        return res.status(500).json({

          success: false,

          refundCreated: true,

          refund: {

            id:
              refund.id,

            amount:
              refundAmount,

            status:
              refundStatus

          },

          message:
            "Razorpay accepted the refund, but the local ticket record could not be updated."

        });

      }


      /* =================================
         RETURN REFUND RESULT
      ================================= */

      return res.json({

        success: true,

        message:
          refundStatus ===
          "processed"
            ? "Refund processed successfully."
            : "Refund request accepted and is being processed by Razorpay.",

        refund: {

          id:
            refund.id,

          amount:
            refundAmount,

          amountInPaise:
            amountInPaise,

          status:
            refundStatus,

          reason:
            reason ||
            "Admin refund",

          createdAt:
            refundCreatedAt

        },

        ticket:
          updatedTicket

      });

    }

    catch (error) {

      console.error(
        "Ticket refund error:",
        error
      );


      const razorpayMessage =
        error?.error?.description ||
        error?.description ||
        error?.message;


      return res.status(
        Number(
          error?.statusCode
        ) || 500
      ).json({

        success: false,

        message:
          razorpayMessage ||
          "Unable to process ticket refund."

      });

    }

  }
);


/* =================================
   EXPORT
================================= */

module.exports = router;