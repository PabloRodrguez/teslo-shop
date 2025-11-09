import { BadRequestException, Injectable, InternalServerErrorException, Logger, Search } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository ,DataSource ,ILike} from 'typeorm';
import { Product } from './entities/product.entity';
import { log } from 'console';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { validate as isUUID } from 'uuid';
import { title } from 'process';
import { ProductImage } from './entities/product-image.entity';
import { User } from '../auth/entities/user.entity';


@Injectable()
export class ProductsService {
  private readonly logger = new Logger('ProductsService');
  constructor(
    @InjectRepository( Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository( ProductImage)
    private readonly productImageRepository: Repository<ProductImage>,
    private readonly dataSource: DataSource
  ){

  }

  async create(createProductDto: CreateProductDto , user: User) {
    try {
      const {images = [], ...productDetails} = createProductDto
      const producto = this.productRepository.create( {
        ...productDetails,
        images: images.map(image => this.productImageRepository.create({url: image})),
        user
        
      })
      await this.productRepository.save(producto);
      return {...producto, images};
    } catch (error) {
      this.handleDBExceptions(error)
      
    }
  }

  async findAll(paginationDto: PaginationDto) {
    //TODO: PAGINAR
    const {limit =10, offset=0} = paginationDto;

    const products = await this.productRepository.find({
      take: limit,
      skip: offset,
      relations: {
        images: true
      }
    });
    return products.map( product => ({
      ...product,
      images: product.images?.map(img => img.url) || []
    }))
  }

  async findOne(term: string) {
    
    let searchTerm = term.trim().toLowerCase();
    let product: Product | null;
    if (isUUID(searchTerm)) {
      product = await this.productRepository.findOneBy({id: searchTerm});
    }else{
      //product = await this.productRepository.findOneBy({slug: searchTerm})
      const queryBuilder = this.productRepository.createQueryBuilder('prod')
      product = await queryBuilder.where(`UPPER(title) =:title OR LOWER(slug) =:slug`,{
        title: searchTerm.toUpperCase(),
        slug: searchTerm.toLowerCase()
      })
      .leftJoinAndSelect('prod.images', 'productImage')
      .getOne();
    }

    if(!product){
      throw new BadRequestException(`Product with ${term} not found`);
    }
  
    return product;
  
  }
  async findOnePlain(term: string) {
    const {images = [] , ...rest}= await this.findOne(term);
    return{
      ...rest,
      images: images.map(image => image.url)
    }
  }

  async update(id: string, updateProductDto: UpdateProductDto, user: User) {


    const{ images ,...toUpdate} = updateProductDto;

    const product = await this.productRepository.preload({
      id:id,
      ...toUpdate

    })
    if(!product){
      throw new BadRequestException(`Product with id ${id} not found`);
    }
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();




    try {
      if(images){
        await queryRunner.manager.delete(ProductImage, {product: {id}})
        product.images = images.map(image => this.productImageRepository.create({url:image}))

      }else{
        product.images = await this.productImageRepository.findBy({product: {id}})
      }
      product.user = user;
      await queryRunner.manager.save(product);
      await queryRunner.commitTransaction();
      await queryRunner.release();
      //await this.productRepository.save(product);
      return product;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      await queryRunner.release();
      this.handleDBExceptions(error);
    }

  }

  async remove(id: string) {
    
    const seachId = id.trim();
    const product = await this.findOne(seachId);
    const deleteCount = await this.productRepository.delete({id: product?.id})
    if(deleteCount.affected === 0){
      throw new BadRequestException(`Product with id ${id} not found`);
      
    }
    return `Product with id ${id} deleted successfully`;
  
    const searchId = id.trim();
    /*
    const product = await this.findOne(searchId);
    await this.productRepository.remove(product!);
    return 'Product deleted successfully'; */

  }

  private handleDBExceptions(error:any){
    if (error.code === '23505') {
        throw new BadRequestException(error.detail)
      } else {
        this.logger.error(error);
        throw new InternalServerErrorException('Error creating product');  
      }
  }
  async deleteAllProducts(){
    const query = this.productRepository.createQueryBuilder('product')
    try {
      return await query.delete().where({}).execute();
    } catch (error) {
      this.handleDBExceptions(error);
    }
  }
}
