const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");


/* =================================
   EMAIL CONFIGURATION
================================= */

const emailTransporter =
  nodemailer.createTransport({

    service: "gmail",

    auth: {

      user:
        process.env.EMAIL_USER,

      pass:
        process.env.EMAIL_APP_PASSWORD

    }

  });


/* =================================
   FORMAT CURRENCY
================================= */

function formatCurrency(amount) {

  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }
  ).format(
    Number(amount || 0)
  );

}


/* =================================
   FORMAT DATE
================================= */

function formatDate(value) {

  if (!value) {
    return "-";
  }


  const date =
    new Date(
      `${value}T00:00:00`
    );


  if (
    Number.isNaN(
      date.getTime()
    )
  ) {

    return value;

  }


  return date.toLocaleDateString(
    "en-IN",
    {
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );

}


/* =================================
   FORMAT TIME
================================= */

function formatTime(value) {

  if (!value) {
    return "-";
  }


  const parts =
    String(value).split(":");


  if (parts.length < 2) {
    return value;
  }


  const date =
    new Date();


  date.setHours(
    Number(parts[0]),
    Number(parts[1]),
    0,
    0
  );


  return date.toLocaleTimeString(
    "en-IN",
    {
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }
  );

}


/* =================================
   POSTER ATTACHMENT
================================= */

function getPosterAttachment(show) {

  if (!show?.poster) {
    return null;
  }


  const posterPath =
    path.join(
      __dirname,
      "../../../../public",
      show.poster.replace(/^\/+/, "")
    );


  if (
    !fs.existsSync(
      posterPath
    )
  ) {

    return null;

  }


  return {

    filename:
      path.basename(
        posterPath
      ),

    path:
      posterPath,

    cid:
      "vizagjamhub-show-poster"

  };

}


/* =================================
   QR ATTACHMENTS
================================= */

function getQRAttachments(ticket) {

  const admissions =
    Array.isArray(ticket?.tickets)
      ? ticket.tickets
      : [];


  const attachments =
    [];


  admissions.forEach(
    (admission, index) => {

      if (!admission.qrImage) {
        return;
      }


      const match =
        String(
          admission.qrImage
        ).match(
          /^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/
        );


      if (!match) {
        return;
      }


      const extension =
        match[1] === "jpeg"
          ? "jpg"
          : match[1];


      attachments.push({

        filename:
          `ticket-${index + 1}.${extension}`,

        content:
          Buffer.from(
            match[2],
            "base64"
          ),

        cid:
          `vizagjamhub-ticket-qr-${index}`

      });

    }
  );


  return attachments;

}


/* =================================
   QR EMAIL HTML
================================= */

function buildQRTicketHTML(ticket) {

  const admissions =
    Array.isArray(ticket?.tickets)
      ? ticket.tickets
      : [];


  if (
    admissions.length === 0
  ) {

    return `
      <p>
        Your ticket QR code is unavailable.
      </p>
    `;

  }


  return admissions
    .map(
      (admission, index) => {

        const admits =
          Number(
            admission.admits || 1
          );


        return `

          <div
            style="
              margin: 24px 0;
              padding: 20px;
              border: 1px solid #dddddd;
              border-radius: 12px;
              text-align: center;
            "
          >

            <h3
              style="
                margin: 0 0 10px;
              "
            >
              ${
                admissions.length === 1
                  ? "YOUR TICKET"
                  : `TICKET ${index + 1}`
              }
            </h3>

            <p>
              <strong>Ticket ID:</strong>
              ${escapeHTML(
                admission.ticketId || "-"
              )}
            </p>

            <p>
              <strong>Admits:</strong>
              ${admits}
            </p>

            ${
              admission.qrImage
                ? `

                  <img
                    src="cid:vizagjamhub-ticket-qr-${index}"
                    alt="Vizag JamHub Ticket QR Code"
                    width="260"
                    style="
                      width: 260px;
                      max-width: 100%;
                      height: auto;
                      margin: 15px auto;
                      display: block;
                    "
                  >

                `
                : ""
            }

          </div>

        `;

      }
    )
    .join("");

}


/* =================================
   SEND TICKET CONFIRMATION
================================= */

async function sendTicketConfirmationEmail(
  ticket,
  show
) {

  const customerEmail =
    ticket?.email ||
    ticket?.customer?.email;


  const customerName =
    ticket?.name ||
    ticket?.customer?.name ||
    "Customer";


  if (!customerEmail) {

    throw new Error(
      "Ticket customer email is missing."
    );

  }


  const posterAttachment =
    getPosterAttachment(show);


  const qrAttachments =
    getQRAttachments(ticket);


  const attachments =
    [];


  if (posterAttachment) {

    attachments.push(
      posterAttachment
    );

  }


  attachments.push(
    ...qrAttachments
  );


  const posterHTML =
    posterAttachment
      ? `

        <div
          style="
            text-align: center;
            margin: 20px 0;
          "
        >

          <img
            src="cid:vizagjamhub-show-poster"
            alt="${escapeHTML(show.title || "Show")} Poster"
            style="
              width: 100%;
              max-width: 500px;
              height: auto;
              border-radius: 12px;
            "
          >

        </div>

      `
      : "";


  const info =
    String(
      show?.info || ""
    ).trim();


  const html = `

    <div
      style="
        max-width: 650px;
        margin: 0 auto;
        padding: 24px;
        font-family: Arial, sans-serif;
        color: #111111;
      "
    >

      <h1
        style="
          text-align: center;
          margin-bottom: 5px;
        "
      >
        VIZAG JAMHUB
      </h1>


      <h2
        style="
          text-align: center;
          margin-top: 5px;
        "
      >
        PAYMENT SUCCESSFUL
      </h2>


      <p
        style="
          text-align: center;
        "
      >
        Your booking has been confirmed.
      </p>


      ${posterHTML}


      <h2>
        ${escapeHTML(
          show?.title || "Show"
        )}
      </h2>


      <p>
        <strong>Venue:</strong>
        ${escapeHTML(show?.venue || "-")}
      </p>


      <p>
        <strong>Address:</strong>
        ${escapeHTML(show?.address || "-")}
      </p>


      <p>
        <strong>Date:</strong>
        ${escapeHTML(
          formatDate(show?.date)
        )}
      </p>


      <p>
        <strong>Time:</strong>
        ${escapeHTML(
          formatTime(show?.startTime)
        )}
        ${
          show?.endTime
            ? ` - ${escapeHTML(
                formatTime(show.endTime)
              )}`
            : ""
        }
      </p>


      <hr>


      <h3>
        BOOKING INFORMATION
      </h3>


      <p>
        <strong>Customer:</strong>
        ${escapeHTML(customerName)}
      </p>


      <p>
        <strong>Booking ID:</strong>
        ${escapeHTML(
          ticket?.bookingId ||
          ticket?.id ||
          "-"
        )}
      </p>


      <p>
        <strong>Quantity:</strong>
        ${escapeHTML(
          ticket?.quantity || 1
        )}
      </p>


      <p>
        <strong>Amount Paid:</strong>
        ${escapeHTML(
          formatCurrency(
            ticket?.amount
          )
        )}
      </p>


      <hr>


      ${buildQRTicketHTML(ticket)}


      ${
        info
          ? `

            <hr>

            <h3>
              IMPORTANT INFORMATION
            </h3>

            <p
              style="
                white-space: pre-line;
              "
            >
              ${escapeHTML(info)}
            </p>

          `
          : ""
      }


      <hr>


      <p>
        Present your QR code at the entrance.
      </p>


      <p>
        Each QR code can only be used once.
      </p>


      <p>
        Thank you for choosing Vizag JamHub.
      </p>


      <p>
        <strong>Vizag JamHub</strong>
      </p>

    </div>

  `;


  const text = `

VIZAG JAMHUB

PAYMENT SUCCESSFUL

Your booking has been confirmed.

SHOW

${show?.title || "-"}
Venue: ${show?.venue || "-"}
Address: ${show?.address || "-"}
Date: ${formatDate(show?.date)}
Time: ${formatTime(show?.startTime)}${
    show?.endTime
      ? ` - ${formatTime(show.endTime)}`
      : ""
  }

BOOKING INFORMATION

Customer: ${customerName}
Booking ID: ${ticket?.bookingId || ticket?.id || "-"}
Quantity: ${ticket?.quantity || 1}
Amount Paid: ${formatCurrency(ticket?.amount)}

${
    info
      ? `IMPORTANT INFORMATION

${info}

`
      : ""
  }Present your QR code at the entrance.
Each QR code can only be used once.

Vizag JamHub

  `.trim();


  await emailTransporter.sendMail({

    from:
      `"Vizag JamHub" <${process.env.EMAIL_USER}>`,

    to:
      customerEmail,

    subject:
      `Ticket Confirmed - ${show?.title || "Vizag JamHub"}`,

    text:
      text,

    html:
      html,

    attachments:
      attachments

  });


  return true;

}


/* =================================
   SAFE HTML
================================= */

function escapeHTML(value) {

  return String(value ?? "")

    .replaceAll(
      "&",
      "&amp;"
    )

    .replaceAll(
      "<",
      "&lt;"
    )

    .replaceAll(
      ">",
      "&gt;"
    )

    .replaceAll(
      '"',
      "&quot;"
    )

    .replaceAll(
      "'",
      "&#039;"
    );

}


/* =================================
   EXPORT
================================= */

module.exports = {
  sendTicketConfirmationEmail
};