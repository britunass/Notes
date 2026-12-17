
const { By, until } = require('selenium-webdriver');

class BasePage {
    constructor(driver) {
        this.driver = driver;
    }

    async open(path = '') {
        await this.driver.get(`http://localhost${path}`);
    }

    async find(locator) {
        return await this.driver.wait(
            until.elementLocated(locator),
            10000
        );
    }

    async click(locator) {
        const element = await this.find(locator);

        await this.driver.wait(
            until.elementIsVisible(element),
            10000
        );

        await element.click();
    }

    async type(locator, value) {
        const element = await this.find(locator);

        await this.driver.wait(
            until.elementIsVisible(element),
            10000
        );

        await element.clear();
        await element.sendKeys(value);
    }

    async getText(locator) {
        const element = await this.find(locator);
        return await element.getText();
    }

    async isVisible(locator) {
        try {
            const element = await this.find(locator);
            return await element.isDisplayed();
        } catch {
            return false;
        }
    }
}

module.exports = BasePage;
