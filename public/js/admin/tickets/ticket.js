/* =================================
   TICKET MANAGEMENT SHOW CAROUSEL
================================= */

let ticketActiveShowIndex = 0;
let ticketShowsData = [];

let ticketTouchStartX = 0;
let ticketWheelLocked = false;


/* =================================
   LOAD SHOWS
================================= */

async function loadTicketShows() {

    const container =
        document.getElementById("shows-container");

    if (!container) {
        return;
    }


    try {

        const response =
            await fetch("/api/shows");

        if (!response.ok) {

            throw new Error(
                "Unable to load shows."
            );

        }


        ticketShowsData =
            await response.json();


        container.innerHTML = "";


        if (
            !Array.isArray(ticketShowsData) ||
            ticketShowsData.length === 0
        ) {

            container.innerHTML = `
                <div class="no-shows">
                    No shows available.
                </div>
            `;

            return;

        }


        ticketShowsData.forEach(
            (show, index) => {

                const item =
                    document.createElement("div");

                item.className =
                    "index-show-item";


                /* =================================
                   SHOW CARD
                ================================= */

                const card =
                    document.createElement("div");

                card.className =
                    "index-show-card";


                /* =================================
                   SHOW POSTER
                ================================= */

                const posterFrame =
                    document.createElement("div");

                posterFrame.className =
                    "index-show-poster";


                if (show.poster) {

                    const poster =
                        document.createElement("img");

                    poster.src =
                        show.poster;

                    poster.alt =
                        show.title ||
                        "Vizag JamHub Show";

                    poster.loading =
                        "lazy";


                    posterFrame.appendChild(
                        poster
                    );

                }

                else {

                    const posterPlaceholder =
                        document.createElement("div");

                    posterPlaceholder.className =
                        "index-show-poster-empty";

                    posterPlaceholder.textContent =
                        "SHOW";


                    posterFrame.appendChild(
                        posterPlaceholder
                    );

                }


                /* =================================
                   SHOW INFORMATION
                ================================= */

                const title =
                    document.createElement("h2");

                title.className =
                    "index-show-title";

                title.textContent =
                    show.title ||
                    "Untitled Show";


                const date =
                    document.createElement("p");

                date.className =
                    "index-show-date";

                date.textContent =
                    formatTicketDate(
                        show.date
                    );


                const price =
                    document.createElement("p");

                price.className =
                    "index-show-price";

                price.textContent =
                    formatTicketPrice(
                        show.price
                    );


                /* =================================
                   BUILD CARD
                ================================= */

                card.appendChild(
                    posterFrame
                );

                card.appendChild(
                    title
                );

                card.appendChild(
                    date
                );

                card.appendChild(
                    price
                );


                item.appendChild(
                    card
                );


                container.appendChild(
                    item
                );


                /* =================================
                   SHOW CARD CLICK
                ================================= */

                item.addEventListener(
                    "click",
                    function() {

                        /*
                         * Side card:
                         * move to center.
                         */

                        if (
                            index !==
                            ticketActiveShowIndex
                        ) {

                            ticketActiveShowIndex =
                                index;

                            updateTicketShowsCarousel();

                            return;

                        }


                        /*
                         * Active card:
                         * open ticket management.
                         */

                        selectTicketShow(
                            show
                        );

                    }
                );

            }
        );


        updateTicketShowsCarousel();

        setupTicketShowsControls(
            container
        );

    }

    catch (error) {

        console.error(
            "Ticket Management:",
            error
        );


        container.innerHTML = `
            <div class="no-shows">
                Unable to load shows.
            </div>
        `;

    }

}


/* =================================
   UPDATE 3D CAROUSEL
================================= */

function updateTicketShowsCarousel() {

    const items =
        document.querySelectorAll(
            "#shows-container .index-show-item"
        );


    items.forEach(
        (item, index) => {

            item.classList.remove(
                "active",
                "left",
                "right",
                "far-left",
                "far-right",
                "hidden"
            );


            const difference =
                index -
                ticketActiveShowIndex;


            if (difference === 0) {

                item.classList.add(
                    "active"
                );

            }

            else if (
                difference === -1
            ) {

                item.classList.add(
                    "left"
                );

            }

            else if (
                difference === 1
            ) {

                item.classList.add(
                    "right"
                );

            }

            else if (
                difference === -2
            ) {

                item.classList.add(
                    "far-left"
                );

            }

            else if (
                difference === 2
            ) {

                item.classList.add(
                    "far-right"
                );

            }

            else {

                item.classList.add(
                    "hidden"
                );

            }

        }
    );

}


/* =================================
   NEXT SHOW
================================= */

function ticketNextShow() {

    if (
        ticketActiveShowIndex <
        ticketShowsData.length - 1
    ) {

        ticketActiveShowIndex++;

        updateTicketShowsCarousel();

        return true;

    }

    return false;

}


/* =================================
   PREVIOUS SHOW
================================= */

function ticketPreviousShow() {

    if (
        ticketActiveShowIndex > 0
    ) {

        ticketActiveShowIndex--;

        updateTicketShowsCarousel();

        return true;

    }

    return false;

}


/* =================================
   CAROUSEL CONTROLS
================================= */

function setupTicketShowsControls(
    container
) {

    container.addEventListener(
        "wheel",
        function(event) {

            const activeCard =
                container.querySelector(
                    ".index-show-item.active"
                );


            if (!activeCard) {
                return;
            }


            const rect =
                activeCard
                    .getBoundingClientRect();


            const pointerOverActiveCard =
                event.clientX >=
                    rect.left &&
                event.clientX <=
                    rect.right &&
                event.clientY >=
                    rect.top &&
                event.clientY <=
                    rect.bottom;


            if (
                !pointerOverActiveCard
            ) {

                return;

            }


            const movement =
                Math.abs(event.deltaX) >
                Math.abs(event.deltaY)
                    ? event.deltaX
                    : event.deltaY;


            if (
                Math.abs(movement) < 10
            ) {

                return;

            }


            const movingForward =
                movement > 0;

            const movingBackward =
                movement < 0;


            const canMoveForward =
                ticketActiveShowIndex <
                ticketShowsData.length - 1;

            const canMoveBackward =
                ticketActiveShowIndex > 0;


            /*
             * At either end of the carousel,
             * allow normal page scrolling.
             */

            if (
                movingForward &&
                !canMoveForward
            ) {

                return;

            }


            if (
                movingBackward &&
                !canMoveBackward
            ) {

                return;

            }


            event.preventDefault();


            if (
                ticketWheelLocked
            ) {

                return;

            }


            ticketWheelLocked =
                true;


            if (
                movingForward
            ) {

                ticketNextShow();

            }

            else if (
                movingBackward
            ) {

                ticketPreviousShow();

            }


            setTimeout(
                function() {

                    ticketWheelLocked =
                        false;

                },
                420
            );

        },
        {
            passive: false
        }
    );


    /* =================================
       TOUCH START
    ================================= */

    container.addEventListener(
        "touchstart",
        function(event) {

            if (
                event.touches.length !== 1
            ) {

                return;

            }


            ticketTouchStartX =
                event.touches[0]
                    .clientX;

        },
        {
            passive: true
        }
    );


    /* =================================
       TOUCH END
    ================================= */

    container.addEventListener(
        "touchend",
        function(event) {

            if (
                event.changedTouches
                    .length !== 1
            ) {

                return;

            }


            const touchEndX =
                event
                    .changedTouches[0]
                    .clientX;


            const difference =
                ticketTouchStartX -
                touchEndX;


            if (
                Math.abs(
                    difference
                ) < 45
            ) {

                return;

            }


            if (
                difference > 0
            ) {

                ticketNextShow();

            }

            else {

                ticketPreviousShow();

            }

        },
        {
            passive: true
        }
    );

}


/* =================================
   SELECT SHOW
================================= */

async function selectTicketShow(
    show
) {

    if (
        !show ||
        !show.id
    ) {

        return;

    }


    const analyticsSection =
        document.getElementById(
            "ticket-analytics"
        );


    const customersSection =
        document.getElementById(
            "ticket-customers"
        );


    if (
        !analyticsSection ||
        !customersSection
    ) {

        return;

    }


    analyticsSection.dataset.showId =
        show.id;

    customersSection.dataset.showId =
        show.id;


    analyticsSection.hidden =
        false;

    customersSection.hidden =
        false;


    analyticsSection.innerHTML = `
        <div class="ticket-selected-show">

            <h2>
                ${escapeTicketHTML(
                    show.title ||
                    "Show"
                )}
            </h2>

            <p>
                Loading ticket analytics...
            </p>

        </div>
    `;


    customersSection.innerHTML = `
        <div class="ticket-database-loading">
            Loading ticket database...
        </div>
    `;


    analyticsSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });


    await loadShowTickets(
        show
    );

}


/* =================================
   LOAD SELECTED SHOW TICKETS
================================= */

async function loadShowTickets(
    show
) {

    try {

        const response =
            await fetch(
                `/api/tickets?showId=${encodeURIComponent(
                    show.id
                )}`
            );


        if (!response.ok) {

            throw new Error(
                "Unable to load tickets."
            );

        }


        const tickets =
            await response.json();


        const showTickets =
            Array.isArray(tickets)
                ? tickets
                : [];


        renderTicketAnalytics(
            show,
            showTickets
        );


        renderTicketDatabase(
            show,
            showTickets
        );

    }

    catch (error) {

        console.error(
            "Ticket database:",
            error
        );


        const analyticsSection =
            document.getElementById(
                "ticket-analytics"
            );


        const customersSection =
            document.getElementById(
                "ticket-customers"
            );


        if (analyticsSection) {

            analyticsSection.innerHTML = `
                <div class="ticket-error">
                    Unable to load ticket analytics.
                </div>
            `;

        }


        if (customersSection) {

            customersSection.innerHTML = `
                <div class="ticket-error">
                    Unable to load ticket database.
                </div>
            `;

        }

    }

}


/* =================================
   TICKET ANALYTICS
================================= */

function renderTicketAnalytics(
    show,
    tickets
) {

    const analyticsSection =
        document.getElementById(
            "ticket-analytics"
        );


    if (!analyticsSection) {
        return;
    }


    const totalTicketsSold =
        tickets.reduce(
            (total, ticket) =>
                total +
                Number(
                    ticket.quantity || 0
                ),
            0
        );


    const totalRevenue =
        tickets.reduce(
            (total, ticket) => {

                const status =
                    String(
                        ticket.paymentStatus ||
                        ""
                    ).toLowerCase();


                if (
                    status === "failed" ||
                    status === "refunded"
                ) {

                    return total;

                }


                return (
                    total +
                    Number(
                        ticket.amount || 0
                    )
                );

            },
            0
        );


    const totalOrders =
        tickets.length;


    const validTickets =
        countTicketQuantityByStatus(
            tickets,
            "valid"
        );


    const refundedTickets =
        countTicketQuantityByStatus(
            tickets,
            "refunded"
        );


    const cancelledTickets =
        countTicketQuantityByStatus(
            tickets,
            "cancelled"
        );


    analyticsSection.innerHTML = `
        <div class="ticket-selected-show">

            <div class="ticket-selected-show-heading">

                <h2>
                    ${escapeTicketHTML(
                        show.title ||
                        "Show"
                    )}
                </h2>

                <p>
                    Ticket Analytics
                </p>

            </div>


            <div class="ticket-analytics-grid">

                <div class="ticket-analytics-card">

                    <span class="ticket-analytics-label">
                        Tickets Sold
                    </span>

                    <strong>
                        ${totalTicketsSold}
                    </strong>

                </div>


                <div class="ticket-analytics-card">

                    <span class="ticket-analytics-label">
                        Revenue
                    </span>

                    <strong>
                        ${formatTicketPrice(
                            totalRevenue
                        )}
                    </strong>

                </div>


                <div class="ticket-analytics-card">

                    <span class="ticket-analytics-label">
                        Orders
                    </span>

                    <strong>
                        ${totalOrders}
                    </strong>

                </div>


                <div class="ticket-analytics-card">

                    <span class="ticket-analytics-label">
                        Valid
                    </span>

                    <strong>
                        ${validTickets}
                    </strong>

                </div>


                <div class="ticket-analytics-card">

                    <span class="ticket-analytics-label">
                        Refunded
                    </span>

                    <strong>
                        ${refundedTickets}
                    </strong>

                </div>


                <div class="ticket-analytics-card">

                    <span class="ticket-analytics-label">
                        Cancelled
                    </span>

                    <strong>
                        ${cancelledTickets}
                    </strong>

                </div>

            </div>

        </div>
    `;

}


/* =================================
   COUNT TICKET STATUS
================================= */

function countTicketQuantityByStatus(
    tickets,
    status
) {

    return tickets.reduce(
        (total, ticket) => {

            const ticketStatus =
                String(
                    ticket.ticketStatus ||
                    ""
                ).toLowerCase();


            if (
                ticketStatus !==
                status.toLowerCase()
            ) {

                return total;

            }


            return (
                total +
                Number(
                    ticket.quantity || 0
                )
            );

        },
        0
    );

}


/* =================================
   TICKET DATABASE
================================= */

let currentTicketDatabase = [];
let currentManagedTicket = null;
let currentManagedShow = null;

let currentRefundTicket = null;
let currentRefundAction = null;
let currentRefundAdmin = null;

function renderTicketDatabase(
    show,
    tickets
) {

    const customersSection =
        document.getElementById(
            "ticket-customers"
        );


    if (!customersSection) {
        return;
    }


    currentTicketDatabase =
        Array.isArray(tickets)
            ? tickets
            : [];

    currentManagedShow =
        show;


    customersSection.innerHTML = `
        <div class="ticket-database">

            <div class="ticket-database-header">

                <div>

                    <h2>
                        Ticket Database
                    </h2>

                    <p>
                        ${escapeTicketHTML(
                            show.title ||
                            "Show"
                        )}
                    </p>

                </div>


                <div class="ticket-database-tools">

                    <input
                        type="search"
                        id="ticket-search"
                        placeholder="Search tickets..."
                        autocomplete="off"
                    >


                    <select id="ticket-payment-filter">

                        <option value="">
                            All Payments
                        </option>

                        <option value="paid">
                            Paid
                        </option>

                        <option value="pending">
                            Pending
                        </option>

                        <option value="partially refunded">
                            Partially Refunded
                        </option>

                        <option value="refunded">
                            Refunded
                        </option>

                        <option value="failed">
                            Failed
                        </option>

                    </select>


                    <select id="ticket-status-filter">

                        <option value="">
                            All Tickets
                        </option>

                        <option value="valid">
                            Valid
                        </option>

                        <option value="used">
                            Used
                        </option>

                        <option value="cancelled">
                            Cancelled
                        </option>

                        <option value="refunded">
                            Refunded
                        </option>

                    </select>

                </div>

            </div>


            <div class="ticket-table-wrapper">

                <table class="ticket-table">

                    <thead>

                        <tr>

                            <th>Customer</th>

                            <th>Booking ID</th>

                            <th>Qty</th>

                            <th>Amount</th>

                            <th>Ticket</th>

                            <th>Manage</th>

                            <th>Payment</th>

                            <th>Payment Actions</th>
                            
                            <th>Download</th>

                        </tr>

                    </thead>


                    <tbody id="ticket-table-body">
                    </tbody>

                </table>

            </div>


            <div
                id="ticket-empty-state"
                class="ticket-empty-state"
                hidden
            >
                No ticket records found.
            </div>

        </div>


        <div
            id="ticket-manage-modal"
            class="ticket-modal"
            hidden
        >

            <div
                class="ticket-modal-backdrop"
                data-close-ticket-modal
            ></div>


            <div
                class="ticket-modal-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="ticket-manage-title"
            >

                <div class="ticket-modal-header">

                    <div>

                        <h2 id="ticket-manage-title">
                            Manage Ticket
                        </h2>

                        <p>
                            Customer and ticket management
                        </p>

                    </div>


                    <button
                        type="button"
                        class="ticket-modal-close"
                        data-close-ticket-modal
                        aria-label="Close"
                    >
                        &times;
                    </button>

                </div>


                <form id="ticket-manage-form">

                    <div class="ticket-manage-section">

                        <h3>
                            Customer Information
                        </h3>


                        <div class="ticket-form-grid">

                            <label>

                                <span>
                                    Customer Name
                                </span>

                                <input
                                    type="text"
                                    id="manage-ticket-name"
                                    required
                                >

                            </label>


                            <label>

                                <span>
                                    Email
                                </span>

                                <input
                                    type="email"
                                    id="manage-ticket-email"
                                >

                            </label>


                            <label>

                                <span>
                                    Phone / WhatsApp
                                </span>

                                <input
                                    type="tel"
                                    id="manage-ticket-phone"
                                >

                            </label>


                            <label>
    <span>
        Usage Status
    </span>

    <select
        id="manage-ticket-status"
        required
    >
        <option value="not-used">
            Not Used
        </option>

        <option value="used">
            Used
        </option>
    </select>
</label>

                        </div>

                    </div>


                    <div class="ticket-manage-section">

                        <h3>
                            Booking Information
                        </h3>


                        <div class="ticket-readonly-grid">

                            <div>

                                <span>
                                    Booking ID
                                </span>

                                <strong id="manage-booking-id">
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Quantity
                                </span>

                                <strong id="manage-quantity">
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Amount
                                </span>

                                <strong id="manage-amount">
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Payment Status
                                </span>

                                <strong id="manage-payment-status">
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Payment ID
                                </span>

                                <strong id="manage-payment-id">
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Razorpay Order ID
                                </span>

                                <strong id="manage-payment-order-id">
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Purchased
                                </span>

                                <strong id="manage-created-at">
                                </strong>

                            </div>


                            <div>

                                <span>
                                    Payment Verified
                                </span>

                                <strong id="manage-payment-verified">
                                </strong>

                            </div>

                        </div>

                    </div>


                    <p
                        id="ticket-manage-message"
                        class="ticket-manage-message"
                        aria-live="polite"
                    ></p>


                    <div class="ticket-modal-actions">

                        <button
                            type="button"
                            class="ticket-secondary-btn"
                            data-close-ticket-modal
                        >
                            Cancel
                        </button>


                        <button
                            type="submit"
                            id="ticket-manage-save"
                            class="ticket-primary-btn"
                        >
                            Save Changes
                        </button>

                    </div>

                </form>

            </div>

        </div>


        <div
            id="ticket-refund-modal"
            class="ticket-refund-modal"
            hidden
        >

            <div class="ticket-refund-card">

                <button
                    type="button"
                    class="ticket-refund-close"
                    data-close-refund-modal
                    aria-label="Close"
                >
                    &times;
                </button>


                <div id="ticket-refund-auth">

                    <h2>
                        Refund Authorization
                    </h2>

                    <p>
                        Enter your admin credentials to continue.
                    </p>


                    <form id="ticket-refund-auth-form">

                        <label>

                            Admin Name

                            <input
                                type="text"
                                id="ticket-refund-admin-name"
                                autocomplete="username"
                                required
                            >

                        </label>


                        <label>

                            Password

                            <input
                                type="password"
                                id="ticket-refund-admin-password"
                                autocomplete="current-password"
                                required
                            >

                        </label>


                        <p
                            id="ticket-refund-auth-message"
                            class="ticket-refund-message"
                            aria-live="polite"
                        ></p>


                        <div class="ticket-modal-actions">

                            <button
                                type="button"
                                class="ticket-secondary-btn"
                                data-close-refund-modal
                            >
                                Cancel
                            </button>


                            <button
                                type="submit"
                                id="ticket-refund-auth-submit"
                                class="ticket-primary-btn"
                            >
                                Continue
                            </button>

                        </div>

                    </form>

                </div>


                <div
                    id="ticket-refund-confirmation"
                    hidden
                >

                    <h2 id="ticket-refund-title">
                        Refund
                    </h2>

                    <p>
                        Review the refund before confirming.
                    </p>


                    <div class="ticket-refund-summary">

                        <div>

                            <span>
                                Booking ID
                            </span>

                            <strong id="ticket-refund-booking-id">
                                —
                            </strong>

                        </div>


                        <div>

                            <span>
                                Customer
                            </span>

                            <strong id="ticket-refund-customer">
                                —
                            </strong>

                        </div>


                        <div>

                            <span>
                                Paid
                            </span>

                            <strong id="ticket-refund-paid">
                                —
                            </strong>

                        </div>


                        <div>

                            <span>
                                Already Refunded
                            </span>

                            <strong id="ticket-refund-already-refunded">
                                —
                            </strong>

                        </div>


                        <div>

                            <span>
                                Remaining
                            </span>

                            <strong id="ticket-refund-remaining">
                                —
                            </strong>

                        </div>

                    </div>


                    <form id="ticket-refund-confirm-form">

                        <label
                            id="ticket-refund-amount-field"
                            hidden
                        >

                            Refund Amount

                            <input
                                type="number"
                                id="ticket-refund-amount"
                                min="1"
                                step="0.01"
                            >

                        </label>


                        <label>

                            Reason

                            <textarea
                                id="ticket-refund-reason"
                                rows="3"
                                placeholder="Reason for refund"
                                required
                            ></textarea>

                        </label>


                        <p
                            id="ticket-refund-confirm-message"
                            class="ticket-refund-message"
                            aria-live="polite"
                        ></p>


                        <div class="ticket-modal-actions">

                            <button
                                type="button"
                                class="ticket-secondary-btn"
                                data-close-refund-modal
                            >
                                Cancel
                            </button>


                            <button
                                type="submit"
                                id="ticket-refund-confirm-submit"
                                class="ticket-refund-confirm-btn"
                            >
                                Refund
                            </button>

                        </div>

                    </form>

                </div>

            </div>

        </div>
    `;


    renderTicketRows(
        currentTicketDatabase
    );


    setupTicketDatabaseFilters(
        currentTicketDatabase
    );


    setupTicketManagement();

    setupTicketRefundForms();

}


/* =================================
   RENDER TICKET ROWS
================================= */

function renderTicketRows(
    tickets
) {

    const tableBody =
        document.getElementById(
            "ticket-table-body"
        );


    const emptyState =
        document.getElementById(
            "ticket-empty-state"
        );


    if (
        !tableBody ||
        !emptyState
    ) {

        return;

    }


    tableBody.innerHTML =
        "";


    if (
        !Array.isArray(tickets) ||
        tickets.length === 0
    ) {

        emptyState.hidden =
            false;

        return;

    }


    emptyState.hidden =
        true;


    tickets.forEach(
        ticket => {

            const row =
                document.createElement(
                    "tr"
                );


            const paymentStatus =
                ticket.paymentStatus ||
                "Pending";


            const showDate =
                currentManagedShow?.date ||
                "";


            const showHasExpired =
                hasTicketShowExpired(
                    showDate
                );


            const ticketStatus =
                showHasExpired
                    ? "EXPIRED"
                    : "VALID";


            const ticketUsed =
                Boolean(
                    ticket.usedAt
                );


            let ticketStatusClass =
                "";


            if (showHasExpired) {

                ticketStatusClass =
                    ticketUsed
                        ? "ticket-expired-used"
                        : "ticket-expired-unused";

            } else {

                ticketStatusClass =
                    ticketUsed
                        ? "ticket-valid-used"
                        : "ticket-valid-unused";

            }


            let usageText =
                "";


            if (ticketUsed) {

                usageText =
                    `Used On: ${
                        formatTicketStatusDate(
                            ticket.usedAt
                        )
                    }`;

            } else if (showHasExpired) {

                usageText =
                    `Not Used<br>Expired: ${
                        formatTicketStatusDate(
                            showDate
                        )
                    }`;

            } else {

                usageText =
                    `Not Used<br>Valid Till: ${
                        formatTicketStatusDate(
                            showDate
                        )
                    }`;

            }


            row.innerHTML = `

                <td>

                    <div class="ticket-customer">

                        <strong>
                            ${escapeTicketHTML(
                                ticket.name ||
                                "Unknown"
                            )}
                        </strong>

                        <span>
                            ${escapeTicketHTML(
                                ticket.email ||
                                ""
                            )}
                        </span>

                        <span>
                            ${escapeTicketHTML(
                                ticket.phone ||
                                ""
                            )}
                        </span>

                    </div>

                </td>


                <td>
                    ${escapeTicketHTML(
                        ticket.id ||
                        ""
                    )}
                </td>


                <td>
                    ${Number(
                        ticket.quantity || 0
                    )}
                </td>


                <td>
                    ${formatTicketPrice(
                        ticket.amount || 0
                    )}
                </td>


                <td>

                    <div class="ticket-status-display">

                        <span
                            class="
                                ticket-status-badge
                                ${ticketStatusClass}
                            "
                        >
                            ${ticketStatus}
                        </span>


                        <span
                            class="
                                ticket-usage-status
                                ${ticketUsed
                                    ? "ticket-used"
                                    : "ticket-not-used"}
                            "
                        >
                            ${usageText}
                        </span>

                    </div>

                </td>


                <td>

                    <button
                        type="button"
                        class="ticket-actions-btn"
                        data-manage-ticket="${escapeTicketHTML(
                            ticket.id ||
                            ""
                        )}"
                    >
                        Manage
                    </button>

                </td>


                <td>

                    <span
                        class="
                            ticket-status-badge
                            ${getTicketStatusClass(
                                paymentStatus
                            )}
                        "
                    >
                        ${escapeTicketHTML(
                            paymentStatus
                        )}
                    </span>

                </td>


                <td>

                    ${renderPaymentActions(
                        ticket
                    )}

                </td>


                <td>

                    <button
                        type="button"
                        class="ticket-download-btn"
                        data-download-ticket="${escapeTicketHTML(
                            ticket.id || ""
                        )}"
                    >
                        <i class="fa-solid fa-download"></i>

                        Download
                    </button>

                </td>

            `;


            tableBody.appendChild(
                row
            );

        }
    );

}

function hasTicketShowExpired(
    showDate
) {

    if (!showDate) {
        return false;
    }


    const date =
        new Date(showDate);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return false;
    }


    const endOfShowDate =
        new Date(date);


    endOfShowDate.setHours(
        23,
        59,
        59,
        999
    );


    return new Date() >
        endOfShowDate;

}


function formatTicketStatusDate(
    value
) {

    if (!value) {
        return "—";
    }


    const date =
        new Date(value);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return String(value);
    }


    return date.toLocaleDateString(
        undefined,
        {
            month: "short",
            day: "numeric",
            year: "numeric"
        }
    );

}

/* =================================
   PAYMENT ACTIONS
================================= */

function renderPaymentActions(
    ticket
) {

    const paymentStatus =
        String(
            ticket.paymentStatus ||
            ""
        )
            .trim()
            .toLowerCase();


    if (
        paymentStatus ===
        "paid"
    ) {

        return `
            <div class="ticket-payment-actions">

                <button
                    type="button"
                    class="ticket-refund-btn ticket-partial-refund-btn"
                    data-payment-action="partial"
                    data-ticket-id="${escapeTicketHTML(
                        ticket.id || ""
                    )}"
                >
                    Partial Refund
                </button>

                <button
                    type="button"
                    class="ticket-refund-btn"
                    data-payment-action="full"
                    data-ticket-id="${escapeTicketHTML(
                        ticket.id || ""
                    )}"
                >
                    Refund
                </button>

            </div>
        `;

    }


    if (
        paymentStatus ===
        "partially refunded"
    ) {

        return `
            <div class="ticket-payment-actions">

                <button
                    type="button"
                    class="ticket-refund-btn ticket-partial-refund-btn"
                    data-payment-action="partial"
                    data-ticket-id="${escapeTicketHTML(
                        ticket.id || ""
                    )}"
                >
                    Partial Refund
                </button>

                <button
                    type="button"
                    class="ticket-refund-btn"
                    data-payment-action="remaining"
                    data-ticket-id="${escapeTicketHTML(
                        ticket.id || ""
                    )}"
                >
                    Refund Remaining
                </button>

            </div>
        `;

    }


    return `
        <span class="ticket-payment-unavailable">
            —
        </span>
    `;

}


/* =================================
   DOWNLOAD TICKET
================================= */

async function downloadManagedTicket(
    ticketId,
    button
) {

    const ticket =
        currentTicketDatabase.find(
            current =>
                String(current.id) ===
                String(ticketId)
        );


    if (
        !ticket ||
        !currentManagedShow
    ) {

        return;

    }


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

            button.innerHTML = `
                <i class="fa-solid fa-spinner fa-spin"></i>
                Downloading...
            `;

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


        await buildManagedTicketPDF(
            pdf,
            ticket,
            currentManagedShow
        );


        const bookingId =
            ticket.bookingId ||
            ticket.id ||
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
   BUILD TICKET PDF
================================= */

async function buildManagedTicketPDF(
    pdf,
    ticket,
    show
) {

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

    if (show.poster) {

        try {

            const posterData =
                await managedTicketImageToDataURL(
                    show.poster
                );


            if (posterData) {

                pdf.addImage(
                    posterData,
                    getManagedTicketImageFormat(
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
            show.title || "",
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


    if (show.venue) {

        pdf.text(
            String(show.venue),
            showX,
            showY
        );

        showY += 6;

    }


    const showDate =
        formatManagedTicketDate(
            show.date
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
        formatManagedTicketTime(
            show.startTime,
            show.endTime
        );


    if (showTime) {

        pdf.text(
            showTime,
            showX,
            showY
        );

    }


    y += 56;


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
        ticket.customer?.name ||
        ticket.name ||
        "";


    const bookingId =
        ticket.bookingId ||
        ticket.id ||
        "";


    const quantity =
        ticket.quantity ||
        1;


    const amount =
        formatTicketPrice(
            getManagedTicketAmount(
                ticket
            )
        );


    y =
        addManagedPDFDetail(
            pdf,
            "Customer",
            customerName,
            margin,
            y,
            contentWidth
        );


    y =
        addManagedPDFDetail(
            pdf,
            "Booking ID",
            bookingId,
            margin,
            y,
            contentWidth
        );


    y =
        addManagedPDFDetail(
            pdf,
            "Quantity",
            quantity,
            margin,
            y,
            contentWidth
        );


    y =
        addManagedPDFDetail(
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
            show.info || ""
        ).trim();


    if (showInfo) {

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
        getManagedAdmissions(
            ticket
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


        const admissionId =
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
            String(admissionId),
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


        if (admission.qrImage) {

            try {

                pdf.addImage(
                    admission.qrImage,
                    getManagedTicketImageFormat(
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

function addManagedPDFDetail(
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
   GET ADMISSIONS
================================= */

function getManagedAdmissions(
    ticket
) {

    if (
        Array.isArray(
            ticket.tickets
        )
    ) {

        return ticket.tickets;

    }


    if (
        Array.isArray(
            ticket.admissions
        )
    ) {

        return ticket.admissions;

    }


    return [];

}


/* =================================
   GET TICKET AMOUNT
================================= */

function getManagedTicketAmount(
    ticket
) {

    if (
        ticket.amount !== undefined &&
        ticket.amount !== null
    ) {

        return Number(
            ticket.amount
        );

    }


    if (
        ticket.totalAmount !== undefined &&
        ticket.totalAmount !== null
    ) {

        return Number(
            ticket.totalAmount
        );

    }


    if (
        ticket.payment?.amount !== undefined &&
        ticket.payment?.amount !== null
    ) {

        return Number(
            ticket.payment.amount
        );

    }


    return 0;

}


/* =================================
   IMAGE TO DATA URL
================================= */

function managedTicketImageToDataURL(
    url
) {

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

function getManagedTicketImageFormat(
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
   FORMAT DATE
================================= */

function formatManagedTicketDate(
    value
) {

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

function formatManagedTicketTime(
    startTime,
    endTime
) {

    const start =
        formatManagedSingleTime(
            startTime
        );


    const end =
        formatManagedSingleTime(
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

function formatManagedSingleTime(
    value
) {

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
   MANAGE TICKET
================================= */

function setupTicketManagement() {

    const customersSection =
        document.getElementById(
            "ticket-customers"
        );


    const form =
        document.getElementById(
            "ticket-manage-form"
        );


    if (
        !customersSection ||
        !form
    ) {

        return;

    }


    customersSection.addEventListener(
        "click",
        function(event) {


                        const downloadButton =
                event.target.closest(
                    "[data-download-ticket]"
                );


            if (downloadButton) {

                downloadManagedTicket(
                    downloadButton.dataset
                        .downloadTicket,
                    downloadButton
                );

                return;

            }

            const manageButton =
                event.target.closest(
                    "[data-manage-ticket]"
                );


            if (manageButton) {

                openTicketManagement(
                    manageButton.dataset
                        .manageTicket
                );

                return;

            }


            const closeButton =
                event.target.closest(
                    "[data-close-ticket-modal]"
                );


            if (closeButton) {

                closeTicketManagement();

                return;

            }


            const paymentButton =
                event.target.closest(
                    "[data-payment-action]"
                );


            if (paymentButton) {

                const ticket =
                    currentTicketDatabase.find(
                        current =>
                            String(current.id) ===
                            String(
                                paymentButton
                                    .dataset
                                    .ticketId
                            )
                    );


                if (!ticket) {
                    return;
                }


                openTicketRefund(
                    ticket,
                    paymentButton
                        .dataset
                        .paymentAction
                );


                return;

            }


            const refundCloseButton =
                event.target.closest(
                    "[data-close-refund-modal]"
                );


            if (refundCloseButton) {

                closeTicketRefund();

                return;

            }

        }
    );


    form.addEventListener(
        "submit",
        saveTicketManagement
    );

}


/* =================================
   OPEN REFUND
================================= */

function openTicketRefund(
    ticket,
    action
) {

    const modal =
        document.getElementById(
            "ticket-refund-modal"
        );


    if (!modal) {
        return;
    }


    currentRefundTicket =
        ticket;

    currentRefundAction =
        action;

    currentRefundAdmin =
        null;


    const authSection =
        document.getElementById(
            "ticket-refund-auth"
        );


    const confirmationSection =
        document.getElementById(
            "ticket-refund-confirmation"
        );


    authSection.hidden =
        false;

    confirmationSection.hidden =
        true;


    document.getElementById(
        "ticket-refund-admin-name"
    ).value = "";


    document.getElementById(
        "ticket-refund-admin-password"
    ).value = "";


    document.getElementById(
        "ticket-refund-auth-message"
    ).textContent = "";


    document.getElementById(
        "ticket-refund-confirm-message"
    ).textContent = "";


    modal.hidden =
        false;


    document.body.classList.add(
        "ticket-modal-open"
    );


    setTimeout(
        function() {

            document.getElementById(
                "ticket-refund-admin-name"
            )?.focus();

        },
        50
    );

}


/* =================================
   CLOSE REFUND
================================= */

function closeTicketRefund() {

    const modal =
        document.getElementById(
            "ticket-refund-modal"
        );


    if (modal) {

        modal.hidden =
            true;

    }


    document.body.classList.remove(
        "ticket-modal-open"
    );


    currentRefundTicket =
        null;

    currentRefundAction =
        null;

    currentRefundAdmin =
        null;

}


/* =================================
   VERIFY REFUND ADMIN
================================= */

async function verifyTicketRefundAdmin(
    event
) {

    event.preventDefault();


    if (!currentRefundTicket) {
        return;
    }


    const adminName =
        document.getElementById(
            "ticket-refund-admin-name"
        ).value.trim();


    const adminPassword =
        document.getElementById(
            "ticket-refund-admin-password"
        ).value;


    const message =
        document.getElementById(
            "ticket-refund-auth-message"
        );


    const submitButton =
        document.getElementById(
            "ticket-refund-auth-submit"
        );


    message.textContent =
        "";


    if (
        !adminName ||
        !adminPassword
    ) {

        message.textContent =
            "Enter your admin name and password.";

        return;

    }


    try {

        submitButton.disabled =
            true;

        submitButton.textContent =
            "Verifying...";


        const response =
            await fetch(
                "/api/ticket-payment/admin-verify",
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            adminName,
                            adminPassword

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
                "Invalid admin credentials."
            );

        }


        currentRefundAdmin = {

            adminName,
            adminPassword

        };


        showTicketRefundConfirmation();

    }

    catch (error) {

        console.error(
            "Refund authorization:",
            error
        );


        message.textContent =
            error.message;

    }

    finally {

        submitButton.disabled =
            false;

        submitButton.textContent =
            "Continue";

    }

}

/* =================================
   REFUND CONFIRMATION
================================= */

function showTicketRefundConfirmation() {

    if (!currentRefundTicket) {
        return;
    }


    const ticket =
        currentRefundTicket;


    const originalAmount =
        Number(
            ticket.amount || 0
        );


    const refundedAmount =
        Number(
            ticket.refundedAmount || 0
        );


    const remainingAmount =
        Math.max(
            originalAmount -
            refundedAmount,
            0
        );


    document.getElementById(
        "ticket-refund-auth"
    ).hidden =
        true;


    document.getElementById(
        "ticket-refund-confirmation"
    ).hidden =
        false;


    document.getElementById(
        "ticket-refund-booking-id"
    ).textContent =
        ticket.id || "—";


    document.getElementById(
        "ticket-refund-customer"
    ).textContent =
        ticket.name || "—";


    document.getElementById(
        "ticket-refund-paid"
    ).textContent =
        formatTicketPrice(
            originalAmount
        );


    document.getElementById(
        "ticket-refund-already-refunded"
    ).textContent =
        formatTicketPrice(
            refundedAmount
        );


    document.getElementById(
        "ticket-refund-remaining"
    ).textContent =
        formatTicketPrice(
            remainingAmount
        );


    const title =
        document.getElementById(
            "ticket-refund-title"
        );


    const amountField =
        document.getElementById(
            "ticket-refund-amount-field"
        );


    const amountInput =
        document.getElementById(
            "ticket-refund-amount"
        );


    const confirmButton =
        document.getElementById(
            "ticket-refund-confirm-submit"
        );


    document.getElementById(
        "ticket-refund-reason"
    ).value = "";


    document.getElementById(
        "ticket-refund-confirm-message"
    ).textContent = "";


    if (
        currentRefundAction ===
        "partial"
    ) {

        title.textContent =
            "Partial Refund";


        amountField.hidden =
            false;


        amountInput.required =
            true;


        amountInput.value =
            "";


        amountInput.max =
            String(
                Math.max(
                    remainingAmount - 0.01,
                    0
                )
            );


        confirmButton.textContent =
            "Refund";


        return;

    }


    amountField.hidden =
        true;


    amountInput.required =
        false;


    amountInput.value =
        String(
            remainingAmount
        );


    if (
        currentRefundAction ===
        "remaining"
    ) {

        title.textContent =
            "Refund Remaining";


        confirmButton.textContent =
            `Refund ${formatTicketPrice(
                remainingAmount
            )}`;

    }

    else {

        title.textContent =
            "Full Refund";


        confirmButton.textContent =
            `Refund ${formatTicketPrice(
                remainingAmount
            )}`;

    }

}


/* =================================
   PROCESS REFUND
================================= */

async function processTicketRefund(
    event
) {

    event.preventDefault();


    if (
        !currentRefundTicket ||
        !currentRefundAdmin
    ) {

        return;

    }


    const ticket =
        currentRefundTicket;


    const message =
        document.getElementById(
            "ticket-refund-confirm-message"
        );


    const submitButton =
        document.getElementById(
            "ticket-refund-confirm-submit"
        );


    const reason =
        document.getElementById(
            "ticket-refund-reason"
        ).value.trim();


    if (!reason) {

        message.textContent =
            "Enter a refund reason.";

        return;

    }


    const originalAmount =
        Number(
            ticket.amount || 0
        );


    const refundedAmount =
        Number(
            ticket.refundedAmount || 0
        );


    const remainingAmount =
        Math.max(
            originalAmount -
            refundedAmount,
            0
        );


    let refundAmount =
        remainingAmount;


    if (
        currentRefundAction ===
        "partial"
    ) {

        refundAmount =
            Number(
                document.getElementById(
                    "ticket-refund-amount"
                ).value
            );


        if (
            !Number.isFinite(
                refundAmount
            ) ||
            refundAmount <= 0
        ) {

            message.textContent =
                "Enter a valid refund amount.";

            return;

        }


        if (
            refundAmount >=
            remainingAmount
        ) {

            message.textContent =
                "Partial refund must be less than the remaining amount.";

            return;

        }

    }


    if (
        remainingAmount <= 0
    ) {

        message.textContent =
            "This payment has already been fully refunded.";

        return;

    }


    try {

        submitButton.disabled =
            true;

        submitButton.textContent =
            "Processing...";

        message.textContent =
            "Processing refund...";


        const response =
            await fetch(
                "/api/ticket-payment/refund",
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            ticketId:
                                ticket.id,

                            refundType:
                                currentRefundAction ===
                                "partial"
                                    ? "partial"
                                    : "full",

                            amount:
                                refundAmount,

                            reason,

                            adminName:
                                currentRefundAdmin
                                    .adminName,

                            adminPassword:
                                currentRefundAdmin
                                    .adminPassword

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
                "Refund could not be processed."
            );

        }


        if (result.ticket) {

            const index =
                currentTicketDatabase
                    .findIndex(
                        current =>
                            String(
                                current.id
                            ) ===
                            String(
                                result.ticket.id
                            )
                    );


            if (index !== -1) {

                currentTicketDatabase[
                    index
                ] =
                    result.ticket;

            }

        }


        message.textContent =
            result.refund?.status ===
            "processed"
                ? "Refund processed successfully."
                : "Refund request accepted. Razorpay is processing the refund.";


        if (currentManagedShow) {

            renderTicketAnalytics(
                currentManagedShow,
                currentTicketDatabase
            );

        }


        renderTicketRows(
            currentTicketDatabase
        );


        setTimeout(
            closeTicketRefund,
            1200
        );

    }

    catch (error) {

        console.error(
            "Ticket refund error:",
            error
        );


        message.textContent =
            error.message;

    }

    finally {

        submitButton.disabled =
            false;

    }

}


/* =================================
   REFUND FORM EVENTS
================================= */

function setupTicketRefundForms() {

    const authForm =
        document.getElementById(
            "ticket-refund-auth-form"
        );


    const confirmationForm =
        document.getElementById(
            "ticket-refund-confirm-form"
        );


    authForm?.addEventListener(
        "submit",
        verifyTicketRefundAdmin
    );


    confirmationForm?.addEventListener(
        "submit",
        processTicketRefund
    );

}


/* =================================
   OPEN MANAGE TICKET
================================= */

function openTicketManagement(
    ticketId
) {

    const ticket =
        currentTicketDatabase.find(
            current =>
                String(current.id) ===
                String(ticketId)
        );


    if (!ticket) {
        return;
    }


    currentManagedTicket =
        ticket;


    document.getElementById(
        "manage-ticket-name"
    ).value =
        ticket.name || "";


    document.getElementById(
        "manage-ticket-email"
    ).value =
        ticket.email || "";


    document.getElementById(
        "manage-ticket-phone"
    ).value =
        ticket.phone || "";


    document.getElementById(
    "manage-ticket-status"
).value =
    ticket.usedAt
        ? "used"
        : "not-used";


    document.getElementById(
        "manage-booking-id"
    ).textContent =
        ticket.id || "—";


    document.getElementById(
        "manage-quantity"
    ).textContent =
        Number(
            ticket.quantity || 0
        );


    document.getElementById(
        "manage-amount"
    ).textContent =
        formatTicketPrice(
            ticket.amount || 0
        );


    document.getElementById(
        "manage-payment-status"
    ).textContent =
        ticket.paymentStatus ||
        "Pending";


    document.getElementById(
        "manage-payment-id"
    ).textContent =
        ticket.paymentId ||
        "—";


    document.getElementById(
        "manage-payment-order-id"
    ).textContent =
        ticket.paymentOrderId ||
        "—";


    document.getElementById(
        "manage-created-at"
    ).textContent =
        formatTicketDateTime(
            ticket.createdAt
        );


    document.getElementById(
        "manage-payment-verified"
    ).textContent =
        ticket.paymentVerified
            ? "Yes"
            : "No";


    document.getElementById(
        "ticket-manage-message"
    ).textContent =
        "";


    document.getElementById(
        "ticket-manage-modal"
    ).hidden =
        false;


    document.body.classList.add(
        "ticket-modal-open"
    );

}


/* =================================
   CLOSE MANAGE TICKET
================================= */

function closeTicketManagement() {

    const modal =
        document.getElementById(
            "ticket-manage-modal"
        );


    if (modal) {

        modal.hidden =
            true;

    }


    document.body.classList.remove(
        "ticket-modal-open"
    );


    currentManagedTicket =
        null;

}


/* =================================
   SAVE MANAGE TICKET
================================= */

async function saveTicketManagement(
    event
) {

    event.preventDefault();


    if (!currentManagedTicket) {
        return;
    }


    const saveButton =
        document.getElementById(
            "ticket-manage-save"
        );


    const message =
        document.getElementById(
            "ticket-manage-message"
        );


    try {

        saveButton.disabled =
            true;

        saveButton.textContent =
            "Saving...";


        message.textContent =
            "";


        const update = {

            name:
                document.getElementById(
                    "manage-ticket-name"
                ).value.trim(),

            email:
                document.getElementById(
                    "manage-ticket-email"
                ).value.trim(),

            phone:
                document.getElementById(
                    "manage-ticket-phone"
                ).value.trim(),

            usageStatus:
                document.getElementById(
                    "manage-ticket-status"
                ).value

        };


        const response =
            await fetch(

                `/api/tickets/${encodeURIComponent(
                    currentManagedTicket.id
                )}`,

                {

                    method:
                        "PUT",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify(
                            update
                        )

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
                "Unable to update ticket."
            );

        }


        const index =
            currentTicketDatabase.findIndex(
                ticket =>
                    String(ticket.id) ===
                    String(result.ticket.id)
            );


        if (index !== -1) {

            currentTicketDatabase[index] =
                result.ticket;

        }


        message.textContent =
            "Changes saved successfully.";


        if (currentManagedShow) {

            renderTicketAnalytics(
                currentManagedShow,
                currentTicketDatabase
            );

        }


        renderTicketRows(
            currentTicketDatabase
        );


        setTimeout(
            closeTicketManagement,
            700
        );

    }

    catch (error) {

        console.error(
            "Manage ticket error:",
            error
        );


        message.textContent =
            error.message;

    }

    finally {

        saveButton.disabled =
            false;

        saveButton.textContent =
            "Save Changes";

    }

}


/* =================================
   DATABASE FILTERS
================================= */

function setupTicketDatabaseFilters(
    tickets
) {

    const search =
        document.getElementById(
            "ticket-search"
        );


    const paymentFilter =
        document.getElementById(
            "ticket-payment-filter"
        );


    const ticketFilter =
        document.getElementById(
            "ticket-status-filter"
        );


    function applyFilters() {

        const searchValue =
            String(
                search?.value || ""
            )
                .trim()
                .toLowerCase();


        const paymentValue =
            String(
                paymentFilter?.value || ""
            ).toLowerCase();


        const ticketValue =
            String(
                ticketFilter?.value || ""
            ).toLowerCase();


        const filteredTickets =
            tickets.filter(
                ticket => {

                    const searchable =
                        [
                            ticket.name,
                            ticket.email,
                            ticket.phone,
                            ticket.id,
                            ticket.paymentId
                        ]
                            .join(" ")
                            .toLowerCase();


                    const matchesSearch =
                        !searchValue ||
                        searchable.includes(
                            searchValue
                        );


                    const matchesPayment =
                        !paymentValue ||
                        String(
                            ticket.paymentStatus ||
                            ""
                        ).toLowerCase() ===
                        paymentValue;


                    const normalizedTicketStatus =
                        String(
                            ticket.ticketStatus ||
                            ""
                        ).toLowerCase();


                    const matchesTicket =
                        !ticketValue ||
                        (
                            ticketValue === "used"
                                ? Boolean(
                                    ticket.usedAt
                                )
                                : normalizedTicketStatus ===
                                    ticketValue
                        );


                    return (
                        matchesSearch &&
                        matchesPayment &&
                        matchesTicket
                    );

                }
            );


        renderTicketRows(
            filteredTickets
        );

    }


    search?.addEventListener(
        "input",
        applyFilters
    );


    paymentFilter?.addEventListener(
        "change",
        applyFilters
    );


    ticketFilter?.addEventListener(
        "change",
        applyFilters
    );

}


/* =================================
   FORMAT DATE + TIME
================================= */

function formatTicketDateTime(
    value
) {

    if (!value) {
        return "—";
    }


    const date =
        new Date(value);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return value;

    }


    return date.toLocaleString(
        "en-US",
        {
            month:
                "short",

            day:
                "numeric",

            year:
                "numeric",

            hour:
                "numeric",

            minute:
                "2-digit"
        }
    );

}


/* =================================
   STATUS CLASS
================================= */

function getTicketStatusClass(
    status
) {

    return (
        "ticket-status-" +
        String(status || "")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, "-")
    );

}


/* =================================
   SAFE HTML
================================= */

function escapeTicketHTML(
    value
) {

    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


/* =================================
   FORMAT SHOW DATE
================================= */

function formatTicketDate(
    dateString
) {

    if (!dateString) {
        return "";
    }


    const parts =
        dateString.split("-");


    if (
        parts.length !== 3
    ) {

        return dateString;

    }


    const year =
        Number(parts[0]);

    const month =
        Number(parts[1]);

    const day =
        Number(parts[2]);


    const monthNames = [

        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December"

    ];


    if (
        !year ||
        month < 1 ||
        month > 12 ||
        !day
    ) {

        return dateString;

    }


    let suffix =
        "th";


    if (
        day % 10 === 1 &&
        day % 100 !== 11
    ) {

        suffix =
            "st";

    }

    else if (
        day % 10 === 2 &&
        day % 100 !== 12
    ) {

        suffix =
            "nd";

    }

    else if (
        day % 10 === 3 &&
        day % 100 !== 13
    ) {

        suffix =
            "rd";

    }


    return (
        monthNames[
            month - 1
        ] +
        " " +
        day +
        suffix
    );

}


/* =================================
   FORMAT TICKET PRICE
================================= */

function formatTicketPrice(
    price
) {

    if (
        price === undefined ||
        price === null ||
        price === ""
    ) {

        return "";

    }


    const numericPrice =
        Number(price);


    if (
        Number.isNaN(
            numericPrice
        )
    ) {

        return String(price);

    }


    return (
        "₹" +
        numericPrice.toLocaleString(
            "en-IN"
        )
    );

}


/* =================================
   INITIALIZE TICKET MANAGEMENT
================================= */

loadTicketShows();

/* =================================
   LIVE DATABASE SYNCHRONIZATION
================================= */

const databaseConnection =
    new EventSource("/api/database/events");

let databaseRefreshPending = false;
let databaseRefreshing = false;

databaseConnection.addEventListener(
    "database-change",
    (event) => {

        const update = JSON.parse(event.data);

        if (update.database === "tickets") {
            databaseRefreshPending = true;
        }

    }
);

databaseConnection.onopen = () => {

    databaseRefreshPending = true;

    console.log("Database synchronization connected.");

};

setInterval(async () => {

    if (
        !databaseRefreshPending ||
        databaseRefreshing ||
        !currentManagedShow ||
        currentManagedTicket ||
        currentRefundTicket
    ) {
        return;
    }

    databaseRefreshPending = false;
    databaseRefreshing = true;

    try {

        await loadShowTickets(currentManagedShow);

    } finally {

        databaseRefreshing = false;

    }

}, 1000);