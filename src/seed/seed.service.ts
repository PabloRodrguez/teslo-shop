import { Injectable } from '@nestjs/common';
import { ProductsService } from './../products/products.service';
import { initialData } from './data/data';


@Injectable()
export class SeedService {
  constructor(
    private readonly productsService: ProductsService
  ){

  }
  async runSeed() {
    await this.insertNewProducts();
    return 'This action adds a new seed';
  }
  private async insertNewProducts(){
    await this.productsService.deleteAllProducts();
    const products = initialData.products;
    const insertPromises = [];
    products.forEach( products =>{
      this.productsService.create(products)
    })


    return true;
  }

}
