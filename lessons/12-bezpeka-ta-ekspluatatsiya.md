# Модуль 12. Безпека та експлуатація

## Мета

Перевести WireGuard зі статусу «один раз налаштували» у **керовану систему**: ротація й відкликання ключів, один peer на пристрій, мінімальні AllowedIPs, backup/rollback, секрети поза Git, моніторинг handshake.

## Теорія

### Модель загроз (коротко)

| Подія | Ризик | Базова відповідь |
|-------|--------|------------------|
| Втрачений ноутбук | Private key + SSH keys | Disable peer **негайно**; ротація; audit |
| Витік `.conf` у Git/чат | Повний impersonation peer | Revoke + нові keys; rotate PSK |
| Один private key на 2 ПК | Конфлікт, неможливість audit | Завжди 1 peer = 1 device |
| AllowedIPs = 0.0.0.0/0 без потреби | Весь трафік + більша blast radius | Мінімальні префікси |
| SSH на WAN «поки що» | Брутфорс/0-day surface | Тільки management через WG |
| Немає backup перед зміною | Довгий downtime | backup + export + rollback plan |

### Ротація ключів

Періодично або після інциденту:

1. Згенерувати **нову** пару для пристрою (`wg genkey` / `wg pubkey`).
2. Оновити `PrivateKey` у клієнтському conf (локально, права 600).
3. На MikroTik замінити `public-key` у **тому ж** peer (або новий peer + disable старого).
4. Перевірити handshake новим ключем.
5. Переконатись, що **старий** public більше ніде не приймається.

Ротація **серверного** interface key важча: треба оновити `PublicKey` peer у **всіх** клієнтів — плануйте вікно й документ.

### Відкликання peer (revoke)

Найшвидший kill-switch:

```routeros
/interface wireguard peers set [find comment="mac-alice"] disabled=yes
```

або `remove`. Disable зберігає конфіг для forensics; remove — чистіше, якщо ключ скомпрометовано назавжди.

Після revoke: `last-handshake` у клієнта перестає оновлюватись; `received` на MT від цього key — 0.

### Втрата пристрою — runbook

1. **Disable** peer на MikroTik (хвилини, не години).
2. Якщо був SSH/VPN admin — перевірити інші peers, логи, незвичні handshake.
3. Новий пристрій = **нова** key pair + новий peer (не «відновити той самий private з iCloud-сміття» без оцінки).
4. Ротація суміжних секретів (SSH keys на серверах, якщо були на втраченому диску).
5. Запис у `SESSION_LOG.md` / inventory: коли, хто, який peer.

### Один peer на пристрій

- Mac, iPhone, iPad, робочий Linux — **окремі** peers і `/32`.
- Не клонувати conf між сім’єю «щоб швидше».
- Іменування: `comment=mac-alice-2026`, `phone-bob` — щоб revoke був точковим.

### Іменування й коментарі

На MT:

```text
comment=peer-mac-admin-sz-lab
```

У файлах (без private key):

```text
lab-alice-10.0.99.13.conf.example  # тільки public-side шаблон
```

Інвентар: peer name, `/32`, owner, device, date created, last rotation.

### Backup і export

Перед **будь-якою** зміною peers/firewall:

```routeros
/system backup save name=pre-wg-YYYYMMDD
/export verbose file=pre-wg-YYYYMMDD
```

Зберігати backup **поза** публічним Git. Export може містити secrets — режим зберігання як для ключів.

Rollback: restore backup або точково `peers set` / re-import відомого good export.

### Git і секрети

**Ніколи в репозиторій:**

- `PrivateKey`, `PresharedKey`;
- повні робочі `.conf` з ключами;
- `*.backup` RouterOS з ключами;
- скріни `wg show` з private (зазвичай private не показує, але conf — так).

Можна в Git:

- `.conf.example` з плейсхолдерами;
- публічні keys **якщо** політика дозволяє (часто public peers ок у внутрішній wiki);
- runbooks, SESSION_LOG без секретів;
- діагностичні виводи з замаскованими ключами.

Права на Mac: каталог `700`, conf `600`.

### Мінімальні AllowedIPs

Принцип least privilege:

```ini
# адмін дом. мережі
AllowedIPs = 10.0.99.0/24, 10.0.0.0/24
```

уникайте `0.0.0.0/0`, доки full-tunnel не є **явною** вимогою (обхід цензури/captive, exit node). На MT peer `allowed-address` — лише потрібні `/32` (+ LAN для s2s).

### Обмеження VPN ↔ LAN

Firewall:

- не «accept all from WG»;
- лише потрібні dst (mgmt hosts, SSH, Winbox) або підмережі;
- заборонити lateral movement з guest-VPN у sensitive VLAN, якщо є сегментація.

### Моніторинг handshake

Регулярно:

```bash
sudo wg show
```

```routeros
/interface wireguard peers print detail
```

Алерти (ідея): peer без handshake N днів при «очікуваному» використанні; несподіваний `current-endpoint` з дивної гео; раптовий новий peer у export diff.

Логи RouterOS / зовнішній моніторинг — за політикою середовища.

### Експлуатаційний цикл

```text
inventory → backup → change → verify handshake/route → document → monitor → rotate/revoke
```

Без document і inventory через пів року «невідомий peer 10.0.99.7» стає ризиком.

## Практика

### Вправа 1 — revoke втраченого peer

```routeros
/system backup save name=pre-revoke-YYYYMMDD
/interface wireguard peers print detail
/interface wireguard peers set [find comment="TARGET"] disabled=yes
```

З «втраченого» conf (lab): `wg-quick up` → handshake **не** встановлюється / не оновлюється.

### Вправа 2 — ротація ключа пристрою

```bash
umask 077
wg genkey | tee new.key | wg pubkey > new.pub
chmod 600 new.key
```

- Оновити conf: новий PrivateKey.
- На MT: `set public-key=...` для peer (з `new.pub`).
- `wg-quick up` → handshake OK.
- Старий private (якщо збережений окремо) більше не працює після заміни public на MT.

### Вправа 3 — audit secrets

```bash
# з кореня навчального репо (приклад)
grep -R "PrivateKey" --include='*' . 2>/dev/null | head
# переконатись, що реальних ключів немає
```

Перевірити `.gitignore` на `*.conf`, `*.key`, `*.backup` (якщо використовуєте git).

### Вправа 4 — мінімальні AllowedIPs

Порівняти conf з `0.0.0.0/0` і з лише LAN/VPN: `route -n get 8.8.8.8` vs `route -n get 10.0.0.254`.

### Вправа 5 — іменування

Усім lab peers — осмислений `comment` + запис у SESSION_LOG (без private keys).

## Результат

WireGuard — керована підсистема: revoke/rotate відпрацьовані, секрети поза Git, least privilege, backup перед змінами, peer inventory.

## Quiz

Після модуля пройдіть quiz: `quizzes/12.json` (або в HTML-курсі).
