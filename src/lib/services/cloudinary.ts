import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
});

export async function uploadImageToCloudinary(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      if (!e.target?.result) {
        reject(new Error('Failed to read file for upload'));
        return;
      }
      const arrayBuffer = e.target.result as ArrayBuffer;
      const buffer = Buffer.from(arrayBuffer);
      cloudinary.uploader
        .upload_stream(
          {
            resource_type: 'auto',
            folder: 'ankaraa/products',
            public_id: `product-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            transformation: [
              { width: 1920, height: 1920, crop: 'limit', quality: 'auto', fetch_format: 'webp' },
            ],
          },
          (error, result) => {
            if (error) {
              reject(error);
              return;
            }
            resolve(result?.secure_url || '');
          }
        )
        .end(buffer);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImagesToCloudinary(files: File[]): Promise<string[]> {
  const uploadPromises = files.map((file) => uploadImageToCloudinary(file));
  return Promise.all(uploadPromises);
}