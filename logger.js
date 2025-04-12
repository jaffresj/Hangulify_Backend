const { createLogger, format, transports } = require('winston');
require('winston-daily-rotate-file');

const jsonLogFormat = format.combine(
    format.timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
    format.printf(info => JSON.stringify(info))
);

const dailyRotateFileTransport = new transports.DailyRotateFile({
    filename: 'logs/app-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '10m',
    maxFiles: '14d',
    level: 'info',
});

const errorRotateFileTransport = new transports.DailyRotateFile({
    filename: 'logs/error-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    zippedArchive: true,
    maxSize: '5m',
    maxFiles: '30d',
    level: 'error',
});

const logger = createLogger({
    level: 'info',
    format: jsonLogFormat,
    transports: [
        dailyRotateFileTransport,
        errorRotateFileTransport,
        new transports.Console()
    ],
    exceptionHandlers: [
        new transports.File({ filename: 'logs/exceptions.log', format: jsonLogFormat })
    ]
});

module.exports = logger;
