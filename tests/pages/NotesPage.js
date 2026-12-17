
const { By, until } = require('selenium-webdriver');
const BasePage = require('./BasePage');

class NotesPage extends BasePage {
    constructor(driver) {
        super(driver);

        this.newNoteButton = By.xpath(
            "//button[contains(., 'Новая заметка')]"
        );
        this.titleInput = By.css('input[placeholder="Заголовок..."]');
        this.contentPreview = By.xpath(
            "//*[contains(text(), 'Текст заметки...')]"
        );
        this.contentInput = By.css(
            'textarea[placeholder="Текст заметки..."]'
        );
        this.tagsInput = By.css(
            'input[placeholder="теги через запятую"]'
        );
        this.saveButton = By.xpath(
            "//button[normalize-space()='Сохранить']"
        );
        this.body = By.tagName('body');
    }

    async createNewNote() {
        await this.click(this.newNoteButton);
    }

    async enterTitle(title) {
        await this.type(this.titleInput, title);
    }

    async enterContent(content) {
        const preview = await this.find(this.contentPreview);
        await preview.click();

        const textarea = await this.find(this.contentInput);
        await textarea.sendKeys(content);
    }

    async enterTags(tags) {
        await this.type(this.tagsInput, tags);
    }

    async save() {
        await this.click(this.saveButton);
    }

    async waitForMessage(message) {
        await this.driver.wait(async () => {
            const text = await this.driver.findElement(this.body).getText();
            return text.includes(message);
        }, 10000);
    }

    async getBodyText() {
        return await this.driver.findElement(this.body).getText();
    }

    async hasElement(selector) {
        const elements = await this.driver.findElements(
            By.css(selector)
        );
        return elements.length > 0;
    }

    async waitForElement(selector) {
        await this.driver.wait(
            until.elementLocated(By.css(selector)),
            10000
        );
    }

    async createNote(title, content, tags = '') {
        await this.createNewNote();
        await this.enterTitle(title);
        await this.enterContent(content);

        if (tags) {
            await this.enterTags(tags);
        }

        await this.save();
    }
}

module.exports = NotesPage;
