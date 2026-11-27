const asyncHandler = require('../middleware/asyncHandler');

/**
 * POST /api/upload/image
 * multipart field name: "image"
 * Admin only (applied on the route)
 */
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No image file provided');
  }

  // multer-storage-cloudinary typically sets:
  // path  → full HTTPS URL
  // filename → public_id
  // Log once if your version differs: console.log(req.file);

  res.status(200).json({
    url: req.file.path,
    publicId: req.file.filename,
  });
});

module.exports = { uploadImage };