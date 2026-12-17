import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL;


export function useCmsData<T>(
    path: string,
    fallback: T,
    transform?: (json: unknown) => T,
): T {
    const [data, setData] = useState<T>(fallback);

    useEffect(() => {
        if (!API_URL) return;

        let cancelled = false;

        fetch(`${API_URL}/api/${path}`)
            .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
            .then((json: unknown) => {
                if (!cancelled) setData(transform ? transform(json) : (json as T));
            })
            .catch((err) => {
                console.error(`Failed to fetch ${API_URL}/api/${path}:`, err);
            });

        return () => {
            cancelled = true; // section left the screen: ignore a late answer
        };
    }, [path, transform]);

    return data;
}
