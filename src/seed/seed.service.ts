import { Injectable } from '@nestjs/common';
import { ProductsService } from './../products/products.service';
import { initialData } from './data/data';
import { User } from 'src/auth/entities/user.entity';
import { use } from 'passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';


@Injectable()
export class SeedService {
  constructor(
    private readonly productsService: ProductsService,
    @InjectRepository( User)
    private readonly userRepository: Repository<User>,
  ){

  }
  async runSeed() {
    await this.deleteTables();
    const adminUser = await this.insertUsers();
    await this.insertNewProducts(adminUser);
    return 'SEED EXECUTED';
  }

  private async deleteTables(){
      await this.productsService.deleteAllProducts()
      const queryBuilder = this.userRepository.createQueryBuilder();
      await queryBuilder.delete().where({}).execute();
  
  }
  private async insertUsers(){
    const seedUsers = initialData.users;
    const users: User[] = [];
    seedUsers.forEach(user =>{
      users.push(this.userRepository.create(user))
    })
    await this.userRepository.save(users);
    return users[0];
  }
  private async insertNewProducts(adminUser:User){
    await this.productsService.deleteAllProducts();
    const products = initialData.products;
    const insertPromises = [];
    products.forEach( products =>{
        this.productsService.create(products, adminUser)
    })
    await Promise.all(insertPromises);

    return true;
  }

}
