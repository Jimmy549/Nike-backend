import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ProductsService } from '../products/products.service';
import { Cart, CartItem } from './schemas/cart.schema';

@Injectable()
export class CartService {
  private currentSessionId = 'default-session'; // In a real app, this would come from a cookie or auth token

  constructor(
    @InjectModel(Cart.name) private cartModel: Model<Cart>,
    private readonly productsService: ProductsService,
  ) {}

  async getCart(sessionId: string = this.currentSessionId): Promise<Cart> {
    let cart = await this.cartModel.findOne({ sessionId }).exec();
    if (!cart) {
      cart = new this.cartModel({
        sessionId,
        items: [],
        total: 0,
      });
      await cart.save();
    }
    return cart;
  }

  async addToCart(productId: string, quantity: number, sessionId: string = this.currentSessionId): Promise<Cart> {
    const cart = await this.getCart(sessionId);
    const product = await this.productsService.getProductById(productId);

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const existingItemIndex = cart.items.findIndex((item) => item.productId === productId);

    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity += quantity;
    } else {
      const newItem: CartItem = {
        id: `${productId}-${Date.now()}`,
        productId,
        name: product.name,
        price: product.price,
        quantity,
        image: product.image,
      };
      cart.items.push(newItem);
    }

    this.updateTotal(cart);
    return await cart.save();
  }

  async updateCartItem(itemId: string, quantity: number, sessionId: string = this.currentSessionId): Promise<Cart> {
    const cart = await this.getCart(sessionId);
    const itemIndex = cart.items.findIndex((i) => i.id === itemId);

    if (itemIndex === -1) {
      throw new NotFoundException('Cart item not found');
    }

    if (quantity <= 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].quantity = quantity;
    }

    this.updateTotal(cart);
    return await cart.save();
  }

  async removeFromCart(itemId: string, sessionId: string = this.currentSessionId): Promise<Cart> {
    const cart = await this.getCart(sessionId);
    cart.items = cart.items.filter((item) => item.id !== itemId);
    this.updateTotal(cart);
    return await cart.save();
  }

  async clearCart(sessionId: string = this.currentSessionId): Promise<Cart> {
    const cart = await this.getCart(sessionId);
    cart.items = [];
    cart.total = 0;
    return await cart.save();
  }

  private updateTotal(cart: Cart): void {
    cart.total = cart.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
  }
}
