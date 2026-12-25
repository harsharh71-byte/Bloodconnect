import { v2 as cloudinary } from "cloudinary";
import { env, isCloudinaryConfigured } from "../config/env.js";
if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true
  });
}
async function uploadProfileImage(dataUri) {
  if (!isCloudinaryConfigured()) {
    return {
      configured: false,
      url: null,
      note: "Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured."
    };
  }
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUri)) {
    throw new Error("Only PNG, JPEG, or WebP base64 image uploads are accepted.");
  }
  const result = await cloudinary.uploader.upload(dataUri, {
    folder: "bloodconnect/profiles",
    transformation: [{ width: 320, height: 320, crop: "fill", gravity: "face" }]
  });
  return {
    configured: true,
    url: result.secure_url,
    note: "Profile image uploaded to Cloudinary."
  };
}
export {
  uploadProfileImage
};
