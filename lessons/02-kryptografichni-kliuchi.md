# Модуль 2. Криптографічні ключі

## Мета

Навчитися генерувати, перевіряти та безпечно зберігати ключі WireGuard: PrivateKey, PublicKey і PresharedKey. Після модуля private key ніколи не потрапляє в Git, чати чи публічну документацію.

## Теорія

### Три типи матеріалу в WireGuard

| Параметр | Хто бачить | Навіщо |
|----------|------------|--------|
| **PrivateKey** | Тільки власник інтерфейсу/пристрою | Підпис і розшифрування «своєї» сторони |
| **PublicKey** | Peer, адмін, документація peers | Ідентифікація сторони: «цей peer — ось цей public key» |
| **PresharedKey** (PSK) | Обидві сторони тунелю (секрет) | Додатковий спільний секрет (defense in depth / post-quantum hygiene) |

WireGuard **не використовує** логіни/паролі. Якщо хтось має ваш PrivateKey — він **є** вами для peer, який довіряє відповідному PublicKey.

### PrivateKey

- Генерується локально (`wg genkey`).
- **Ніколи** не копіюється в Telegram, email, GitHub, Notion «для зручності», скріншоти, тікети.
- На сервері (MikroTik) private key живе на **інтерфейсі** WireGuard; на клієнті — у `.conf` секції `[Interface]`.
- Компрометація private key = **негайна ротація**: нова пара, оновити peer, старий peer вимкнути.

### PublicKey

- Обчислюється з private: `echo '<private>' | wg pubkey`.
- Саме public key клієнта ви вставляєте в peer на MikroTik.
- Саме public key MikroTik (сервера) ви вставляєте в `[Peer]` на Mac.
- Public key **можна** передавати: це не секрет у класичному сенсі, але його не варто плутати з private.

Зв’язок:

```text
PrivateKey  ──wg pubkey──►  PublicKey
     │                          │
  тримати в секреті      віддати peer / admin
```

Перевірка відповідності: якщо з вашого private не виходить той public, який записаний у peer — handshake **не** буде, незалежно від firewall.

### PresharedKey

- Опційний спільний секрет (`wg genpsk`).
- Має бути **однаковий** з обох боків (клієнт і peer на роутері).
- Це **теж секрет** — поводьтеся як із private key (права файлів, не в Git).
- Без PSK WireGuard працює; PSK підсилює криптографічний профіль пари peers.

### Права файлів: 600 і 700

На macOS/Linux:

| Об’єкт | Права | Значення |
|--------|-------|----------|
| Файл із private key / `.conf` | **600** (`rw-------`) | Читає/пише лише власник |
| Каталог для ключів | **700** (`rwx------`) | Лише власник заходить у теку |

Навіщо:
- інші локальні користувачі не читають ключі;
- звичка «секрет = вузькі права» зменшує випадковий витік;
- у Git все одно **не** коміть `.conf` з PrivateKey — навіть з 600.

### Де зберігати

Рекомендована модель для курсу:

```text
~/.wireguard/          # поза проєктом Git
  lab.conf             # 600
  keys/
    client.key         # 600 — private
    client.pub         # public (можна окремо)
```

- **Поза** репозиторієм `Learning_course_WireGuard` і будь-яким shared clone.
- Backup ключів — окремий захищений носій/менеджер секретів, не «архів у iCloud у відкритому вигляді».
- У документації курсу — **плейсхолдери**: `PrivateKey = <CLIENT_PRIVATE_KEY>`.

### Один пристрій — одна пара

Не використовуйте **один** PrivateKey на Mac, iPhone і ноутбуці:
- складно відкликати один пристрій;
- важче аудитити «хто online»;
- на MikroTik peer зазвичай прив’язаний до `/32` адреси — конфлікти адрес і плутанина.

## Практика

Усі команди — на macOS. Створюємо **навчальну** пару ключів (не продакшен).

### Крок 1. Захищена папка

```bash
mkdir -p ~/.wireguard/keys
chmod 700 ~/.wireguard
chmod 700 ~/.wireguard/keys
```

**Очікувано:** каталоги існують; `ls -ld ~/.wireguard ~/.wireguard/keys` показує `drwx------`.

### Крок 2. Згенерувати private key

```bash
umask 077
wg genkey | tee ~/.wireguard/keys/lab-client.key | wg pubkey > ~/.wireguard/keys/lab-client.pub
chmod 600 ~/.wireguard/keys/lab-client.key
chmod 600 ~/.wireguard/keys/lab-client.pub
```

**Що відбувається:**
1. `wg genkey` — новий private key (один рядок base64).
2. `tee` — зберігає private у файл і одночасно передає в `wg pubkey`.
3. `wg pubkey` — пише відповідний public key у `.pub`.

**Перевірка прав:**

```bash
ls -l ~/.wireguard/keys/
```

Очікувано: `-rw-------` для файлів ключів.

### Крок 3. Перевірити відповідність

```bash
wg pubkey < ~/.wireguard/keys/lab-client.key
cat ~/.wireguard/keys/lab-client.pub
```

Обидва рядки **мають збігатися**. Якщо ні — помилка в пайплайні або пошкоджений файл.

### Крок 4. Показати лише public (без витоку private)

```bash
cat ~/.wireguard/keys/lab-client.pub
```

Саме цей рядок можна безпечно передати адміну MikroTik для створення peer.  
**Не** робіть `cat lab-client.key` у shared screen / лог сесії.

### Крок 5. Опційно: PresharedKey

```bash
wg genpsk | tee ~/.wireguard/keys/lab-client.psk
chmod 600 ~/.wireguard/keys/lab-client.psk
```

PSK — спільний секрет; зберігайте як private.

### Крок 6. Переконатися, що ключі поза Git

```bash
# з кореня навчального репозиторію
git status
# не повинно з’являтися ~/.wireguard — це home, не workspace
```

Якщо колись скопіюєте `.conf` у проєкт — додайте в `.gitignore` і **не** комітьте історію з секретами.

## Результат

Учень:
- розрізняє PrivateKey, PublicKey і PresharedKey;
- генерує пару через `wg genkey` / `wg pubkey` і опційно `wg genpsk`;
- виставляє `700` на каталоги та `600` на файли;
- перевіряє, що public відповідає private;
- зберігає ключі **поза Git** і не світить private в чатах.

## Quiz

Після модуля пройдіть quiz: `quizzes/02.json` (або в HTML-курсі).
