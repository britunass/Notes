
const { By, until } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class LoginPage extends BasePage {
    constructor(driver) {
        super(driver);
        this.emailInput = By.css('input[type="email"]');
        this.passwordInput = By.css('input[type="password"]');
        this.submitButton = By.css('button[type="submit"]');
        this.notesButton = By.xpath("//button[contains(., 'Новая заметка')]");
    }

    async login(email, password) {
        await this.type(this.emailInput, email);
        await this.type(this.passwordInput, password);
        await this.click(this.submitButton);

        await this.driver.wait(
            until.elementLocated(this.notesButton),
            15000
        );
    }
}

module.exports = LoginPage;
