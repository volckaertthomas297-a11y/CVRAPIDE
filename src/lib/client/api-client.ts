import type { ApiResponse } from "@/types/api";

export async function apiClient<T>(input: string, init?: RequestInit): Promise<ApiResponse<T>> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  return response.json() as Promise<ApiResponse<T>>;
}
