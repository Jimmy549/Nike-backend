import { Injectable, Logger, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import axios from 'axios';

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string | null;
}

@Injectable()
export class ProductsService {
  private readonly logger = new Logger(ProductsService.name);
  private readonly hygraphEndpoint = process.env.HYGRAPH_ENDPOINT || '';
  private readonly hygraphToken = process.env.HYGRAPH_AUTH_TOKEN || '';

  async getProducts(): Promise<Product[]> {
    if (!this.hygraphEndpoint || !this.hygraphToken) {
      this.logger.error('Hygraph configuration is missing');
      throw new InternalServerErrorException('Hygraph configuration is missing');
    }

    try {
      return await this.fetchFromHygraph();
    } catch (error) {
      this.logger.error('Error fetching products from Hygraph:', error.message);
      throw new InternalServerErrorException('Failed to fetch products from Hygraph');
    }
  }

  async getProductById(id: string): Promise<Product | null> {
    if (!this.hygraphEndpoint || !this.hygraphToken) {
      this.logger.error('Hygraph configuration is missing');
      throw new InternalServerErrorException('Hygraph configuration is missing');
    }

    try {
      const product = await this.fetchProductByIdFromHygraph(id);
      if (!product) {
        throw new NotFoundException(`Product with ID ${id} not found`);
      }
      return product;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      this.logger.error(`Error fetching product ${id} from Hygraph:`, error.message);
      throw new InternalServerErrorException('Failed to fetch product from Hygraph');
    }
  }

  private async fetchFromHygraph(): Promise<Product[]> {
    const query = `
      query {
        products {
          id
          name
          price
          image {
            url
          }
        }
      }
    `;

    const response = await axios.post(
      this.hygraphEndpoint,
      { query },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.hygraphToken}`,
        },
      },
    );

    if (response.data.errors) {
      this.logger.error('Hygraph Errors:', response.data.errors);
      throw new Error(response.data.errors[0].message);
    }

    this.logger.debug('Raw Hygraph Data:', JSON.stringify(response.data.data.products, null, 2));

    return response.data.data.products.map((product: any) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      image: (Array.isArray(product.image) ? product.image[0]?.url : product.image?.url) || null,
    }));
  }

  private async fetchProductByIdFromHygraph(id: string): Promise<Product | null> {
    const query = `
      query {
        product(where: { id: "${id}" }) {
          id
          name
          price
          image {
            url
          }
        }
      }
    `;

    const response = await axios.post(
      this.hygraphEndpoint,
      { query },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.hygraphToken}`,
        },
      },
    );

    if (response.data.errors) {
      throw new Error(response.data.errors[0].message);
    }

    const product = response.data.data.product;
    if (!product) return null;

    return {
      id: product.id,
      name: product.name,
      price: product.price,
      image: (Array.isArray(product.image) ? product.image[0]?.url : product.image?.url) || null,
    };
  }
}
