// GET /api/health — a tiny endpoint to confirm the backend is running.
// Every file named route.ts inside src/app/api/ becomes an API endpoint;
// the folder path is the URL and the exported function name is the HTTP method.
export function GET() {
  return Response.json({ status: 'ok', time: new Date().toISOString() })
}
