# Модуль 11. DNS через WireGuard

## Мета

Відокремити проблеми **мережі (L3)** від проблем **імен (DNS)**: розуміти, що DNS не входить у протокол WireGuard; налаштовувати `DNS=` у conf, split DNS і перевіряти резолвер macOS та MikroTik.

## Теорія

### DNS ≠ WireGuard

WireGuard:

- тунель, ключі, AllowedIPs, UDP.

DNS:

- окремий сервіс (зазвичай UDP/TCP 53, іноді DoH/DoT);
- клієнт запитує резолвер: «яка IP у `router.home`?»;
- без робочого DNS **ping по IP** може працювати, а `ping router.home` — ні.

Типовий симптом:

```text
ping 10.0.0.254     → OK
ping nas.home       → cannot resolve / unknown host
```

Діагноз: **не ламати WG**, перевіряти DNS.

### Рядок `DNS=` у конфігурації

У `.conf` для `wg-quick` / WireGuard App:

```ini
[Interface]
PrivateKey = ...
Address = 10.0.99.13/32
DNS = 10.0.99.1
```

або

```ini
DNS = 10.0.0.254, 1.1.1.1
```

На macOS `wg-quick` інтегрує DNS через системні механізми (часто `scutil`/resolver config). Це **не** «частина handshake»: тунель може бути UP, а DNS-рядок — порожній або ігнорований App-ом інакше.

### Split DNS

Повна підміна всіх резолверів на VPN-DNS може зламати локальні імена кав’ярні / корпоративний split.

**Split DNS** (ідея):

- запити `*.home` / внутрішні зони → DNS за тунелем (MikroTik `/ip dns`);
- решта → звичайний резолвер ISP/Wi‑Fi.

macOS: домени й resolver dicts видно в `scutil --dns`. WireGuard App і `wg-quick` поводяться дещо по-різному; перевіряйте факт, а не «має бути».

### Локальні імена

На MikroTik:

```routeros
/ip dns static
```

Статичні A-записи (`router.home` → `10.0.0.254`) працюють для клієнтів, які **запитують** цей DNS. Якщо Mac ходить у `8.8.8.8` напряму — static на MT «невидимий».

### Чому IP працює, hostname — ні

1. AllowedIPs/route до `10.0.0.254` є.
2. DNS-запит іде не в той резолвер, або
3. резолвер не знає зону, або
4. UDP/53 до DNS-сервера блокується forward/filter, або
5. macOS кеш / порядок resolver.

### Full-tunnel і DNS

При `AllowedIPs = 0.0.0.0/0` DNS-трафік теж часто йде в тунель — потрібен досяжний DNS **всередині** (наприклад `10.0.99.1` з увімкненим allow-remote-requests) і/або NAT. Інакше: «інтернет ніби є, сайти по імені — ні».

### allow-remote-requests на MikroTik

```routeros
/ip dns print
```

`allow-remote-requests=yes` — DNS-сервер RouterOS відповідає клієнтам (у т.ч. з VPN). Без цього static/cache на MT не обслужить `10.0.99.13`.

**Безпека:** не відкривайте DNS на WAN (`0.0.0.0/0` input UDP 53) — ризик amplifier/abuse. Дозволяйте input accept DNS лише з LAN/VPN subnet.

## Практика

### Крок 1 — зафіксувати мережу окремо від DNS

```bash
sudo wg show
ping -c 2 10.0.99.1
ping -c 2 10.0.0.254
```

Якщо IP fail — модулі 7–8, не DNS.

### Крок 2 — що бачить macOS

```bash
scutil --dns
```

Знайдіть:

- `nameserver[0]`;
- `domain` / `search domain`;
- resolver, пов’язаний з utun/VPN (якщо є).

### Крок 3 — dig / nslookup

```bash
dig router.home
dig @10.0.99.1 router.home
nslookup router.home
nslookup router.home 10.0.99.1
```

Інтерпретація:

| Команда | OK | Fail |
|---------|----|------|
| `dig @10.0.99.1 name` | MT DNS + шлях OK | DNS service / firewall 53 / allow-remote |
| `dig name` (без @) | системний resolver OK | split DNS / порядок / DNS= не застосований |
| `ping IP` OK, dig fail | чисто DNS | |

### Крок 4 — MikroTik DNS

```routeros
/ip dns print
/ip dns static print
```

За потреби (lab, з backup):

- static A для навчального імені;
- `allow-remote-requests=yes` лише з розумінням ACL;
- filter: accept UDP/TCP 53 з `10.0.99.0/24`, **не** з WAN.

### Крок 5 — conf з DNS=

```ini
[Interface]
PrivateKey = ...
Address = 10.0.99.13/32
DNS = 10.0.99.1

[Peer]
PublicKey = ...
Endpoint = ...
AllowedIPs = 10.0.99.0/24, 10.0.0.0/24
PersistentKeepalive = 25
```

Після `wg-quick down` / `up`:

```bash
scutil --dns | head -80
dig @10.0.99.1 router.home
```

### Крок 6 — типовий troubleshooting tree

```text
hostname fail?
  ├─ ping by IP fail → routing/firewall/WG
  └─ ping by IP OK
        ├─ dig @VPN-DNS fail → MT DNS / :53 ACL
        └─ dig @VPN-DNS OK, dig default fail → client resolver / DNS= / App
```

## Результат

- Учень не плутає «тунель мертвий» з «ім’я не резолвиться».
- Уміє читати `scutil --dns`, `dig`, `nslookup` і `/ip dns` на MikroTik.
- Розуміє роль `DNS=` і split DNS.

## Quiz

Після модуля пройдіть quiz: `quizzes/11.json` (або в HTML-курсі).
