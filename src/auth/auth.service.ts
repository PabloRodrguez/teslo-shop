import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { LoginUserDto, CreateUserDto } from './dto';

@Injectable()
export class AuthService {

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ){}

  async create(createUserDto: CreateUserDto) {
    try {
      const {password, ...userData} = createUserDto;
      const user = this.userRepository.create({
        ...userData,
        password: bcrypt.hashSync(password,10)
      })
      await this.userRepository.save(user);
      const {password: _, ...userWithoutPassword} = user;
      return userWithoutPassword;
    } catch (error) {
      this.handleDBErrors(error);
    }
  }
  async login(loginUserDto: LoginUserDto) {
    
      const {password, email} = loginUserDto;
      const user = await this.userRepository.findOne({
        where: {email},
        select: {email: true, password: true}

      })
      if(!user){
        throw new BadRequestException('Credentials are not valid');
      }
      if(!bcrypt.compareSync(password, user.password)){
        throw new BadRequestException('Credentials are not valid');
      }
      return user;
    
    }
  private handleDBErrors(error: any): never {
    if (error.code === '23505') {
      throw new BadRequestException(error.detail);
    }else{
      console.log(error)
      throw new BadRequestException('Unexpected error, check server logs');
    }

  }

}
