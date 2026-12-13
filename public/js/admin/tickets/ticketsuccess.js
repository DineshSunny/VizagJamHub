/* =================================
   TICKET SUCCESS
================================= */


let successBooking = null;
let successShow = null;
let successDelivery = null;


/* =================================
   LOAD SUCCESS PAGE
================================= */

function loadTicketSuccess() {

    try {

        const storedSuccess =
            sessionStorage.getItem(
                "vjhTicketSuccess"
            );


        if (!storedSuccess) {

            throw new Error(
                "Booking information is unavailable."
            );

        }


        const successData =
            JSON.parse(
                storedSuccess
            );


        if (
            !successData.ticket ||
            !successData.show
        ) {

            throw new Error(
                "Booking information is incomplete."
            );

        }


        successBooking =
            successData.ticket;


        successShow =
            successData.show;


        successDelivery =
            successData.delivery || {};


        renderTicketSuccess();

        renderDeliveryStatus();

        setupTicketSuccessActions();

    }

    catch (error) {

        console.error(
            "TICKET SUCCESS ERROR:",
            error
        );


        showSuccessError(
            error.message ||
            "Unable to load your ticket."
        );

    }

}


/* =================================
   RENDER SUCCESS PAGE
================================= */

function renderTicketSuccess() {

    /* =================================
       POSTER
    ================================= */

    const poster =
        document.getElementById(
            "success-show-poster"
        );


    if (
        poster &&
        successShow.poster
    ) {

        poster.src =
            successShow.poster;

        poster.alt =
            `${successShow.title || "Show"} Poster`;

        poster.hidden =
            false;

    }


    /* =================================
       SHOW INFORMATION
    ================================= */

    setSuccessText(
        "success-show-title",
        successShow.title || ""
    );


    setSuccessText(
        "success-show-venue",
        successShow.venue || ""
    );


    setSuccessText(
        "success-show-date",
        formatSuccessDate(
            successShow.date
        )
    );


    setSuccessText(
        "success-show-time",
        formatSuccessTime(
            successShow.startTime,
            successShow.endTime
        )
    );


    /* =================================
       CUSTOMER
    ================================= */

    const customerName =
        successBooking.customer?.name ||
        successBooking.name ||
        "";


    setSuccessText(
        "success-customer-name",
        customerName
    );


    /* =================================
       BOOKING
    ================================= */

    setSuccessText(
        "success-booking-id",
        successBooking.bookingId ||
        successBooking.id ||
        ""
    );


    setSuccessText(
        "success-quantity",
        successBooking.quantity || 1
    );


    setSuccessText(
        "success-amount",
        formatCurrency(
            getBookingAmount(
                successBooking
            )
        )
    );


    /* =================================
       EXTRA INFORMATION
    ================================= */

    renderSuccessExtraInformation();


    /* =================================
       QR TICKETS
    ================================= */

    renderSuccessQRTickets();

}


/* =================================
   EXTRA INFORMATION
================================= */

function renderSuccessExtraInformation() {

    const container =
        document.getElementById(
            "success-extra-info"
        );


    if (!container) {
        return;
    }


    const info =
        String(
            successShow.info || ""
        ).trim();


    if (!info) {

        container.hidden =
            true;

        return;

    }


    container.hidden =
        false;


    const text =
        container.querySelector(
            "#success-extra-info-text"
        );


    if (text) {

        text.textContent =
            info;

    }

}


/* =================================
   RENDER QR TICKETS
================================= */

function renderSuccessQRTickets() {

    const container =
        document.getElementById(
            "success-ticket-qr-results"
        );


    if (!container) {
        return;
    }


    container.innerHTML =
        "";


    const admissions =
        getAdmissions(
            successBooking
        );


    if (
        !Array.isArray(admissions) ||
        admissions.length === 0
    ) {

        container.innerHTML = `

            <p class="ticket-success-empty">
                Ticket QR code is unavailable.
            </p>

        `;

        return;

    }


    admissions.forEach(
        (admission, index) => {

            const card =
                document.createElement(
                    "article"
                );


            card.className =
                "customer-qr-ticket";


            const ticketId =
                admission.ticketId ||
                admission.id ||
                `Ticket ${index + 1}`;


            const admits =
                Number(
                    admission.admits || 1
                );


            card.innerHTML = `

                <div class="customer-qr-ticket-header">

                    <strong>
                        ${escapeSuccessHTML(ticketId)}
                    </strong>

                    <span>
                        Admits ${admits}
                    </span>

                </div>


                ${
                    admission.qrImage
                        ? `

                            <img
                                src="${escapeSuccessAttribute(admission.qrImage)}"
                                alt="Ticket QR Code"
                            >

                        `
                        : `

                            <p>
                                QR code unavailable.
                            </p>

                        `
                }


                <p>
                    Present this QR code at the entrance.
                </p>

            `;


            container.appendChild(
                card
            );

        }
    );

}


/* =================================
   GET ADMISSIONS
================================= */

function getAdmissions(booking) {

    if (
        Array.isArray(
            booking.tickets
        )
    ) {

        return booking.tickets;

    }


    if (
        Array.isArray(
            booking.admissions
        )
    ) {

        return booking.admissions;

    }


    return [];

}


/* =================================
   GET BOOKING AMOUNT
================================= */

function getBookingAmount(booking) {

    if (
        booking.amount !== undefined &&
        booking.amount !== null
    ) {

        return Number(
            booking.amount
        );

    }


    if (
        booking.totalAmount !== undefined &&
        booking.totalAmount !== null
    ) {

        return Number(
            booking.totalAmount
        );

    }


    if (
        booking.payment?.amount !== undefined &&
        booking.payment?.amount !== null
    ) {

        return Number(
            booking.payment.amount
        );

    }


    return 0;

}


/* =================================
   DELIVERY STATUS
================================= */

function renderDeliveryStatus() {

    const emailStatus =
        document.getElementById(
            "email-delivery-status"
        );


    const whatsappStatus =
        document.getElementById(
            "whatsapp-delivery-status"
        );


    if (emailStatus) {

        if (
            successDelivery?.email?.sent
        ) {

            emailStatus.textContent =
                "Ticket confirmation sent to your email.";

        }

        else {

            emailStatus.textContent =
                "Ticket confirmed. Email delivery was unsuccessful.";

        }

    }


    if (whatsappStatus) {

        if (
            successDelivery?.whatsapp?.sent
        ) {

            whatsappStatus.textContent =
                "Ticket confirmation sent on WhatsApp.";

        }

        else {

            whatsappStatus.textContent =
                "WhatsApp ticket delivery is not connected yet.";

        }

    }

}


/* =================================
   SUCCESS ACTIONS
================================= */

function setupTicketSuccessActions() {

    const downloadButton =
        document.getElementById(
            "download-ticket-button"
        );


    const printButton =
        document.getElementById(
            "print-ticket-button"
        );


    if (downloadButton) {

        downloadButton.addEventListener(
            "click",
            downloadTicket
        );

    }


    if (printButton) {

        printButton.addEventListener(
            "click",
            printTicket
        );

    }

}


/* =================================
   PRINT TICKET
================================= */

function printTicket() {

    window.print();

}


/* =================================
   DOWNLOAD TICKET
================================= */

function downloadTicket() {

    if (
        !successBooking ||
        !successShow
    ) {

        return;

    }


    const ticket =
        document.getElementById(
            "customer-ticket"
        );


    if (!ticket) {
        return;
    }


    /*
        Browser print dialog allows the
        customer to save the complete
        ticket as PDF.

        This keeps the ticket, poster,
        booking information and QR codes
        together without creating another
        QR system.
    */

    document.body.classList.add(
        "ticket-download-mode"
    );


    window.print();


    setTimeout(
        () => {

            document.body.classList.remove(
                "ticket-download-mode"
            );

        },
        500
    );

}


/* =================================
   FORMAT DATE
================================= */

function formatSuccessDate(value) {

    if (!value) {
        return "";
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

            day:
                "numeric",

            month:
                "long",

            year:
                "numeric"

        }
    );

}


/* =================================
   FORMAT TIME
================================= */

function formatSuccessTime(
    startTime,
    endTime
) {

    const start =
        formatSingleTime(
            startTime
        );


    const end =
        formatSingleTime(
            endTime
        );


    if (
        start &&
        end
    ) {

        return `${start} - ${end}`;

    }


    return (
        start ||
        end ||
        ""
    );

}


/* =================================
   FORMAT SINGLE TIME
================================= */

function formatSingleTime(value) {

    if (!value) {
        return "";
    }


    const parts =
        value.split(":");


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

            hour:
                "numeric",

            minute:
                "2-digit",

            hour12:
                true

        }
    );

}


/* =================================
   FORMAT CURRENCY
================================= */

function formatCurrency(value) {

    const amount =
        Number(value);


    if (
        !Number.isFinite(amount)
    ) {

        return "₹0";

    }


    return (
        "₹" +
        amount.toLocaleString(
            "en-IN",
            {

                maximumFractionDigits:
                    2

            }
        )
    );

}


/* =================================
   SET TEXT
================================= */

function setSuccessText(
    id,
    value
) {

    const element =
        document.getElementById(id);


    if (element) {

        element.textContent =
            value;

    }

}


/* =================================
   SHOW ERROR
================================= */

function showSuccessError(message) {

    const element =
        document.getElementById(
            "ticket-success-message"
        );


    if (element) {

        element.textContent =
            message;

    }

}


/* =================================
   SAFE HTML
================================= */

function escapeSuccessHTML(value) {

    return String(value)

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
   SAFE ATTRIBUTE
================================= */

function escapeSuccessAttribute(value) {

    return escapeSuccessHTML(
        value
    );

}


/* =================================
   START
================================= */

loadTicketSuccess();