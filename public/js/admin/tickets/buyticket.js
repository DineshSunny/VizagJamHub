const params =
    new URLSearchParams(
        window.location.search
    );


const showId =
    params.get("id");


let selectedShow =
    null;

let checkoutInProgress = false;
let showRefreshPending = false;
let showRefreshing = false;


/* =================================
   LOAD SHOW
================================= */

async function loadShow() {

    const message =
        document.getElementById(
            "ticket-message"
        );


    try {

        if (!showId) {

            throw new Error(
                "No show selected."
            );

        }


        const response =
            await fetch(
                "/api/shows"
            );


        if (!response.ok) {

            throw new Error(
                "Unable to load show."
            );

        }


        const shows =
            await response.json();


        selectedShow =
            shows.find(
                show =>
                    String(show.id) ===
                    String(showId)
            );


        if (!selectedShow) {

            throw new Error(
                "Show not found."
            );

        }


        renderShow(
            selectedShow
        );


        updateTotal();

        updateQRMode();

    }

    catch (error) {

        console.error(
            "Load ticket show error:",
            error
        );


        message.textContent =
            error.message;

    }

}


/* =================================
   RENDER SHOW
================================= */

function renderShow(show) {

    const poster =
        document.getElementById(
            "poster"
        );


    const placeholder =
        document.getElementById(
            "poster-placeholder"
        );


    if (show.poster) {

        poster.src =
            show.poster;

        poster.alt =
            show.title ||
            "Vizag JamHub Show";

        poster.hidden =
            false;

        placeholder.hidden =
            true;

    }

    else {

        poster.hidden =
            true;

        placeholder.hidden =
            false;

    }


    document.getElementById(
        "title"
    ).textContent =
        show.title || "";


    document.getElementById(
        "venue"
    ).textContent =
        show.venue || "";


    document.getElementById(
        "price"
    ).textContent =
        "Price: ₹" +
        Number(show.price).toLocaleString(
            "en-IN"
        );


    /* =================================
       DATE
    ================================= */

    if (show.date) {

        const dateParts =
            show.date.split("-");


        const formattedDate =
            new Date(

                Number(dateParts[0]),

                Number(dateParts[1]) - 1,

                Number(dateParts[2])

            ).toLocaleDateString(

                "en-US",

                {

                    month:
                        "long",

                    day:
                        "numeric",

                    year:
                        "numeric"

                }

            );


        document.getElementById(
            "date"
        ).textContent =
            formattedDate;

    }


    /* =================================
       TIME
    ================================= */

    if (show.startTime) {

        const timeParts =
            show.startTime.split(":");


        const formattedTime =
            new Date(

                0,

                0,

                0,

                Number(timeParts[0]),

                Number(timeParts[1])

            ).toLocaleTimeString(

                "en-US",

                {

                    hour:
                        "numeric",

                    minute:
                        "2-digit"

                }

            );


        document.getElementById(
            "time"
        ).textContent =
            formattedTime;

    }

}


/* =================================
   UPDATE TOTAL
================================= */

function updateTotal() {

    if (!selectedShow) {
        return;
    }


    const quantity =
        Number(
            document.getElementById(
                "quantity"
            ).value
        );


    const price =
        Number(
            selectedShow.price
        );


    const total =
        quantity *
        price;


    document.getElementById(
        "total"
    ).textContent =
        "Total: ₹" +
        total.toLocaleString(
            "en-IN"
        );

}


/* =================================
   QR MODE
================================= */

function updateQRMode() {

    const quantity =
        Number(
            document.getElementById(
                "quantity"
            ).value
        );


    const qrModeSection =
        document.getElementById(
            "qr-mode-section"
        );


    const guestSection =
        document.getElementById(
            "guest-whatsapp-section"
        );


    const warning =
        document.getElementById(
            "single-qr-warning"
        );


    if (quantity <= 1) {

        qrModeSection.hidden =
            true;

        guestSection.hidden =
            true;

        warning.hidden =
            true;


        clearGuestWhatsAppFields();

        return;

    }


    qrModeSection.hidden =
        false;


    const selectedMode =
        getSelectedQRMode();


    if (
        selectedMode ===
        "single"
    ) {

        warning.hidden =
            false;

        guestSection.hidden =
            true;

        clearGuestWhatsAppFields();

    }

    else {

        warning.hidden =
            true;

        guestSection.hidden =
            false;

        renderGuestWhatsAppFields(
            quantity
        );

    }

}


/* =================================
   SELECTED QR MODE
================================= */

function getSelectedQRMode() {

    const quantity =
        Number(
            document.getElementById(
                "quantity"
            ).value
        );


    if (quantity <= 1) {

        return "single";

    }


    const selected =
        document.querySelector(
            'input[name="qrMode"]:checked'
        );


    return selected
        ? selected.value
        : "separate";

}


/* =================================
   GUEST WHATSAPP FIELDS
================================= */

function renderGuestWhatsAppFields(
    quantity
) {

    const container =
        document.getElementById(
            "guest-whatsapp-fields"
        );


    if (!container) {
        return;
    }


    const existingValues =
        Array.from(
            container.querySelectorAll(
                ".guest-whatsapp-input"
            )
        ).map(
            input =>
                input.value
        );


    container.innerHTML =
        "";


    for (
        let index = 1;
        index < quantity;
        index++
    ) {

        const wrapper =
            document.createElement(
                "div"
            );


        wrapper.className =
            "ticket-guest-field";


        const label =
            document.createElement(
                "label"
            );


        label.setAttribute(
            "for",
            `guest-whatsapp-${index}`
        );


        label.textContent =
            `Guest ${index + 1} WhatsApp Number`;


        const input =
            document.createElement(
                "input"
            );


        input.type =
            "tel";

        input.id =
            `guest-whatsapp-${index}`;

        input.className =
            "guest-whatsapp-input";

        input.placeholder =
            `Guest ${index + 1} WhatsApp Number`;

        input.inputMode =
            "tel";

        input.autocomplete =
            "tel";

        input.required =
            true;


        if (
            existingValues[
                index - 1
            ]
        ) {

            input.value =
                existingValues[
                    index - 1
                ];

        }


        wrapper.appendChild(
            label
        );


        wrapper.appendChild(
            input
        );


        container.appendChild(
            wrapper
        );

    }

}


/* =================================
   CLEAR GUEST WHATSAPP
================================= */

function clearGuestWhatsAppFields() {

    const container =
        document.getElementById(
            "guest-whatsapp-fields"
        );


    if (container) {

        container.innerHTML =
            "";

    }

}


/* =================================
   GET GUEST WHATSAPP
================================= */

function getGuestWhatsAppNumbers() {

    return Array.from(
        document.querySelectorAll(
            ".guest-whatsapp-input"
        )
    ).map(
        input =>
            input.value.trim()
    );

}


/* =================================
   VALIDATE PHONE
================================= */

function isValidTicketPhone(
    value
) {

    const normalized =
        String(value || "")
            .replace(
                /[\s()-]/g,
                ""
            );


    return /^\+?[0-9]{8,15}$/.test(
        normalized
    );

}


/* =================================
   CREATE PAYMENT ORDER
================================= */

async function createPaymentOrder(
    quantity
) {

    const response =
        await fetch(

            "/api/ticket-payment/create-order",

            {

                method:
                    "POST",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body:
                    JSON.stringify({

                        showId:
                            selectedShow.id,

                        quantity:
                            quantity

                    })

            }

        );


    const result =
        await response.json();


    if (
        !response.ok ||
        !result.success
    ) {

        throw new Error(
            result.message ||
            "Unable to create payment."
        );

    }


    return result;

}

/* =================================
   VERIFY PAYMENT
================================= */

async function verifyPayment(
    razorpayResponse,
    customer
) {

    const response =
        await fetch(

            "/api/ticket-payment/verify",

            {

                method:
                    "POST",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body:
                    JSON.stringify({

                        razorpay_payment_id:
                            razorpayResponse
                                .razorpay_payment_id,

                        razorpay_order_id:
                            razorpayResponse
                                .razorpay_order_id,

                        razorpay_signature:
                            razorpayResponse
                                .razorpay_signature,

                        customer:
                            customer

                    })

            }

        );


    const result =
        await response.json();


    if (
        !response.ok ||
        !result.success ||
        !result.verified
    ) {

        throw new Error(
            result.message ||
            "Payment verification failed."
        );

    }


    return result;

}


/* =================================
   OPEN RAZORPAY
================================= */

function openRazorpay(
    paymentOrder,
    customer
) {

    const options = {

        key:
            paymentOrder.key,

        amount:
            paymentOrder.order.amount,

        currency:
            paymentOrder.order.currency,

        name:
            "Vizag JamHub",

        description:
            selectedShow.title,

        order_id:
            paymentOrder.order.id,


        prefill: {

            name:
                customer.name,

            email:
                customer.email,

            contact:
                customer.phone

        },


        notes: {

            showId:
                String(
                    selectedShow.id
                ),

            qrMode:
                customer.qrMode

        },

        theme: {

            color:
                "#000000"

        },


        modal: {

            ondismiss: function () {

                setPurchaseButton(false);

            }

        },


        handler:
            async function (
                razorpayResponse
            ) {

                await handlePaymentSuccess(
                    razorpayResponse,
                    customer
                );

            }

    };


    const razorpay =
        new Razorpay(
            options
        );


    razorpay.on(

        "payment.failed",

        function (response) {

            console.error(
                "Razorpay payment failed:",
                response.error
            );


            const message =
                document.getElementById(
                    "ticket-message"
                );


            message.textContent =
                response.error
                    ?.description ||
                "Payment failed. Please try again.";

        }

    );


    razorpay.open();

}

/* =================================
   PAYMENT SUCCESS
================================= */

async function handlePaymentSuccess(
    razorpayResponse,
    customer
) {

    const message =
        document.getElementById(
            "ticket-message"
        );


    try {

        message.textContent =
            "Verifying payment...";


        const result =
            await verifyPayment(
                razorpayResponse,
                customer
            );


        /* =================================
           SAVE SUCCESS DATA
        ================================= */

sessionStorage.setItem(
    "vjhTicketSuccess",
    JSON.stringify({

        ticket:
            result.ticket,

        show:
            selectedShow,

        delivery:
            result.delivery || {

                email: {
                    sent: false
                },

                whatsapp: {
                    sent: false
                }

            }

    })
);

        /* =================================
           SUCCESS PAGE
        ================================= */

        window.location.href =
            "/pages/admin/tickets/ticketsuccess.html";

    }

    catch (error) {

        console.error(
            "Ticket verification error:",
            error
        );


        message.textContent =
            error.message;


        setPurchaseButton(
            false
        );

    }

}

/* =================================
   RENDER QR RESULTS
================================= */

function renderTicketQRResults(
    ticket
) {

    const container =
        document.getElementById(
            "ticket-qr-results"
        );


    const deliveryMessage =
        document.getElementById(
            "ticket-delivery-message"
        );


    if (!container) {
        return;
    }


    container.innerHTML =
        "";


    const admissionTickets =
        Array.isArray(
            ticket.tickets
        )
            ? ticket.tickets
            : [];


    /*
     * Backend QR generation will
     * populate ticket.tickets.
     */

    if (
        admissionTickets.length === 0
    ) {

        container.innerHTML = `
            <p>
                Your QR ticket is being prepared.
            </p>
        `;


        if (deliveryMessage) {

            deliveryMessage.textContent =
                "Your booking has been confirmed.";

        }


        return;

    }


    admissionTickets.forEach(
        (
            admission,
            index
        ) => {

            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "ticket-qr-result-card";


            const heading =
                document.createElement(
                    "h3"
                );


            heading.textContent =
                admissionTickets.length === 1
                    ? "Your Ticket"
                    : `Ticket ${index + 1}`;


            card.appendChild(
                heading
            );


            if (
                admission.ticketId
            ) {

                const ticketId =
                    document.createElement(
                        "p"
                    );


                ticketId.textContent =
                    admission.ticketId;


                card.appendChild(
                    ticketId
                );

            }


            if (
                admission.qrImage
            ) {

                const qrImage =
                    document.createElement(
                        "img"
                    );


                qrImage.src =
                    admission.qrImage;

                qrImage.alt =
                    `QR Ticket ${index + 1}`;

                qrImage.className =
                    "ticket-qr-image";


                card.appendChild(
                    qrImage
                );

            }


            if (
                admission.phone
            ) {

                const phone =
                    document.createElement(
                        "p"
                    );


                phone.textContent =
                    "WhatsApp: " +
                    admission.phone;


                card.appendChild(
                    phone
                );

            }


            container.appendChild(
                card
            );

        }
    );


    if (deliveryMessage) {

        if (
            ticket.qrMode ===
            "single" &&
            Number(
                ticket.quantity
            ) > 1
        ) {

            deliveryMessage.textContent =
                `This QR admits ${ticket.quantity} people and can only be scanned once.`;

        }

        else {

            deliveryMessage.textContent =
                "Each QR ticket can be used independently.";

        }

    }

}


/* =================================
   BUTTON STATE
================================= */

function setPurchaseButton(
    processing
) {

    checkoutInProgress = processing;

    const button =
        document.getElementById(
            "buy-ticket-button"
        );


    button.disabled =
        processing;


    button.textContent =
        processing
            ? "PLEASE WAIT..."
            : "PAY & BUY TICKETS";

}

/* =================================
   BUILD CUSTOMER
================================= */

function buildTicketCustomer(
    quantity
) {

    const name =
        document.getElementById(
            "name"
        ).value.trim();


    const phone =
        document.getElementById(
            "phone"
        ).value.trim();


    const email =
        document.getElementById(
            "email"
        ).value.trim();


    if (!name) {

        throw new Error(
            "Enter your name."
        );

    }


    if (
        !isValidTicketPhone(
            phone
        )
    ) {

        throw new Error(
            "Enter a valid Phone / WhatsApp number."
        );

    }


    if (!email) {

        throw new Error(
            "Enter your email address."
        );

    }


    const qrMode =
        getSelectedQRMode();


    const guestWhatsApp =
        [];


    if (
        quantity > 1 &&
        qrMode ===
        "separate"
    ) {

        const guestNumbers =
            getGuestWhatsAppNumbers();


        if (
            guestNumbers.length !==
            quantity - 1
        ) {

            throw new Error(
                "Enter a WhatsApp number for every guest."
            );

        }


        guestNumbers.forEach(
            (
                guestPhone,
                index
            ) => {

                if (
                    !isValidTicketPhone(
                        guestPhone
                    )
                ) {

                    throw new Error(
                        `Enter a valid WhatsApp number for Guest ${index + 2}.`
                    );

                }


                guestWhatsApp.push(
                    guestPhone
                );

            }
        );

    }


    return {

        showId:
            selectedShow.id,

        name:
            name,

        phone:
            phone,

        email:
            email,

        quantity:
            quantity,

        qrMode:
            qrMode,

        guestWhatsApp:
            guestWhatsApp

    };

}

/* =================================
   SUBMIT TICKET FORM
================================= */

document.getElementById(
    "ticketForm"
).addEventListener(

    "submit",

    async function (event) {

        event.preventDefault();


        const message =
            document.getElementById(
                "ticket-message"
            );


        try {

            if (!selectedShow) {

                throw new Error(
                    "Show information is unavailable."
                );

            }


            const quantity =
                Number(
                    document.getElementById(
                        "quantity"
                    ).value
                );


            if (
                !Number.isInteger(
                    quantity
                ) ||
                quantity < 1 ||
                quantity > 10
            ) {

                throw new Error(
                    "Select between 1 and 10 tickets."
                );

            }


            const customer =
                buildTicketCustomer(
                    quantity
                );


            message.textContent =
                "Preparing payment...";


            setPurchaseButton(
                true
            );


            const paymentOrder =
                await createPaymentOrder(
                    quantity
                );


            message.textContent =
                "";


            openRazorpay(
                paymentOrder,
                customer
            );

        }

        catch (error) {

            console.error(
                "Ticket purchase error:",
                error
            );


            message.textContent =
                error.message;


            setPurchaseButton(
                false
            );

        }

    }

);


/* =================================
   QUANTITY CHANGE
================================= */

document.getElementById(
    "quantity"
).addEventListener(

    "input",

    function () {

        const quantityInput =
            document.getElementById(
                "quantity"
            );


        let quantity =
            Number(
                quantityInput.value
            );


        if (
            Number.isFinite(quantity) &&
            quantity > 10
        ) {

            quantity =
                10;

            quantityInput.value =
                "10";

        }


        if (
            Number.isFinite(quantity) &&
            quantity < 1
        ) {

            quantity =
                1;

            quantityInput.value =
                "1";

        }


        updateTotal();

        updateQRMode();

    }

);


/* =================================
   QR MODE CHANGE
================================= */

document
    .querySelectorAll(
        'input[name="qrMode"]'
    )
    .forEach(
        input => {

            input.addEventListener(
                "change",
                updateQRMode
            );

        }
    );


/* =================================
   INITIALIZE
================================= */

loadShow();


/* =================================
   LIVE SHOW SYNCHRONIZATION
================================= */

const buyTicketDatabaseConnection =
    new EventSource("/api/database/events");

buyTicketDatabaseConnection.addEventListener(
    "database-change",
    event => {

        const update = JSON.parse(event.data);

        if (
            update.database === "shows" ||
            update.database === "tickets"
        ) {

            showRefreshPending = true;

        }

    }
);

buyTicketDatabaseConnection.onopen = () => {

    showRefreshPending = true;

};

setInterval(async () => {

    if (
        !showRefreshPending ||
        showRefreshing ||
        checkoutInProgress
    ) {
        return;
    }

    showRefreshPending = false;
    showRefreshing = true;

    try {

        await loadShow();

    } finally {

        showRefreshing = false;

    }

}, 1000);