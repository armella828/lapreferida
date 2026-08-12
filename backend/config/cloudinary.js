// =============================================
//  Cloudinary — Configuración
//  Las credenciales NUNCA van en el código.
//  Configúralas en las variables de entorno:
//    CLOUDINARY_CLOUD_NAME
//    CLOUDINARY_API_KEY
//    CLOUDINARY_API_SECRET
// =============================================
const cloudinary = require('cloudinary').v2;

if (!process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET) {
  // En desarrollo sin Cloudinary, solo advertir (no crash)
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Faltan variables de Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).');
    console.error('   Configúralas en el dashboard de Render.');
  } else {
    console.warn('⚠️  Cloudinary no configurado — el endpoint de upload de imágenes no funcionará.');
    console.warn('   Agrega CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en tu .env para probarlo.');
  }
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

module.exports = cloudinary;
