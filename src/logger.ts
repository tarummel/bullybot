const log = console.log;

const CONSOLE_COLORS = {
    'BLACK': '\x1b[30m',
    'RED': '\x1b[31m',
    'GREEN': '\x1b[32m',
    'YELLOW': '\x1b[33m',
    'BLUE': '\x1b[34m',
    'MAGENTA': '\x1b[35m',
    'CYAN': '\x1b[36m',
    'WHITE': '\x1b[37m',
};

const LOG_LEVEL_COLORS = {
    'log': CONSOLE_COLORS.BLUE,
    'warn': CONSOLE_COLORS.YELLOW,
    'error': CONSOLE_COLORS.RED,
}

function generateTimestamp(): string {
    const date = new Date();
    return date.toLocaleString('en-US', { timeZoneName: 'short' });
}

function prefix(level: string): Array<string> {
    // @ts-ignore
    return [`${LOG_LEVEL_COLORS[level]}[${generateTimestamp()}] [${level}]${CONSOLE_COLORS['WHITE']}`];
}

function formattedMessage(args: IArguments, level: string): Array<string> {
    // IArguments are like arrays but less useful
    const arrgs = Array.prototype.slice.call(args);
    return prefix(level).concat(arrgs);
}

// Override default console logger methods to include a timestamp prefix
// formatted message has to be an Array of strings
// "arguments" is a special, reserved javascript thing
['log', 'warn', 'error'].forEach((level: string): void => {
    // @ts-ignore
    console[level] = function () {
        log.apply(console, formattedMessage(arguments, level));
    }
});

console.log("this is a log");
console.warn("this is a warning");
console.error("this is an error");
