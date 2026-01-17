const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: 'deemvzhns',
  api_key: '937791378589483',
  api_secret: 'M7ufHMHE-bATJt3-7TlH43MQo_w'
});

async function upload() {
  try {
    // Argentina 1986 - Maradona - using placeholder soccer jersey
    const result1 = await cloudinary.uploader.upload(
      'https://images.unsplash.com/photo-1580087256394-dc596e1c8f4f?w=600&q=80',
      { public_id: 'argentina_1986_maradona' }
    );
    console.log('1986:', result1.secure_url);

    // Argentina 1990 - Maradona
    const result2 = await cloudinary.uploader.upload(
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=600&q=80',
      { public_id: 'argentina_1990_maradona' }
    );
    console.log('1990:', result2.secure_url);
  } catch (error) {
    console.error('Error:', error.message);
  }
}

upload();
