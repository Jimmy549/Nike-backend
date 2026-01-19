import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CartService } from './cart.service';
import { Cart } from './schemas/cart.schema';

@Controller('api/cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart() {
    return await this.cartService.getCart();
  }

  @Post()
  async addToCart(
    @Body() body: { productId: string; quantity: number },
  ) {
    return await this.cartService.addToCart(body.productId, body.quantity);
  }

  @Patch(':id')
  async updateCartItem(
    @Param('id') id: string,
    @Body() body: { quantity: number },
  ) {
    return await this.cartService.updateCartItem(id, body.quantity);
  }

  @Delete(':id')
  async removeFromCart(@Param('id') id: string) {
    return await this.cartService.removeFromCart(id);
  }

  @Delete()
  async clearCart() {
    return await this.cartService.clearCart();
  }
}
