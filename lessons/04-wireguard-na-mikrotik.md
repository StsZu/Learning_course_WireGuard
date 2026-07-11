# Модуль 4. WireGuard на MikroTik

## Мета

Орієнтуватися в об’єктах RouterOS для WireGuard, безпечно додавати peer без конфлікту адрес і без поломки існуючих доступів. Після модуля — backup перед зміною і peer спочатку disabled.

## Теорія

### Об’єкти RouterOS, з якими працюємо

```text
/interface wireguard          — сам тунельний інтерфейс (listen-port, private/public key)
/interface wireguard peers    — список peers (клієнти, site-to-site)
/ip address                   — адреса WG-інтерфейсу, напр. 10.0.99.1/24
/ip firewall filter           — input UDP 51820, forward у LAN
/ip route                     — маршрути (часто автоматичні + політики для LAN/VPN)
```

Логіка «хто є хто»:

```text
/interface wireguard
    private-key  →  public-key (як у wg pubkey)
    listen-port  →  зазвичай 51820

/interface wireguard peers
    public-key   →  public key КЛІЄНТА (Mac)
    allowed-address → які IP клієнт може використовувати (часто /32)
    endpoint     → для road-warrior часто динамічний (порожній до handshake)
```

### Private/public на інтерфейсі

- **Один** WireGuard interface на MikroTik має **свою** пару ключів.
- Public key **інтерфейсу** потрапляє в `[Peer] PublicKey = ...` на Mac.
- Private key інтерфейсу **не** віддають клієнтам і не кладуть у Git.

Клієнт **не** є «логіном на роутері» — клієнт є **окремим peer** з власним public key.

### Клієнт як peer

На MikroTik ви **не** створюєте «акаунт WireGuard». Ви:
1. отримуєте **public key** клієнта;
2. виділяєте унікальну VPN-адресу, напр. `10.0.99.13/32`;
3. додаєте peer з `allowed-address=10.0.99.13/32`;
4. переконуєтесь, що firewall/route дозволяють потрібний трафік (детальніше в пізніших модулях курсу).

### `allowed-address` і `/32`

Для road-warrior (один ноутбук):

```text
allowed-address = 10.0.99.13/32
```

Чому не `/24` на peer клієнта:
- `/24` у allowed-address клієнта означає «цей peer може видавати себе за **всю** підмережу» — небезпечно й конфліктно, якщо кілька peers;
- унікальна `/32` = один peer → одна адреса → передбачувана маршрутизація.

**Один tunnel IP не можна видавати двом peers.** Другий peer з тією ж `/32` або overlapping — класична причина «у одного працює, у другого дивно».

### Firewall і route (коротко, щоб не ламати очікування)

WireGuard interface «піднятий» ≠ «доступ у LAN є».

Мінімальна карта відповідальності:
- **input** UDP listen-port — щоб був handshake ззовні;
- **address** на WG-інтерфейсі — щоб роутер відповідав у VPN-мережі (напр. `10.0.99.1`);
- **forward** — щоб клієнт ходив у LAN;
- **route** — куди слати відповіді/LAN-трафік.

У цьому модулі фокус — **peer і адресація**; firewall-глибина — окремо, але не ігноруйте backup.

### Безпечна зміна конфігурації

1. **Backup + export** перед будь-якою зміною.
2. Додавати peer **disabled=yes**, перевірити параметри, потім увімкнути.
3. Не чіпати чужі peers «для тесту».
4. Коментарі: `comment="mac-admin-lab"` — щоб через місяць зрозуміти, кого вимикати.

## Практика

Працюйте в WinBox / WebFig / SSH. Нижче — CLI RouterOS.

### Крок 1. Read-only: інтерфейси WireGuard

```routeros
/interface wireguard print detail
```

**На що дивитись:**
- `name` (наприклад `wg-home`);
- `listen-port` (51820 або ваш);
- `public-key` — **цей** ключ іде в клієнтський `[Peer]`;
- `running` / стан інтерфейсу.

Private key у detail може відображатися — **не** копіюйте його в чати й логи курсу.

### Крок 2. Read-only: адреси на WG

```routeros
/ip address print detail where interface~"wg"
```

**Очікувано:** адреса на кшталт `10.0.99.1/24` на інтерфейсі WireGuard. Це «шлюз» VPN-мережі з погляду багатьох лабораторій.

### Крок 3. Read-only: існуючі peers

```routeros
/interface wireguard peers print detail
```

**На що дивитись:**
- `public-key` кожного peer;
- `allowed-address` — чи немає дублікатів `/32`;
- `current-endpoint-address` / handshake time (якщо peer вже працював);
- `disabled`.
- `rx`/`tx` — чи є трафік.

Зафіксуйте вільну адресу, напр. `10.0.99.13/32`, якої ще **немає** в allowed-address.

### Крок 4. Backup перед зміною

Підставте дату:

```routeros
/system backup save name=pre-wg-task-YYYYMMDD
/export verbose file=pre-wg-task-YYYYMMDD
```

**Очікувано:** файли з’явилися в файловій системі роутера (`/file print`). За потреби скопіюйте export собі **без** розповсюдження private keys.

### Крок 5. Додати peer спочатку вимкненим

Приклад (плейсхолдери):

```routeros
/interface wireguard peers add \
    interface=wg-home \
    public-key="<CLIENT_PUBLIC_KEY>" \
    allowed-address=10.0.99.13/32 \
    comment="lab-mac-client" \
    disabled=yes
```

Перевірка:

```routeros
/interface wireguard peers print detail where comment="lab-mac-client"
```

**Переконайтесь:**
- public-key збігається з `wg pubkey` клієнта;
- allowed-address унікальний;
- interface — правильний WG.

### Крок 6. Увімкнути peer

```routeros
/interface wireguard peers enable [find comment="lab-mac-client"]
```

Або `disabled=no` через set. Після цього клієнт (модуль 5) може встановлювати handshake. Якщо щось не так — `disable`, не «ломайте всіх».

### Крок 7. Rollback-менталітет

Якщо конфіг «поплив»:

```routeros
# peer off
/interface wireguard peers disable [find comment="lab-mac-client"]
# за потреби — відновлення з backup (обережно, з розумінням наслідків)
```

Не видаляйте чужі peers і не міняйте listen-port «на льоту» без плану доступу.

## Результат

Учень:
- орієнтується в `/interface wireguard`, peers, address, firewall, route;
- розуміє, що private/public на **інтерфейсі**, а клієнт — **peer**;
- задає `allowed-address` як унікальну `/32`;
- робить backup/export перед зміною;
- додає peer **disabled**, перевіряє, потім enable — без конфлікту зі старими доступами.

## Quiz

Після модуля пройдіть quiz: `quizzes/04.json` (або в HTML-курсі).
