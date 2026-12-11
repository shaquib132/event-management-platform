const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Images are saved to ./uploads and served by Express at /uploads (see server.js).
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${unique}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const imageFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) return cb(null, true);
  cb(new Error('Only image files are allowed'));
};

const upload = multer({ storage, fileFilter: imageFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// After multer, give every uploaded file a public `url` so controllers just use file.url.
const attachFileUrls = (req, res, next) => {
  const files = req.file ? [req.file] : Object.values(req.files || {}).flat();
  files.forEach((file) => {
    file.url = `/uploads/${file.filename}`;
  });
  next();
};

module.exports = {
  uploadLogo: [upload.single('logo'), attachFileUrls],
  uploadEventImages: [
    upload.fields([
      { name: 'banner', maxCount: 1 },
      { name: 'logo', maxCount: 1 },
    ]),
    attachFileUrls,
  ],
};
