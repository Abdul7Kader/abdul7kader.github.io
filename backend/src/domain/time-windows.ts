const DAY_MS = 24 * 60 * 60 * 1000;
/** GitHub beantwortet Fragen nach Beiträgen nur für höchstens ein Jahr am Stück. */
const MAX_WINDOW_MS = 365 * DAY_MS;

export function monthsBefore(date: Date, months: number): Date {
    const result = new Date(date);
    result.setMonth(result.getMonth() - months);
    return result;
}

/** Lückenlose Zeitfenster von höchstens einem Jahr zwischen start und end */
export function yearsSince(start: Date, end: Date): [from: Date, to: Date][] {
    const windows: [Date, Date][] = [];
    for (let from = start; from < end;) {
        const to = new Date(Math.min(end.getTime(), from.getTime() + MAX_WINDOW_MS));
        windows.push([from, to]);
        from = to;
    }
    return windows;
}
