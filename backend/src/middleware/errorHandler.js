export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({ message: "The submitted data is invalid." });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ message: "Request body contains invalid JSON." });
  }
  const status = err.status || 500;
  res.status(status).json({
    message: status >= 500 ? "An unexpected server error occurred." : err.message
  });
}
