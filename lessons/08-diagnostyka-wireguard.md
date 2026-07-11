# Модуль 8. Діагностика WireGuard

## Мета

Опанувати **семирівневу** методику діагностики: не перебирати команди навмання, а ізолювати шар несправності — від відсутності `wg` на Mac до пакетного sniffer на MikroTik.

## Теорія

### Принцип

WireGuard «падає» рідко «взагалі»; частіше ламається **один шар**:

```text
інструменти → конфіг → маршрут → handshake → peer MT → firewall → sniffer
```

Йдіть **зверху вниз**. Не починайте зі sniffer, якщо ще не перевірили ключі й endpoint.

### Рівень 1 — інструменти

На macOS:

```bash
command -v wg
command -v wg-quick
wg --version
```

Якщо `wg` немає — App / brew / CLI не встановлені коректно. Без інструментів немає об’єктивного `wg show`.

### Рівень 2 — конфіг

Перевірте **по рядках** (private key у термінал/чат не копіювати):

| Параметр | Що перевірити |
|----------|----------------|
| `PrivateKey` (Interface) | Пара до public, який стоїть у peer на MikroTik |
| `PublicKey` (Peer) | Public **сервера** (MikroTik wireguard interface), не peer-сусіда |
| `Endpoint` | Актуальний public IP/DNS + порт `51820` (або ваш) |
| `Address` | Унікальна `/32` у VPN-підмережі, без дубля з іншими peers |
| `AllowedIPs` | Відповідає цілі (split/full); не конфліктує з локальною мережею |
| `PersistentKeepalive` | Часто `25` за NAT/CGNAT на клієнті |

На MikroTik peer:

- `public-key` = public клієнта;
- `allowed-address` зазвичай `/32` tunnel IP клієнта (для road-warrior);
- один tunnel IP — **один** peer.

### Рівень 3 — маршрут

```bash
route -n get 10.0.99.1
route -n get 10.0.0.254
route -n get 8.8.8.8
```

Питання: чи пакет іде в `utun` (VPN), чи в звичайний Wi‑Fi/Ethernet gateway?

- split-tunnel: LAN/VPN-префікси → utun; `8.8.8.8` → звичайний default;
- full-tunnel: майже все → utun (крім endpoint exception, який додає wg-quick).

### Рівень 4 — handshake

```bash
sudo wg show
```

Дивіться:

- `latest handshake` — секунди/хвилини тому (добре) чи відсутній;
- `transfer` — sent / received;
- `endpoint` — чи збігається з очікуваним.

### Рівень 5 — peer на MikroTik

```routeros
/interface wireguard print detail
/interface wireguard peers print detail
/ip address print detail where interface~"wg"
```

Перевірте: peer `enabled`, правильний public key, `current-endpoint` після спроби клієнта, `last-handshake`, RX/TX, `allowed-address` без перетину з іншим peer.

### Рівень 6 — firewall counters

```routeros
/ip firewall filter print stats detail
/ip firewall nat print stats
```

Під час `ping` / `wg-quick up` лічильники **потрібного** правила мають рости. Якщо accept для UDP 51820 = 0 при активних спробах — пакет не доходить або правило не матчиться.

### Рівень 7 — пакетний аналіз

```routeros
/tool sniffer quick port=51820
```

Бачите UDP на listen-port з публічного IP клієнта? Тоді L3/L4 до роутера є; шукайте ключі/peer/config. Не бачите — проблема **до** RouterOS (NAT провайдера, wrong IP, блокування UDP, клієнт не шле).

### Типові сценарії

#### 1. `sent > 0`, `received = 0`

Клієнт шле, відповіді немає.

Можливі причини: закритий input UDP, невірний endpoint/порт, peer disabled, wrong public key на MT, фільтр провайдера, «тихий» drop.

Дії: рівні 2 → 4 → 5 → 6 → 7.

#### 2. Handshake є, ping не працює

Крипто OK, data path — ні.

Можливі: AllowedIPs без цілі, немає маршруту, firewall forward drop, wrong Address на інтерфейсі, ICMP блокується (рідше для WG IP).

Дії: `route -n get`, `ping` WG gateway, forward stats.

#### 3. Ping WireGuard IP OK, LAN — ні

Тунель живий, **доступ до LAN** зламаний.

Можливі: AllowedIPs без LAN prefix, немає route на MT, forward drop WG→LAN, host firewall на цілі.

#### 4. LAN по IP OK, DNS — ні

Мережа ≠ імена. Див. модуль 11: `DNS=` у conf, split DNS, `scutil --dns`.

#### 5. Вдома працює, через mobile hotspot — ні

Локальний тест ≠ інтернет-вхід.

Можливі: endpoint = private IP (працює лише в LAN), CGNAT/блок UDP у мобільного оператора, hairpin/NAT, firewall input лише з певного інтерфейсу.

Lab 3 курсу спеціально ловить цей клас.

#### 6. Один peer працює, другий — конфлікт

Однакова `allowed-address` / той самий tunnel IP / скопійований private key на двох пристроях.

Правило: **один peer = один пристрій = один `/32`**.

#### 7. Overlapping subnets

Дім `192.168.0.0/24` і клієнт у кав’ярні теж `192.168.0.0/24` + AllowedIPs LAN — маршрути «з’їдають» локальну мережу або навпаки.

Рішення: унікальні префікси вдома, або вужчі AllowedIPs, або policy routing (складніше).

### Чеклист «не навмання»

1. Чи є `wg` / чи піднятий інтерфейс?
2. Чи conf синтаксично й криптографічно узгоджений з peer?
3. Чи маршрут до цілі йде в utun?
4. Чи є свіжий handshake і received > 0?
5. Чи peer на MT enabled і з правильним key/IP?
6. Чи ростуть firewall counters на accept?
7. Чи sniffer бачить UDP 51820?

## Практика

### Вправа A — повний прохід шарів (read-only)

1. Рівень 1–2: інструменти + перегляд conf (приховати PrivateKey).
2. `sudo wg-quick up …` → `sudo wg show`.
3. `route -n get` для WG gateway, LAN host, `8.8.8.8`.
4. На MT: peers detail + filter stats.
5. Зафіксувати в нотатці: який **перший** шар failed (або all green).

### Вправа B — симуляція сценаріїв (навчання)

Не ламайте prod без backup. У lab-середовищі по черзі:

| Дія | Очікуваний шар fail |
|-----|---------------------|
| Невірний Endpoint порт | handshake / sniffer |
| Peer disabled на MT | sent>0 received=0 |
| Прибрати LAN з AllowedIPs | route; LAN ping fail |
| Drop forward WG→LAN | handshake OK, LAN fail |

Після кожної — пройти рівні 1–7 і записати «діагноз до зміни / після».

### Вправа C — зовнішній tunnel (hotspot)

1. Від’єднатись від домашнього Wi‑Fi.
2. Увімкнути mobile hotspot.
3. Підняти той самий conf.
4. Порівняти з локальним PASS/FAIL (як у Lab 3).

## Результат

Учень не «тицяє» випадкові команди: ізолює шар, зіставляє з типовим сценарієм і перевіряє гіпотезу counters/sniffer/route.

## Quiz

Після модуля пройдіть quiz: `quizzes/08.json` (або в HTML-курсі).
