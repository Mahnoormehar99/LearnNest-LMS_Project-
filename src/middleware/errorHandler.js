export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  // Upload errors from multer
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File is too large (maximum 10 MB)'
        : err.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Unexpected file field. Use the field name "file"'
        : err.message;
    return res.status(400).json({ message });
  }

  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
};
