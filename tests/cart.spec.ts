import {
  test,
} from './fixtures/cart';

test.describe('cart adding tests', () => {

  test('verify added items in cart', async ({
    cart
  }) => {
    await cart.fillRegisterForm()
    await cart.enterAccountInformation()
    await cart.verifyHomePage();
    await cart.logout();
    await cart.loginUser();
    await cart.gotoProductPage();
    await cart.verifyProductPage();
    await cart.addProductToCartByIndex();
    await cart.addProductToCartByIndex(1);
    await cart.clickToCart();
    await cart.verifyCartItems();
  });
})