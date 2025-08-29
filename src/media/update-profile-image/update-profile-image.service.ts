import { Injectable, SetMetadata, UseGuards } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { File, PrivilegeGroup, PrivilegeName } from '@prisma/client';
import appEnv from 'src/env';
import { RoleGuard } from 'src/auth/role.guard';
import { MemberShipValidationType } from 'src/auth/membership-validation-type.enum';
import { WorkspaceMemberShipGuard } from 'src/auth/workspace-membership.guard';

@Injectable()
export class UpdateProfileImageService {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(WorkspaceMemberShipGuard)
  @SetMetadata('memberShipValidationType', MemberShipValidationType.MEMBERSHIP_VALIDITY)
  @UseGuards(RoleGuard)
  @SetMetadata('privilegeGroup', PrivilegeGroup.MEDIA)
  @SetMetadata('privilegeName', PrivilegeName.UPDATE)
  async updateProfileMedia(media: File, userId: string) {
    const response = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        profileImage: media.url,
      },
    });

    return {
      success: true,
      profileImage: response.profileImage?.includes('http')
        ? response.profileImage
        : `${appEnv.BACKEND_URL}/${response.profileImage}`,
    };
  }
}
