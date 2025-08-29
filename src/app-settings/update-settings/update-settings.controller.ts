import { Body, Controller, HttpStatus, Post, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import path from 'path';
import fs from 'fs';
import appEnv from 'src/env';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAppError } from 'src/shared/create-error/create-error';
import { diskStorage } from 'multer';
import { AccessLevel, ConfigDataType } from '@prisma/client';
import { AwsService } from 'src/aws/aws.service';

@Controller('upload-configs')
export class UpdateSettingsController {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly awsService: AwsService,
  ) {}

  @Post()
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      storage: appEnv.isS3Enabled
        ? undefined
        : diskStorage({
            destination: async (_req, _file, cb) => {
              const uploadPath = path.join(__dirname, '../../../public/uploads');
              if (!fs.existsSync(uploadPath)) {
                fs.mkdirSync(uploadPath, { recursive: true });
              }
              cb(null, uploadPath);
            },
            filename: (_req, file, cb) => {
              const uniqueName = `${Date.now()}-${file.originalname}`;
              cb(null, uniqueName);
            },
          }),
      limits: {
        fileSize: appEnv.MAX_FILE_SIZE,
      },
      fileFilter: (_req, file, callback) => {
        if (appEnv.ALLOWED_MIME_TYPES.split(',').includes(file.mimetype)) {
          callback(null, true);
        } else {
          callback(new Error('Invalid file type'), false);
        }
      },
    }),
  )
  async addUpdateSetting(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: { configIds: string | string[] },
  ) {
    if (!files || files.length === 0) {
      throw new CreateAppError({
        httpStatus: HttpStatus.BAD_REQUEST,
        message: 'No files uploaded',
      });
    }
    const configIdsArray = Array.isArray(body.configIds) ? body.configIds : [body.configIds];
    if (configIdsArray.length !== files.length) {
      throw new CreateAppError({
        httpStatus: HttpStatus.BAD_REQUEST,
        message: 'Number of keys and files do not match',
      });
    }

    await Promise.all(
      files.map(async (file, index) => {
        const configId = configIdsArray[index];
        const existingSetting = await this.prismaService.appSettings.findUnique({
          where: { id: configId },
        });
        if (!existingSetting) {
          throw new CreateAppError({
            httpStatus: HttpStatus.BAD_REQUEST,
            message: 'Invalid key',
          });
        }
        // delete existing file from s3
        if (
          existingSetting?.configDataType === ConfigDataType.FILE &&
          existingSetting.fileKey?.startsWith('/appConfig/')
        ) {
          await this.awsService.deleteFile(existingSetting.fileKey, AccessLevel.PUBLIC);
        }
        const fileKey = appEnv.isS3Enabled
          ? `appConfig/${existingSetting.key.toLowerCase()}/${configId}-${file.originalname}`
          : `uploads/${file.filename}`;
        const resp = appEnv.isS3Enabled
          ? await this.awsService.uploadFile(
              {
                name: fileKey,
                mimetype: file.mimetype,
                fileBuffer: file.buffer,
              },
              undefined,
              AccessLevel.PUBLIC,
            )
          : null;
        console.log({ resp });
        let fileUrl = appEnv.isS3Enabled ? '' : `${appEnv.BACKEND_URL}/${fileKey}`;
        if (resp) {
          fileUrl = await this.awsService.getfileUrl(fileKey, AccessLevel.PUBLIC);
        }
        await this.prismaService.appSettings.update({
          where: { id: configId },
          data: { fileKey: fileKey, value: fileUrl, configDataType: ConfigDataType.FILE, isSecret: false },
        });
      }),
    );
    return { success: true, message: 'Files uploaded successfully' };
  }
}
