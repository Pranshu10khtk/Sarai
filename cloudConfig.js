const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME || process.env.CLODE_NAME,
    api_key: process.env.CLOUD_API_KEY || process.env.CLODE_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET || process.env.API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'Sarai_DEV',
    allowed_formats: ['png', 'jpg', 'jpeg'],
  },
});

module.exports = {
    cloudinary,
    storage,
};