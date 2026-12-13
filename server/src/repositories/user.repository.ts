import { UserModel, type UserDocument, type UserRole } from '../models/user.model';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
}

/** Data access for users. Services depend on this, never on Mongoose directly. */
export class UserRepository {
  findByEmail(email: string): Promise<UserDocument | null> {
    return UserModel.findOne({ email: email.toLowerCase() }).exec();
  }

  findById(id: string): Promise<UserDocument | null> {
    return UserModel.findById(id).exec();
  }

  create(data: CreateUserData): Promise<UserDocument> {
    return UserModel.create(data);
  }
}
