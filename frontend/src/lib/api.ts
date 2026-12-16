import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL;

// Shows `fallback` (the static content) right away, then swaps in the CMS data
// from GET {API_URL}/api/{path} if the request works. If the API is down or not
// configured, the fallback simply stays, so the site never breaks.
//
// `transform` turns the API's JSON into the shape the section expects. Pass a
// function defined outside the component so it doesn't change on every render.
export function useCmsData<T>(
    path: string,
    fallback: T,
    transform?: (json: unknown) => T,
): T {
    const [data, setData] = useState<T>(fallback);

    useEffect(() => {
        if (!API_URL) return; // no API configured: keep the static content

        let cancelled = false;

        fetch(`${API_URL}/api/${path}`)
            // fetch treats 404/500 as success, so reject them ourselves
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
