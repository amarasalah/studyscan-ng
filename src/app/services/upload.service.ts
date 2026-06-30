import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export interface UploadResult {
  url: string;
  publicId: string;
  format: string;
}

const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-matroska',
];

@Injectable({ providedIn: 'root' })
export class UploadService {
  /**
   * Uploads a study document (PDF / image) directly to Cloudinary using an
   * unsigned upload preset. Mirrors the old `/api/upload` route, but runs in
   * the browser (client-only architecture).
   */
  async uploadStudy(file: File): Promise<UploadResult> {
    if (!ALLOWED_TYPES.includes(file.type)) {
      throw new Error(
        `File type "${file.type}" not supported. Allowed: PDF, images, videos (MP4, WebM, MOV)`
      );
    }

    const { cloudName, uploadPreset } = environment.cloudinary;
    if (!cloudName || !uploadPreset) {
      throw new Error(
        'Cloudinary is not configured. Set cloudinary.cloudName and cloudinary.uploadPreset in environment.ts'
      );
    }

    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'auto';
    const folder = isVideo ? 'regenscan-videos' : 'regenscan-studies';

    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', uploadPreset);
    form.append('folder', folder);

    const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
    const res = await fetch(endpoint, { method: 'POST', body: form });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Cloudinary upload failed: ${errText}`);
    }

    const data = await res.json();
    return {
      url: data.secure_url,
      publicId: data.public_id,
      format: data.format,
    };
  }

  /** Uploads a video summary and returns the secure URL. */
  async uploadVideo(file: File): Promise<string> {
    if (!file.type.startsWith('video/')) {
      throw new Error('Please upload a video file');
    }
    if (file.size > 100 * 1024 * 1024) {
      throw new Error('Video file too large. Max 100MB allowed.');
    }
    const result = await this.uploadStudy(file);
    return result.url;
  }
}
