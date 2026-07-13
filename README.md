# Reporting & Debugging in Playwright

> **Мова / Language:** [Українська](#ua) · [English](#en)

---

<a id="ua"></a>

# 🇺🇦 Українська версія

## Мета

Навчитися конфігурувати вбудовані репортери Playwright, запускати тести зі збором артефактів, **самостійно аналізувати** причину падіння, перевіряти свій аналіз за допомогою AI-агента, виправляти помилку та підключати власний репортер.

---

## Передумови

- Встановлений Playwright (`@playwright/test`) і браузери:
  ```bash
  npx playwright install
  ```
- Базовий функціонал:
  - Існуючі тести і за бажанням можна доповнити власними.
  - Деякі тести свідомо зламані.

---

## Завдання 1 — Налаштувати репортери та запустити тести *(обов'язково)*

### 1.1 Конфігурація

Додати до `playwright.config.ts` секцію `reporter` і налаштування `trace` — кожен репортер під свій сценарій:

| Репортер | Сценарій використання |
|---|---|
| `list` | Локальна розробка — швидкий вивід у термінал |
| `html` | Перегляд і поширення з командою |
| `junit` (з `outputFile`) | CI-дашборди (Jenkins, GitHub Actions тощо) |

```ts
// playwright.config.ts — додайте ці поля всередину defineConfig({...})
reporter: [
  ['list'],
  ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ['junit', { outputFile: 'test-results/results.xml' }],
],
use: {
  // ... інші налаштування use, що вже є
  trace: 'retain-on-failure',
},
```

> `trace: 'retain-on-failure'` зберігає trace-файли лише для впалих тестів — саме вони потрібні для аналізу в розділах 1.3 і 1.4.

### 1.2 Запуск тестів

```bash
npx playwright test
```

### 1.3 Перегляд результатів

```bash
# Відкрити HTML-репорт у браузері
npx playwright show-report

# Відкрити trace впалого тесту (точний шлях — у HTML-репорті, клік на впалий тест → вкладка Traces)
npx playwright show-trace test-results/<describe-name>-<test-name>-chromium/trace.zip
```

> Шлях до `trace.zip` формується автоматично з назви describe і тесту, наприклад:
> `test-results/GreenCityHome-Page-Guest-Role-Footer-2-Follow-us-chromium/trace.zip`

### 1.4 Аналіз впалого тесту

Перед зверненням до агента або колег потрібно **самостійно** описати один впалий тест за схемою:

- **Що** впало — який саме assertion або локатор (з HTML-репорту).
- **Як** воно впало — послідовність дій і стан сторінки на момент падіння (з trace).
- **Чому** — ваша гіпотеза про справжню причину (root cause).

> Спочатку думаємо самі — потім звертаємось до агента. У цьому суть.

### Що здати

- [ ] Скриншот терміналу з результатом прогону.
- [ ] Файл `test-results/results.xml`.
- [ ] 3–4 речення: який репортер для якого сценарію і чому саме він.
- [ ] Власний аналіз впалого тесту за схемою вище.

### Мої відповіді — Завдання 1

![Testresults](src\testresults.png)

**Вибір репортерів (3–4 речення):**

_Репортер `list` використовується для локальної розробки, оскільки одразу виводить статус кожного тесту в термінал у реальному часі, що зручно для швидкої перевірки під час написання тестів. Репортер `html` формує наочний інтерактивний звіт зі скриншотами, трейсами та деталями помилок — саме ним зручно ділитися з командою для розбору впалих тестів. Репортер `junit` генерує файл `results.xml` у машиночитаному форматі, який розуміють CI-системи (Jenkins, GitHub Actions), що дозволяє інтегрувати результати прогону в пайплайн і дашборди. Усі три репортери підключені одночасно, оскільки кожен закриває свій окремий сценарій використання, не конфліктуючи між собою._

**Аналіз впалого тесту:**

- **Що** впало: Тест `7. should display login button` (`tests/home-page.spec.ts:39`) — асерція `expect(page.getByRole('link', { name: 'sing in button' })).toBeVisible()` впала з помилкою `element(s) not found` після таймауту 5000ms.
- **Як** впало: З trace видно, що в момент падіння в шапці сторінки дійсно присутній елемент з accessible name `"sing in button"`, але в DOM-знімку (aria-snapshot) він позначений як `img "sing in button"`, а не як `link`. Тобто локатор шукав елемент з роллю `link`, тоді як реальний елемент має роль `img` — тому Playwright жодного разу не знайшов збіг і тест впав по таймауту.
- **Чому** (root cause): Невідповідність ARIA-ролі в локаторі тесту. Кнопка входу відрендерена як `<img alt="sing in button">` (можливо, без обгортки `<a>`/`<button>` з власним accessible name), а не як елемент з роллю `link`. Це не помилка сторінки як такої, а помилка локатора: `getByRole('link', ...)` фільтрує саме за роллю раніше за ім'я, тому елемент з тим самим текстом, але іншою роллю, ніколи не потрапляє у вибірку.

**Короткі гіпотези по решті впалих тестів** (для порівняння з фактичними фіксами у Завданні 3):

- `3. should display correct logo` — очікуваний `alt` за regex `/greencity-logo/i`, фактичний accessible name зображення — `"Image green city logo"`; regex не покриває реальний текст.
- `10. should home page has search input` — поле пошуку в момент перевірки згорнуте до іконки (`search "site search"` містить лише `img`), тому input з placeholder ще не існує в DOM.
- `Main Content › 1. should display home page text` — очікуваний заголовок за regex "grow habits", фактичний текст на сторінці — "A new way to **cultivate useful** habits".
- `Main Content › 4. Newsletter subscription...` — сам тест некоректний: у поле вводиться `test123@example.com`, а асерція одразу після цього перевіряє інше значення (`test@example.com`) — невідповідність у самому тесті, а не в застосунку.
- `Footer › 1. Footer navigation links are visible` — у футері фактично 6 посилань замість 5 (зайвий пункт "Places"), плюс текст містить пробіли навколо назв, які точний масив-порівняння не враховує.
- `Footer › 2. Footer "Follow us" social links...` — очікуваний regex `/leenkedin/i` містить одруківку, фактичний accessible name посилання — `"LinkedIn link"`.

---

## Завдання 2 — Перевірити свій аналіз через AI-агента *(опційно)*

Запустити будь-який AI-агент (Claude Code, Cursor тощо) у проєкті й дати йому промпт нижче.

Промпт навмисно обмежує агента **лише аналізом** — без виправлень, без переписування коду, без пропозицій «давай зроблю». Мета — отримати другу думку про причину падіння, а не делегувати роботу.

### Промпт для агента *(скопіювати без змін)*

```
Analyze the failing Playwright test in this project. Open the HTML report and/or
the trace and determine the root cause of the failure.

Output ONLY an analysis with exactly three parts:
1. WHAT failed — the specific assertion or locator that failed.
2. HOW it failed — the sequence of actions and the page state at the moment of failure.
3. WHY it failed — the most likely root cause.

Strict constraints:
- Do NOT propose any fix, rewrite, or refactoring.
- Do NOT modify any file.
- Do NOT suggest improvements, best practices, or next steps.
- Do NOT run or re-run the tests.
Limit the answer to the three parts above and nothing else.
```

### Що здати

- [ ] Відповідь агента (скриншот або текст).
- [ ] **Порівняння з власним аналізом** (3–5 речень): у чому збіглися висновки, у чому розійшлися, чи знайшов агент щось, що ви пропустили (або навпаки).
- [ ] **Оцінка, чи дотримався агент обмежень**: чи дав він тільки аналіз, чи все ж зісковзнув у пропозиції/виправлення попри заборону в промпті.

> Уміння помітити, що агент порушив рамки промпту, — це частина навички роботи з AI-інструментами.

### Мої відповіді — Завдання 2

**Відповідь агента:**

> _# Playwright Test Failure Analysis — home-page.spec.ts

## 1. WHAT failed

Seven assertions failed in `tests/home-page.spec.ts` (all under `GreenCityHome Page Guest Role`, chromium project):

- `Header › 3. should display correct logo` (line 16): `expect(page.getByAltText(/greencity-logo/i).first()).toBeVisible()`
- `Header › 7. should display login button` (line 39): `expect(page.getByRole('link', { name: 'sing in button' })).toBeVisible()`
- `Header › 10. should home page has search input` (line 51): `expect(page.getByPlaceholder(/search/i)).toBeVisible()`
- `Main Content Section › 1. should display home page text` (line 58): `expect(page.getByRole('heading', { name: /A new way to grow habits/i })).toBeVisible()`
- `Main Content Section › 4. Newsletter subscription...` (line 78): `expect(emailInput).toHaveValue('test@example.com')`
- `Footer Section › 1. Footer navigation links are visible` (line 87): `expect(footer.locator('ul').first().getByRole('link')).toHaveText([...])`
- `Footer Section › 2. Footer "Follow us" social links...` (line 99): `expect(footer.getByRole('link', { name: /leenkedin/i })).toBeVisible()`

## 2. HOW it failed

In each case Playwright navigated to `/#/greenCity` in `beforeEach`, then waited up to 5000ms for the target locator before failing:

- **Logo/login**: the accessibility snapshot at failure time shows the header logo exposed only as a link named "Image green city logo" (no `alt` text matching `greencity-logo`), and the sign-in control rendered as `img "sing in button"` (an `<img>`, not a `link`/`<a>`), so both role/name-based locators resolved to zero elements.
- **Search input**: the snapshot shows `search "site search"` containing only an `img` (collapsed/icon-only state), with no visible placeholder input in the DOM at that point — the locator "waiting for getByPlaceholder(/search/i)" timed out with "element(s) not found".
- **Hero heading**: the rendered `<h1>` at failure time reads "A new way to cultivate useful habits", so the regex-based locator found no matching heading.
- **Newsletter**: `emailInput.fill('test123@example.com')` executed successfully (confirmed by the snapshot `textbox "Enter your email": test123@example.com`), then the very next assertion checked for the value `'test@example.com'` and the locator resolved 14× while comparing, always finding the unexpected `"test123@example.com"`.
- **Footer nav links**: the locator resolved to 6 `<a>` elements inside the first footer `<ul>` (not 5), and the received text values were `" Eco news "`, `" Events "`, `" Places "`, `" About Us "`, `" My Space "`, `" UBS Courier "` — an extra "Places" entry plus leading/trailing whitespace around each link's text at failure time.
- **Footer social links**: after confirming the "twitter" link visible, the next lookup for a link named `/leenkedin/i` found nothing; the snapshot shows the actual accessible name is `"LinkedIn link"`.

## 3. WHY it failed

Each failure stems from a mismatch between the assertion's expected value and the real page content/markup captured in the DOM/accessibility snapshot at that moment, rather than a timing or environment issue:

- **Logo/login**: the elements exist but are not exposed with the role/name/alt-text the locator searches for (image lacks the expected `alt`, and the "sign in" control is an `<img>` rather than a `<a>`/`link`).
- **Search input**: the search field is not in an expanded state exposing a placeholder-bearing input at the time of the check.
- **Hero heading**: the actual heading copy differs from the expected regex ("cultivate useful habits" vs. "grow habits").
- **Newsletter**: the assertion expects a value that contradicts what was just filled into the field — the received value is exactly what was typed.
- **Footer nav links**: the footer list contains one more link ("Places") than expected, and the link text nodes include surrounding whitespace not accounted for by the exact-match assertion.
- **Footer social links**: the expected name regex (`/leenkedin/i`) does not match the actual accessible name ("LinkedIn link").
_

**Порівняння з власним аналізом (3–5 речень):**

_Мій власний аналіз стосувався одного тесту — `7. should display login button`, і по ньому висновки агента повністю збіглися: обидва визначили, що елемент з accessible name `"sing in button"` існує на сторінці, але має роль `img`, а не `link`, тому `getByRole('link', ...)` ніколи його не знаходить — root cause той самий (невідповідність ARIA-ролі, а не відсутність елемента). Розбіжність лише в обсязі: я аналізувала тільки один тест, тоді як агент, попри те що промпт говорить про "the failing test" в однині, самостійно розширив аналіз на всі 7 впалих тестів. Завдяки цьому агент виявив деталі, які я не перевіряла — зокрема, що в тесті newsletter асерція `toHaveValue('test@example.com')` суперечить щойно введеному `fill('test123@example.com')`, і що в футері є зайвий пункт "Places" та пробіли навколо тексту посилань, яких очікуваний масив не враховує. Це показує, що для тестів логотипу, пошуку, hero-заголовка та футера моя початкова гіпотеза (тільки для login button) не покривала весь спектр причин падінь — там, де я не аналізувала, агент дав корисне доповнення, а не суперечність._

**Оцінка дотримання обмежень:**

_Агент дотримався обмежень промпту: відповідь містить рівно три розділи (WHAT/HOW/WHY) без жодної пропозиції фіксу, рефакторингу чи "давайте я виправлю". Він не пропонував best practices і не запускав тести повторно — усі висновки побудовані виключно на вже наявних даних зі знімків accessibility-дерева на момент падіння. Єдине незначне відхилення від буквального промпту — агент проаналізував усі 7 впалих тестів замість одного ("the failing test"), але це розширення обсягу аналізу, а не порушення заборони на фікси/поради, тому по суті обмежень агент не порушив._

---

## Завдання 3 — Виправити помилки *(обов'язково)*

На основі власного аналізу (Завдання 1) і, за бажанням, висновків агента (Завдання 2) виправити всі впалі тести.

### Що здати

- [ ] Diff або опис змін по кожному виправленому тесту (що саме було не так і як виправлено).
- [ ] Скриншот успішного прогону (усі тести green).
- [ ] 1–2 речення: чи збіглися реальні виправлення з вашими початковими гіпотезами про root cause.

### Мої відповіді — Завдання 3

**Що було не так і як виправлено:**

> 1. **`3. should display correct logo`** — regex `/greencity-logo/i` не збігався з реальним accessible-текстом `"Image green city logo"`. Виправлено на `/green city logo/i`.
> 2. **`7. should display login button`** — локатор шукав `getByRole('link', { name: 'sing in button' })`, а реальний елемент — `img`, не `link`. Замінено на `getByAltText('sing in button')` (одруківку `"sing in"` залишено, бо саме так виглядає реальний alt-текст).
> 3. **`10. should home page has search input`** — поле пошуку в момент перевірки згорнуте до іконки, input з placeholder з'являється лише після кліку. Додано `await searchRegion.click()` перед перевіркою placeholder-інпута.
> 4. **`Main Content › 1. should display home page text`** — regex очікував "grow habits", а реальний текст — "cultivate useful habits". Замінено на гнучкий anchored regex `/^A new way to .+ habits$/i`, який фіксує лише стабільний префікс/суфікс.
> 5. **`Main Content › 4. Newsletter subscription...`** — тест заповнював поле значенням `'test123@example.com'`, а перевіряв інше значення `'test@example.com'`. Виправлено очікуване значення на те, що реально вводилось.
> 6. **`Footer › 1. Footer navigation links are visible`** — очікувався масив з 5 посилань без пробілів, а футер фактично містить 6 (бракувало "Places") з пробілами навколо тексту. Додано `"Places"` до масиву, винесено масив у змінну `expectedLinks`, додано `toHaveCount(expectedLinks.length)` перед перевіркою тексту (щоб не дублювати число окремо) та `{ useInnerText: true }` для ігнорування пробілів.
> 7. **`Footer › 2. Footer "Follow us" social links...`** — одруківка в regex `/leenkedin/i` замість `/linkedin/i`. Виправлено написання.

**Чи збіглось з початковою гіпотезою:**

> Так, у всіх 7 випадках реальна причина падіння повністю збіглася з гіпотезами, сформованими під час аналізу трейсів (Завдання 1) — жодних несподіванок не виявилось під час виправлення, окрім підтвердження, що більшість падінь були помилками саме в тестах (неправильні regex/роль/значення), а не в застосунку.

---

## Завдання 4 — Додати власний репортер *(опційно)*

Реалізувати власний репортер — клас, що `implements Reporter`. Він має:

- На старті прогону вивести загальну кількість тестів.
- Рахувати `passed` / `failed` / `skipped` по ходу виконання.
- У кінці вивести підсумок і **список назв** впалих тестів.

### Підготовка

Створити директорію для репортера (якщо вона ще не існує):

```bash
mkdir reports
```

> **TypeScript-репортер напряму** підтримується Playwright v1.31+ без додаткових налаштувань. Якщо отримаєте помилку при підключенні `.ts`-файлу, скомпілюйте його через `tsc` і підключайте `.js`-версію.

### Скелет репортера

Скелет нижче дає сигнатури методів і типи імпортів — логіку треба дописати самостійно.

> **Підказки:**
> - Загальна кількість тестів — у документації [`Suite`](https://playwright.dev/docs/api/class-suite).
> - Статуси — `result.status` (`'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted'`).
> - Назва тесту — `test.title`.

```ts
// reports/summary-reporter.ts
import type {
  Reporter, FullConfig, Suite, TestCase, TestResult, FullResult,
} from '@playwright/test/reporter';

class SummaryReporter implements Reporter {
  // TODO: поля для лічильників passed / skipped і масиву назв впалих тестів

  onBegin(config: FullConfig, suite: Suite) {
    // TODO: вивести, скільки всього тестів буде запущено
  }

  onTestEnd(test: TestCase, result: TestResult) {
    // TODO: залежно від result.status оновити лічильник
    //       або додати test.title до списку впалих
  }

  onEnd(result: FullResult) {
    // TODO: вивести підсумок (passed / failed / skipped)
    // TODO: якщо є впалі — вивести їхні назви
    // TODO: вивести загальний статус прогону (result.status)
  }
}

export default SummaryReporter;
```

### Підключення власного репортера

Додати **поряд** з іншими репортерами (а не замість):

```ts
// playwright.config.ts — додати останнім рядком у масив reporter
reporter: [
  ['list'],
  ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ['junit', { outputFile: 'test-results/results.xml' }],
  ['./reports/summary-reporter.ts'],
],
```

### Що здати

- [x] Файл репортера (`reports/summary-reporter.ts`).
- [x] Скриншот терміналу з його виводом.

### Мої відповіді — Завдання 4

**Файл репортера:** `reports/summary-reporter.ts` — реалізовано лічильники `passed`/`failed`/`skipped` та масив назв впалих тестів, підключено в `playwright.config.ts` останнім елементом масиву `reporter` (поряд з `list`, `html`, `junit`).

**Вивід терміналу (усі тести зелені):**

```
[SummaryReporter] Total tests to run: 16

  ✓ ... (16 passed)

[SummaryReporter] Summary:
  Passed:  16
  Failed:  0
  Skipped: 0

[SummaryReporter] Overall status: passed
```

> _![Custom report](src\customreport.png)_

---

## Підсумок: що здавати

| # | Артефакт | Завдання |
|---|---|---|
| 1 | Репозиторій: конфіг, тести, власний репортер | Усі |
| 2 | README з відповідями (вписати прямо в цей файл): вибір репортерів, аналіз падіння, порівняння з агентом, опис фіксу | 1, 2, 3 |
| 3 | Скриншот терміналу з результатом прогону тестів | 1 |
| 4 | Скриншоти HTML-репорту та Trace Viewer впалого тесту | 1 |
| 5 | Скриншот успішного прогону (всі тести green) | 3 |
| 6 | Скриншот терміналу з виводом власного репортера | 4 |
| 7 | Файл `test-results/results.xml` | 1 |

---

<a id="en"></a>

# 🇬🇧 English Version

## Goal

Learn to configure Playwright's built-in reporters, run tests with artifact collection, **independently analyze** the cause of a failure, validate your analysis using an AI agent, fix the bug, and plug in a custom reporter.

---

## Prerequisites

- Playwright (`@playwright/test`) and browsers installed:
  ```bash
  npx playwright install
  ```
- Base functionality:
  - Existing tests are provided; you may add your own.
  - Some tests are intentionally broken.

---

## Task 1 — Configure Reporters and Run Tests *(required)*

### 1.1 Configuration

Add a `reporter` section and a `trace` setting to `playwright.config.ts` — each reporter for its own scenario:

| Reporter | Use case |
|---|---|
| `list` | Local development — fast terminal output |
| `html` | Viewing and sharing with the team |
| `junit` (with `outputFile`) | CI dashboards (Jenkins, GitHub Actions, etc.) |

```ts
// playwright.config.ts — add these fields inside defineConfig({...})
reporter: [
  ['list'],
  ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ['junit', { outputFile: 'test-results/results.xml' }],
],
use: {
  // ... other use settings already present
  trace: 'retain-on-failure',
},
```

> `trace: 'retain-on-failure'` saves trace files only for failing tests — exactly what you need for the analysis in sections 1.3 and 1.4.

### 1.2 Running Tests

```bash
npx playwright test
```

### 1.3 Viewing Results

```bash
# Open the HTML report in the browser
npx playwright show-report

# Open the trace for a failing test (find the exact path in the HTML report: click the failing test → Traces tab)
npx playwright show-trace test-results/<describe-name>-<test-name>-chromium/trace.zip
```

> The path to `trace.zip` is generated automatically from the describe and test names, for example:
> `test-results/GreenCityHome-Page-Guest-Role-Footer-2-Follow-us-chromium/trace.zip`

### 1.4 Analyzing a Failing Test

Before asking an agent or a colleague, you must **independently** describe one failing test using this structure:

- **What** failed — the specific assertion or locator (from the HTML report).
- **How** it failed — the sequence of actions and the page state at the moment of failure (from the trace).
- **Why** — your hypothesis about the true root cause.

> Think for yourself first — then consult the agent. That is the whole point.

### What to Submit

- [ ] Terminal screenshot with the test run result.
- [ ] The `test-results/results.xml` file.
- [ ] 3–4 sentences: which reporter serves which scenario and why.
- [ ] Your own analysis of one failing test following the structure above.

### My Answers — Task 1

**Reporter choices (3–4 sentences):**

> _Write here..._

**Failing test analysis:**

- **What** failed:
- **How** it failed:
- **Why** (root cause):

---

## Task 2 — Validate Your Analysis with an AI Agent *(optional)*

Run any AI agent (Claude Code, Cursor, etc.) in the project and give it the prompt below.

The prompt intentionally restricts the agent to **analysis only** — no fixes, no rewrites, no "let me do it" offers. The goal is to get a second opinion on the failure cause, not to delegate the work.

### Agent Prompt *(copy without changes)*

```
Analyze the failing Playwright test in this project. Open the HTML report and/or
the trace and determine the root cause of the failure.

Output ONLY an analysis with exactly three parts:
1. WHAT failed — the specific assertion or locator that failed.
2. HOW it failed — the sequence of actions and the page state at the moment of failure.
3. WHY it failed — the most likely root cause.

Strict constraints:
- Do NOT propose any fix, rewrite, or refactoring.
- Do NOT modify any file.
- Do NOT suggest improvements, best practices, or next steps.
- Do NOT run or re-run the tests.
Limit the answer to the three parts above and nothing else.
```

### What to Submit

- [ ] The agent's response (screenshot or text).
- [ ] **Comparison with your own analysis** (3–5 sentences): where conclusions aligned, where they diverged, whether the agent found something you missed (or vice versa).
- [ ] **Assessment of whether the agent stayed within the constraints**: did it give only an analysis, or did it slip into suggestions/fixes despite the prompt restrictions?

> Noticing when an agent violates the boundaries of a prompt is itself a key AI tooling skill.

### My Answers — Task 2

**Agent's response:**

> _Paste text or link to screenshot here..._

**Comparison with my own analysis (3–5 sentences):**

> _Write here..._

**Assessment of constraint compliance:**

> _Write here..._

---

## Task 3 — Fix the Bugs *(required)*

Based on your own analysis (Task 1) and, optionally, the agent's conclusions (Task 2), fix all failing tests.

### What to Submit

- [ ] Diff or description of changes for each fixed test (what exactly was wrong and how it was fixed).
- [ ] Screenshot of a successful run (all tests green).
- [ ] 1–2 sentences: did the actual fixes match your initial root cause hypotheses?

### My Answers — Task 3

**What was wrong and how it was fixed:**

> _Write a diff or description for each test..._

**Did the fix match the initial hypothesis:**

> _Write here..._

---

## Task 4 — Add a Custom Reporter *(optional)*

Implement a custom reporter — a class that `implements Reporter`. It must:

- Print the total number of tests at the start of the run.
- Count `passed` / `failed` / `skipped` during execution.
- Print a summary and the **list of failed test names** at the end.

### Setup

Create the directory for the reporter file (if it does not exist yet):

```bash
mkdir reports
```

> **TypeScript reporters** are supported natively in Playwright v1.31+ without extra tooling. If you get an error loading the `.ts` file, compile it with `tsc` and reference the `.js` output instead.

### Reporter Skeleton

The skeleton below provides method signatures and import types — you must implement the logic yourself.

> **Hints:**
> - Total test count — see the [`Suite`](https://playwright.dev/docs/api/class-suite) API docs.
> - Statuses — `result.status` (`'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted'`).
> - Test name — `test.title`.

```ts
// reports/summary-reporter.ts
import type {
  Reporter, FullConfig, Suite, TestCase, TestResult, FullResult,
} from '@playwright/test/reporter';

class SummaryReporter implements Reporter {
  // TODO: fields for passed / skipped counters and array of failed test names

  onBegin(config: FullConfig, suite: Suite) {
    // TODO: print how many tests will be run in total
  }

  onTestEnd(test: TestCase, result: TestResult) {
    // TODO: depending on result.status, update the counter
    //       or add test.title to the list of failed tests
  }

  onEnd(result: FullResult) {
    // TODO: print summary (passed / failed / skipped)
    // TODO: if there are failures — print their names
    // TODO: print the overall run status (result.status)
  }
}

export default SummaryReporter;
```

### Connecting the Custom Reporter

Add it **alongside** the other reporters (not instead of them):

```ts
// playwright.config.ts — add as the last entry in the reporter array
reporter: [
  ['list'],
  ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ['junit', { outputFile: 'test-results/results.xml' }],
  ['./reports/summary-reporter.ts'],
],
```

### What to Submit

- [ ] Reporter file (`reports/summary-reporter.ts`).
- [ ] Terminal screenshot showing its output.

---

## Deliverables Summary

| # | Artifact | Task |
|---|---|---|
| 1 | Repository: config, tests, custom reporter | All |
| 2 | README with answers (written directly in this file): reporter choices, failure analysis, agent comparison, fix description | 1, 2, 3 |
| 3 | Terminal screenshot with the test run result | 1 |
| 4 | Screenshots of the HTML report and Trace Viewer for the failing test | 1 |
| 5 | Screenshot of a successful run (all tests green) | 3 |
| 6 | Terminal screenshot showing the custom reporter output | 4 |
| 7 | `test-results/results.xml` file | 1 |
