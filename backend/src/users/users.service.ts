import { Injectable, NotFoundException } from '@nestjs/common';
import { User } from '../database/models/user.model';

@Injectable()
export class UsersService {
  async updateProfile(
    userId: string,
    dto: { firstName?: string; lastName?: string; phone?: string | null },
  ) {
    const user = await User.findByPk(userId);
    if (!user) throw new NotFoundException('User not found.');
    if (dto.firstName !== undefined) user.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) user.lastName = dto.lastName.trim();
    if (dto.phone !== undefined) user.phone = dto.phone;
    await user.save();
    return { user: user.toPublicJson() };
  }
}