# Модуль 14. Підсумковий проєкт

## Мета

Створити **повністю задокументований** WireGuard-доступ для **нового** адміністратора або пристрою — від ключів і peer до зовнішнього handshake, SSH через VPN, backup/rollback і чистого SESSION_LOG. Жодного private key у Git чи відкритій документації.

## Контекст

Це інтеграція модулів 1–13. Оцінюється не «чи conf існує», а чи ви можете **повторити** процес безпечно й пояснити кожен параметр незнайомому conf.

------

## Deliverables (обов’язковий склад)

| # | Артефакт | Вимога |
|---|----------|--------|
| 1 | Окрема key pair | Тільки для цього peer/пристрою; не shared |
| 2 | Унікальна `/32` | Не конфліктує з іншими peers |
| 3 | Peer на MikroTik | comment/і’мя, allowed-address `/32`, enabled після verify |
| 4 | Клієнтський `.conf` | Локально, `chmod 600`; у репо — лише `.example` без секретів |
| 5 | Split-tunnel | AllowedIPs = VPN + потрібні LAN, **не** `0.0.0.0/0` без обґрунтування |
| 6 | Firewall least privilege | Доступ лише до потрібних мереж/сервісів |
| 7 | Зовнішній handshake | Перевірка не лише з home Wi‑Fi (hotspot/інший uplink) |
| 8 | SSH через VPN | Login по WG IP; SSH key ≠ WG key |
| 9 | Backup перед зміною | `backup` + `export` з іменем/датою |
| 10 | Rollback | Описані кроки відкату (restore / disable peer / re-export) |
| 11 | `SESSION_LOG.md` | Короткий запис дій **без** private keys |
| 12 | Secrets hygiene | grep/audit: немає PrivateKey у Git |

------

## Покроковий чеклист виконання

### Фаза A — підготовка

- [ ] Інвентар існуючих peers / зайнятих `/32` (read-only print)
- [ ] Обрано ім’я: `peer-<device>-<person>-<YYYYMM>`
- [ ] Обрано вільну Address, напр. `10.0.99.N/32`
- [ ] Каталог ключів поза репо, `700`
- [ ] Backup MikroTik: `pre-onboard-YYYYMMDD`

### Фаза B — ключі й conf

- [ ] `wg genkey` / `wg pubkey` (нова пара)
- [ ] (Опційно) PSK, якщо політика lab вимагає
- [ ] Написано клієнтський conf (Interface + Peer)
- [ ] AllowedIPs: split (VPN + LAN prefixes за ТЗ)
- [ ] Endpoint: актуальний public IP/DNS:port
- [ ] PersistentKeepalive (типово 25 за NAT)
- [ ] Шаблон `.conf.example` для документації — **без** секретів

### Фаза C — MikroTik peer

- [ ] Додано peer (рекомендовано спочатку `disabled=yes`)
- [ ] public-key = client public
- [ ] allowed-address = client `/32`
- [ ] comment = узгоджене ім’я
- [ ] Enable після double-check
- [ ] Не змінено чужі peers

### Фаза D — firewall / маршрутизація

- [ ] Input UDP listen-port існує / counters зрозумілі
- [ ] Forward з WG subnet лише куди треба (LAN/mgmt)
- [ ] Не додано зайвого accept all
- [ ] Interface list узгоджений з правилами (якщо використовується)

### Фаза E — перевірка split-tunnel

- [ ] `wg-quick up`
- [ ] `sudo wg show` — handshake, RX/TX
- [ ] `ping` WG gateway
- [ ] `ping` / доступ до дозволених LAN
- [ ] `route -n get 8.8.8.8` — **не** через VPN (split)
- [ ] `route -n get <LAN-IP>` — через utun

### Фаза F — зовнішній handshake

- [ ] Uplink ≠ home LAN (mobile hotspot)
- [ ] Повтор `wg show` + ping WG IP
- [ ] Якщо fail — діагностика за модулем 8, фіксація шару; проєкт не «закритий» на FAIL без діагнозу
- [ ] Ціль: **PASS** зовнішнього handshake

### Фаза G — SSH через VPN

- [ ] Remote Login / SSH service на цілі
- [ ] Окрема SSH key, authorized_keys
- [ ] `ssh user@<WG-IP>` OK
- [ ] Аудит: management не вимагає публічного TCP/22

### Фаза H — документація й hygiene

- [ ] SESSION_LOG: дата, peer name, `/32`, що змінено, backup name, результат тестів
- [ ] Немає private key, PSK, повних conf у Git
- [ ] Описано rollback: disable peer / restore backup
- [ ] Інвентар оновлено (хто owner пристрою)

### Фаза I — acceptance demo (самоперевірка)

Отримайте (або самі «замаскуйте») conf і пройдіть критерії курсу нижче.

------

## Критерії завершення курсу

Учень отримує **незнайомий** WireGuard-конфіг і може:

1. **Пояснити кожен параметр** (`PrivateKey`, `Address`, `PublicKey`, `Endpoint`, `AllowedIPs`, `PersistentKeepalive`; на MT — peer fields).
2. **Безпечно додати нового peer** (backup → unique /32 → keys → enable → verify).
3. **Перевірити маршрути** (`route -n get`, split vs full).
4. **Підтвердити handshake** (`wg show`, peers print, RX/TX).
5. **Знайти причину відсутності доступу** (7 шарів: tools → config → route → handshake → peer → firewall → sniffer).
6. **Відкликати доступ** без поломки інших peers (`disabled=yes` / remove + перевірка).

### Self-check таблиця

| # | Критерій курсу | Демонстрація (як довести) | OK |
|---|----------------|---------------------------|----|
| 1 | Пояснити параметри | Усна/письмова розборка conf по рядках | |
| 2 | Додати peer | Новий peer у проєкті, чужі без змін | |
| 3 | Маршрути | Вивід `route -n get` для 2–3 цілей | |
| 4 | Handshake | Свіжий latest handshake + ping | |
| 5 | Діагностика | Розбір одного fail-сценарію по шарах | |
| 6 | Revoke | Disable peer → старий conf мертвий | |

------

## Мінімальний шаблон SESSION_LOG (без секретів)

```markdown
## YYYY-MM-DD — onboard peer-mac-newadmin

- Backup: pre-onboard-YYYYMMDD
- Peer: peer-mac-newadmin / 10.0.99.N
- AllowedIPs (client): 10.0.99.0/24, 10.0.0.0/24
- Local handshake: PASS
- External handshake: PASS|FAIL (+ шар)
- SSH via WG IP: PASS
- Rollback: disable peer peer-mac-newadmin; restore pre-onboard-YYYYMMDD if needed
- Secrets: private key only on device path ~/.wireguard/... (not in git)
```

------

## Rollback (тримати під рукою)

1. **М’який:** `/interface wireguard peers set [find comment="peer-…"] disabled=yes`
2. **Повний:** `/system backup load name=pre-onboard-YYYYMMDD` (розуміти impact на інші зміни після backup)
3. **Клієнт:** `wg-quick down`; видалити/архівувати conf на втраченому пристрої за runbook мод. 12

------

## Результат проєкту

- Новий пристрій/адмін має робочий split-tunnel WireGuard з доведеним **зовнішнім** handshake.
- SSH management іде через VPN IP.
- Зміни відкатні, задокументовані, секрети не в Git.
- Виконані 6 критеріїв завершення курсу — готовність підтримувати систему, а не лише «один раз підключитись».
