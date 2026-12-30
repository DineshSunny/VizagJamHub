let scannerShows = [];

let selectedScannerShow = null;

let ticketQRScanner = null;

let scannerRunning = false;

let scannerProcessing = false;

let scannerResultTimer = null;

let scannerRefreshPending = false;
let scannerRefreshing = false;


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


        const valid =
            response.ok &&
            (
                String(
                    result.status || ""
                )
                    .trim()
                    .toUpperCase() === "VALID" ||

                String(
                    result.status || ""
                )
                    .trim()
                    .toUpperCase() === "VALID TICKET"
            );


        if (scannerResultTimer) {

            clearTimeout(
                scannerResultTimer
            );

            scannerResultTimer = null;

        }


        showScannerResult(
            result,
            valid
        );


        scannerProcessing = false;


        if (valid) {

            scannerResultTimer =
                window.setTimeout(
                    () => {

                        hideScannerResult();

                        scannerResultTimer =
                            null;

                        setScannerStatus(
                            "Scanner active."
                        );

                    },
                    3000
                );

        } else {

            setScannerStatus(
                "Scanner active."
            );

        }


    } catch (error) {

        console.error(
            "Ticket scan error:",
            error
        );


        if (scannerResultTimer) {

            clearTimeout(
                scannerResultTimer
            );

            scannerResultTimer = null;

        }


        showScannerResult(
            {
                status: "ERROR",

                message:
                    "INVALID QR CODE"
            },
            false
        );


        scannerProcessing = false;


        setScannerStatus(
            "Scanner active."
        );

    }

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


    const customer =
        document.getElementById(
            "scanner-result-customer"
        );


    const message =
        document.getElementById(
            "scanner-result-message"
        );


    const scannerArea =
        document.getElementById(
            "scanner-area"
        );


    if (!resultSection) {
        return;
    }


    const status =
        String(
            result.status || ""
        )
            .trim()
            .toUpperCase();


    const valid =
        success &&
        (
            status === "VALID" ||
            status === "VALID TICKET"
        );


    const used =
        status === "USED" ||
        status === "ALREADY USED";


    if (valid) {

        if (title) {
            title.textContent =
                "ADMIT";
        }


        if (customer) {

            customer.textContent =
                result.customer ||
                result.customerName ||
                "";

        }


        if (message) {
            message.textContent = "";
        }


        if (resultCard) {
            resultCard.dataset.status =
                "valid";
        }


        if (scannerArea) {
            scannerArea.dataset.status =
                "valid";
        }


        playScannerSuccessSound();

    }

    else if (used) {

        if (title) {
            title.textContent =
                "USED";
        }


        if (customer) {

            customer.textContent =
                result.customer ||
                result.customerName ||
                "";

        }


        if (message) {
            message.textContent =
                "TICKET ALREADY USED";
        }


        if (resultCard) {
            resultCard.dataset.status =
                "invalid";
        }


        if (scannerArea) {
            scannerArea.dataset.status =
                "invalid";
        }


        playScannerErrorSound();

    }

    else {

        if (title) {
            title.textContent =
                "NOT VALID";
        }


        if (customer) {

            customer.textContent =
                result.customer ||
                result.customerName ||
                "";

        }


        if (message) {

            message.textContent =
                result.message ||
                "INVALID QR CODE";

        }


        if (resultCard) {
            resultCard.dataset.status =
                "invalid";
        }


        if (scannerArea) {
            scannerArea.dataset.status =
                "invalid";
        }


        playScannerErrorSound();

    }


    resultSection.hidden =
        false;

}


/* =================================
   SCANNER SOUNDS
================================= */

function playScannerSuccessSound() {

    playScannerTone(
        880,
        0.14
    );

}


function playScannerErrorSound() {

    playScannerTone(
        220,
        0.16
    );


    window.setTimeout(
        () => {

            playScannerTone(
                220,
                0.16
            );

        },
        220
    );

}


function playScannerTone(
    frequency,
    duration
) {

    try {

        const AudioContext =
            window.AudioContext ||
            window.webkitAudioContext;


        if (!AudioContext) {
            return;
        }


        const context =
            new AudioContext();


        const oscillator =
            context.createOscillator();


        const gain =
            context.createGain();


        oscillator.type =
            "sine";


        oscillator.frequency.value =
            frequency;


        gain.gain.setValueAtTime(
            0.22,
            context.currentTime
        );


        gain.gain.exponentialRampToValueAtTime(
            0.001,
            context.currentTime +
            duration
        );


        oscillator.connect(
            gain
        );


        gain.connect(
            context.destination
        );


        oscillator.start();


        oscillator.stop(
            context.currentTime +
            duration
        );


        oscillator.addEventListener(
            "ended",
            () => {

                context.close();

            }
        );

    } catch (error) {

        console.error(
            "Scanner sound error:",
            error
        );

    }

}

/* =================================
   HIDE RESULT
================================= */

function hideScannerResult() {

    const result =
        document.getElementById(
            "scanner-result"
        );


    const scannerArea =
        document.getElementById(
            "scanner-area"
        );


    const resultCard =
        document.getElementById(
            "scanner-result-card"
        );


    if (result) {
        result.hidden = true;
    }


    if (scannerArea) {

        delete scannerArea
            .dataset.status;

    }


    if (resultCard) {

        delete resultCard
            .dataset.status;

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
   LIVE SCANNER SYNCHRONIZATION
================================= */

const scannerDatabaseConnection =
    new EventSource("/api/database/events");

scannerDatabaseConnection.addEventListener(
    "database-change",
    event => {

        const update = JSON.parse(event.data);

        if (update.database === "shows") {

            scannerRefreshPending = true;

        }

    }
);

scannerDatabaseConnection.onopen = () => {

    scannerRefreshPending = true;

};

setInterval(async () => {

    if (
        !scannerRefreshPending ||
        scannerRefreshing ||
        scannerRunning ||
        scannerProcessing ||
        ticketQRScanner
    ) {
        return;
    }

    scannerRefreshPending = false;
    scannerRefreshing = true;

    const previousShowId =
        selectedScannerShow?.id;

    try {

        await loadScannerShows();

        const showSelect =
            document.getElementById(
                "scanner-show-select"
            );

        if (showSelect) {

            showSelect.value =
                String(previousShowId || "");

            handleScannerShowSelection();

        }

    } finally {

        scannerRefreshing = false;

    }

}, 1000);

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