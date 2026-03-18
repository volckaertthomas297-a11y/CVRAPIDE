import { jsonOk } from "@/lib/server/route-handler";

export async function POST() {
  return jsonOk({
    received: true,
    migrated: true,
  });
}

