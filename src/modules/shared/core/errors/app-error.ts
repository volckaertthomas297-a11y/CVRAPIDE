export class AppError extends Error {
  constructor(
    message: string,
    public readonly code = "APP_ERROR",
    public readonly status = 500,
  ) {
    super(message);
    this.name = "AppError";
  }
}
