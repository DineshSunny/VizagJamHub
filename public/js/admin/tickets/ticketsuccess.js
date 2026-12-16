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

async function printTicket() {

    if (
        !successBooking ||
        !successShow
    ) {

        return;

    }


    const printFrame =
        document.createElement(
            "iframe"
        );


    printFrame.style.position =
        "fixed";

    printFrame.style.right =
        "0";

    printFrame.style.bottom =
        "0";

    printFrame.style.width =
        "0";

    printFrame.style.height =
        "0";

    printFrame.style.border =
        "0";


    document.body.appendChild(
        printFrame
    );


    const frameDocument =
        printFrame.contentDocument ||
        printFrame.contentWindow.document;


    frameDocument.open();

    frameDocument.write(
        buildTicketPDFHTML()
    );

    frameDocument.close();


    await waitForTicketImages(
        frameDocument
    );


    printFrame.contentWindow.focus();

    printFrame.contentWindow.print();


    setTimeout(
        () => {

            printFrame.remove();

        },
        1000
    );

}



/* =================================
   DOWNLOAD TICKET
================================= */

async function downloadTicket() {

    if (
        !successBooking ||
        !successShow
    ) {

        return;

    }


    const button =
        document.getElementById(
            "download-ticket-button"
        );


    const originalHTML =
        button
            ? button.innerHTML
            : "";


    try {

        if (
            !window.jspdf ||
            !window.jspdf.jsPDF
        ) {

            throw new Error(
                "PDF library is unavailable."
            );

        }


        if (button) {

            button.disabled =
                true;


            const buttonText =
                button.querySelector(
                    ".ticket-action-content strong"
                );


            if (buttonText) {

                buttonText.textContent =
                    "DOWNLOADING...";

            }

        }


        const {
            jsPDF
        } = window.jspdf;


        const pdf =
            new jsPDF({
                orientation:
                    "portrait",

                unit:
                    "mm",

                format:
                    "a4"
            });


        await buildTicketPDF(
            pdf
        );


        const bookingId =
            successBooking.bookingId ||
            successBooking.id ||
            "Ticket";


        const safeBookingId =
            String(bookingId)
                .replace(
                    /[^a-zA-Z0-9_-]/g,
                    "-"
                );


        pdf.save(
            `Vizag-JamHub-Ticket-${safeBookingId}.pdf`
        );

    }

    catch (error) {

        console.error(
            "Ticket download error:",
            error
        );


        showSuccessError(
            "Unable to download ticket."
        );

    }

    finally {

        if (button) {

            button.disabled =
                false;

            button.innerHTML =
                originalHTML;

        }

    }

}


/* =================================
   BUILD PDF
================================= */

async function buildTicketPDF(pdf) {

    const pageWidth =
        pdf.internal.pageSize.getWidth();


    const pageHeight =
        pdf.internal.pageSize.getHeight();


    const margin =
        18;


    const contentWidth =
        pageWidth -
        (margin * 2);


    let y =
        18;


    /* =================================
       BRAND
    ================================= */

    pdf.setTextColor(
        25,
        25,
        25
    );


    pdf.setFont(
        "helvetica",
        "bold"
    );


    pdf.setFontSize(
        12
    );


    pdf.text(
        "VIZAG JAMHUB",
        pageWidth / 2,
        y,
        {
            align:
                "center"
        }
    );


    y += 10;


    /* =================================
       PAYMENT
    ================================= */

    pdf.setTextColor(
        20,
        148,
        71
    );


    pdf.setFontSize(
        23
    );


    pdf.text(
        "PAYMENT SUCCESSFUL",
        pageWidth / 2,
        y,
        {
            align:
                "center"
        }
    );


    y += 7;


    pdf.setTextColor(
        100,
        100,
        100
    );


    pdf.setFont(
        "helvetica",
        "normal"
    );


    pdf.setFontSize(
        9
    );


    pdf.text(
        "Your booking has been confirmed.",
        pageWidth / 2,
        y,
        {
            align:
                "center"
        }
    );


    y += 14;


    /* =================================
       POSTER
    ================================= */

    if (
        successShow.poster
    ) {

        try {

            const posterData =
                await imageURLToDataURL(
                    successShow.poster
                );


            if (posterData) {

                pdf.addImage(
                    posterData,
                    getPDFImageFormat(
                        posterData
                    ),
                    margin,
                    y,
                    38,
                    48
                );

            }

        }

        catch (error) {

            console.error(
                "PDF poster error:",
                error
            );

        }

    }


    /* =================================
       SHOW DETAILS
    ================================= */

    const showX =
        margin + 46;


    pdf.setTextColor(
        20,
        20,
        20
    );


    pdf.setFont(
        "helvetica",
        "bold"
    );


    pdf.setFontSize(
        17
    );


    const showTitle =
        pdf.splitTextToSize(
            successShow.title || "",
            contentWidth - 46
        );


    pdf.text(
        showTitle,
        showX,
        y + 5
    );


    let showY =
        y +
        12 +
        (
            Math.max(
                showTitle.length - 1,
                0
            ) * 6
        );


    pdf.setFont(
        "helvetica",
        "normal"
    );


    pdf.setFontSize(
        10
    );


    pdf.setTextColor(
        80,
        80,
        80
    );


    if (successShow.venue) {

        pdf.text(
            String(
                successShow.venue
            ),
            showX,
            showY
        );


        showY += 6;

    }


    const showDate =
        formatSuccessDate(
            successShow.date
        );


    if (showDate) {

        pdf.text(
            showDate,
            showX,
            showY
        );


        showY += 6;

    }


    const showTime =
        formatSuccessTime(
            successShow.startTime,
            successShow.endTime
        );


    if (showTime) {

        pdf.text(
            showTime,
            showX,
            showY
        );

    }


    y += 56;


    /* =================================
       DIVIDER
    ================================= */

    pdf.setDrawColor(
        220,
        220,
        220
    );


    pdf.line(
        margin,
        y,
        pageWidth - margin,
        y
    );


    y += 10;


    /* =================================
       BOOKING DETAILS
    ================================= */

    const customerName =
        successBooking.customer?.name ||
        successBooking.name ||
        "";


    const bookingId =
        successBooking.bookingId ||
        successBooking.id ||
        "";


    const quantity =
        successBooking.quantity ||
        1;


    const amount =
        formatCurrency(
            getBookingAmount(
                successBooking
            )
        );


    y =
        addPDFDetail(
            pdf,
            "Customer",
            customerName,
            margin,
            y,
            contentWidth
        );


    y =
        addPDFDetail(
            pdf,
            "Booking ID",
            bookingId,
            margin,
            y,
            contentWidth
        );


    y =
        addPDFDetail(
            pdf,
            "Quantity",
            quantity,
            margin,
            y,
            contentWidth
        );


    y =
        addPDFDetail(
            pdf,
            "Amount Paid",
            amount,
            margin,
            y,
            contentWidth
        );


    y += 5;


    /* =================================
       IMPORTANT INFORMATION
    ================================= */

    const showInfo =
        String(
            successShow.info || ""
        ).trim();


    if (showInfo) {

        checkPDFPageSpace(
            pdf,
            y,
            35
        );


        if (
            y + 35 >
            pageHeight - margin
        ) {

            pdf.addPage();

            y =
                margin;

        }


        pdf.setFont(
            "helvetica",
            "bold"
        );


        pdf.setTextColor(
            120,
            90,
            20
        );


        pdf.setFontSize(
            10
        );


        pdf.text(
            "IMPORTANT INFORMATION",
            margin,
            y
        );


        y += 6;


        pdf.setFont(
            "helvetica",
            "normal"
        );


        pdf.setTextColor(
            70,
            70,
            70
        );


        pdf.setFontSize(
            9
        );


        const infoLines =
            pdf.splitTextToSize(
                showInfo,
                contentWidth
            );


        pdf.text(
            infoLines,
            margin,
            y
        );


        y +=
            (
                infoLines.length *
                4.5
            ) +
            9;

    }


    /* =================================
       QR TICKETS
    ================================= */

    const admissions =
        getAdmissions(
            successBooking
        );


    for (
        let index = 0;
        index < admissions.length;
        index++
    ) {

        const admission =
            admissions[index];


        if (
            y + 82 >
            pageHeight - margin
        ) {

            pdf.addPage();

            y =
                margin;

        }


        const ticketId =
            admission.ticketId ||
            admission.id ||
            `Ticket ${index + 1}`;


        const admits =
            Number(
                admission.admits ||
                1
            );


        pdf.setDrawColor(
            215,
            215,
            215
        );


        pdf.roundedRect(
            margin,
            y,
            contentWidth,
            76,
            3,
            3
        );


        y += 8;


        pdf.setTextColor(
            20,
            20,
            20
        );


        pdf.setFont(
            "helvetica",
            "bold"
        );


        pdf.setFontSize(
            11
        );


        pdf.text(
            "YOUR TICKET",
            pageWidth / 2,
            y,
            {
                align:
                    "center"
            }
        );


        y += 6;


        pdf.setFontSize(
            9
        );


        pdf.text(
            String(ticketId),
            pageWidth / 2,
            y,
            {
                align:
                    "center"
            }
        );


        y += 5;


        pdf.setFont(
            "helvetica",
            "normal"
        );


        pdf.setTextColor(
            90,
            90,
            90
        );


        pdf.text(
            `Admits ${admits}`,
            pageWidth / 2,
            y,
            {
                align:
                    "center"
            }
        );


        y += 4;


        if (
            admission.qrImage
        ) {

            try {

                pdf.addImage(
                    admission.qrImage,
                    getPDFImageFormat(
                        admission.qrImage
                    ),
                    (
                        pageWidth -
                        42
                    ) / 2,
                    y,
                    42,
                    42
                );

            }

            catch (error) {

                console.error(
                    "PDF QR error:",
                    error
                );

            }

        }


        y += 48;


        pdf.setFontSize(
            8
        );


        pdf.text(
            "Present this QR code at the entrance. Each QR code can only be used once.",
            pageWidth / 2,
            y,
            {
                align:
                    "center"
            }
        );


        y += 14;

    }

}


/* =================================
   PDF DETAIL
================================= */

function addPDFDetail(
    pdf,
    label,
    value,
    x,
    y,
    width
) {

    pdf.setFont(
        "helvetica",
        "normal"
    );


    pdf.setFontSize(
        8
    );


    pdf.setTextColor(
        120,
        120,
        120
    );


    pdf.text(
        String(label),
        x,
        y
    );


    y += 5;


    pdf.setFont(
        "helvetica",
        "bold"
    );


    pdf.setFontSize(
        10
    );


    pdf.setTextColor(
        25,
        25,
        25
    );


    const lines =
        pdf.splitTextToSize(
            String(value || ""),
            width
        );


    pdf.text(
        lines,
        x,
        y
    );


    return (
        y +
        (
            lines.length *
            5
        ) +
        4
    );

}


/* =================================
   IMAGE TO DATA URL
================================= */

function imageURLToDataURL(url) {

    return new Promise(
        (resolve, reject) => {

            const image =
                new Image();


            image.crossOrigin =
                "anonymous";


            image.onload =
                () => {

                    const canvas =
                        document.createElement(
                            "canvas"
                        );


                    canvas.width =
                        image.naturalWidth;


                    canvas.height =
                        image.naturalHeight;


                    const context =
                        canvas.getContext(
                            "2d"
                        );


                    context.drawImage(
                        image,
                        0,
                        0
                    );


                    resolve(
                        canvas.toDataURL(
                            "image/jpeg",
                            0.92
                        )
                    );

                };


            image.onerror =
                reject;


            image.src =
                url;

        }
    );

}


/* =================================
   PDF IMAGE FORMAT
================================= */

function getPDFImageFormat(
    dataURL
) {

    if (
        String(dataURL)
            .startsWith(
                "data:image/png"
            )
    ) {

        return "PNG";

    }


    return "JPEG";

}


/* =================================
   PDF PAGE SPACE
================================= */

function checkPDFPageSpace(
    pdf,
    y,
    requiredSpace
) {

    const pageHeight =
        pdf.internal.pageSize.getHeight();


    return (
        y + requiredSpace <=
        pageHeight
    );

}


/* =================================
   BUILD DOWNLOAD TICKET
================================= */

function buildTicketPDFHTML() {

    const admissions =
        getAdmissions(
            successBooking
        );


    const customerName =
        successBooking.customer?.name ||
        successBooking.name ||
        "";


    const bookingId =
        successBooking.bookingId ||
        successBooking.id ||
        "";


    const quantity =
        successBooking.quantity ||
        1;


    const amount =
        formatCurrency(
            getBookingAmount(
                successBooking
            )
        );


    const showDate =
        formatSuccessDate(
            successShow.date
        );


    const showTime =
        formatSuccessTime(
            successShow.startTime,
            successShow.endTime
        );


    const posterHTML =
        successShow.poster
            ? `

                <img
                    class="ticket-pdf-poster"
                    src="${escapeSuccessAttribute(successShow.poster)}"
                    alt="Show Poster"
                >

            `
            : "";


    const infoHTML =
        successShow.info
            ? `

                <section class="ticket-pdf-info">

                    <h3>
                        IMPORTANT INFORMATION
                    </h3>

                    <p>
                        ${escapeSuccessHTML(successShow.info)}
                    </p>

                </section>

            `
            : "";


    const qrHTML =
        admissions
            .map(
                (admission, index) => {

                    const ticketId =
                        admission.ticketId ||
                        admission.id ||
                        `Ticket ${index + 1}`;


                    const admits =
                        Number(
                            admission.admits ||
                            1
                        );


                    return `

                        <section class="ticket-pdf-qr">

                            <h3>
                                YOUR TICKET
                            </h3>

                            <strong>
                                ${escapeSuccessHTML(ticketId)}
                            </strong>

                            <span>
                                Admits ${admits}
                            </span>

                            ${
                                admission.qrImage
                                    ? `

                                        <img
                                            src="${escapeSuccessAttribute(admission.qrImage)}"
                                            alt="Ticket QR Code"
                                        >

                                    `
                                    : ""
                            }

                            <p>
                                Present this QR code at the entrance.
                                Each QR code can only be used once.
                            </p>

                        </section>

                    `;

                }
            )
            .join("");


    return `

        <!DOCTYPE html>

        <html>

        <head>

            <meta charset="UTF-8">

            <title>
                Vizag JamHub Ticket
            </title>

            <style>

                @page {
                    size: A4;
                    margin: 14mm;
                }

                * {
                    box-sizing: border-box;
                }

                body {
                    margin: 0;

                    background: #ffffff;

                    color: #111111;

                    font-family:
                        Arial,
                        Helvetica,
                        sans-serif;
                }

                .ticket-pdf {
                    width: 100%;

                    max-width: 760px;

                    margin: 0 auto;
                }

                .ticket-pdf-brand {
                    margin-bottom: 8px;

                    text-align: center;

                    font-size: 14px;
                    font-weight: 800;

                    letter-spacing: 2px;
                }

                .ticket-pdf-paid {
                    margin-bottom: 28px;

                    text-align: center;
                }

                .ticket-pdf-paid strong {
                    display: block;

                    color: #149447;

                    font-size: 28px;
                }

                .ticket-pdf-paid span {
                    display: block;

                    margin-top: 5px;

                    color: #666666;

                    font-size: 12px;
                }

                .ticket-pdf-show {
                    display: grid;

                    grid-template-columns:
                        150px 1fr;

                    gap: 22px;

                    align-items: center;

                    padding-bottom: 22px;

                    border-bottom:
                        1px solid #dddddd;
                }

                .ticket-pdf-poster {
                    width: 150px;

                    max-height: 190px;

                    object-fit: cover;

                    border-radius: 8px;
                }

                .ticket-pdf-show h1 {
                    margin: 0 0 12px;

                    font-size: 25px;
                }

                .ticket-pdf-show p {
                    margin: 6px 0;

                    color: #444444;

                    font-size: 13px;
                }

                .ticket-pdf-details {
                    display: grid;

                    grid-template-columns:
                        repeat(2, 1fr);

                    gap: 12px;

                    margin-top: 22px;
                }

                .ticket-pdf-detail {
                    padding: 12px;

                    border:
                        1px solid #dddddd;

                    border-radius: 7px;
                }

                .ticket-pdf-detail span {
                    display: block;

                    margin-bottom: 5px;

                    color: #777777;

                    font-size: 10px;

                    text-transform: uppercase;
                }

                .ticket-pdf-detail strong {
                    display: block;

                    font-size: 13px;

                    overflow-wrap: anywhere;
                }

                .ticket-pdf-info {
                    margin-top: 22px;

                    padding: 15px;

                    background: #fff9e8;

                    border:
                        1px solid #f1dfaa;

                    border-radius: 7px;
                }

                .ticket-pdf-info h3 {
                    margin: 0 0 8px;

                    font-size: 12px;
                }

                .ticket-pdf-info p {
                    margin: 0;

                    white-space: pre-line;

                    font-size: 12px;

                    line-height: 1.5;
                }

                .ticket-pdf-qr {
                    margin-top: 25px;

                    padding: 20px;

                    text-align: center;

                    border:
                        1px solid #dddddd;

                    border-radius: 8px;

                    page-break-inside: avoid;
                }

                .ticket-pdf-qr h3 {
                    margin: 0 0 12px;

                    font-size: 14px;
                }

                .ticket-pdf-qr strong {
                    display: block;

                    font-size: 13px;
                }

                .ticket-pdf-qr span {
                    display: block;

                    margin-top: 5px;

                    color: #666666;

                    font-size: 11px;
                }

                .ticket-pdf-qr img {
                    width: 210px;
                    height: 210px;

                    display: block;

                    margin: 15px auto;
                }

                .ticket-pdf-qr p {
                    margin: 0;

                    color: #666666;

                    font-size: 10px;
                }

            </style>

        </head>


        <body>

            <main class="ticket-pdf">


                <div class="ticket-pdf-brand">
                    VIZAG JAMHUB
                </div>


                <div class="ticket-pdf-paid">

                    <strong>
                        PAYMENT SUCCESSFUL
                    </strong>

                    <span>
                        Your booking has been confirmed.
                    </span>

                </div>


                <section class="ticket-pdf-show">

                    ${posterHTML}

                    <div>

                        <h1>
                            ${escapeSuccessHTML(successShow.title || "")}
                        </h1>

                        <p>
                            ${escapeSuccessHTML(successShow.venue || "")}
                        </p>

                        <p>
                            ${escapeSuccessHTML(showDate)}
                        </p>

                        <p>
                            ${escapeSuccessHTML(showTime)}
                        </p>

                    </div>

                </section>


                <section class="ticket-pdf-details">


                    <div class="ticket-pdf-detail">

                        <span>
                            Customer
                        </span>

                        <strong>
                            ${escapeSuccessHTML(customerName)}
                        </strong>

                    </div>


                    <div class="ticket-pdf-detail">

                        <span>
                            Booking ID
                        </span>

                        <strong>
                            ${escapeSuccessHTML(bookingId)}
                        </strong>

                    </div>


                    <div class="ticket-pdf-detail">

                        <span>
                            Quantity
                        </span>

                        <strong>
                            ${escapeSuccessHTML(quantity)}
                        </strong>

                    </div>


                    <div class="ticket-pdf-detail">

                        <span>
                            Amount Paid
                        </span>

                        <strong>
                            ${escapeSuccessHTML(amount)}
                        </strong>

                    </div>


                </section>


                ${infoHTML}


                ${qrHTML}


            </main>

        </body>

        </html>

    `;

}


/* =================================
   WAIT FOR DOWNLOAD IMAGES
================================= */

function waitForTicketImages(documentReference) {

    const images =
        Array.from(
            documentReference.images
        );


    if (images.length === 0) {

        return Promise.resolve();

    }


    return Promise.all(

        images.map(
            image => {

                if (image.complete) {

                    return Promise.resolve();

                }


                return new Promise(
                    resolve => {

                        image.onload =
                            resolve;

                        image.onerror =
                            resolve;

                    }
                );

            }
        )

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