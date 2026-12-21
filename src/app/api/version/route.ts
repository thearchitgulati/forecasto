// Which build is deployed. The client compares it with the build it is running.
export function GET() {
  return Response.json({ v: process.env.BUILD_ID }, { headers: { "Cache-Control": "no-store" } });
}
