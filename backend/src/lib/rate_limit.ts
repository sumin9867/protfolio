const MAX_FAILURE = 5;
const WINDOW_MS = 15 * 60 * 1000;
type Entry = { count: number; resetAt: number };
const failure = new Map<string, Entry>();

export function retryAfterSeconds(ip: string) {
    const entry = failure.get(ip);
    if (!entry) return 0;

    if (Date.now() >= entry.resetAt) {
        failure.delete(ip);
        return 0;

    }
    if (entry.count < MAX_FAILURE) return 0;
    return Math.ceil((entry.resetAt - Date.now()) / 1000);
}

export function recordFailure(ip: string) {
    const entry = failure.get(ip);

    if (!entry || Date.now() >= entry.resetAt) {
        failure.set(ip, { count: 1, resetAt: Date.now() + WINDOW_MS });
    } else {
        entry.count++;
    }
}

export function clearFailures(ip: string) {
    failure.delete(ip);
}