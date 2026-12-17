
const { Builder, By } = require('selenium-webdriver');

const LoginPage = require('../pages/LoginPage');
const NotesPage = require('../pages/NotesPage');

jest.setTimeout(120000);

describe('Автоматизированное тестирование заметок', () => {
    let driver;
    let notesPage;

    beforeEach(async () => {
        driver = await new Builder()
            .forBrowser('chrome')
            .build();

        const loginPage = new LoginPage(driver);
        notesPage = new NotesPage(driver);

        await loginPage.open('/');
        await loginPage.login(
            process.env.TEST_EMAIL,
            process.env.TEST_PASSWORD
        );
    });

    afterEach(async () => {
        if (driver) {
            await driver.quit();
        }
    });

    // TC-001. Создание заметки с корректными данными
    test('TC-001: Успешное создание заметки', async () => {
        await notesPage.createNote(
            'Тестовая заметка',
            'Содержание тестовой заметки',
            'тест'
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        const text = await notesPage.getBodyText();
        expect(text).toContain('Тестовая заметка');
    });

    // TC-002. Пустой заголовок
    test('TC-002: Создание заметки с пустым заголовком', async () => {
        await notesPage.createNewNote();
        await notesPage.enterContent('Текст заметки');
        await notesPage.save();

        await notesPage.waitForMessage(
            'Заполните заголовок и текст заметки!'
        );
    });

    // TC-003. Пустое содержание
    test('TC-003: Создание заметки с пустым содержанием', async () => {
        await notesPage.createNewNote();
        await notesPage.enterTitle('Заметка без текста');
        await notesPage.save();

        await notesPage.waitForMessage(
            'Заполните заголовок и текст заметки!'
        );
    });

    // TC-004. Пустые поля
    test('TC-004: Создание заметки с пустыми полями', async () => {
        await notesPage.createNewNote();
        await notesPage.save();

        await notesPage.waitForMessage(
            'Заполните заголовок и текст заметки!'
        );
    });

    // TC-NOTE-006, 007, 008. Заголовки Markdown
    test('TC-005: Проверка заголовков Markdown разных уровней', async () => {
        const content =
            '# Заголовок 1\n\n' +
            '## Заголовок 2\n\n' +
            '### Заголовок 3\n\n' +
            '#### Заголовок 4\n\n' +
            '##### Заголовок 5\n\n' +
            '###### Заголовок 6\n\n' +
            '######Без пробела';

        await notesPage.createNote(
            'Проверка заголовков',
            content
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        for (let i = 1; i <= 6; i++) {
            expect(await notesPage.hasElement(`h${i}`)).toBe(true);
        }

        const text = await notesPage.getBodyText();
        expect(text).toContain('######Без пробела');
    });

    // TC-NOTE-012, 013, 014, 019. Форматирование текста
    test('TC-006: Проверка форматирования и экранирования Markdown', async () => {
        const content =
            '*Курсивный текст*\n\n' +
            '**Жирный текст**\n\n' +
            '***Жирный курсив***\n\n' +
            '\\*Экранированный текст\\*\n\n' +
            '**Незакрытая разметка';

        await notesPage.createNote(
            'Форматирование текста',
            content
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        expect(await notesPage.hasElement('em')).toBe(true);
        expect(await notesPage.hasElement('strong')).toBe(true);

        const text = await notesPage.getBodyText();
        expect(text).toContain('Экранированный текст');
        expect(text).toContain('Незакрытая разметка');
    });

    // TC-NOTE-009, 010, 011. Отступы и блоки кода
    test('TC-007: Проверка блоков кода и отступов', async () => {
        const content =
            'Обычный текст\n\n' +
            '    Код с четырьмя пробелами\n\n' +
            '   Строка с тремя пробелами';

        await notesPage.createNote(
            'Проверка блоков кода',
            content
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        expect(await notesPage.hasElement('pre code')).toBe(true);

        const text = await notesPage.getBodyText();
        expect(text).toContain('Код с четырьмя пробелами');
        expect(text).toContain('Строка с тремя пробелами');
    });

    // TC-NOTE-015, 016, 017. Списки и остальные конструкции
    test('TC-008: Проверка списков, цитат, ссылок и других элементов', async () => {
        const content =
            '- Первый пункт\n' +
            '- Второй пункт\n\n' +
            '1. Первый элемент\n' +
            '2. Второй элемент\n\n' +
            '> Это цитата\n\n' +
            'Строчный `фрагмент кода`\n\n' +
            '[Ссылка](https://example.com)\n\n' +
            '---\n\n' +
            '-мяу';

        await notesPage.createNote(
            'Списки и элементы Markdown',
            content
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        expect(await notesPage.hasElement('ul')).toBe(true);
        expect(await notesPage.hasElement('ol')).toBe(true);
        expect(await notesPage.hasElement('blockquote')).toBe(true);
        expect(await notesPage.hasElement('a[href="https://example.com"]'))
            .toBe(true);
        expect(await notesPage.hasElement('hr')).toBe(true);
        expect(await notesPage.hasElement('code')).toBe(true);

        const text = await notesPage.getBodyText();
        expect(text).toContain('-мяу');
    });



    // TC-NOTE-005, 020. Специальные символы и HTML
    test('TC-009: Проверка специальных символов и HTML в заметке', async () => {
        await notesPage.createNote(
            '**Заголовок** !@#$',
            '<script>alert("test")</script>\n\nСпецсимволы: !@#$%^&*()'
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        const text = await notesPage.getBodyText();

        // Markdown-разметка в заголовке должна остаться обычным текстом
        expect(text).toContain('**Заголовок** !@#$');

        // Специальные символы должны сохраниться
        expect(text).toContain('Спецсимволы:');

        // Код из заметки не должен стать исполняемым скриптом
        const scriptElements = await driver.findElements(
            By.css('script')
        );

        const scriptTexts = await Promise.all(
            scriptElements.map(element =>
                element.getAttribute('innerHTML')
            )
        );

        expect(
            scriptTexts.some(script =>
                (script || '').includes('alert("test")')
            )
        ).toBe(false);
    });



    // TC-NOTE-021. Предпросмотр Markdown в карточке
    test('TC-010: Проверка предпросмотра Markdown в карточке заметки', async () => {
        const content =
            '### Раздел\n\n' +
            'Длинный текст для проверки предпросмотра. '.repeat(5) +
            '**Жирное слово**\n\n' +
            '- Первый пункт\n' +
            '- Второй пункт';

        await notesPage.createNote(
            'Превью Markdown',
            content
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        expect(await notesPage.hasElement('h3')).toBe(true);
        expect(await notesPage.hasElement('strong')).toBe(true);
        expect(await notesPage.hasElement('ul')).toBe(true);
    });

    // TC-NOTE-022, 023, 024, 025. Обработка тегов
    test('TC-011: Проверка нескольких тегов, пробелов и повторений', async () => {
        await notesPage.createNote(
            'Проверка тегов',
            'Текст для проверки тегов',
            ' Учёба ,, Работа, учёба, Дом, '
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        const text = await notesPage.getBodyText();

        expect(text.toLowerCase()).toContain('учёба');
        expect(text.toLowerCase()).toContain('работа');
        expect(text.toLowerCase()).toContain('дом');
    });

    // TC-NOTE-023. Теги без запятых
    test('TC-012: Проверка тегов без запятых', async () => {
        await notesPage.createNote(
            'Теги без запятых',
            'Проверка одного общего тега',
            'работа учёба дом'
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        const text = await notesPage.getBodyText();
        expect(text).toContain('работа учёба дом');
    });

    // TC-NOTE-028. Комплексная проверка Markdown и тегов
    test('TC-013: Комплексная проверка заметки с Markdown и тегами', async () => {
        const content =
            '###### Заголовок шестого уровня\n\n' +
            'Обычный текст заметки\n\n' +
            '    Фрагмент кода\n\n' +
            '*Курсив* **Жирный** ***Жирный курсив***\n\n' +
            '- Первый пункт\n' +
            '- Второй пункт';

        await notesPage.createNote(
            'Комплексная проверка',
            content,
            'все, markdown, тест'
        );

        await notesPage.waitForMessage('Новая заметка сохранена!');

        expect(await notesPage.hasElement('h6')).toBe(true);
        expect(await notesPage.hasElement('pre code')).toBe(true);
        expect(await notesPage.hasElement('em')).toBe(true);
        expect(await notesPage.hasElement('strong')).toBe(true);
        expect(await notesPage.hasElement('ul')).toBe(true);

        const text = await notesPage.getBodyText();
        expect(text.toLowerCase()).toContain('markdown');
        expect(text.toLowerCase()).toContain('тест');
    });
});
