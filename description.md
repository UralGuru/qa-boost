QA-BOOST — AGENTS.md
Исчерпывающее описание приложения для AI-агентов: зачем, что делает, как устроено, как работает, что можно улучшить.

---

## 1. PURPOSE — Зачем это приложение

QA-Boost — внутренний инструмент Банка России (CBR) для автоматизации создания тест-кейсов в Jira/Zephyr на основе текста требований с использованием ИИ (Sputnik LLM).

### Бизнес-проблемы, которые решает

1. **Поиск общих шагов (ОШ)**: в Zephyr ~250 параметризованных общих шагов. Найти нужный можно, только если помнишь его название или ключ (например `PVS-T175`). Чем растёт база, тем больше времени уходит на поиск.
2. **Качество и стиль**: тест-кейсы зависят от человека. Разный опыт, разная внимательность, разное оформление — плохо для консистентности тестовой документации.
3. **Порог входа для новичков**: чтобы эффективно писать ТК, нужно время на изучение стандартов команды и каталога ОШ.

### Основная ценность

Тестировщик получает готовый черновик ТК, собранный из тех же ОШ, что используются каждый день. Экспертиза и финальное решение остаются за человеком — инструмент берёт на себя рутину.

### Эволюция архитектуры

| Версия | Описание |
|---|---|
| v1 (наивная) | Прямой промпт → LLM → текст |
| v2 (двухфазная) | LLM → intermediate → formatted |
| v3 (текущая, few-shot) | Few-shot injection + Ajv validation + repair loop |

### Полный пользовательный сценарий (из демо-презентации)

1. **Главная страница** → настроить сессию Jira (указать `JSESSIONID_JIRA`, сохранить на backend).
2. **Каталог общих шагов** (`/test-cases`) → выбрать пресет проекта (RVR, 402 или свой) → нажать «Получить ОШ» → приложение запрашивает актуальный каталог из Zephyr.
3. **Обучение** (`/few-shots`):
   - Включить/отключить нужные примеры (чекбокс).
   - При большом количестве — поиск по названию, фильтрация по тегам (`simple`/`shared`).
   - Тэг-фильтр: клик по тегу активирует ВСЕ примеры с этим тегом и деактивирует остальные.
   - Warning-уведомление при ≥10 активных примеров (LLM может выдавать неточные ответы).
   - Добавить новый: скопировать ссылку на ТК из Jira (содержит key вида `PVS-T552`) → вставить → получить данные из Jira (plain fetch, не axios!) → добавить исходные требования → сохранить.
   - Экспортировать/импортировать коллекцию в JSON (mode: `replace`/`merge`) для обмена с другой командой.
4. **Промпты** (`/prompts`) — настроить системный промпт для каждого режима генерации. При неудачном эксперименте — сбросить к умолчанию. Кнопка «Сбросить все к умолчанию» сбрасывает ВСЕ три промпта.
5. **Главная генерация** (`/gen-tc`):
   - Выбрать проект (через пресеты: Select + кнопки создать/редактировать/удалить/синхронизировать).
   - Режим генерации: Dropdown с 3 вариантами — «Только Общие шаги» / «Только Простые шаги» / «Смешанный».
   - Вставить текст требований → «Создать с помощью ИИ» → через некоторое время (с Spinner) получить готовый ТК.
   - Редактировать: менять название, переставлять шаги (стрелки вверх/вниз), добавлять простые/общие шаги (Общий шаг — через Dialog с чекбоксами по каталогу), дублировать шаг (в самой Jira нет!), удалять.
   - Если шаг не устроил — прокомментировать (ссылка «Комментировать»/«Скрыть» — раскрывается TextArea) → перегенерировать с учётом замечания.
   - Утвердить ТК (кнопка «Утвердить»/«Отменить утверждение») → экспорт в Zephyr.
   - При экспорте отправляются ТОЛЬКО ТК со статусом `Approved`.
6. Все настройки сохраняются в `localStorage` — после перезапуска ничего не нужно заново настраивать.
7. **History**: пока заглушка — кнопка-иконка `HistoryLineIcon` фиксирована справа внизу, открывает `ModalPage` с одним хардкодным элементом «Тестовая генерация 1» от 20.09.2025.

---

## 2. OVERVIEW

AI-powered test case generation tool for Jira/Zephyr, built for Bank of Russia (CBR) PPOD standards.

- **Backend**: Node.js 20 + Express 4 + TypeScript (ESM) (`qa-boost-back/`)
- **Frontend**: React 18 + TypeScript + Vite 6 + Zustand 5 (`front/`)
- **PPOD scaffolding**: `pom.xml` (root + sub), `openshift.yml` — Java 17/Maven/compliance. НЕ являются runtime приложения.
- **Exclude from edits**: `.extension/`, `.continue/` — unrelated artifacts.
- **Front Dockerfile**: Java 17 (`axiom-jre-alpine-musl:17`) с `sofr-ui.jar` — PPOD compliance артефакт, для реального фронтенда НЕ используется.

### Directory structure

```
qa-boost/
├── AGENTS.md                    # THIS FILE
├── BuildInfo.yaml               # PPOD build info
├── openshift.yml                # OpenShift Template (DeploymentConfig, Service, Route)
├── pom.xml                      # PPOD Maven scaffolding
├── opencode.json                # Opencode config (instructions → AGENTS.md)
├── presentation/
│   ├── index.html
│   └── текст_выступления.md     # 6 слайдов, полный сценарий
├── qa-boost-back/               # Express backend + Docker
│   ├── .env                     # SECRETS — NEVER COMMIT
│   ├── .env.example             # Template
│   ├── Dockerfile               # Node 20 slim, runs dist/index.js
│   ├── client/                  # Frontend build output (served statically)
│   ├── dist/                    # Compiled TS output
│   ├── uploads/                 # Multer upload directory
│   ├── package.json
│   ├── tsconfig.json            # ESM, target ESNext
│   ├── testrequest.http         # HTTP request examples
│   └── src/                     # §9
└── front/                       # React SPA
    ├── .prettierrc.json
    ├── Dockerfile               # Java 17 (PPOD compliance, unused!)
    ├── index.html
    ├── vite.config.ts           # port 3001, proxy /api → :8080, aliases
    ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
    ├── package.json
    └── src/                     # §8
```

---

## 3. ARCHITECTURE

```
front/ (Vite dev server, port 3001, React SPA)
  ↓ /api proxy → localhost:8080
qa-boost-back/ (Express, port 8080, Node.js 20 ESM)
  ↓ Sputnik LLM API (chat.ehd-zr.cbr.ru/api/v1/chat/completions)
    — Model: Qwen/Qwen3.5-397B-A17B-GPTQ-Int4
    — Auth: Bearer token via SPUTNIK_TOKEN env
  ↓ Jira/Zephyr REST API (jira.cbr.ru/rest/tests/1.0)
    — Auth: JSESSIONID cookie (in-memory или env fallback)
    — KESL bypass: x-kl-kesl-ajax-request + x-requested-with headers
  ↓ Sputnik File API (sputnik.apps.k8s.ehd-zr.cbr.ru/api/v1/files/)
    — File upload for background processing
```

### Data Flow (Generation Pipeline)

```
User enters requirements text
  ↓
Frontend: useFewShotStore.getEnabledExamples() → active few-shot pairs
  ↓
Frontend: usePromptStore.getPrompt(mode) → system prompt
  ↓
POST /api/generateSharedTestCase
  ↓ Backend controller:
  → Destructures body: { requirements, prompt, fewShotExamples, mode, projectId, folderTreeId }
  → Gets Jira cookie from jira-session.ts (in-memory || env)
  → If mode !== "simple":
     - getSharedStepsCatalog(cookie, projectId, folderTreeId) → SharedStepCatalogItem[]
     - buildSharedStepsPrompt(catalog) → formatted text block
  → generateTestCaseWithAI(requirements, catalogPrompt, fewShots, extraPrompt)
     Internal: callLLM() → stripFences() → JSON.parse() → Ajv validate()
     If invalid → repairJson() → LLM fix (up to 3 attempts)
  ← Returns validated object: { title, sharedSteps: [{key, parameters}] }
  ↓
Frontend StepEdit.handleAiGeneration():
  → response.sharedSteps.map() → if key === "SIMPLE" or parameters contains
    description/expectedResult → convert to SimpleStep, else keep as SharedStep
  → upsertCase() → Zustand store
  ↓
User interacts with TestStepsEditor:
  → Edit params, add/delete/move/duplicate steps
  → Add comments (stepComments state: Record<string, string>) →
    handleRegenerate() → POST /regenerateSharedTestCase
  → Toggle approve → toggleApprove() → Draft ↔ Approved
  ↓
User exports (ONLY Approved cases):
  → POST /api/createSharedTestCase
  → Backend fetches 3 catalogs in parallel (402, RVR, custom) → Promise.all
  → Maps shared step keys → Zephyr testcase IDs
  → POST /rest/tests/1.0/testcase
  ← Returns Jira links
```

---

## 4. QUICK START

```bash
# 1. Clone and install
cd qa-boost-back && npm install
cd ../front && npm install

# 2. Configure environment
cp qa-boost-back/.env.example qa-boost-back/.env
# Edit .env with real SPUTNIK_TOKEN and JSESSIONID_JIRA

# 3. Run dev servers (both must be running simultaneously)
cd qa-boost-back && npm run dev    # Backend on :8080 (nodemon + ts-node/esm)
cd front && npm run dev            # Frontend on :3001 (proxies /api → :8080)

# 4. Build for production (FRONT FIRST, then BACK)
cd front && npm run build          # → ../qa-boost-back/client/
cd ../qa-boost-back && npm run build  # tsc + copy-assets

# 5. MCP server (standalone)
cd qa-boost-back && node --loader ts-node/esm src/MCP/index.ts
# or after build: node ./dist/MCP/index.js
```

---

## 5. ENVIRONMENT VARIABLES

File: `qa-boost-back/.env` (template: `.env.example`)

| Variable | Описание | Source |
|---|---|---|
| `SPUTNIK_TOKEN` | Bearer token для Sputnik LLM API | `.env.example` |
| `JSESSIONID_JIRA` | Cookie аутентификации Jira/Zephyr | `.env.example` |
| `JSESSIONID_CONF` | Cookie аутентификации Confluence | `.env.example` |
| `SPUTNIK_API_COMPLETIONS` | URL LLM endpoint (default: `https://chat.ehd-zr.cbr.ru/api/v1/chat/completions`) | Code default, not in `.env.example` |
| `SPUTNIK_MODEL` | Название модели (default: `Qwen/Qwen3.5-397B-A17B-GPTQ-Int4`) | Code default, not in `.env.example` |

**ВАЖНО**: `.env` в `.gitignore`. Никогда не коммитьте!

---

## 6. API ENDPOINTS

All `/api/` prefixed. В dev — через Vite proxy, в prod — напрямую `localhost:8080/api/*`.

| # | Method | Endpoint | Описание |
|---|---|---|---|
| 1 | GET | `/api/hello` | Hello endpoint, debugging |
| 2 | GET | `/monitoring/health` | Health check (OpenShift probe) — `{ status: "UP", timestamp }` |
| 3 | GET | `/api/setCookie?conf=<v>&jira=<v>` | Сохраняет JSESSIONID в in-memory |
| 4 | GET | `/api/getCookie` | Возвращает текущие cookies |
| 5 | GET | `/api/getTestCases?projectId=&folderTreeId=&maxResults=` | Каталог общих шагов |
| 6 | GET | `/api/getFewShotExample?key=<PVS-T552>` | Импорт ТК из Jira → Few-shot |
| 7 | POST | `/api/generateSharedTestCase` | Первичная генерация ТК с ИИ |
| 8 | POST | `/api/regenerateSharedTestCase` | Перегенерация с комментариями QA |
| 9 | POST | `/api/createSharedTestCase` | Экспорт в Zephyr |
| 10 | POST | `/api/upload` | Загрузка файлов → Sputnik Files API |

### Endpoint details

#### GET `/api/setCookie?conf=<value>&jira=<value>`

Записывает `JSESSIONID` в in-memory хранение (`jira-session.ts`). Returns `{ message: "ok" }`. Теряется при рестарте — для переносимости используйте `.env`.

#### GET `/api/getTestCases?projectId=&folderTreeId=&maxResults=`

- Defaults: `projectId=38500`, `folderTreeId=54294`, `maxResults=200`
- Query: `testCase.projectId IN ({projectId}) AND testCase.folderTreeId IN ({folderTreeId})`
- Status filter: **commented out** (`STATUS_NAMES` in `shared-steps.service.ts` line 5 — not used)
- Fields: `id, key, name, statusId, priorityId, owner, folder, testScript, parameters, status`
- Returns: `SharedStepCatalogItem[]`
- HTTP 401 if cookie missing

#### GET `/api/getFewShotExample?key=<PVS-T552>`

- Calls `GET /rest/tests/1.0/testcase/{key}` with MASSIVE fields list (extensive testScript nesting)
- Transform logic (`transformJiraToFewShot`):
  - Reads `testScript.stepByStepScript.steps`, sorts by index
  - Steps with `testCase.key` → shared steps (default params from `testCase.parameters`, overridden by step `stepParameters`)
  - Steps без `testCase` → simple steps (`description`, `expectedResult`)
  - Tags auto-detected: `hasSimple → "simple"`, `hasShared → "shared"`
  - Если параметры на уровне ТК — добавляются в output structure
- `output = JSON.stringify({ title, steps, parameters? }, null, 2)`
- Returns: `{ success: true, data: { key, name, input: "", output, tags } }`
- **`input` ALWAYS `""`** — пользователь должен вручную заполнить требования

#### POST `/api/generateSharedTestCase`

Request body:

```typescript
{
  requirements: string,
  prompt?: string,                  // System prompt override
  fewShotExamples?: Array<{ requirements: string; testCaseJson: string }>,
  mode?: string,                    // "shared" | "simple" | "mixed" — "simple" пропускает каталог
  projectId?: string,
  folderTreeId?: string,
  maxResults?: string,
  exportProjectId?: string,
  exportFolderTreeId?: string,
}
```

**Важно**: Ajv schema на backend валидирует `{ title, sharedSteps[...] }`. Frontend map'ит `sharedSteps → steps`.

#### POST `/api/regenerateSharedTestCase`

Request body:

```typescript
{
  requirements: string,
  testCase: {
    title: string,
    steps: Array<{
      type: "shared" | "simple",
      key?: string,
      parameters?: Record<string, string>,
      description?: string,
      expectedResult?: string,
      comment?: string             // ⚠️ QA modification request
    }>
  },
  prompt?: string,
  fewShotExamples?: Array<{ requirements: string; testCaseJson: string }>,
  mode?: string,
  projectId?: string,
  folderTreeId?: string,
}
```

Правила перегенерации (`REGENERATION_SYSTEM_PROMPT`):
- Шаги с «⚠️ Комментарий QA» → переработать строго по тексту комментария
- Шаги без комментариев → оставить как есть или улучшить, если уместно
- Сохранить общий охват — не терять существующие проверки

#### POST `/api/createSharedTestCase`

Request body:

```typescript
{
  testCases: GeneratedTestCase[],
  exportProjectId?: number,         // Default: 38500
  exportFolderId?: number,          // Default: 56629
  sharedProjectId?: string,
  sharedFolderId?: string,
}
```

Internal flow (на каждый TC):
1. `Promise.all` трёх каталогов: 402 (38500/54294), RVR (38500/54284), custom (`sharedProjectId/sharedFolderId`)
2. Конкатенация → lookup по `key` → mapping в Zephyr testcase IDs
3. Не найден → `throw Error("Не найден общий шаг ${step.key}")`
4. Создаёт Zephyr TC: `owner: "JIRAUSER108016"`, `statusId: 9152` (Draft), `priorityId: 9161` (Normal)
5. `POST /rest/tests/1.0/testcase`

#### POST `/api/upload`

Multer middleware (`upload.single("file")`) → сохраняет в `uploads/{timestamp}.{ext}` → forward к Sputnik File API.

---

## 7. AI INTEGRATION — DETAILED

**Service file**: `qa-boost-back/src/services/ai-completion.service.ts` (331 lines)

**Provider**: Sputnik LLM (`chat.ehd-zr.cbr.ru`)
**Model**: `Qwen/Qwen3.5-397B-A17B-GPTQ-Int4`
**Max repair attempts**: `3`

### JSON Schema (Ajv validation)

```json
{
  "type": "object",
  "required": ["title", "sharedSteps"],
  "properties": {
    "title": { "type": "string", "minLength": 1 },
    "sharedSteps": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["key", "parameters"],
        "properties": {
          "key": { "type": "string", "minLength": 1 },
          "parameters": {
            "type": "object",
            "propertyNames": { "type": "string", "minLength": 1 },
            "additionalProperties": { "type": "string" }
          }
        },
        "additionalProperties": false
      }
    }
  },
  "additionalProperties": false
}
```

**Schema mismatch**: Ajv expects `{ title, sharedSteps[...] }` but TS type `GeneratedTestCase` uses `{ title, steps[...] }`. Frontend bridges via mapping in `StepEdit.handleAiGeneration()`.

### SYSTEM_PROMPT (встроено в ai-completion.service.ts)

```
Ты опытный QA-инженер. Генерируй тест-кейсы строго по JSON-схеме.

Критически важные правила:
1. Верни ТОЛЬКО валидный JSON — без markdown, без комментариев, без пояснений.
2. Используй ТОЛЬКО ОШ из переданного каталога.
3. ОДИН И ТОТ ЖЕ ключ ОШ может и должен повторяться много раз с разными параметрами.
   Например: PVS-T175 проверяет счётчик — его нужно добавлять после КАЖДОГО изменения выделения.
   PVS-T177 проверяет состояние строки — его добавляют после КАЖДОГО действия с чекбоксом.
   Не схлопывай повторяющиеся шаги в один — каждая проверка это отдельный шаг.
4. Покрой ВСЕ сценарии из требований: позитивные, граничные, с фильтрами, со Shift-выделением.
5. Все значения в "parameters" — строки. Числа тоже строкой: "5", не 5.
6. "parameters" может быть пустым {}.
7. Количество шагов в sharedSteps отражает реальную детальность тест-кейса (30–50 шагов).
```

### Validation & Repair Loop

```
Raw LLM response
  → stripFences() removes ```json ... ``` fences
  → JSON.parse()
  → Ajv.validate(schema, parsed)
  → On failure: repairJson(brokenText, ajvErrors) → LLM fix
  → Max 3 attempts (MAX_REPAIR_ATTEMPTS = 3)
  → On success: return GeneratedTestCase
```

Repair prompt: `"Твой JSON не прошёл валидацию. Ошибки:\n{errorList}.\nИсходный JSON:\n{broken}\nИсправь JSON. Верни ТОЛЬКО исправленный JSON без пояснений."`

Few-shot first go as user/assistant conversation turns BEFORE actual request.

### Few-Shot Injection Mechanics

`generate()` function constructs messages array:

```
[
  { role: "system", content: extraPrompt || SYSTEM_PROMPT },
  ...fewShotExamples.flatMap(ex => [
    { role: "user", content: `Текст требований:\n${ex.requirements}` },
    { role: "assistant", content: ex.testCaseJson },
  ]),
  { role: "user", content: `Текст требований:\n${requirements}\n\nКаталог общих шагов:\n${sharedStepsPrompt}` }
]
```

Рекомендуемый максимум: ~10 активных примеров (frontend warning при ≥10).

### Regeneration

`regenerateTestCaseWithAI()` — добавляет к user content:

```
Текст требований:\n{requirements}
Текущий тест-кейс:\n{title, formatted steps with ⚠️ QA comments}
Каталог общих шагов:\n{catalog}
```

`REGENERATION_SYSTEM_PROMPT` = `SYSTEM_PROMPT` + правила перегенерации.

### MODE_PROMPT — системные промпты для каждого режима

Хранятся в `front/src/shared/prompts/constants.ts` (195 lines), редактируются через `/prompts`.

| Prompt | Mode | Schema | Steps |
|---|---|---|---|
| `DEFAULT_PROMPT` | shared | `{ title, sharedSteps }` | 30-50 |
| `SIMPLE_MODE_PROMPT` | simple | `{ title, steps: [{ type: "simple", description, expectedResult }] }` | 5-15 |
| `MIXED_MODE_PROMPT` | mixed | `oneOf: { type: "simple" } \| { type: "shared" }` | 15-50 |

**Note**: each prompt now includes full JSON schema in ```` ```json ```` fences. `getPromptForMode(mode)` — switch: `shared` → DEFAULT, `simple` → SIMPLE, `mixed` → MIXED.

---

## 8. FRONTEND — COMPLETE

### Entry Points

| File | Role |
|---|---|
| `front/src/main.tsx` | React root |
| `front/src/app/App.tsx` | App component |
| `front/src/app/routers/index.tsx` | Router (Layout, 5 pages) |
| `front/src/index.css` + `front/src/styles/index.css` | Global styles |

### Pages

| Route | Component | Page |
|---|---|---|
| `/` | `Home` | SessionCard (Jira cookie config) |
| `/gen-tc` | `TestCaseGenerator` | Main generation UI |
| `/prompts` | `PromptSettings` | System prompt editor |
| `/few-shots` | `FewShotManager` | Few-shot examples manager |
| `/test-cases` | `TestCasesList` | Shared steps catalog browser |

### SessionCard (Home page)

- Input для `JSESSIONID_CONF` (disabled), `JSESSIONID_JIRA` (active)
- При сохранении: `localStorage.setItem` + POST `/api/setCookie`
- Success animation (2s timeout), error state
- `useSession()` hook — throw error if outside `<SessionProvider>`

### Zustand Stores (5 total)

| Store | File | Description |
|---|---|---|
| `useTestCaseGeneratorStore` | `shared/store/testCaseGeneratorStore.ts` | Central generation state, cases, steps, presets |
| `useFewShotStore` | `shared/store/fewShotStore.ts` | Few-shot examples, enable/disable, import/export |
| `useModeStore` | `shared/store/modeStore.ts` | Generation mode (shared/simple/mixed) |
| `usePromptStore` | `shared/store/promptStore.ts` | Prompt overrides per mode |
| SessionContext | (context) | Jira session cookies |

#### useTestCaseGeneratorStore — Central store

`zustand/middleware/immer` + `devtools`.

**Selectors**: `selectCaseById(id)`, `selectApprovedCasesCount`, `selectTestCasesParams`, `selectPresets`, `selectActivePresetId`, `selectActivePreset`.

**Actions**:

| Category | Actions |
|---|---|
| Basic | `setText(text)`, `setCases(cases)`, `setIsAiLoading(bool)`, `setSharedStepsCatalog(items)`, `setTestCasesParams(partial)` — Immer patch, `setGenerationMode(mode)` — persist to localStorage, `reset()` |
| Case-level | `upsertCase(item)` — add by id or replace, `updateCase(id, patch)` — merge patch + reset status to Draft, `deleteCase(id)`, `toggleApprove(id)` — Draft ↔ Approved |
| Step-level | `addStepsAfter(caseId, afterIndex, newSteps)` — splice insert + Draft, `deleteStep(caseId, idx)` — splice remove + Draft, `moveStep(caseId, idx, "up"/"down")` — no status reset |
| Preset-level | `addPreset(data)` — generate id `preset-{timestamp}-{random}`, select, apply params, persist, `updatePreset(id, updates)` — Object.assign + if active → sync params, `deletePreset(id)` — splice + auto-switch active, `selectPreset(id)` — apply params + persist, `syncActivePreset()` — write current params back to preset |

**Default presets** (если localStorage пуст):

| Name | Shared Project | Shared Folder | Export Project | Export Folder |
|---|---|---|---|---|
| `preset-402-{now}` | 38500 | 54294 | 38500 | 56629 |
| `preset-rvr-{now}` | 38500 | 54284 | 38500 | 56629 |

#### useFewShotStore

```typescript
interface FewShotExample {
  id: string;           // "fs-${Date.now()}"
  name: string;
  input: string;        // requirements text
  output: string;       // JSON string
  enabled: boolean;
  tags?: ("simple" | "shared")[];
}
```

**Built-in examples** (`shared/fewshot/examples.ts` — 8 штук, 3328 lines, auto-generated from `qa-boost-back/src/data/few-shot`):

1. `fs-button` — Button, 40 shared steps, PVS-T* keys
2. `fs-filter` — Filter, table filtering
3. `fs-filters` — Filters, comprehensive filter validation (~1000 steps)
4. `fs-update` — Update button
5. `fs-checkbox` — Checkbox table selection
6. `fs-sorter` — Sorter
7. `fs-mo` — MO button
8. `fs-delete` — Delete button

**Actions**: `addExample`, `updateExample`, `deleteExample`, `toggleExample`, `setExamples`, `getEnabledExamples()`, `reset()`, `exportExamples()` (JSON.stringify), `importExamples(json, "replace"|"merge")`.

#### usePromptStore

**State**: `{ shared: string | null, simple: string | null, mixed: string | null }`

**Actions**: `getPrompt(mode)` → override || default, `setPrompt(mode, value)`, `resetPrompt(mode)`, `resetAllPrompts()`.

### FewShotManager — UI specifics

- 2-панельный layout: слева список примеров, справа редактор с JSON Viewer
- Поиск: по `name` и `input` (lowercase match)
- Тэг-фильтр: клик по тегу → активирует все с тегом, деактивирует без
- JSON Viewer: вкладки «JSON Viewer» / «JSON (редактирование)». `react-json-view-lite`
- Jira import: regex `/\/testCase\/([A-Z]+-[A-Z]*\d+)/i`. Plain fetch (не axios!)
- Import/Export dialogs: radio buttons for mode. Export → Blob download, Import → FileReader
- `isFormValid = editName.trim() && !jsonError`
- Warning notification при ≥10 активных примеров

### StepEdit — Generation UI

`front/src/pages/TestCaseGenerator/steps/StepEdit.tsx`

**Компонентная структура**:

```
<Card title="Создание ТК" + <TestCasesFilters> (if mode !== "simple")>
  <Flex gap="$4">
    <Card (requirements textarea + header с dropdown mode + AI button)>
    <TestStepsEditor>
  </Flex>
</Card>
```

**handleAiGeneration**:

1. Validate `text.trim()`
2. `id = "case-" + Date.now()`
3. `enabled = useFewShotStore.getState().examples.filter(e => e.enabled)`
4. `fewShotExamples = enabled.map(e => ({ requirements: e.input, testCaseJson: e.output }))`
5. `promptToSend = getPrompt(mode)`
6. POST `/generateSharedTestCase` with `{ requirements, prompt, fewShotExamples, mode, ...paramsSharedTK }`
7. Parse response: `sharedSteps.map()` → if `s.key === "SIMPLE"` || `s.parameters` contains `description`/`expectedResult` → `SimpleStep`, else `SharedStep`
8. `upsertCase(processedCase)`
9. На ошибку — `upsertCase(newCase)` (пустой fallback)
10. `setIsAiLoading(false)`

Mode dropdown: Dropdown с 3 Button inside — `setMode(SHARED|SIMPLE|MIXED)`.

### TestStepsEditor — Steps editor

`front/src/pages/TestCaseGenerator/TestStepsEditor/TestStepsEditor.tsx`

- `stepComments` state: `Record<string, string>` — key format `ck(caseId, stepIndex) = "caseId:stepIndex"`
- `openComments`: `Record<string, boolean>` — toggle
- `regeneratingCaseId`: `string | null` — блокировка повторного клика

**Структура шага в UI**:

```
<Card disableHeader>
  <Flex step_header>
    <IconButton ArrowUpBoxRightIcon (disabled if idx===0) />
    <IconButton ArrowDownBoxRightIcon (disabled if last) />
    <Link "Скрыть/Комментировать" />
    <Link "Добавить шаг" (simple) />
    <Link "Добавить общий шаг" (открывает Dialog) />
    <Link "Дублировать" />
    <Link "Удалить" (disabled if length<=1) />
  </Flex>
  <Flex step_body>
    SharedStep: Link к Jira + параметры (Input для каждого)
    SimpleStep: "Простой шаг" label + Input (description) + Input (expectedResult)
  </Flex>
  {openComments && <TextArea placeholder="Что нужно изменить..." />}
</Card>
```

**Footer каждого ТК**:
- `<Button toggle approve>`: {approved ? "Отменить утверждение" : "Утвердить"}
- `<Button regenerate>`: {regenerating ? "Перегенерирую..." : "Перегенерировать"}
- `<Button delete>`: Удалить
- Spinner: `isAiLoading` (глобальный, при генерации) и `regeneratingCaseId === c.id` (локальный на ТК)

**Dialog** (`AddSharedStepModalContent`): Checkbox список из `sharedStepsCatalog`. Если каталог пуст — показывает `TestCasesFilters` для загрузки. Footer: `{selectedKeys.size > 0 ? "Добавить (n)" : "Добавить"}`.

**handleRegenerate(caseId)**:

1. `if (!c || regeneratingCaseId) return`
2. Collect steps: `c.steps.map((step, idx) => { const comment = stepComments[ck(c.id, idx)]?.trim(); return comment ? { ...step, comment } : step; })` — шаги БЕЗ комментария идут без поля `comment`
3. POST `/regenerateSharedTestCase`
4. `updateCase(caseId, { title, steps })` → конвертация `sharedSteps → steps`
5. `clearCaseComments(caseId, prevStepsCount)` — удаляет из обоих state объектов

### TestCasesFilters — Preset UI

`front/src/pages/TestCases/components/TestCasesFilters.tsx`

- Form: `react-hook-form` with Controller for `projectId`, `folderTreeId`. Export fields exist but commented out from UI (available only via preset dialog).
- Preset selector: Select component
- Preset actions: Add, Edit, Delete, Sync (Save) — IconButton с tooltip
- PresetManagerDialog: 2 группы инпутов (Shared source: projectId/folderTreeId, Export: projectId/folderTreeId)

### TestCasesList — Бrowsing Zephyr TC

```
<TestCasesList>
  <TestCasesFilters onSubmit={handleSubmit} />
  <Collapse>
    <TestCaseCard key={testCase.id} testCase={testCase} />
  </Collapse>
</TestCasesList>
```

`handleSubmit` → `fetchCases` → `mapSharedStepsCatalog(response.results)` → `setSharedStepsCatalog`.

### API client

`front/src/shared/api/index.ts`:

```typescript
const api = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: { "Content-Type": "application/json" },
});

// interceptor: 401 → console.warn("Session expired or invalid")
```

### @ui — CBR Design System

52 компонента re-exported из `@cbkit/core` + `@cbkit/icons` как `Icons`. Hooks: `useNotification`, `useUploader`. No custom logic — pure pass-through.

### Vite path aliases

| Alias | Resolves to |
|---|---|
| `@ui` | `src/ui` |
| `@shared` | `src/shared` |
| `@app` | `src/app` |
| `@pages` | `src/pages` |
| `@constants` | `src/shared/constants` |
| `@features` | `src/features` |
| `@store` | `src/shared/store` |
| `@api` | `src/shared/api` |
| `@utils` | `src/shared/utils` |

### Vite config

- Port: 3001
- Proxy: `"/api"` → `"http://localhost:8080/"` (changeOrigin, secure, headers.origin)
- `build.outDir`: `"../qa-boost-back/client"`

---

## 9. BACKEND — COMPLETE

### File Structure

```
qa-boost-back/src/
├── index.ts                                          # Express entry (port 8080), TLS disabled, body-parser 50mb, CORS, SPA catch-all
├── routes.ts                                         # setupRoutes(app) — 10 endpoints
├── types.ts                                          # SharedStepParameter, SharedStepCatalogItem, Generated*Step, GeneratedTestCase
├── jira-session.ts                                   # In-memory cookie storage
├── express-session.d.ts                              # TS declaration
├── config/
│   ├── jira.config.ts                                # JIRA_BASE_URL, ZEPHYR_API_PATH, getJiraHeaders (KESL bypass)
│   └── multer.config.ts                              # diskStorage: uploads/, {timestamp}.{ext}
├── controllers/
│   ├── cookie.controller.ts                          # setCookie, getCookie
│   ├── generate-shared-test-case.controller.ts       # POST /generateSharedTestCase
│   ├── regenerate-shared-test-case.controller.ts     # POST /regenerateSharedTestCase
│   ├── create-shared-test-case.controller.ts         # POST /createSharedTestCase (iterates array)
│   ├── test-cases.controller.ts                      # GET /getTestCases
│   ├── few-shot-example.controller.ts                # GET /getFewShotExample (transformJiraToFewShot)
│   └── upload-file.controller.ts                     # POST /upload → Sputnik Files API
├── services/
│   ├── ai-completion.service.ts                      # 331 lines: LLM, Ajv, repair, few-shot, regeneration
│   ├── create-zephyr-testcase.service.ts             # 83 lines: 3-catalog merge, Zephyr create
│   ├── shared-steps.service.ts                       # 37 lines: catalog fetch (200 max, archived=false)
│   └── shared-steps-prompt-builder.ts                # 17 lines: "Ключ: X\nНазвание: Y\nПараметры: ..."
├── utils/
│   └── load-few-shot.utils.ts                        # 92 lines: filesystem few-shot loading (UNUSED at runtime)
├── MCP/
│   ├── index.ts                                      # 5 MCP tools (stdio server, 184 lines)
│   ├── utils.ts                                      # readFileToBase64()
│   └── sputnik_api/index.ts                          # askSputnik, askAboutPicture, saveToZephyr, getTestCaseFromJira (277 lines)
└── MCPClient/
    └── index.ts                                      # Spawns MCP server as child process
```

### Core modules

#### jira-session.ts

```typescript
let cookieConf = "";  // lost on restart
let cookieJira = "";  // lost on restart

export const setJiraSession = (conf: string, jira: string): void;
export const getJiraCookie = (): string;  // cookieJira || process.env.JSESSIONID_JIRA || ""
export const getConfCookie = (): string;
```

#### config/jira.config.ts

```typescript
const JIRA_BASE_URL = "https://jira.cbr.ru";
const ZEPHYR_API_PATH = "/rest/tests/1.0";

function getJiraHeaders(cookieValue): {
  accept: "application/json",
  cookie: `JSESSIONID=${cookieValue}`,
  "x-kl-kesl-ajax-request": "Ajax_Request",  // KESL (Kaspersky) bypass
  "x-requested-with": "XMLHttpRequest",        // KESL bypass
  "Content-Type": "application/json",
}
```

#### index.ts

```typescript
import "dotenv/config";
process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = "0";  // Global TLS disabled (CBR internal certs)
const app = express();
app.set("trust proxy", true);  // OpenShift reverse proxy
app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.text({ limit: "50mb" }));
app.use(bodyParser.raw({ limit: "50mb" }));
app.use(cors());
app.use(express.json());
setupRoutes(app);
app.use(express.static(path.join(__dirname, "../client")));
app.get("*", (req, res) => res.sendFile(path.join(__dirname, "../client", "index.html")));
const server = http.createServer(app);
server.listen(8080);
```

### Service deep dives

#### ai-completion.service.ts

**Public exports**: `generateTestCaseWithAI`, `regenerateTestCaseWithAI`

**Internal functions**: `callLLM(messages)`, `generate(req, catalog, fewShots, prompt)`, `parseValidateRepair(raw)`, `repairJson(broken, errors)`, `stripFences(text)`, `formatTestCaseForPrompt(tc)`

**Config constants**: `SPUTNIK_API_COMPLETIONS` (env or `https://chat.ehd-zr.cbr.ru/api/v1/chat/completions`), `MODEL` (env or `Qwen/Qwen3.5-397B-A17B-GPTQ-Int4`), `MAX_REPAIR_ATTEMPTS = 3`

**Ajv**: `new Ajv({ allErrors: true, strict: false })` — validates against `TEST_CASE_SCHEMA`

**System prompt**: embedded `SYSTEM_PROMPT` — rules 1-7, JSON schema as `JSON.stringify(TEST_CASE_SCHEMA)`. Note: `DEFAULT_PROMPT` in frontend now includes schema in ```` ```json ```` fences; backend uses `TEST_CASE_SCHEMA` directly.

**Regeneration prompt**: `REGENERATION_SYSTEM_PROMPT = SYSTEM_PROMPT + mode-specific rules`

**Regeneration types**: `StepWithComment`, `TestCaseForRegeneration`

#### create-zephyr-testcase.service.ts

**Hardcoded**: `DEFAULT_PROJECT_ID=38500`, `DEFAULT_FOLDER_ID=56629`, `STATUS_ID=9152` (Draft), `PRIORITY_ID=9161` (Normal), `owner="JIRAUSER108016"`

**3-catalog merge**: `Promise.all` → 402 (38500/54294) + RVR (38500/54284) + custom

**Per step**:

- Simple: `{ index, customFieldValueIndex: {}, description, expectedResult, customFieldValues: [] }`
- Shared: `catalog.find(x.key === step.key)` → `{ index, customFieldValues: [], testCaseId: catalogStep.id, stepParameters: [{ inputType: "CUSTOM", name, testCaseParameterId, value: step.parameters[name] || defaultValue || "" }] }`

**Error on missing key**: `throw new Error(\`Не найден общий шаг ${step.key}\`)`

#### shared-steps.service.ts

```typescript
const STATUS_NAMES = `testCase.statusName IN ('Draft', 'Approved', 'Готов к ревью', 'В процессе ревью', ...) ORDER BY testCase.name ASC`
```

(Defined but **commented unused** — actual query is basic: `testCase.projectId IN (...) AND testCase.folderTreeId IN (...)`)

Defaults: `projectId="38500"`, `folderTreeId="54294"`, `maxResults="200"`, `archived="false"`

#### shared-steps-prompt-builder.ts

Formats: `"Ключ: {key}\nНазвание: {name}\nПараметры:\n{parameters}"` (joined by `---`)

#### utils/load-few-shot.utils.ts

Scans directory: `<prefix>-requirements.txt` ↔ `<prefix>-answer.json`. Validates JSON. **UNUSED** at runtime — examples embedded in frontend defaults.

---

## 10. MCP (MODEL CONTEXT PROTOCOL)

### MCP Server (`qa-boost-back/src/MCP/index.ts`) — 5 tools, standalone stdio

Runs via `StdioServerTransport`. NOT Express. Spawned: `node --loader ts-node/esm src/MCP/index.ts` or after build: `node ./dist/MCP/index.js`.

| Tool | Input Schema | Description |
|---|---|---|
| `analyze_requirements` | `{ message: string }` | Reads hardcoded file, analyzes image via `askAboutPicture` |
| `convertHtmlToText` | `{ html: string }` | JSDOM + Readability → plain text |
| `generate_test_data_pool` | `{ schema: Record, count: number }` | Sputnik generates mock data per schema |
| `save_to_zephyr` | `{ attachmentId, cookie_jira }` | CSV import to Zephyr via Zephyr import API |
| `get_test_case_from_jira` | `{ id, cookie_jira }` | Fetch TK from Jira, Yandex Browser User-Agent for KESL |

### MCP Sputnik Client (`qa-boost-back/src/MCP/sputnik_api/index.ts`)

Differs from main `ai-completion.service.ts`:

- Forced `response_format: { type: "json_object" }`
- `temperature: 0.1` (deterministic)
- Custom `https.Agent({ rejectUnauthorized: false })`
- `askAboutPicture()`: Multimodal — base64 image + text prompt в одном message

### MCP Client (`qa-boost-back/src/MCPClient/index.ts`)

Spawns `node ./dist/MCP/index.js` via `StdioClientTransport`. Exports connected Client.

---

## 11. JIRA/ZEPHYR AUTH

Cookie-based via `JSESSIONID`. Три уровня (каскадно):

1. **Frontend localStorage**: `jsessionid_jira`, `jsessionid_conf` — SessionContext + SessionCard
2. **Backend env fallback**: `JSESSIONID_JIRA` в `.env`
3. **Backend in-memory**: `jira-session.ts` — `GET /api/setCookie?jira=...`

```typescript
getJiraCookie() → cookieJira || process.env.JSESSIONID_JIRA || ""
```

No token refresh. Expired cookies → manual re-entry.

---

## 12. OPENSHIFT DEPLOYMENT

Template: `openshift.yml`

| Object | Description |
|---|---|
| DeploymentConfig | Pod config with env vars |
| Service | ClusterIP on :8080 |
| Route | External access |

Container: Image `${PPOD_DOCKER_REGISTRY}/qa-boost-back:${PPOD_VERSION}`, port 8080, memory 750Mi-1500Mi, CPU 0.05-0.2.

Probes: `GET /monitoring/health`, initialDelay=120s, period=120s, timeout=20s.

Dockerfile: `foss/node:20.18.0-slim-u`, `COPY . .`, `RUN chmod -R 777 uploads`, `CMD node dist/index.js`.

### Required OpenShift parameters

| Param | Default |
|---|---|
| `SPUTNIK_TOKEN` | (required) |
| `PPOD_DOCKER_REGISTRY` | (required) |
| `PPOD_VERSION` | (required) |
| `PPOD_DEPLOYMENT_ID` | (required) |
| `SPLUNK_HOST` | (required) |
| `SPLUNK_PORT` | (required) |
| `SPLUNK_POOL_SIZE_MIN/MAX/IDLE` | (required) |
| `HEALTH_INITIAL_DELAY` | 120 |
| `HEALTH_PERIOD` | 120 |
| `HEALTH_TIMEOUT` | 20 |
| `FAT_MEMORY_REQUEST` | 750Mi |
| `FAT_MEMORY_LIMIT` | 1500Mi |
| `CPU_REQUEST` | 0.05 |
| `CPU_LIMIT` | 0.2 |

---

## 13. NPM SCRIPTS

### Backend (`qa-boost-back`)

| Command | Description |
|---|---|
| `npm run dev` | Nodemon + ts-node/esm |
| `npm run compile` | `tsc && chmod 755 ./dist/MCP/index.js` |
| `npm run build` | `npm run compile && npm run copy-assets` |
| `npm run copy-assets` | `copyfiles -u 1 src/data/**/* dist/` |

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Vite dev server on :3001 |
| `npm run build` | `tsc -b && vite build` → `../qa-boost-back/client/` |
| `npm run lint` | ESLint |
| `npm run preview` | Vite preview |
| `npm run prettier:fix` | Prettier format all |

---

## 14. DEPENDENCIES

### Backend (`qa-boost-back/package.json`)

| Package | Version | Notes |
|---|---|---|
| express | 4.19.2 | HTTP server |
| @modelcontextprotocol/sdk | 1.17.1 | MCP server |
| axios | 1.6.2 | HTTP client |
| ajv | ^8.20.0 | JSON schema validation |
| multer | ^1.4.4 | File uploads |
| jsdom | ^25.0.1 | HTML parsing (MCP) |
| @mozilla/readability | ^0.6.0 | HTML → text (MCP) |
| faker | ^5.5.3 | Test data |
| http-proxy-middleware | 3.0.3 | Proxy |
| http-proxy | 1.18.1 | Proxy deps |
| cors | ^2.8.5 | CORS middleware |
| express-session | 1.17.2 | Session |
| dotenv | 16.3.1 | .env loading |
| form-data | ^4.0.0 | Multipart |
| copyfiles | 2.4.1 | Asset copying |
| nodemon | 2.0.15 | Dev reloader |
| ts-node | 10.9.1 | TS execution |
| **devDependencies** | | |
| @types/express | ^4.17.23 | Types |
| @types/node | 20.14.10 | Types |
| typescript | 5.3.3 | Compiler |

**"type": "module"** — ESM everywhere.

### Frontend (`front/package.json`)

| Package | Version | Notes |
|---|---|---|
| react / react-dom | 18.3.1 | UI framework |
| react-router-dom | 6.22.1 | Routing |
| zustand | 5.0.12 | State management |
| @cbkit/core | 30.16.0 | CBR design system |
| @cbkit/icons | 30.16.0 | Icons |
| @cbkit/fonts | 30.16.0 | Fonts |
| @tanstack/react-query | 5.14.2 | Data fetching |
| axios | 1.8.2 | HTTP client |
| zod | 3.24.2 | Schema validation |
| react-hook-form | 7.71.2 | Form management |
| @hookform/resolvers | 3.3.1 | Zod resolver |
| @dnd-kit/core | 6.3.1 | Drag-and-drop |
| react-json-view-lite | 2.5.0 | JSON viewer |
| dayjs | 1.11.13 | Date library |
| classnames | 2.5.1 | CSS classes |
| uuid | 9.0.1 | UUID generation |
| **Questionable** | | |
| @reduxjs/toolkit | 1.9.5 | UNUSED — Zustand is actual store |
| react-redux | 7.2.9 | UNUSED |
| mammoth | 1.9.0 | DOCX parsing, unclear if used |
| xlsx | 0.18.5 | Excel parsing, unclear if used |
| bpmn-js | 18.6.1 | BPMN viewer, unclear if used |
| react-bpmn | 0.1.1 | BPMN React wrapper, unclear if used |
| **devDependencies** | | |
| vite | 6.0.1 | Bundler |
| eslint | 9.15.0 | Linter |
| prettier | 3.5.3 | Formatter |
| typescript | 5.6.2 | Compiler |

---

## 15. DATA TYPES

### Backend (`qa-boost-back/src/types.ts`)

```typescript
interface SharedStepParameter {
  id: number;
  name: string;
  defaultValue?: string;
}

interface SharedStepCatalogItem {
  id: number;
  key: string;
  name: string;
  parameters: SharedStepParameter[];
}

interface GeneratedSharedStep {
  type: "shared";
  key: string;
  parameters: Record<string, string>;
}

interface GeneratedSimpleStep {
  type: "simple";
  description: string;
  expectedResult: string;
}

type GeneratedStep = GeneratedSharedStep | GeneratedSimpleStep;

interface GeneratedTestCase {
  title: string;
  steps: GeneratedStep[];  // ← NOTE: "steps", not "sharedSteps"
}
```

### Frontend (`front/src/pages/TestCaseGenerator/types.ts`)

```typescript
interface SharedStep {
  type: "shared";
  key: string;
  parameters: Record<string, string>;
}

interface SimpleStep {
  type: "simple";
  description: string;
  expectedResult: string;
}

type AnyStep = SharedStep | SimpleStep;
type CaseStatus = "Draft" | "Approved";

interface CaseItem {
  id: string;
  type: "simple" | "shared";
  title: string;
  steps: AnyStep[];
  status?: CaseStatus;
}
```

### FewShotExample (`shared/fewshot/store.ts`)

```typescript
interface FewShotExample {
  id: string;           // "fs-${Date.now()}"
  name: string;
  input: string;
  output: string;
  enabled: boolean;
  tags?: ("simple" | "shared")[];
}
```

### ProjectPreset (`shared/store/testCaseGeneratorStore.ts`)

```typescript
interface ProjectPreset {
  id: string;
  name: string;
  sharedProjectId: string;
  sharedFolderTreeId: string;
  exportProjectId: string;
  exportFolderTreeId: string;
}
```

---

## 16. KNOWN ISSUES & TECHNICAL DEBT

1. **Schema mismatch**: Ajv expects `{ title, sharedSteps[...] }` but TS type `GeneratedTestCase` uses `{ title, steps[...] }`. Frontend bridges via mapping. **Impact**: confusing, potential breakage.

2. **Hardcoded owner**: `create-zephyr-testcase.service.ts` → `owner: "JIRAUSER108016"`. If user changes, all new TCs get wrong owner.

3. **In-memory auth**: `jira-session.ts` — lost on restart. Only `.env` persists.

4. **No catalog caching**: Every generation fetches 200 shared steps from Zephyr. Export: 3 catalogs × 200 fetched in parallel (6 API calls). **Impact**: slow, API load.

5. **MCP `analyze_requirements`**: Hardcoded path (`/home/region.cbr.ru/65ldv/p/cleancode2025/back/tes_html_short.html`). `message` param unused. Also reads hardcoded image file `test-pic.png`. **Impact**: broken for anyone but original dev.

6. **History page**: Stub — hardcoded «Тестовая генерация 1» from 20.09.2025. No real data.

7. **TLS disabled globally**: `NODE_TLS_REJECT_UNAUTHORIZED=0` + `rejectUnauthorized: false` in MCP. Required for CBR internal certs.

8. **StepsTable commented out**: In `TestCaseCard.tsx` (Test Cases page), only `ParametersTable` renders.

9. **Export ID fields**: `exportProjectId`, `exportFolderTreeId` exist in form but hidden in UI (commented out Controllers). Managed only via preset Dialog.

10. **Few-shot input always** `""`**: Jira import returns empty `input`. Must fill manually.

11. **Body parser 50MB**: No content-type-specific guard.

12. **No streaming**: LLM responses fully buffered. Long generations → blank spinner.

13. **Unused** `@reduxjs/toolkit` **and** `react-redux`: In `package.json`, Zustand is actual store.

14. **`load-few-shot.utils.ts` unused**: Backend utility for filesystem few-shot loading. Current few-shots embedded in frontend defaults (auto-generated from `qa-boost-back/src/data/few-shot`).

15. **`STATUS_NAMES` commented**: In `shared-steps.service.ts` — query fetches ALL statuses, not filtered.

16. **`bpmn-js`, `react-bpmn`, `mammoth`, `xlsx` as deps**: Unclear if actively used in current UI.

17. **`@hookform/resolvers` 3.3.1 + `react-hook-form` 7.71.2**: Version mismatch potential.

18. **`useFetchTestCasesQuery`**: Custom mutation hook (React Query) rather than query — used for manual trigger in `TestCasesFilters`.

19. **`examples.ts` auto-generated**: File header says "Не редактируйте вручную" — generated from `qa-boost-back/src/data/few-shot`. Changes should go to source data + regeneration script.

20. **SYSTEM_PROMPT duplicated**: Backend (`ai-completion.service.ts`) and frontend (`prompts/constants.ts` DEFAULT_PROMPT) have their own copies. Changes must be synced.

---

## 17. FUTURE PLANS

### From presentation (Слайд 6: «Что дальше»)

- Расширение базы эталонных few-shot примеров — прямо влияет на качество
- История запросов и генераций — rollback, comparison
- Новые общие шаги — если подходящего нет в каталоге, система подсказывает создать ОШ
- Opencode MCP integration — текущие MCP tools → opencode-native tools
- Skills, orchestrators, agents, sub-agents — делегирование задач

### Architectural recommendations

- **Catalog caching**: in-memory TTL 5 min. Saves 3 Zephyr calls per generation, 6 per export.
- **Fix schema mismatch**: align Ajv → `steps` field + discriminator on `type`.
- **Streaming responses** from Sputnik.
- **History**: localStorage prototype → Backend API + persistence.
- **Regenerate all steps**: currently only steps with `comment !== ""` sent to LLM. Allow regeneration of all.
- **Few-shot requirements extraction**: auto-detect from linked Jira issue.
- **Integrate MCP tools** as Express endpoints: HTML parsing, image analysis, CSV import → frontend-accessible.
- **Owner configuration**: make `JIRAUSER108016` configurable via env/preset.
- **Frontend cleanup**: remove unused deps (`@reduxjs/toolkit`, `react-redux`, `bpmn-js`, `mammoth`, `xlsx`).
- **StepsTable enablement**: uncomment in `TestCaseCard.tsx`.
- **Export ID fields**: unhide from UI or remove from form entirely.

---

## 18. TIPS FOR AI AGENTS

### Critical rules

- **Never commit `.env`** — in `.gitignore`.
- **Frontend build BEFORE backend** — front → `qa-boost-back/client/`; back compiles after.
- **Jira auth is in-memory** — `npm run dev` restart loses cookie from API. Use `.env`.
- **Exclude** `.extension/`, `.continue/` — unrelated artifacts.
- **KESL bypass headers** (`x-kl-kesl-ajax-request: "Ajax_Request"`, `x-requested-with: "XMLHttpRequest"`) — CRITICAL for Jira on CBR network. **Never remove.**
- **Yandex Browser User-Agent** in MCP `getTestCaseFromJira` — required by KESL.
- **Few-shot manager uses plain fetch**, not axios — intentional for the Jira import flow.

### Working with the codebase

- AI repair loop: max 3 attempts. Consistent failures → check `SPUTNIK_TOKEN`.
- `moveStep` does NOT reset status — organizational action, not content change.
- `duplicateStep` uses JSON parse/stringify to escape immer proxy.
- Comment key format: `ck(caseId, idx) = "caseId:idx"`. When steps move, key mapping changes.
- `getEnabledExamples()` filters `examples.filter(e => e.enabled)`.
- Preset IDs: format `preset-{name}-{timestamp}-{random}`.
- `SPUTNIK_API_COMPLETIONS` and `SPUTNIK_MODEL` read from env with code defaults — not in `.env.example`.
- `examples.ts` is auto-generated from `qa-boost-back/src/data/few-shot` — don't edit manually.

### When improving the application

- **Catalog caching**: `Map<string, { data, expiry }>`, TTL 5 min.
- **Schema mismatch fix**: Ajv → `steps`, discriminator `type`.
- **History**: localStorage quick prototype → backend persistence.
- **opencode MCP**: `convertHtmlToText`, `generate_test_data_pool` are good candidates for migration.
- **New shared steps**: extend `ai-completion.service.ts` with «detect gap» — if LLM outputs key not in catalog → QA review → auto-create in Zephyr.
- **Sync prompts**: When changing `DEFAULT_PROMPT` in frontend, remember to update `SYSTEM_PROMPT` in backend.
- **`examples.ts` source of truth**: Changes to few-shot defaults should be made in `qa-boost-back/src/data/few-shot` directory, then regenerated.

---

## 19. PRESENTATION REFERENCE

Full talk text: `presentation/текст_выступления.md` (6 слайдов, ~130 lines).

- **Слайд 1**: Вступление — обычный день тестировщика
- **Слайд 2**: Проблема — 3 боли (поиск, качество, порог входа)
- **Слайд 3**: Идея — опыт команды → инструмент
- **Слайд 4**: Демонстрация — полный цикл: config → catalog → few-shot → prompts → generation → editing → regeneration → approval → export
- **Слайд 5**: Эволюция архитектуры — v1 (наивная) → v2 (двухфазная) → v3 (few-shot + Ajv + repair)
- **Слайд 6**: Что дальше — планы по базе few-shot, истории, новым ОШ, opencode MCP, skills/agents

---

## 20. OPENCODE CONFIGURATION

### opencode.json

```json
{
  "$schema": "https://opencode.ai/config.json",
  "instructions": ["AGENTS.md"]
}
```

### Skills (`.opencode/skills/*/SKILL.md`)

| Skill | Description |
|---|---|
| `qa-json-repair` | Ajv schema, validation, repair loop, LLM output parsing |
| `qa-ai-generation` | Sputnik LLM pipeline, few-shot injection, mode prompts |
| `qa-few-shot` | Few-shot examples, Jira import, store, export/import |
| `qa-zephyr-export` | Zephyr export, catalog mapping, hardcoded IDs, KESL headers |
| `qa-catalog` | Shared steps catalog fetching, prompt builder, caching |
| `qa-prompt` | System prompts, mode prompts, regeneration prompt, `/prompts` page |

### Agents

| Agent | File | Description |
|---|---|---|
| `qa-planner` | `.opencode/agents/qa-planner.md` | Subagent for planning improvements across modules |

---

*Generated: 2025-08-05. Last comprehensive audit of codebase.*
