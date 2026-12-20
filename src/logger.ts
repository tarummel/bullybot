const log = console.log;

const CONSOLE_COLORS = {
    "RESET": "\x1b[0m",
    "BLACK": "\x1b[30m",
    "RED": "\x1b[31m",
    "GREEN": "\x1b[32m",
    "YELLOW": "\x1b[33m",
    "BLUE": "\x1b[34m",
    "MAGENTA": "\x1b[35m",
    "CYAN": "\x1b[36m",
    "WHITE": "\x1b[37m",
};

type LogLevel = "log" | "warn" | "error";

const LOG_LEVEL_COLORS: Record<LogLevel, string> = {
    "log": CONSOLE_COLORS.GREEN,
    "warn": CONSOLE_COLORS.YELLOW,
    "error": CONSOLE_COLORS.RED,
};

function generateTimestamp(): string {
    const date = new Date();
    return date.toLocaleString("en-US", { timeZoneName: "short" });
}

function prefix(level: LogLevel): string[] {
    return [ `${LOG_LEVEL_COLORS[level]}[${generateTimestamp()}] [${level}]${CONSOLE_COLORS["RESET"]}` ];
}

function formattedMessage(args: unknown[], level: LogLevel): unknown[] {
    return [...prefix(level), ...args];
}

// Override default console logger methods to include a timestamp prefix
const LOG_LEVELS: LogLevel[] = ["log", "warn", "error"];
LOG_LEVELS.forEach((level) => {
    console[level] = function (...args: unknown[]) {
        log.apply(console, formattedMessage(args, level));
    };
});
