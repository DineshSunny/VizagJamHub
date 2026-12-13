let scannerShows = [];

let selectedScannerShow = null;

let ticketQRScanner = null;

let scannerRunning = false;

let scannerProcessing = false;


/* =================================
   LOAD SHOWS
================================= */

async function loadScannerShows() {

    const showSelect =
        document.getElementById(
            "scanner-show-select"
        );

    const startButton =
        document.getElementById(
            "scanner-start-btn"
        );


    if (!showSelect) {
        return;
    }


    showSelect.innerHTML = `
        <option value="">
            LOADING SHOWS...
        </option>
    `;


    showSelect.disabled = true;

    if (startButton) {
        startButton.disabled = true;
    }


    try {

        const response =
            await fetch("/api/shows");


        if (!response.ok) {

            throw new Error(
                "Unable to load shows."
            );

        }


        const data =
            await response.json();


        scannerShows =
            Array.isArray(data)
                ? data
                : Array.isArray(data.shows)
                    ? data.shows
                    : [];


        renderScannerShowOptions();


    } catch (error) {

        console.error(
            "Scanner show load error:",
            error
        );


        showSelect.innerHTML = `
            <option value="">
                UNABLE TO LOAD SHOWS
            </option>
        `;


        setScannerStatus(
            "Unable to load shows.",
            true
        );

    }

}


/* =================================
   SHOW DROPDOWN
================================= */

function renderScannerShowOptions() {

    const showSelect =
        document.getElementById(
            "scanner-show-select"
        );


    if (!showSelect) {
        return;
    }


    showSelect.innerHTML = `
        <option value="">
            SELECT SHOW
        </option>
    `;


    if (!scannerShows.length) {

        showSelect.innerHTML += `
            <option value="" disabled>
                NO SHOWS AVAILABLE
            </option>
        `;

        showSelect.disabled = true;

        return;
    }


    scannerShows.forEach(
        (show) => {

            const option =
                document.createElement(
                    "option"
                );


            option.value =
                String(
                    show.id || ""
                );


            const showName =
                show.title ||
                show.name ||
                "Untitled Show";


            const showDate =
                formatScannerDate(
                    show.date
                );


            option.textContent =
                showDate
                    ? `${showName} — ${showDate}`
                    : showName;


            showSelect.appendChild(
                option
            );

        }
    );


    showSelect.disabled = false;

}


/* =================================
   SELECT SHOW
================================= */

function handleScannerShowSelection() {

    const showSelect =
        document.getElementById(
            "scanner-show-select"
        );

    const startButton =
        document.getElementById(
            "scanner-start-btn"
        );


    if (!showSelect) {
        return;
    }


    const showId =
        showSelect.value;


    selectedScannerShow =
        scannerShows.find(
            (show) =>
                String(show.id) ===
                String(showId)
        ) || null;


    if (startButton) {

        startButton.disabled =
            !selectedScannerShow;

    }


    if (selectedScannerShow) {

        setScannerStatus(
            "Show selected. Ready to start scanner."
        );

    } else {

        setScannerStatus("");

    }

}


/* =================================
   START SCANNER BUTTON
================================= */

async function handleStartScanner() {

    if (!selectedScannerShow) {

        setScannerStatus(
            "Select a show first.",
            true
        );

        return;

    }


    const startButton =
        document.getElementById(
            "scanner-start-btn"
        );

    const showSelect =
        document.getElementById(
            "scanner-show-select"
        );

    const scannerArea =
        document.getElementById(
            "scanner-area"
        );


    if (scannerRunning) {
        return;
    }


    if (startButton) {
        startButton.disabled = true;
    }


    if (showSelect) {
        showSelect.disabled = true;
    }


    if (scannerArea) {
        scannerArea.hidden = false;
    }


    setScannerStatus(
        "Starting camera..."
    );


    const started =
        await startTicketScanner();


    if (!started) {

        if (startButton) {
            startButton.disabled = false;
        }

        if (showSelect) {
            showSelect.disabled = false;
        }

    }

}


/* =================================
   START CAMERA
================================= */

async function startTicketScanner() {

    if (!selectedScannerShow) {
        return false;
    }


    if (
        typeof Html5Qrcode ===
        "undefined"
    ) {

        setScannerStatus(
            "QR scanner library is not loaded.",
            true
        );

        return false;

    }


    try {

        ticketQRScanner =
            new Html5Qrcode(
                "ticket-qr-reader"
            );


        await ticketQRScanner.start(

            {
                facingMode:
                    "environment"
            },

            {
                fps: 10,

                qrbox: {
                    width: 250,
                    height: 250
                }
            },

            handleTicketScan,

            () => {}

        );


        scannerRunning = true;


        setScannerStatus(
            "Scanner active."
        );


        return true;


    } catch (error) {

        console.error(
            "Scanner start error:",
            error
        );


        ticketQRScanner = null;

        scannerRunning = false;


        setScannerStatus(
            "Unable to start camera.",
            true
        );


        return false;

    }

}


/* =================================
   STOP SCANNER
================================= */

async function stopTicketScanner() {

    if (!ticketQRScanner) {

        scannerRunning = false;

        return;

    }


    try {

        if (scannerRunning) {

            await ticketQRScanner.stop();

        }

    } catch (error) {

        console.error(
            "Scanner stop error:",
            error
        );

    }


    try {

        ticketQRScanner.clear();

    } catch (error) {}


    ticketQRScanner = null;

    scannerRunning = false;

}


/* =================================
   QR SCANNED
================================= */

async function handleTicketScan(
    decodedText
) {

    if (
        scannerProcessing ||
        !selectedScannerShow
    ) {
        return;
    }


    scannerProcessing = true;


    setScannerStatus(
        "Checking ticket..."
    );


    try {

        const response =
            await fetch(
                "/api/tickets/scan",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        showId:
                            selectedScannerShow.id,

                        qrToken:
                            decodedText

                    })

                }
            );


        const result =
            await response.json();


        showScannerResult(
            result,
            response.ok
        );


    } catch (error) {

        console.error(
            "Ticket scan error:",
            error
        );


        showScannerResult(
            {
                status: "ERROR",

                message:
                    "Unable to verify ticket."
            },
            false
        );

    }


    window.setTimeout(
        () => {

            scannerProcessing = false;

            hideScannerResult();

            setScannerStatus(
                "Scanner active."
            );

        },
        2000
    );

}


/* =================================
   RESULT
================================= */

function showScannerResult(
    result,
    success
) {

    const resultSection =
        document.getElementById(
            "scanner-result"
        );

    const resultCard =
        document.getElementById(
            "scanner-result-card"
        );

    const title =
        document.getElementById(
            "scanner-result-title"
        );

    const booking =
        document.getElementById(
            "scanner-result-booking"
        );

    const ticket =
        document.getElementById(
            "scanner-result-ticket"
        );

    const customer =
        document.getElementById(
            "scanner-result-customer"
        );

    const admits =
        document.getElementById(
            "scanner-result-admits"
        );

    const usedRow =
        document.getElementById(
            "scanner-used-row"
        );

    const used =
        document.getElementById(
            "scanner-result-used"
        );

    const message =
        document.getElementById(
            "scanner-result-message"
        );


    if (!resultSection) {
        return;
    }


    const status =
        String(
            result.status || ""
        ).toUpperCase();


    if (title) {

        if (
            success &&
            (
                status === "VALID" ||
                status === "VALID TICKET"
            )
        ) {

            title.textContent =
                "VALID TICKET";

        } else if (
            status === "USED" ||
            status === "ALREADY USED"
        ) {

            title.textContent =
                "ALREADY USED";

        } else if (
            status === "WRONG SHOW"
        ) {

            title.textContent =
                "WRONG SHOW";

        } else {

            title.textContent =
                "TICKET INVALID";

        }

    }


    if (booking) {

        booking.textContent =
            result.bookingId ||
            "-";

    }


    if (ticket) {

        ticket.textContent =
            result.ticketId ||
            "-";

    }


    if (customer) {

        customer.textContent =
            result.customer ||
            result.customerName ||
            "-";

    }


    if (admits) {

        admits.textContent =
            result.admits ??
            "-";

    }


    if (
        result.usedAt &&
        usedRow &&
        used
    ) {

        usedRow.hidden = false;

        used.textContent =
            formatScannerDateTime(
                result.usedAt
            );

    } else if (usedRow) {

        usedRow.hidden = true;

    }


    if (message) {

        message.textContent =
            result.message ||
            (
                success
                    ? "ENTRY APPROVED"
                    : "ENTRY DENIED"
            );

    }


    if (resultCard) {

        resultCard.dataset.status =
            success
                ? "valid"
                : "invalid";

    }


    resultSection.hidden = false;

}


/* =================================
   HIDE RESULT
================================= */

function hideScannerResult() {

    const result =
        document.getElementById(
            "scanner-result"
        );


    if (result) {
        result.hidden = true;
    }

}


/* =================================
   STATUS
================================= */

function setScannerStatus(
    message,
    error = false
) {

    const status =
        document.getElementById(
            "scanner-status"
        );


    if (!status) {
        return;
    }


    status.textContent =
        message;


    status.classList.toggle(
        "scanner-status-error",
        error
    );

}


/* =================================
   DATE
================================= */

function formatScannerDate(
    value
) {

    if (!value) {
        return "";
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


function formatScannerDateTime(
    value
) {

    if (!value) {
        return "-";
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


    return date.toLocaleString(
        undefined,
        {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit"
        }
    );

}


/* =================================
   SETUP
================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const showSelect =
            document.getElementById(
                "scanner-show-select"
            );

        const startButton =
            document.getElementById(
                "scanner-start-btn"
            );


        if (showSelect) {

            showSelect.addEventListener(
                "change",
                handleScannerShowSelection
            );

        }


        if (startButton) {

            startButton.disabled = true;

            startButton.addEventListener(
                "click",
                handleStartScanner
            );

        }


        loadScannerShows();

    }
);


/* =================================
   CLEANUP
================================= */

window.addEventListener(
    "beforeunload",
    () => {

        if (
            ticketQRScanner &&
            scannerRunning
        ) {

            ticketQRScanner
                .stop()
                .catch(() => {});

        }

    }
);