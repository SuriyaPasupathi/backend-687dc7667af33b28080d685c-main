import { ApiError } from '../../utils/apiError.js';

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || 500;
    const message = error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message);
  }

  const response = {
    success: false,
    code: error.code,
    message: error.message,
  };

  return res.status(error.statusCode).json(response);
};

export { errorHandler };