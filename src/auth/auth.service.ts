import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './user.schema';

export interface LoginDto {
  email: string;
  password: string;
}

export interface SignupDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface UserResponse {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
}

@Injectable()
export class AuthService {
  constructor(@InjectModel(User.name) private userModel: Model<User>) {}

  async signup(signupDto: SignupDto): Promise<{ user: UserResponse; message: string }> {
    const existingUser = await this.userModel.findOne({ email: signupDto.email });
    
    if (existingUser) {
      throw new Error('User already exists');
    }

    const newUser = new this.userModel(signupDto);
    const savedUser = await newUser.save();

    const userResponse: UserResponse = {
      _id: savedUser._id.toString(),
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      email: savedUser.email,
    };

    return {
      user: userResponse,
      message: 'User created successfully'
    };
  }

  async login(loginDto: LoginDto): Promise<{ user: UserResponse; message: string }> {
    const user = await this.userModel.findOne({
      email: loginDto.email,
      password: loginDto.password
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const userResponse: UserResponse = {
      _id: user._id.toString(),
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    };

    return {
      user: userResponse,
      message: 'Login successful'
    };
  }
}