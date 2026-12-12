const params =
    new URLSearchParams(
        window.location.search
    );


const showId =
    params.get("id");


let selectedShow =
    null;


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
                )

        },


        theme: {

            color:
                "#000000"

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


            setPurchaseButton(
                false
            );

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


        document.getElementById(
            "ticketForm"
        ).hidden =
            true;


        document.getElementById(
            "ticket-success"
        ).hidden =
            false;


        document.getElementById(
            "booking-id"
        ).textContent =
            result.ticket.id;


        message.textContent =
            "";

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
   BUTTON STATE
================================= */

function setPurchaseButton(
    processing
) {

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


            const customer = {

                showId:
                    selectedShow.id,

                name:
                    document.getElementById(
                        "name"
                    ).value.trim(),

                phone:
                    document.getElementById(
                        "phone"
                    ).value.trim(),

                email:
                    document.getElementById(
                        "email"
                    ).value.trim(),

                quantity:
                    quantity

            };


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


            /*
             * Razorpay Checkout is now
             * responsible for the payment.
             *
             * The button is restored here
             * because the customer may close
             * the Razorpay window without
             * completing payment.
             */

            setPurchaseButton(
                false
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

    updateTotal

);


/* =================================
   INITIALIZE
================================= */

loadShow();