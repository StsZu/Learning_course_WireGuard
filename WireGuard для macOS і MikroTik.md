# Навчальний курс: WireGuard для macOS і MikroTik

## Мета курсу

Навчитися самостійно:

- розуміти архітектуру WireGuard;
- створювати й безпечно зберігати ключі;
- налаштовувати клієнтів на macOS;
- додавати peers на MikroTik;
- будувати split-tunnel і full-tunnel;
- перевіряти handshake, маршрути та трафік;
- знаходити причину, якщо тунель не працює;
- документувати конфігурацію і мати rollback.

Формат курсу: **теорія → одна команда → CLI output → висновок → наступний крок**.

------

## Модуль 1. Основи VPN і WireGuard

### Теорія

- Що таке VPN.
- Тунель, peer, endpoint.
- Чим WireGuard відрізняється від OpenVPN, IPsec і SSH.
- UDP і порт `51820`.
- Чому WireGuard не використовує логіни та паролі.
- Що WireGuard робить, а що залишає маршрутизації та firewall.

### Практика

Перевірити інструменти на Mac:

```bash
command -v wg
command -v wg-quick
wg --version
```

### Результат

Учень розуміє базову схему:

```text
Mac ⇄ Internet ⇄ MikroTik ⇄ LAN
```

------

## Модуль 2. Криптографічні ключі

### Теорія

- `PrivateKey`.
- `PublicKey`.
- `PresharedKey`.
- Чому приватний ключ не можна передавати.
- Як публічний ключ пов’язаний із приватним.
- Права файлів `600` і папки `700`.

### Практика

- Створити захищену папку.
- Згенерувати окрему навчальну пару.
- Перевірити відповідність ключів.
- Вивести лише public key.

```bash
wg genkey
wg pubkey
wg genpsk
chmod 600
```

### Результат

Ключі зберігаються поза Git-проєктом, приватний ключ не з’являється в чатах і документації.

------

## Модуль 3. Конфігурація WireGuard

### Теорія

Структура `.conf`:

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

Різниця між:

- локальним `[Interface]`;
- віддаленим `[Peer]`;
- адресою інтерфейсу;
- адресами, дозволеними для peer.

### Практика

Створити мінімальний конфіг:

```ini
[Interface]
PrivateKey = ...
Address = 10.0.99.13/32

[Peer]
PublicKey = ...
Endpoint = public-ip:51820
AllowedIPs = 10.0.99.0/24
PersistentKeepalive = 25
```

Переглянути файл із прихованим PrivateKey.

### Результат

Учень може прочитати конфіг і пояснити кожен рядок.

------

## Модуль 4. WireGuard на MikroTik

### Теорія

Об’єкти RouterOS:

```text
/interface wireguard
/interface wireguard peers
/ip address
/ip firewall filter
/ip route
```

Логіка:

- WireGuard interface має власний private/public key.
- Клієнт додається як peer.
- `allowed-address` одного клієнта зазвичай має бути `/32`.
- Один tunnel IP не можна видавати двом peers.

### Практика

Read-only перевірка:

```routeros
/interface wireguard print detail
/ip address print detail where interface~"wg"
/interface wireguard peers print detail
```

Перед зміною:

```routeros
/system backup save name=pre-wg-task-YYYYMMDD
/export verbose file=pre-wg-task-YYYYMMDD
```

Додати peer спочатку вимкненим, перевірити, потім увімкнути.

### Результат

Учень додає peer без зміни старих доступів і без конфлікту адрес.

------

## Модуль 5. Запуск тунелю на macOS

### Теорія

- WireGuard App і `wg-quick`.
- Що таке `utun`.
- Як macOS додає маршрут.
- Чому активний тунель не завжди означає, що є handshake.

### Практика

```bash
sudo wg-quick up ~/.wireguard/lab.conf
sudo wg show
route -n get 10.0.99.1
ping -c 3 10.0.99.1
```

Відключення:

```bash
sudo wg-quick down ~/.wireguard/lab.conf
```

### Результат

Учень бачить:

- інтерфейс `utun`;
- endpoint;
- handshake;
- RX/TX;
- маршрут через VPN.

------

## Модуль 6. AllowedIPs і маршрутизація

### Теорія

`AllowedIPs` — найчастіше джерело плутанини.

Приклади:

```ini
AllowedIPs = 10.0.99.0/24
```

Тільки VPN-мережа.

```ini
AllowedIPs = 10.0.0.0/24, 10.0.98.0/24, 10.0.99.0/24
```

Доступ до віддалених LAN.

```ini
AllowedIPs = 0.0.0.0/0
```

Full-tunnel для IPv4.

Розібрати:

- longest prefix match;
- split-tunnel;
- full-tunnel;
- конфлікт маршрутів;
- overlapping subnets.

### Практика

Перевіряти:

```bash
route -n get 10.0.99.1
route -n get 10.0.0.254
route -n get 8.8.8.8
```

### Результат

Учень може передбачити, куди піде пакет до заданої IP-адреси.

------

## Модуль 7. Firewall і NAT на MikroTik

### Теорія

Для WireGuard потрібні різні речі:

1. Дозволити UDP до самого MikroTik:

```text
chain=input
protocol=udp
dst-port=51820
```

1. Дозволити VPN-клієнту йти в LAN:

```text
chain=forward
src-address=WireGuard subnet
```

1. Для full-tunnel може знадобитися NAT.
2. Порядок firewall-правил важливіший за красиві коментарі. RouterOS не читає наміри адміністратора, на жаль.

### Практика

Read-only аудит:

```routeros
/ip firewall filter print detail
/ip firewall filter print stats
/ip firewall nat print detail
/interface list member print
```

### Результат

Учень відрізняє проблему handshake від проблеми доступу до LAN.

------

## Модуль 8. Діагностика WireGuard

### Методика

Перевіряємо по шарах.

### Рівень 1 — інструменти

```bash
command -v wg
command -v wg-quick
```

### Рівень 2 — конфіг

- правильний private key;
- правильний public key сервера;
- правильний endpoint;
- унікальна VPN-адреса;
- коректний `AllowedIPs`.

### Рівень 3 — маршрут

```bash
route -n get <target-ip>
```

### Рівень 4 — handshake

```bash
sudo wg show
```

### Рівень 5 — peer на MikroTik

```routeros
/interface wireguard peers print detail
```

### Рівень 6 — firewall counters

```routeros
/ip firewall filter print stats detail
```

### Рівень 7 — пакетний аналіз

```routeros
/tool sniffer quick port=51820
```

### Типові сценарії

- `sent > 0`, `received = 0`;
- handshake є, але ping не працює;
- ping до WireGuard IP працює, LAN не працює;
- LAN працює, DNS не працює;
- працює вдома, не працює через mobile hotspot;
- працює один peer, другий конфліктує;
- конфлікт однакових локальних subnet з обох боків.

### Результат

Учень не перебирає команди навмання, а знаходить несправний шар.

------

## Модуль 9. Доступ до LAN і SSH

### Теорія

- WireGuard дає мережевий шлях.
- SSH — окремий сервіс поверх цього шляху.
- WireGuard key і SSH key — різні ключі.
- VPN не означає автоматично, що SSH доступний.
- Треба перевіряти firewall, service binding і macOS Remote Login.

### Практика

- Увімкнути Remote Login.
- Перевірити порт `22`.
- Створити SSH key.
- Додати public key у `authorized_keys`.
- Підключитися через WireGuard IP.
- Заборонити парольний вхід як окрема тема після перевірки ключа.

### Результат

Безпечний адміністративний доступ без відкритого SSH-порту в інтернет.

------

## Модуль 10. Site-to-site WireGuard

### Теорія

Схема:

```text
Home LAN
10.0.0.0/24
    |
MikroTik A
    |
WireGuard
    |
MikroTik B
    |
Remote LAN
192.168.88.0/24
```

Різниця між:

- road-warrior peer;
- site-to-site peer;
- client-to-site;
- router-to-router.

### Практика

- Створити peer між двома MikroTik.
- Додати LAN subnet в `allowed-address`.
- Перевірити routes.
- Перевірити forward firewall.
- Перевірити доступ у двох напрямках.

### Результат

Учень може об’єднати дві мережі без full-tunnel.

------

## Модуль 11. DNS через WireGuard

### Теорія

- DNS не є частиною WireGuard.
- Для чого в конфігурації рядок `DNS`.
- Split DNS.
- Локальні імена.
- macOS DNS resolver.
- Чому ping по IP працює, а hostname — ні.

### Практика

```bash
scutil --dns
dig router.home
nslookup router.home
```

На MikroTik:

```routeros
/ip dns print
/ip dns static print
```

### Результат

Учень розділяє проблеми мережі й DNS.

------

## Модуль 12. Безпека та експлуатація

### Теми

- Ротація ключів.
- Відкликання peer.
- Втрата пристрою.
- Окремий peer для кожного пристрою.
- Не використовувати один private key на кількох клієнтах.
- Коментарі й іменування.
- Backup та export.
- Зберігання конфігів.
- Git і секрети.
- Мінімальні `AllowedIPs`.
- Обмеження доступу між VPN і LAN.
- Логи та моніторинг handshake.

### Практика

- Вимкнути втрачений peer.
- Створити нову пару ключів.
- Замінити public key.
- Перевірити, що старий ключ більше не працює.

### Результат

WireGuard переходить зі статусу «один раз налаштували» у керовану систему.

------

# Практичні лабораторні роботи

## Lab 1 — створення ключів

Створити private/public key pair, перевірити права та відповідність.

## Lab 2 — локальний тунель Mac → MikroTik

Підключитися до `10.0.99.1` із домашньої мережі.

## Lab 3 — зовнішній tunnel test

Підключитися через mobile hotspot.

Саме ця лабораторна зараз у нас частково пройдена:

- локальний tunnel — `PASS`;
- зовнішній tunnel — `FAIL`;
- потрібна окрема read-only діагностика UDP `51820`.

## Lab 4 — доступ до LAN

Через VPN відкрити:

```text
10.0.0.254
10.0.0.2
10.0.0.4
```

## Lab 5 — SSH через WireGuard

Підключитися до Mac або MikroTik через VPN IP.

## Lab 6 — full-tunnel

Направити інтернет через домашній MikroTik, перевірити public IP і NAT.

## Lab 7 — site-to-site

Підключити віддалений MikroTik і його LAN.

## Lab 8 — відновлення доступу

Навмисно вимкнути peer, провести ротацію ключа і повернути доступ.

------

# Підсумковий проєкт

Створити повністю задокументований WireGuard-доступ для нового адміністратора або пристрою.

Проєкт має містити:

- окрему пару ключів;
- унікальну `/32` адресу;
- peer на MikroTik;
- клієнтський `.conf`;
- split-tunnel;
- firewall-доступ тільки до потрібних мереж;
- перевірений зовнішній handshake;
- SSH через VPN;
- backup перед зміною;
- rollback;
- короткий запис у `SESSION_LOG.md`;
- жодного private key у Git або документації.

## Критерій завершення курсу

Учень отримує незнайомий WireGuard-конфіг і може:

1. пояснити кожен параметр;
2. безпечно додати нового peer;
3. перевірити маршрути;
4. підтвердити handshake;
5. знайти причину відсутності доступу;
6. відкликати доступ без поломки інших peers.