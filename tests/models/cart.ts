import { Page, expect, Locator } from "@playwright/test";
import { BASE_URL, userData } from "../data/userData";
import { deleteAccountApi, DeleteResult } from "../api/accountApi";


export class Cart {
    readonly page: Page;
    constructor(page: Page) {
        this.page = page;
    }

async goToRegisterPage(){
    await this.page.goto(`${BASE_URL}/login`);
}

async fillRegisterForm(){
    await this.page.fill("input[data-qa='signup-name']", userData.name);
    await this.page.fill("input[data-qa='signup-email']", userData.email); 
    await this.page.click("button[data-qa='signup-button']");
    await expect(this.page.getByText('Enter Account Information')).toBeVisible();
}

async enterAccountInformation(){
    await this.page.fill("input[data-qa='password']", userData.password);
    await this.page.getByRole('radio', { name: userData.gender }).click();
await this.page.locator('[data-qa="days"]').selectOption(userData.day);
    await this.page.locator('[data-qa="months"]').selectOption(userData.month);
    await this.page.locator('[data-qa="years"]').selectOption(userData.year);
   await this.page.locator('[data-qa="first_name"]').fill(userData.first_name);
    await this.page.locator('[data-qa="last_name"]').fill(userData.last_name);
    await this.page.locator('[data-qa="address"]').fill(userData.address);
    await this.page.locator('[data-qa="country"]').selectOption(userData.country);
    await this.page.locator('[data-qa="state"]').fill(userData.state);
    await this.page.locator('[data-qa="city"]').fill(userData.city);
    await this.page.locator('[data-qa="zipcode"]').fill(userData.zipcode);
    await this.page.locator('[data-qa="mobile_number"]').fill(userData.mobile_number);
    await this.page.click("button[data-qa='create-account']");
}

async register(){
    await this.page.click("button[data-qa='signup-button']");
}


async deleteAccountViaApi() {
    const payload = { email: userData.email, password: userData.password };
    const result: DeleteResult = await deleteAccountApi(this.page.request, BASE_URL, payload);
    return result;
}

async deleteAccountViaUI() {
    await this.page.goto(`${BASE_URL}/delete_account`);
    const candidates = [
        this.page.getByRole('link', { name: /delete account/i }),
        this.page.getByRole('button', { name: /delete account/i }),
        this.page.getByText(/Delete Account/i),
        this.page.locator('a[href*="delete_account"]'),
        this.page.locator('button[data-qa="delete-account"]')
    ];

    for (const locator of candidates) {
        try {
            if (await locator.count() > 0) {
                await locator.first().click();
                const confirm = this.page.getByRole('button', { name: /confirm|yes|ok/i });
                if (await confirm.count() > 0) {
                    await confirm.first().click();
                }
                return { ok: true } as DeleteResult;
            }
        } catch(e) {
            console.error('Error attempting UI delete:', e);
        }
    }

    return { ok: false, message: 'UI delete control not found' } as DeleteResult;
}

async deleteAccount(): Promise<DeleteResult> {
    const apiResult = await this.deleteAccountViaApi();
    if (apiResult.ok) {
        return apiResult;
    }
    const uiResult = await this.deleteAccountViaUI();
    if (uiResult.ok) {
        return uiResult;
    }
    return apiResult;
}

async verifyHomePage() {
    await expect(this.page).toHaveURL(`${BASE_URL}/account_created`);
        await expect(this.page.getByRole('heading', { name: /Account Created!/i })).toBeVisible();
}

async logout() {
    await this.page.goto(BASE_URL);
        await this.page.click("a[href='/logout']");
        await expect(this.page.getByRole('button', { name: /login/i })).toBeVisible();
}

async loginUser(){
    await this.page.goto(`${BASE_URL}/login`);
    await this.page.fill("input[data-qa='login-email']", userData.email);
    await this.page.fill("input[data-qa='login-password']", userData.password);
    await this.page.click("button[data-qa='login-button']");
    await expect(this.page.getByRole('link', { name: /logout/i })).toBeVisible();
}

async gotoProductPage() {
    await this.page.click("a[href='/products']");
    await expect(this.page).toHaveURL(`${BASE_URL}/products`);
    await expect(this.page.getByRole('heading', { name: /all products/i })).toBeVisible();
}

async verifyProductPage() {
     const productCards = this.page.locator('.features_items .col-sm-4');
     await expect(productCards.first()).toBeVisible();
     const count = await productCards.count();
     expect(count).toBeGreaterThan(0);
}

async addProductToCartByIndex(index: number = 0) {
    const productCards = this.page.locator('.features_items .col-sm-4');
    const count = await productCards.count();
    if (count === 0) {
        throw new Error('No products found on product page');
    }
    if (index < 0 || index >= count) {
        throw new Error(`Product index ${index} is out of bounds (count=${count})`);
    }
    const product = productCards.nth(index);
    await product.scrollIntoViewIfNeeded();
    await product.hover();
    const addToCartButton = product.locator('.add-to-cart').last();
    await addToCartButton.waitFor({ state: 'visible', timeout: 5000 });
    await addToCartButton.click();
    await expect(this.page.getByText(/Your product has been added to cart./i)).toBeVisible();
    const continueButton = this.page.getByRole('button', { name: /Continue Shopping/i });
    await expect(continueButton).toBeVisible();
    await continueButton.click();
}

async addSecondProductToCart() {
    return this.addProductToCartByIndex(1);
}

async clickToCart() {
    const cartLink = this.page.getByRole('link', { name: /Cart/i });
    await expect(cartLink).toBeVisible();
    await cartLink.click();
    await expect(this.page).toHaveURL(`${BASE_URL}/view_cart`);
}

async verifyCartItems(expectedItems?: Array<{ name?: string; unitPrice?: number; quantity?: number }>) {
    await this.page.waitForURL('**/view_cart');
    await this.page.waitForLoadState('networkidle');

    const rowsLocator = await this.getRowsLocator();
    const rowCount = await rowsLocator.count();
    if (rowCount === 0) throw new Error('No cart item rows found on the cart page');

    let computedSum = 0;
    for (let i = 0; i < rowCount; ++i) {
        const row = rowsLocator.nth(i);
        const parsed = await this.parseRow(row);

        const unit = parsed.unit;
        const qty = parsed.quantity ?? 1;
        const total = parsed.total;

        let expected: { unitPrice?: number; quantity?: number } | undefined;
        if (expectedItems && expectedItems.length > 0) {
            const expectedByName = expectedItems.find(e => e.name && parsed.name && parsed.name.toLowerCase().includes(e.name!.toLowerCase()));
            if (expectedByName) expected = expectedByName;
            else if (i < expectedItems.length) expected = expectedItems[i];
        }

        if (expected?.unitPrice !== undefined) {
            await expect(unit).toBeCloseTo(expected.unitPrice, 2);
        }
        if (expected?.quantity !== undefined) {
            await expect(qty).toBe(expected.quantity);
        }

        const expectedRowTotal = +(unit * qty).toFixed(2);
        if (!Number.isNaN(total)) {
            expect(Math.abs(total - expectedRowTotal)).toBeLessThanOrEqual(0.05);
        }

        computedSum += Number.isFinite(total) ? total : expectedRowTotal;
    }

    const grandTotal = await this.findGrandTotal();
    if (grandTotal !== null) {
        const diff = Math.abs(grandTotal - computedSum);
        expect(diff).toBeLessThanOrEqual(0.5);
    }
}

private async getRowsLocator(): Promise<Locator> {
    const rowSelectorCandidates = [
        '.cart_info .cart_item',
        '.cart_info tbody tr',
        '.table.cart tbody tr',
        '.cart_table tbody tr',
        '.cart_info tr',
        'table tbody tr'
    ];

    for (const sel of rowSelectorCandidates) {
        const loc = this.page.locator(sel);
        if (await loc.count() > 0) return loc;
    }
    return this.page.locator('table tbody tr');
}

private parseNumber(text: string | null | undefined): number {
    if (!text) return NaN;
    const cleaned = text.replace(/[^0-9.,-]/g, '').replace(/,/g, '');
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : NaN;
}

private async parseRow(row: Locator): Promise<{ name: string; unit: number; quantity: number | null; total: number }>{
    const nameCandidates = [
        'td:nth-child(1)',
        'td.product-name',
        '.product-name',
        'td a',
        'td'
    ];
    let name = '';
    for (const c of nameCandidates) {
        const loc = row.locator(c).first();
        if (await loc.count() > 0) {
            const txt = (await loc.textContent())?.trim() ?? '';
            if (txt) { name = txt; break; }
        }
    }

    const unitSels = ['.cart_price', '.product_price', '.price', 'td:nth-child(3)', '.unit-price', '.price-wrap'];
    let unitText: string | null = null;
    for (const s of unitSels) {
        const loc = row.locator(s).first();
        if (await loc.count() > 0) {
            const txt = (await loc.textContent())?.trim();
            if (txt && /\d/.test(txt)) { unitText = txt; break; }
        }
    }
    if (!unitText) {
        const anyText = (await row.textContent()) ?? '';
        const match = anyText.match(/\$?\s?([0-9]{1,3}(?:[0-9,.]*))/);
        unitText = match ? match[0] : null;
    }

    const qtySels = ['input[type="number"]', '.cart_quantity_input', '.quantity', 'td:nth-child(4)'];
    let qtyText: string | null = null;
    for (const s of qtySels) {
        try {
            const loc = row.locator(s).first();
            if (await loc.count() > 0) {
                const tag = await loc.evaluate(e => (e as HTMLElement).tagName.toLowerCase());
                if (tag === 'input') {
                    const v = await loc.inputValue();
                    if (v) { qtyText = v; break; }
                }
                const txt = (await loc.textContent())?.trim();
                if (txt) { qtyText = txt; break; }
            }
        } catch (e) {
            // continue
        }
    }
    if (!qtyText) {
        const anyText = (await row.textContent()) ?? '';
        const match = anyText.match(/\b(\d{1,3})\b/);
        qtyText = match ? match[1] : null;
    }

    const totalSels = ['.cart_total', '.product_total', '.total_price', 'td:nth-child(5)', '.sub-total'];
    let totalText: string | null = null;
    for (const s of totalSels) {
        const loc = row.locator(s).first();
        if (await loc.count() > 0) {
            const txt = (await loc.textContent())?.trim();
            if (txt && /\d/.test(txt)) { totalText = txt; break; }
        }
    }
    if (!totalText) {
        const anyText = (await row.textContent()) ?? '';
        const matches = anyText.match(/\$?\s?[0-9,]+(?:\.[0-9]{1,2})?/g);
        totalText = matches ? matches[matches.length - 1] : null;
    }

    const unit = this.parseNumber(unitText);
    const qty = Number.isNaN(parseInt(qtyText || '', 10)) ? 1 : parseInt(qtyText || '', 10);
    const total = this.parseNumber(totalText);

    return { name, unit, quantity: qty, total };
}

private async findGrandTotal(): Promise<number | null> {
    const currencyMatches = await this.page.locator('xpath=//body//*[contains(text(),"$") or contains(text(),"€") or contains(text(),"£")]').allTextContents();
    if (currencyMatches.length === 0) return null;
    const last = currencyMatches[currencyMatches.length - 1];
    const m = (last.match(/\$?\s?[0-9,]+(?:\.[0-9]{1,2})?/) || [null])[0];
    const grandTotal = this.parseNumber(m);
    return Number.isNaN(grandTotal) ? null : grandTotal;
}
}