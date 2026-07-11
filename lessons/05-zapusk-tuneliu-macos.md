# Модуль 5. Запуск тунелю на macOS

## Мета

Підняти WireGuard-тунель на macOS, відрізнити «інтерфейс up» від «є handshake», перевірити маршрут і ping. Після модуля ви читаєте `wg show` і розумієте utun, endpoint, RX/TX.

## Теорія

### WireGuard App vs `wg-quick`

| Спосіб | Як працює | Коли зручно |
|--------|-----------|-------------|
| **WireGuard App** (App Store) | Імпорт `.conf` / QR, тумблер On/Off, системна інтеграція | Щоденне використання, менше CLI |
| **`wg-quick`** | Скрипт: створює інтерфейс, Address, маршрути з AllowedIPs, up/down | Лабораторії, скрипти, точний контроль, навчання |

Обидва використовують той самий протокол. У курсі CLI корисніший для **діагностики**: ви бачите кожен крок.

Права: `wg-quick up/down` зазвичай потребують `sudo` (маршрути, інтерфейси).

### Що таке `utun`

На macOS віртуальний тунельний інтерфейс часто називається **`utun0`**, `utun1`, …  
Це **не** Ethernet-кабель і не Wi‑Fi — це мережевий інтерфейс ядра, куди ОС віддає пакети, призначені для VPN-маршрутів.

```text
Додаток / ping → маршрут ОС → utunX → WireGuard шифрує → UDP на Endpoint
```

Номер `utun` може змінюватися між підключеннями — орієнтуйтесь на `wg show` і `ifconfig`, не на «завжди utun3».

### Як macOS додає маршрут

Коли `wg-quick` читає:

```ini
AllowedIPs = 10.0.99.0/24
```

він (спрощено) додає маршрут: «мережа `10.0.99.0/24` — через інтерфейс WireGuard».

Тому:
- **AllowedIPs** впливає і на крипто-роутинг WireGuard, і на **таблицю маршрутів** ОС (через wg-quick/App);
- «Тунель увімкнено», але AllowedIPs без цільової мережі → ping у LAN **не** піде в VPN.

### Handshake vs «тунель up»

Критична різниця:

| Стан | Що видно | Що це означає |
|------|----------|----------------|
| Інтерфейс **up** | `utun` є, Address призначено | Локально тунель піднятий |
| **Handshake** є | `wg show`: latest handshake, transfer | Peer відповів, ключі/UDP/path ок |
| Handshake **немає** | sent росте, received 0; handshake never | Endpoint/UDP/firewall/ключі/peer |

**Активний тунель ≠ обов’язково робочий peer.** Завжди перевіряйте handshake і RX/TX, потім ping.

Типова послідовність перевірки:
1. `wg-quick up` без помилок.
2. `sudo wg show` — peer, endpoint, handshake, transfer.
3. `route -n get <vpn-ip>` — чи маршрут через utun.
4. `ping` — чи L3 реально ходить.

## Практика

Передумови:
- валідний `~/.wireguard/lab.conf` (модуль 3);
- peer на MikroTik з вашим public key і `/32` (модуль 4);
- UDP до endpoint не заблокований з вашої поточної мережі.

### Крок 1. Підняти тунель

```bash
sudo wg-quick up ~/.wireguard/lab.conf
```

**Очікуваний вивід (схематично):**
- `[#] ipconfig` / налаштування адрес;
- додавання маршрутів для AllowedIPs;
- без traceback помилок.

Якщо помилка «Address already in use» / interface exists — спочатку `down`, перевірте, чи App уже не тримає той самий тунель.

### Крок 2. Стан WireGuard

```bash
sudo wg show
```

**На що дивитись:**

```text
interface: utunX
  public key: ...
  private key: (hidden)
  listening port: ...

peer: <MIKROTIK_PUBLIC_KEY>
  endpoint: a.b.c.d:51820
  allowed ips: 10.0.99.0/24
  latest handshake: 5 seconds ago    ← головний індикатор
  transfer: 1.23 KiB received, 4.56 KiB sent
  persistent keepalive: every 25 seconds
```

Висновки:
- **handshake кілька секунд/хвилин тому** + received > 0 → крипто-шлях живий;
- **handshake відсутній**, sent > 0, received = 0 → пакети йдуть «у порожнечу» (endpoint, firewall, peer, ключі);
- **немає peer** у виводі → конфіг не підхопився або інший interface.

### Крок 3. Перевірити маршрут до VPN-шлюза

```bash
route -n get 10.0.99.1
```

**Очікувано:** `interface: utunX` (або gateway, пов’язаний із VPN), а не ваш звичайний Wi‑Fi default route для цієї адреси.

Якщо маршрут іде в `en0` / домашній router — AllowedIPs/wg-quick не направили `10.0.99.1` у тунель.

### Крок 4. Ping

```bash
ping -c 3 10.0.99.1
```

**Очікувано:** відповіді від адреси WG на MikroTik (якщо address на інтерфейсі є і firewall дозволяє ICMP input/forward за вашою політикою).

Інтерпретація:
- handshake є, ping fail → часто firewall/ICMP/address, не «WireGuard зламаний»;
- handshake немає, ping fail → спочатку лагодити path/ключі/peer.

### Крок 5. Відключення

```bash
sudo wg-quick down ~/.wireguard/lab.conf
```

**Очікувано:** інтерфейс зникає, маршрути AllowedIPs прибрані. Перевірка:

```bash
sudo wg show
route -n get 10.0.99.1
```

Після down `wg show` порожній (або без вашого peer), маршрут до `10.0.99.1` більше не через utun.

### Крок 6. (Опційно) Порівняти з App

Імпортуйте той самий `.conf` у WireGuard App, увімкніть тумблер, знову `sudo wg show` і `ping`. Не тримайте **одночасно** App і wg-quick на одному й тому ж conf — конфлікт інтерфейсів.

## Результат

Учень бачить і інтерпретує:
- інтерфейс **utun**;
- **endpoint**;
- **handshake**;
- **RX/TX** (received/sent);
- маршрут через VPN (`route -n get`);
- вміє `wg-quick up` / `down` і не плутає «up» з «handshake є».

## Quiz

Після модуля пройдіть quiz: `quizzes/05.json` (або в HTML-курсі).
