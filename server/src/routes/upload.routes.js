const express = require('express');
const { upload } = require('../config/cloudinary');
const { uploadImage } = require('../controllers/upload.controller');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.post(
  '/image',
  protect,
  adminOnly,
  upload.single('image'), // form field must be named "image"
  uploadImage,
);

module.exports = router;