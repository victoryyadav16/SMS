export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: "Validation failed.", errors: Object.values(error.errors).map((item) => item.message) });
  }
  if (error.name === "CastError") return res.status(400).json({ message: "Invalid resource identifier." });
  if (error.code === 11000) return res.status(409).json({ message: "A record with that unique value already exists." });
  const status = error.statusCode || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ message: status >= 500 ? "Internal server error." : error.message });
}
