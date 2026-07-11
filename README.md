# WireGuard для macOS і MikroTik

Практичний навчальний курс: теорія, CLI-практика, **quiz у кожному з 12 модулів**, лабораторні роботи та підсумковий проєкт.

## Швидкий старт

```bash
open index.html
# або
open course.html
```

Працює **офлайн** (без CDN): HTML + CSS + JS.

## Структура

| Шлях | Зміст |
|------|--------|
| `WireGuard для macOS і MikroTik.md` | Вихідна програма навчання |
| `lessons/01…14-*.md` | Розгорнуті уроки українською |
| `quizzes/01…12.json` | Quiz JSON (методика Creator_quiz) |
| `index.html` | Огляд курсу (Google Material UI) |
| `course.html` | Інтерактивний перегляд уроків + quiz |
| `assets/css/course.css` | Стилі (кольори Google: blue/green/yellow/red) |
| `assets/js/data.js` | Зібрані уроки HTML + quiz data |
| `assets/js/app.js` | Навігація, прогрес, логіка quiz |
| `scripts/build_data.py` | Перегенерація `data.js` з md/json |

## Модулі

1. Основи VPN і WireGuard  
2. Криптографічні ключі  
3. Конфігурація WireGuard  
4. WireGuard на MikroTik  
5. Запуск тунелю на macOS  
6. AllowedIPs і маршрутизація  
7. Firewall і NAT  
8. Діагностика WireGuard  
9. Доступ до LAN і SSH  
10. Site-to-site WireGuard  
11. DNS через WireGuard  
12. Безпека та експлуатація  
13. Лабораторні роботи (1–8)  
14. Підсумковий проєкт  

## Quiz

- Формат: JSON-масив, 6 питань на модуль, 3 варіанти, `correct` (0-based), `feedback`
- Методика: `/Users/szubar/Projects/ACTIVE/Creator_quiz` (адаптовано: quiz **у кожній** частині 1–12)
- У HTML: вибір → підсвітка → пояснення → score; pass ≈ ≥70%
- Прогрес: `localStorage` ключ `wg-course-progress-v1`

## Перегенерація data.js

```bash
python3 scripts/build_data.py
```

## Критерій завершення (з програми)

Учень отримує незнайомий WireGuard-конфіг і може:

1. пояснити кожен параметр;  
2. безпечно додати peer;  
3. перевірити маршрути;  
4. підтвердити handshake;  
5. знайти причину відсутності доступу;  
6. відкликати доступ без поломки інших peers.  

**Не зберігайте private keys у Git і в навчальних нотатках.**
