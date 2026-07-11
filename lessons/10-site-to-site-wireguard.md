# Модуль 10. Site-to-site WireGuard

## Мета

Об’єднати дві LAN **без full-tunnel**: Home `10.0.0.0/24` ↔ Remote `192.168.88.0/24` через peer між MikroTik A і MikroTik B (router-to-router), з двостороннім forward і коректними `allowed-address` / routes.

## Теорія

### Схема

```text
Home LAN                    Remote LAN
10.0.0.0/24                 192.168.88.0/24
     |                            |
 MikroTik A  ←── WireGuard ──→  MikroTik B
  (site A)                      (site B)
```

Кожен роутер:

- має WireGuard interface + ключі;
- peer — **інший** роутер (не ноутбук road-warrior);
- у `allowed-address` peer — **тунель + LAN** віддаленої сторони;
- має route до чужої LAN через `wg*`;
- firewall **forward** у обох напрямках (і/або established).

### Road-warrior vs site-to-site

| | Road-warrior (client-to-site) | Site-to-site (router-to-router) |
|--|-------------------------------|----------------------------------|
| Peer | Ноутбук/телефон | Другий MikroTik (або firewall) |
| `allowed-address` на сервері | зазвичай `/32` клієнта | `/32` або tunnel + **віддалена LAN** |
| Endpoint | часто динамічний; keepalive з клієнта | часто стабільний public IP з обох або одного боку |
| Мета | адмін/користувач → одна мережа | дві мережі «як одна» (L3) |
| Full-tunnel | опційно на клієнті | зазвичай **ні** — лише LAN↔LAN |

**Client-to-site** — окремий випадок road-warrior: клієнт у тунелі, LAN тільки на боці сервера.

**Router-to-router** — обидва боки маршрутизують чужі префікси через WG.

### Allowed-address (критично)

На **MikroTik A** peer «B» типово:

```text
allowed-address = <WG IP B>/32, 192.168.88.0/24
```

На **MikroTik B** peer «A»:

```text
allowed-address = <WG IP A>/32, 10.0.0.0/24
```

WireGuard використовує allowed IPs і як **крипто-routing** (який peer отримає пакет), і як фільтр джерела. Якщо забути LAN peer:

- handshake може бути;
- трафік у віддалену LAN **не** піде на потрібний peer (або буде drop за policy).

### Маршрути

RouterOS часто додає connected routes для WG-адрес; для **чужої LAN** потрібен explicit route:

```routeros
# на A: шлях до remote LAN
/ip route add dst-address=192.168.88.0/24 gateway=wg-s2s comment="to remote via WG"
```

(або gateway = WG IP peer B, залежно від моделі; для WG часто `gateway=<wg-interface>`.)

Перевірка:

```routeros
/ip route print where dst-address~"192.168.88"
```

### Firewall forward (обидва боки)

На A:

- forward: `10.0.0.0/24` → `192.168.88.0/24`
- forward: `192.168.88.0/24` → `10.0.0.0/24` (або established,related)

На B — дзеркально.

Input UDP 51820 — на стороні, яка приймає endpoint (часто обидві, якщо обидва можуть ініціювати).

### NAT

Site-to-site **зазвичай без NAT** між LAN: збережіть реальні адреси хостів. NAT маскує джерело й ускладнює ACL/логування. NAT лишайте для виходу в інтернет, не для LAN↔LAN.

### Overlap і унікальність

Не можна склеїти дві однакові `192.168.0.0/24` «просто WG» без NAT/policy — буде неоднозначний routing. Плануйте **неперетинні** префікси.

### Keepalive і NAT

Якщо один сайт за CGNAT (немає inbound UDP):

- сторона з публічним endpoint — «сервер»;
- peer за NAT: `persistent-keepalive=25` (або еквівалент у peers);
- інакше зворотний ініційований трафік може «засинати».

## Практика

### Крок 0 — backup на обох роутерах

```routeros
/system backup save name=pre-s2s-YYYYMMDD
/export verbose file=pre-s2s-YYYYMMDD
```

### Крок 1 — адреси (приклад)

| | Home A | Remote B |
|--|--------|----------|
| LAN | 10.0.0.0/24 | 192.168.88.0/24 |
| WG interface | 10.0.99.1/24 | 10.0.99.2/24 |
| Listen port | 51820 | 51820 (або інший) |

Підлаштуйте під вашу лабораторію; головне — **без overlap** LAN і унікальні WG IP.

### Крок 2 — WireGuard interface + keys на A і B

```routeros
/interface wireguard print detail
# або створити wg-s2s, згенерувати keys у RouterOS
```

Обмінятись **public** keys (не private).

### Крок 3 — peers

На A (peer B):

```routeros
/interface wireguard peers add \
  interface=wg-s2s \
  public-key="<PUBLIC_B>" \
  endpoint-address=<public-or-dns-B> \
  endpoint-port=51820 \
  allowed-address=10.0.99.2/32,192.168.88.0/24 \
  persistent-keepalive=25s \
  comment="site-B"
```

На B (peer A) — дзеркально з `10.0.0.0/24` у allowed-address.

Спочатку peer можна `disabled=yes`, увімкнути після перевірки параметрів.

### Крок 4 — routes

```routeros
# A
/ip route add dst-address=192.168.88.0/24 gateway=wg-s2s
# B
/ip route add dst-address=10.0.0.0/24 gateway=wg-s2s
```

### Крок 5 — firewall

- input: UDP listen-port;
- forward: обидва LAN префікси в обидва боки (мінімально необхідне).

### Крок 6 — перевірки

```routeros
/interface wireguard peers print detail
```

Очікування: `last-handshake` свіжий, RX/TX > 0.

З хоста в Home LAN:

```bash
ping -c 3 192.168.88.1
ping -c 3 <host-in-remote-lan>
```

З Remote LAN:

```bash
ping -c 3 10.0.0.254
ping -c 3 <host-in-home-lan>
```

Обидва напрямки — обов’язковий критерій site-to-site.

### Крок 7 — road-warrior не плутати

Окремий peer для Mac (`/32`) **не** замінює site-to-site peer. Не кладіть remote LAN тільки в conf ноутбука, якщо мета — щоб **уся** home LAN ходила в remote без клієнта на кожному ПК (тоді потрібен саме router-to-router + routes на A).

## Результат

- Дві LAN доступні одна одній через WireGuard без full-tunnel.
- Учень відрізняє road-warrior і site-to-site.
- LAN-префікси в `allowed-address`, routes і forward перевірені **в обидва боки**.

## Quiz

Після модуля пройдіть quiz: `quizzes/10.json` (або в HTML-курсі).
