# Модуль 7. Firewall і NAT на MikroTik

## Мета

Навчитися відрізняти проблему **handshake** від проблеми **доступу до LAN**, і налаштовувати (або аудитити) firewall/NAT так, щоб WireGuard працював передбачувано:

- UDP `51820` доходить до RouterOS (`chain=input`);
- VPN-клієнт може ходити в LAN (`chain=forward`);
- full-tunnel (інтернет через MikroTik) коректно проходить NAT;
- порядок правил і interface list не «з’їдають» трафік.

## Теорія

### Що WireGuard робить, а що — firewall

WireGuard шифрує й доставляє пакети між peers. Він **не** відкриває порти в firewall і **не** створює NAT сам по собі. Після handshake трафік з’являється на інтерфейсі `wg*` і далі обробляється звичайними правилами RouterOS:

```text
Internet UDP:51820 → input (дозвіл WireGuard)
      ↓
  peer handshake OK
      ↓
  encrypted → decrypted on wg*
      ↓
  forward / routing / NAT
```

Типова помилка: «тунель піднявся» (є handshake), але `ping` до `10.0.0.x` не йде — це вже **forward/filter/route**, не ключі.

### 1. Input: дозволити UDP до самого MikroTik

Щоб peer міг встановити handshake, RouterOS має приймати **вхідний** UDP на порт WireGuard (за замовчуванням `51820`):

```text
chain=input
protocol=udp
dst-port=51820
action=accept
```

Без цього правила (або якщо вище стоїть `drop`/`reject` для input) клієнт часто бачить:

- `sent > 0`, `received = 0`;
- handshake відсутній або «давній» / ніколи не оновлюється.

Рекомендації:

- коментувати правило: `WireGuard listen`;
- за можливості обмежувати `in-interface-list=WAN` (або конкретний WAN), щоб не відкривати порт «звідусіль» без потреби на внутрішніх інтерфейсах;
- не плутати **input** (трафік *до* роутера) з **forward** (трафік *через* роутер).

### 2. Forward: VPN-підмережа → LAN

Після розшифрування пакет з адреси peer (наприклад `10.0.99.13`) іде в LAN (`10.0.0.0/24`). Це **forward**:

```text
chain=forward
src-address=10.0.99.0/24
dst-address=10.0.0.0/24
action=accept
```

Може знадобитися і зворотний напрямок (відповіді, або ініціація з LAN до VPN-клієнта):

```text
chain=forward
src-address=10.0.0.0/24
dst-address=10.0.99.0/24
action=accept
```

Або connection-state:

```text
chain=forward
connection-state=established,related
action=accept
```

(часто вже є в базовому наборі; нове — лише для **new** з VPN.)

Мінімальний принцип: дозволити **лише потрібні** підмережі й сервіси, а не «все з wg* у будь-який dst».

### 3. NAT для full-tunnel

Якщо на macOS:

```ini
AllowedIPs = 0.0.0.0/0
```

то інтернет-трафік іде через тунель, виходить з MikroTik у WAN і **має** мати source NAT (masquerade), інакше відповіді з інтернету не повернуться:

```text
chain=srcnat
src-address=10.0.99.0/24
out-interface-list=WAN
action=masquerade
```

Для **split-tunnel** (тільки `10.0.0.0/24`, `10.0.99.0/24`) NAT для «звичайного» доступу до LAN часто **не** потрібен — достатньо маршрутизації й forward. NAT потрібен, коли VPN-клієнт «маскується» під WAN MikroTik (full-tunnel / вихід в інтернет).

### 4. Порядок правил важливіший за коментарі

RouterOS обходить filter **згори вниз** і застосовує **перше** збіжне правило. Типові пастки:

| Ситуація | Наслідок |
|----------|----------|
| Загальний `drop` у input вище UDP 51820 | Немає handshake |
| `drop` forward для «не LAN» вище accept з WG | Ping до LAN «німий» |
| Правило accept є, але `disabled=yes` | Лічильники не ростуть |
| Accept лише для `in-interface=ether1`, а WAN — `pppoe-out1` | UDP не потрапляє в правило |
| Interface list WAN не містить реального WAN | NAT/filter «не чіпає» потрібний трафік |

Правило: **спочатку специфічні accept**, потім загальні drop; після зміни — дивитись `print stats`.

### 5. Interface list

Багато шаблонів MikroTik використовують `LAN` / `WAN` lists:

```routeros
/interface list member print
```

Перевірте:

- `wg*` або bridge LAN — у списках, які очікують forward-правила;
- WAN-інтерфейс(и) — у `WAN` для NAT і input з інтернету.

### 6. Handshake vs LAN access (діагностична матриця)

| Спостереження | Ймовірна зона |
|---------------|---------------|
| Немає latest handshake | input UDP, endpoint, ключі, NAT/CGNAT на шляху |
| Handshake є, ping WG IP роутера OK, LAN fail | forward, route, AllowedIPs на клієнті |
| Ping LAN OK, інтернет через тунель fail | NAT srcnat, default route, DNS |
| Лічильники input UDP 0 | пакет не доходить (провайдер, порт, wrong public IP) |
| Лічильники input UDP ростуть, peer received=0 | не той public key / peer, wrong allowed-address |

## Практика

### Крок 0 — backup (обов’язково перед змінами)

```routeros
/system backup save name=pre-wg-fw-YYYYMMDD
/export verbose file=pre-wg-fw-YYYYMMDD
```

### Крок 1 — read-only аудит filter

```routeros
/ip firewall filter print detail
/ip firewall filter print stats
```

Знайдіть (або зафіксуйте відсутність):

1. `chain=input` + `udp` + `dst-port=51820` (або ваш listen-port);
2. правила `forward` для VPN subnet;
3. загальні `drop`/`reject` **вище** потрібних accept.

### Крок 2 — аудит NAT

```routeros
/ip firewall nat print detail
/ip firewall nat print stats
```

Для full-tunnel перевірте masquerade/srcnat з `src-address` VPN-підмережі на WAN.

### Крок 3 — interface list

```routeros
/interface list member print
/interface print
```

### Крок 4 — зіставити з клієнтом

На macOS (тунель увімкнено):

```bash
sudo wg show
ping -c 3 10.0.99.1
ping -c 3 10.0.0.254
```

Інтерпретація:

- немає handshake → спочатку **input** / endpoint / ключі;
- є handshake, WG IP OK, LAN fail → **forward** / AllowedIPs / routes;
- full-tunnel, LAN OK, «інтернет мертвий» → **NAT** / default route.

### Крок 5 (опційно) — мінімальні accept-правила

Лише якщо аудит показав відсутність і є дозвіл на зміну. Приклад імен — під вашу схему:

```routeros
/ip firewall filter add chain=input protocol=udp dst-port=51820 action=accept comment="WireGuard listen" place-before=0
/ip firewall filter add chain=forward src-address=10.0.99.0/24 dst-address=10.0.0.0/24 action=accept comment="WG to LAN"
```

Після додавання — знову `print stats` під час `ping` з клієнта: **packets** мають рости на відповідному правилі.

### Крок 6 — full-tunnel NAT (лише якщо потрібен)

```routeros
/ip firewall nat add chain=srcnat src-address=10.0.99.0/24 out-interface-list=WAN action=masquerade comment="WG full-tunnel"
```

Перевірка: з Mac `AllowedIPs = 0.0.0.0/0`, відкрити `https://ifconfig.me` / `curl ifconfig.me` — IP має бути публічною адресою дому.

## Результат

- Ви розрізняєте **input (handshake)** і **forward (доступ до LAN)**.
- Умієте read-only аудитити filter, nat і interface list.
- Розумієте, коли потрібен masquerade для full-tunnel.
- Знаєте, що порядок правил визначає поведінку, а не «намір у коментарі».

## Quiz

Після модуля пройдіть quiz: `quizzes/07.json` (або в HTML-курсі).
