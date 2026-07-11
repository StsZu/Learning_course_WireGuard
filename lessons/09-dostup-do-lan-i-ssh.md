# Модуль 9. Доступ до LAN і SSH

## Мета

Отримати **безпечний адміністративний доступ** до Mac і/або MikroTik через WireGuard **без** відкриття SSH-порту в публічний інтернет. Розуміти, що VPN — це шлях, а SSH — окремий сервіс.

## Теорія

### Два різні шари

```text
[ WireGuard ]  →  мережевий шлях (L3 tunnel, AllowedIPs, firewall forward)
[ SSH / Winbox / HTTPS ]  →  сервіс поверх шляху (порт, auth, binding)
```

- WireGuard key ≠ SSH key.
- Handshake WireGuard **не** означає, що `sshd` слухає або приймає ваш ключ.
- Доступ до LAN-хоста по ICMP (`ping`) не гарантує доступ до TCP/22.

### WireGuard path vs SSH service

| Перевірка | Успіх означає |
|-----------|----------------|
| `sudo wg show` + handshake | Тунель живий |
| `ping 10.0.99.x` / LAN IP | L3 reachability |
| `nc -vz 10.0.99.x 22` / `ssh` | Сервіс SSH доступний і відповідає |
| Login по ключу | `authorized_keys` + права + User |

### Різні ключі

- **WireGuard**: `PrivateKey` / `PublicKey` у conf і `/interface wireguard peers`.
- **SSH**: `~/.ssh/id_ed25519` (+ `.pub`), на сервері `~/.ssh/authorized_keys`.

Ніколи не «перевикористовуйте» WG private key як SSH і навпаки — різні протоколи, різні формати, різна модель загроз.

### macOS Remote Login

SSH на Mac = **System Settings → General → Sharing → Remote Login** (або `systemsetup`/launchd `ssh`).

Без Remote Login:

- WireGuard до Mac може працювати;
- `ssh user@10.0.99.x` — connection refused / timeout (залежно від firewall).

Перевірка порту:

```bash
# на Mac-сервері
sudo lsof -iTCP:22 -sTCP:LISTEN
# або
nc -vz 127.0.0.1 22
```

### Firewall і binding

- На MikroTik: input/forward для TCP 22 **лише** з VPN-підмережі (або admin list), не з `0.0.0.0/0` на WAN.
- На macOS: Application Firewall / pf — дозволити Remote Login з VPN-інтерфейсу за потреби.
- Ідеал: SSH **не** слухає на публічному WAN; доступ лише через WG IP.

### Авторизація SSH

1. Згенерувати ed25519 (окремо від WG).
2. Public → `~/.ssh/authorized_keys` на цілі (`chmod 700 ~/.ssh`, `600 authorized_keys`).
3. Підключення: `ssh -i ~/.ssh/id_ed25519 user@10.0.99.13` (WG IP цілі).
4. Після стабільної роботи ключа — вимкнути парольний вхід (`PasswordAuthentication no`) як окремий hardening-крок; не блокуйте себе до перевірки ключа.

### MikroTik management через VPN

Типово:

```bash
ssh admin@10.0.99.1
```

або Winbox/WebFig на WG-адресу роутера — якщо сервіси дозволені з VPN subnet у `/ip service` і filter input.

Не відкривайте `22`/`8291` на WAN «на всяк випадок», якщо є робочий WireGuard.

### Безпекова модель курсу

```text
Internet ──UDP 51820 only──► MikroTik
                │
           WireGuard peers
                │
     admin SSH/Winbox only from 10.0.99.0/24
```

Мета: **жодного** management-порту, свідомо виставленого в інтернет.

## Практика

### Частина A — LAN reachability через WG

Передумова: split-tunnel з LAN у `AllowedIPs`, forward WG→LAN на MT.

```bash
sudo wg-quick up ~/.wireguard/lab.conf
sudo wg show
ping -c 3 10.0.99.1
ping -c 3 10.0.0.254
ping -c 3 10.0.0.2
ping -c 3 10.0.0.4
```

Успіх Lab 4: усі потрібні LAN-хости відповідають **через тунель** (перевірити `route -n get`).

### Частина B — Remote Login на macOS (ціль)

На Mac, до якого підключаєтесь:

1. Увімкнути Remote Login.
2. Дозволити потрібних користувачів.
3. Перевірити listen на 22.

```bash
sudo systemsetup -getremotelogin   # за наявності
sudo lsof -iTCP:22 -sTCP:LISTEN
```

### Частина C — SSH keys

На клієнті (адмінський Mac):

```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_wg_lab -C "wg-lab-admin"
chmod 600 ~/.ssh/id_ed25519_wg_lab
```

На сервері (цільовий Mac):

```bash
mkdir -p ~/.ssh
chmod 700 ~/.ssh
# додати вміст id_ed25519_wg_lab.pub у authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

### Частина D — підключення через WireGuard IP

```bash
# з клієнта, тунель UP
ssh -i ~/.ssh/id_ed25519_wg_lab user@10.0.99.13
# або MikroTik:
ssh admin@10.0.99.1
```

Перевірка, що **не** йдете в публічний IP:

```bash
# має бути WG/LAN адреса, не WAN
ssh -v user@10.0.99.13 2>&1 | head
```

### Частина E — заборонити «SSH в інтернет» (аудит)

На MikroTik:

```routeros
/ip service print
/ip firewall filter print where chain=input
```

Переконайтесь: немає accept TCP 22 (або Winbox) з WAN/`0.0.0.0/0` без жорсткої потреби. Доступ management — з VPN subnet.

### Частина F (опційно) — вимкнути паролі SSH

Лише після успішного входу по ключу. На macOS/`sshd_config` — окрема процедура з локальним console fallback.

## Результат

- Є робочий шлях WireGuard до LAN і/або WG IP цілі.
- SSH працює **через VPN IP**, ключі WG і SSH розділені.
- Management не залежить від відкритого SSH на публічному інтерфейсі.

## Quiz

Після модуля пройдіть quiz: `quizzes/09.json` (або в HTML-курсі).
