class ApiError extends Error {
  constructor(statusCode, message = 'Something went wrong', code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || statusCode * 100 + 1; // e.g., 40401
    this.success = false;

    Error.captureStackTrace(this, this.constructor);
  }
}

export { ApiError };