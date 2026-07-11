# Модуль 13. Лабораторні роботи

## Мета

Закріпити модулі 1–12 на восьми labs з **чіткими чеклистами** і критеріями успіху. Працювати з backup, не викладати private keys у Git/чати.

Загальні правила для всіх labs:

- [ ] Перед змінами на MikroTik: `/system backup save` + `/export verbose`
- [ ] Private keys лише локально, права `600` / каталог `700`
- [ ] Фіксувати PASS/FAIL і короткий висновок (можна в `SESSION_LOG.md`)
- [ ] Rollback-план відомий до risky step

------

## Lab 1 — створення ключів

### Мета

Створити навчальну private/public пару, перевірити відповідність і права файлів.

### Чеклист

- [ ] Створено захищений каталог поза Git (напр. `~/.wireguard/lab/`), `chmod 700`
- [ ] Згенеровано private key: `wg genkey`
- [ ] З public: `wg pubkey` (pipe або окремий крок)
- [ ] (Опційно) `wg genpsk` для PSK-лабораторії
- [ ] Файли ключів: `chmod 600`
- [ ] Перевірено: з private знову `wg pubkey` → **той самий** public
- [ ] Public можна показати/передати; private — **нікому** й нікуди в чат/репо
- [ ] У conf/прикладах для документації — лише плейсхолдери

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Є пара keys, public детерміновано відповідає private |
| 2 | Права каталогу/файлів обмежують читання |
| 3 | У Git/нотатках курсу немає реального PrivateKey |

### Артефакти

- Локальні файли keys (не в репо)
- 1–2 рядки в SESSION_LOG: «Lab1 PASS, keys generated offline»

------

## Lab 2 — локальний тунель Mac → MikroTik

### Мета

Підняти WireGuard з Mac **у домашній мережі** до MikroTik WG gateway (напр. `10.0.99.1`).

### Чеклист

- [ ] Peer на MikroTik додано (краще спочатку disabled → verify → enable)
- [ ] Унікальна client Address `/32`, узгоджена з `allowed-address` peer
- [ ] Клієнтський `.conf`: PrivateKey, Address, Peer PublicKey (MT), Endpoint, AllowedIPs, Keepalive
- [ ] `sudo wg-quick up …` без помилок
- [ ] `sudo wg show`: інтерфейс, endpoint, **latest handshake**, transfer
- [ ] `route -n get 10.0.99.1` → через utun/WG
- [ ] `ping -c 3 10.0.99.1` → OK
- [ ] `sudo wg-quick down …` коректно знімає тунель

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Handshake свіжий після up |
| 2 | Ping WG IP роутера стабільний |
| 3 | Статус **локальний tunnel: PASS** |

### Примітка курсу

У програмі: локальний tunnel — **PASS** (очікувана база для Lab 3).

------

## Lab 3 — зовнішній tunnel test

### Мета

Той самий conf через **mobile hotspot** (інтернет «ззовні»), не з home Wi‑Fi.

### Чеклист

- [ ] Lab 2 PASS зафіксовано
- [ ] Mac від’єднано від домашнього Wi‑Fi / Ethernet
- [ ] Увімкнено mobile hotspot (інший uplink)
- [ ] Endpoint у conf — **публічний** IP/DNS дому, не private `192.168.x`
- [ ] `wg-quick up` + `sudo wg show`
- [ ] Оцінка handshake / sent / received
- [ ] Якщо FAIL: **read-only** діагностика UDP `51820` (модуль 8):  
  input filter stats → peers detail → sniffer `port=51820` → endpoint/NAT/CGNAT
- [ ] Не «лікувати» навмання firewall prod без backup і гіпотези шару
- [ ] Записати: PASS або FAIL + підозрюваний шар

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Тест виконано саме з зовнішнього uplink |
| 2 | Якщо PASS: handshake + ping WG IP з hotspot |
| 3 | Якщо FAIL: є структурований діагноз (не «просто не працює») |

### Статус з програми

- локальний — PASS  
- зовнішній — **FAIL** (потрібна окрема read-only діагностика UDP 51820)  
Оновіть статус після повторного тесту.

------

## Lab 4 — доступ до LAN

### Мета

Через VPN дістатися хостів домашньої LAN (не лише WG gateway).

### Цільові адреси (з програми)

```text
10.0.0.254
10.0.0.2
10.0.0.4
```

(підставте актуальні, якщо lab-адресація інша)

### Чеклист

- [ ] У клієнта AllowedIPs містить LAN prefix (напр. `10.0.0.0/24`)
- [ ] `route -n get 10.0.0.254` → VPN
- [ ] На MT: forward WG subnet → LAN (і replies/established)
- [ ] Handshake живий
- [ ] `ping -c 3` до кожного з цільових хостів
- [ ] (Опційно) `nc -vz` / HTTP до сервісу на LAN-хості
- [ ] Якщо WG IP OK, LAN fail — не крутити keys; дивитись forward/AllowedIPs (мод. 7–8)

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Усі заявлені LAN-цілі відповідають з Mac через тунель |
| 2 | Маршрути підтверджені `route -n get` |
| 3 | Короткий запис: які IP PASS |

------

## Lab 5 — SSH через WireGuard

### Мета

Адмін-сесія SSH на Mac і/або MikroTik **по WG IP**, без відкриття SSH у публічний інтернет.

### Чеклист

- [ ] Lab 2/4: L3 path до цілі є
- [ ] Remote Login (macOS) увімкнено **або** SSH service на MT
- [ ] Порт 22 слухає на цілі
- [ ] Окрема SSH key pair (не WG keys)
- [ ] Public у `authorized_keys` (Mac) / users ssh-keys (MT за схемою)
- [ ] `ssh user@<WG-IP>` успішний
- [ ] Аудит: немає потреби в accept TCP/22 на WAN
- [ ] (Опційно) після key-login — hardening password auth (обережно)

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Інтерактивний SSH через VPN IP |
| 2 | WG key ≠ SSH key |
| 3 | Management path не вимагає публічного SSH |

------

## Lab 6 — full-tunnel

### Мета

Направити IPv4-інтернет Mac через домашній MikroTik; перевірити public IP і NAT.

### Чеклист

- [ ] Backup MT
- [ ] Клієнт: `AllowedIPs = 0.0.0.0/0` (окремий conf або профіль lab-full)
- [ ] MT: srcnat/masquerade для VPN subnet → WAN
- [ ] Forward/input не ріжуть трафік клієнта в інтернет
- [ ] `wg-quick up` full-профілю
- [ ] `route -n get 8.8.8.8` → utun
- [ ] `curl -4 ifconfig.me` / аналог → **home public IP**
- [ ] Порівняти з split-tunnel (має бути IP мобільного/кафе)
- [ ] DNS: при проблемах імен — мод. 11
- [ ] Після lab: повернути split-профіль, щоб не тримати full без потреби

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Public IP = вихід дому під час full-tunnel |
| 2 | NAT counters/маршрут підтверджені |
| 3 | Є спосіб повернутись на split-tunnel |

------

## Lab 7 — site-to-site

### Мета

Підключити віддалений MikroTik і його LAN (напр. Home `10.0.0.0/24` ↔ Remote `192.168.88.0/24`).

### Чеклист

- [ ] Backup **обох** роутерів
- [ ] WG interfaces + обмін public keys
- [ ] Peers router-to-router: allowed-address включає **віддалену LAN**
- [ ] Routes до чужої LAN через `wg*`
- [ ] Forward firewall **обидва** напрямки
- [ ] Input UDP listen-port (де потрібно)
- [ ] Handshake між A і B
- [ ] Ping з home-хоста в remote LAN
- [ ] Ping з remote-хоста в home LAN
- [ ] Не плутати з road-warrior peer ноутбука

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Двосторонній доступ LAN↔LAN без full-tunnel на клієнтах |
| 2 | allowed-address + routes + forward узгоджені |
| 3 | Документована схема префіксів |

------

## Lab 8 — відновлення доступу

### Мета

Навмисний revoke peer → ротація ключа → повернення доступу; довести, що старий ключ мертвий.

### Чеклист

- [ ] Backup
- [ ] Зафіксувати working state (handshake OK)
- [ ] `peers set disabled=yes` (або remove) для lab peer
- [ ] Підтвердити: клієнт більше не отримує handshake
- [ ] Нова key pair на клієнті
- [ ] Оновити public на MT (enable peer)
- [ ] Новий conf: handshake + ping OK
- [ ] Старий private (якщо збережений у lab) **не** піднімає тунель
- [ ] SESSION_LOG: revoke + rotate timestamp, peer name
- [ ] Жодного private key у логах

### Критерії успіху

| # | Критерій |
|---|----------|
| 1 | Revoke миттєво відсікає доступ |
| 2 | Новий ключ відновлює лише новий peer/config |
| 3 | Інші peers не зламані |

------

## Підсумок labs (self-check)

| Lab | Тема | PASS? |
|-----|------|-------|
| 1 | Ключі | |
| 2 | Локальний тунель | |
| 3 | Зовнішній / hotspot | |
| 4 | LAN | |
| 5 | SSH via WG | |
| 6 | Full-tunnel + NAT | |
| 7 | Site-to-site | |
| 8 | Revoke + rotate | |

Рекомендація: Lab 3 FAIL не блокує вивчення 4–8 у lab-мережі, але **зовнішній handshake** обов’язковий для підсумкового проєкту (модуль 14).
