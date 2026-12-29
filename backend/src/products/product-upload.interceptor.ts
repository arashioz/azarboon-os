import { FileFieldsInterceptor } from '@nestjs/platform-express';

export const productUploadInterceptor = FileFieldsInterceptor(
  [
    { name: 'variantImages', maxCount: 36 },
    { name: 'descriptionVoice', maxCount: 1 },
  ],
  {
    limits: { fileSize: 8 * 1024 * 1024 },
  },
);

export type ProductUploadedFiles = {
  variantImages?: Express.Multer.File[];
  descriptionVoice?: Express.Multer.File[];
};