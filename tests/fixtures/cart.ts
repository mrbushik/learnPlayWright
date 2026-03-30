import { Cart } from './../models/cart';
import { test as base } from '@playwright/test';

type CartFixtures = {
    cart: Cart;
};

export const test = base.extend<CartFixtures>({
    cart: async ({ page }, use) => {
        const cart = new Cart(page);
        await cart.goToRegisterPage();
        try {
            await use(cart);
        } finally {
            try {
                await cart.deleteAccount();
            } catch (err) {
                console.error('Teardown: failed to delete account', err);
            }
        }
    }
});

export { expect } from '@playwright/test';