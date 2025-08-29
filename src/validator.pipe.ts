import { PipeTransform, Injectable, ArgumentMetadata } from '@nestjs/common';
import { getMetadataStorage, validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateAppError, CustomApolloServerErrorCode } from './shared/create-error/create-error';

@Injectable()
export class AppValidationPipe implements PipeTransform<any> {
  async transform(value: any, { metatype }: ArgumentMetadata) {
    if (!metatype || !this.toValidate(metatype)) {
      return value;
    }
    const object = plainToInstance(metatype, value);

    if (!object) {
      return value;
    }

    const metadataStorage = getMetadataStorage();
    const hasValidationMetadata = metadataStorage.getTargetValidationMetadatas(metatype, '', false, false).length > 0;
    if (!hasValidationMetadata) {
      return object;
    }

    const errors = await validate(object);

    if (errors.length > 0) {
      const errorsMessage: any[] = errors.map((error: any) => ({
        field: error.property,
        message: Object.values(error?.constraints).join(', '),
      }));

      throw new CreateAppError({
        message: JSON.stringify(errorsMessage),
        httpStatus: CustomApolloServerErrorCode.INPUT_VALIDATION,
      });
    }
    return object;
  }

  private toValidate(metatype: any): boolean {
    const types: any[] = [String, Boolean, Number, Array, Object, Date];
    return !types.includes(metatype);
  }
}
