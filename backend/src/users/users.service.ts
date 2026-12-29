import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { UserRole } from './user-role';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private readonly userModel: Model<User>) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() }).exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async createUser(input: {
    email: string;
    password: string;
    displayName: string;
    role?: UserRole;
  }): Promise<UserDocument> {
    const passwordHash = await bcrypt.hash(input.password, 12);
    return this.userModel.create({
      email: input.email.toLowerCase(),
      passwordHash,
      displayName: input.displayName,
      role: input.role ?? 'main_manager',
    });
  }

  async ensureRoleDefaults(): Promise<void> {
    await this.userModel
      .updateMany({ role: { $exists: false } }, { $set: { role: 'main_manager' } })
      .exec();
  }

  async validatePassword(user: UserDocument, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.passwordHash);
  }

  async setPassword(user: UserDocument, password: string): Promise<void> {
    user.passwordHash = await bcrypt.hash(password, 12);
    await user.save();
  }
}