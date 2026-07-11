# Модуль 3. Конфігурація WireGuard

## Мета

Навчитися читати й складати клієнтський `.conf`: розрізняти `[Interface]` і `[Peer]`, розуміти Address, Endpoint, AllowedIPs і PersistentKeepalive. Після модуля ви пояснюєте кожен рядок мінімального конфігу.

## Теорія

### Файл конфігурації

Типовий клієнтський файл (macOS / `wg-quick`):

```ini
[Interface]
PrivateKey =
Address =

[Peer]
PublicKey =
Endpoint =
AllowedIPs =
PersistentKeepalive =
```

Це **не** «логін-форма». Кожен параметр має мережеве або криптографічне значення.

### `[Interface]` — «я»

Секція описує **локальну** сторону тунелю (ваш Mac).

| Параметр | Роль |
|----------|------|
| **PrivateKey** | Ваш секрет. Відповідає public key, який peer на MikroTik знає як «цей клієнт» |
| **Address** | VPN-адреса інтерфейсу, напр. `10.0.99.13/32`. Це IP **всередині** тунельної мережі |
| **DNS** (опційно) | Резолвер після підняття тунелю; WireGuard сам DNS не «є» — це зручність wg-quick/App |
| **ListenPort** (рідко на клієнті) | Локальний UDP-порт; зазвичай не задають road-warrior клієнту |

**Address** — це не Endpoint і не LAN-адреса MikroTik. Це ваш ідентифікатор у VPN-підмережі (у курсі часто `10.0.99.0/24`, клієнт `.13`).

Маска `/32` на клієнті звична: «лише ця одна адреса — моя».

### `[Peer]` — «той, з ким з’єднуюсь»

Секція описує **віддалену** сторону (MikroTik або інший peer).

| Параметр | Роль |
|----------|------|
| **PublicKey** | Public key **серверного** WireGuard interface на MikroTik (не ваш client public!) |
| **Endpoint** | Куди слати UDP: `public-ip:51820` або `hostname:51820` |
| **AllowedIPs** | Які IP (з погляду **клієнта**) «належать» цьому peer: і **крипто-маршрутизація**, і підказка для системних маршрутів (wg-quick) |
| **PersistentKeepalive** | Інтервал (сек) keepalive UDP, часто `25`, щоб NAT не «забув» сесію |
| **PresharedKey** (опційно) | Той самий PSK, що й на peer MikroTik |

### Різниця: адреса інтерфейсу vs AllowedIPs

Це найчастіша плутанина:

```text
Address = 10.0.99.13/32
    → «Хто я у VPN-мережі»

AllowedIPs = 10.0.99.0/24
    → «Які пакети відправляти в цей peer / шифрувати до нього»
```

- Якщо `AllowedIPs` занадто вузький — ви не дійдете до потрібних LAN.
- Якщо `0.0.0.0/0` — full-tunnel: майже весь IPv4 піде в peer (потрібен NAT/маршрут на роутері).
- На **MikroTik** у peer є `allowed-address` — симетрична ідея з боку сервера (які IP клієнт може «представляти»). Для одного road-warrior зазвичай **`/32` клієнта**.

### Endpoint

```ini
Endpoint = public-ip:51820
```

- `public-ip` — адреса, досяжна **з інтернету** (WAN MikroTik або порт-форвард на UDP 51820).
- Порт має збігатися з `listen-port` на `/interface wireguard`.
- З дому «всередині LAN» інколи працює local IP роутера — але зовнішній тест (mobile hotspot) потребує саме **публічного** endpoint.

### PersistentKeepalive

За клієнтом часто стоїть NAT (домашній роутер, мобільний оператор). Без періодичних вихідних UDP-пакетів mapping може зникнути, і MikroTik «не знає», куди слати відповідь.

`PersistentKeepalive = 25` — типова практика для **ініціатора** (ноутбук/телефон за NAT). На сервері (стабільний public IP) keepalive часто не обов’язковий.

### Мінімальний робочий приклад (навчальний)

Плейсхолдери замість секретів:

```ini
[Interface]
PrivateKey = <CLIENT_PRIVATE_KEY>
Address = 10.0.99.13/32

[Peer]
PublicKey = <MIKROTIK_WG_PUBLIC_KEY>
Endpoint = public-ip:51820
AllowedIPs = 10.0.99.0/24
PersistentKeepalive = 25
```

Читання рядків:
1. Я — `10.0.99.13` у тунелі.
2. Peer — MikroTik з відомим public key.
3. UDP йде на `public-ip:51820`.
4. У тунель ідуть пакети до `10.0.99.0/24` (сама VPN-мережа; для LAN додасте інші підмережі в AllowedIPs — модуль 6).
5. Кожні 25 с — keepalive.

## Практика

### Крок 1. Створити мінімальний конфіг

```bash
umask 077
cat > ~/.wireguard/lab.conf << 'EOF'
[Interface]
PrivateKey = <CLIENT_PRIVATE_KEY>
Address = 10.0.99.13/32

[Peer]
PublicKey = <MIKROTIK_WG_PUBLIC_KEY>
Endpoint = public-ip:51820
AllowedIPs = 10.0.99.0/24
PersistentKeepalive = 25
EOF
chmod 600 ~/.wireguard/lab.conf
```

Замініть плейсхолдери **локально** (редактор), не вставляючи private key у навчальний репозиторій.

### Крок 2. Підставити реальний private з файлу ключів (без виводу в термінал-історію shared)

```bash
# приклад обережної підстановки — робіть свідомо
# sed / редактори: вставте private лише у ~/.wireguard/lab.conf
```

Або вручну: відкрийте `~/.wireguard/lab.conf`, вставте:
- PrivateKey з `~/.wireguard/keys/lab-client.key`
- PublicKey MikroTik (з `/interface wireguard print` — public-key інтерфейсу)
- Endpoint — ваш public IP або DNS

### Крок 3. Переглянути файл із прихованим PrivateKey

```bash
grep -v '^PrivateKey' ~/.wireguard/lab.conf
# або:
sed 's/^PrivateKey = .*/PrivateKey = <hidden>/' ~/.wireguard/lab.conf
```

**Очікувано:** видно Address, Peer, Endpoint, AllowedIPs, Keepalive — без сирого private. Саме такий вигляд підходить для скрінів і SESSION_LOG.

### Крок 4. Сам собі «поясни кожен рядок»

Пройдіться вголос або в нотатках:
- Чому Address `/32`, а AllowedIPs `/24`?
- Чий PublicKey у `[Peer]`?
- Чи endpoint досяжний з тієї мережі, звідки ви тестуєте?

Поки **не** піднімайте тунель, якщо peer на MikroTik ще не створений (модуль 4–5) — спочатку конфіг має бути **зрозумілим**.

## Результат

Учень:
- читає `.conf` і пояснює кожен параметр;
- відрізняє локальний `[Interface]` від віддаленого `[Peer]`;
- розуміє різницю Address vs AllowedIPs vs Endpoint;
- має мінімальний навчальний конфіг з `10.0.99.13/32` і вміє показувати його без витоку PrivateKey.

## Quiz

Після модуля пройдіть quiz: `quizzes/03.json` (або в HTML-курсі).
