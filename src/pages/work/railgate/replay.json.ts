import recording from "../../../lib/railgate-replay.json";

export function GET() {
  return new Response(JSON.stringify(recording, null, 2) + "\n", {
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
