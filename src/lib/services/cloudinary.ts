const CLOUDINARY_UPLOAD_URL = '/api/upload';

async function dataURLtoFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: blob.type || 'image/jpeg' });
}

export async function uploadImageToCloudinary(dataUrl: string): Promise<string> {
  const file = await dataURLtoFile(dataUrl, `product-${Date.now()}.jpg`);
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(CLOUDINARY_UPLOAD_URL, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Upload failed' }));
    throw new Error(error.error || 'Failed to upload image');
  }

  const result = await response.json();
  return result.url;
}

export async function uploadImagesToCloudinary(dataUrls: string[]): Promise<string[]> {
  const uploadPromises = dataUrls.map((url) => uploadImageToCloudinary(url));
  return Promise.all(uploadPromises);
}
