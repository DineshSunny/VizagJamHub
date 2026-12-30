const EventEmitter = require("events");

const databaseEvents = new EventEmitter();

databaseEvents.setMaxListeners(0);

function notifyDatabaseChange(database, action) {

    const event = {
        database,
        action,
        updatedAt: new Date().toISOString()
    };

    databaseEvents.emit("database-change", event);

    return event;
}

module.exports = {
    databaseEvents,
    notifyDatabaseChange
};