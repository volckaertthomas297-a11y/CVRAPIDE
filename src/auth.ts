import { getServerSession } from "next-auth";

import { authOptions } from "@/modules/auth";

export function auth() {
  return getServerSession(authOptions);
}
