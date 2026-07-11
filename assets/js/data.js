window.COURSE_DATA = {
  "courseTitle": "WireGuard для macOS і MikroTik",
  "courseSubtitle": "Практичний курс: ключі, peers, тунелі, firewall, діагностика",
  "modules": [
    {
      "id": "01",
      "file": "01-osnovy-vpn-i-wireguard.md",
      "title": "Основи VPN і WireGuard",
      "accent": "theory",
      "hasQuiz": true,
      "html": "<h1>Модуль 1. Основи VPN і WireGuard</h1>\n<h2>Мета</h2>\n<p>Зрозуміти, що таке VPN і WireGuard, чим тунель відрізняється від маршрутизації та firewall, і перевірити наявність інструментів на macOS. Після модуля ви зможете пояснити базову схему Mac ⇄ Internet ⇄ MikroTik ⇄ LAN.</p>\n<h2>Теорія</h2>\n<h3>Що таке VPN</h3>\n<p><strong>VPN</strong> (Virtual Private Network) — це спосіб побудувати <strong>захищений мережевий шлях</strong> між вашим пристроєм і віддаленою мережею через ненадійний інтернет. Пакети шифруються, інкапсулюються й передаються так, ніби ви «в середині» віддаленої мережі — навіть якщо фізично ви в кафе, у мобільній мережі чи в іншій країні.</p>\n<p>VPN не замінює:</p>\n<ul>\n<li><strong>маршрутизацію</strong> (куди піде пакет);</li>\n<li><strong>firewall</strong> (чи дозволено цей пакет);</li>\n<li><strong>DNS</strong> (як ім’я перетворюється на IP);</li>\n<li><strong>сервіси</strong> (SSH, SMB, веб — це окремі служби поверх мережі).</li>\n</ul>\n<p>VPN лише створює <strong>захищений канал</strong> і (часто) додає <strong>маршрути</strong> для певних підмереж.</p>\n<h3>Тунель, peer, endpoint</h3>\n<p>Три ключові поняття WireGuard:</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Термін</th><th>Що це</th></tr>\n<tr><td><strong>Тунель (tunnel)</strong></td><td>Віртуальний мережевий інтерфейс (на macOS — <code>utun…</code>), через який йде зашифрований трафік</td></tr>\n<tr><td><strong>Peer</strong></td><td>Віддалена сторона з&#x27;єднання: інший Mac, телефон, або MikroTik. У кожного peer є public key і набір дозволених адрес</td></tr>\n<tr><td><strong>Endpoint</strong></td><td>IP:порт, куди надсилати UDP-пакети WireGuard (наприклад <code>203.0.113.10:51820</code>)</td></tr>\n</table></div>\n<p>Спрощено:</p>\n<pre class=\"code-block language-text\"><code>[Interface]  — «я» (мій private key, моя VPN-адреса)\n[Peer]       — «той, з ким з&#x27;єднуюсь» (його public key, endpoint, AllowedIPs)</code></pre>\n<h3>Чим WireGuard відрізняється від OpenVPN, IPsec і SSH</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>Технологія</th><th>Характер</th><th>Типовий транспорт</th><th>Складність</th></tr>\n<tr><td><strong>WireGuard</strong></td><td>Сучасний VPN-протокол, мінімальний код</td><td>UDP (часто 51820)</td><td>Низька конфігурація, ключі замість паролів</td></tr>\n<tr><td><strong>OpenVPN</strong></td><td>Зрілий VPN, TLS/сертифікати</td><td>UDP або TCP</td><td>Більше опцій, важча налаштування</td></tr>\n<tr><td><strong>IPsec</strong></td><td>Стандарт VPN у enterprise/router</td><td>UDP 500/4500 + ESP</td><td>Багато режимів, складна діагностика</td></tr>\n<tr><td><strong>SSH</strong></td><td>Віддалений доступ до shell/портів</td><td>TCP 22</td><td>Не повноцінний L3-VPN для всієї мережі</td></tr>\n</table></div>\n<p>Практичні відмінності WireGuard:</p>\n<ul>\n<li><strong>Немає логінів і паролів</strong> — лише пари ключів (і опційно PresharedKey).</li>\n<li><strong>Малий і передбачуваний</strong> стек криптографії — менше «ручок», менше помилок конфігурації.</li>\n<li><strong>UDP-only</strong> — якщо firewall блокує UDP 51820, handshake не відбудеться (TCP fallback, як у OpenVPN, немає).</li>\n<li><strong>Працює на рівні мережі (L3)</strong> — після тунелю ви оперуєте IP-адресами й маршрутами, а не «сесією логіну».</li>\n</ul>\n<p>SSH корисно порівнювати так: SSH дає <strong>доступ до сервісу</strong>; WireGuard дає <strong>мережевий шлях</strong>. Часто їх комбінують: спочатку VPN, потім SSH всередині LAN — без відкритого порту 22 в інтернет.</p>\n<h3>UDP і порт 51820</h3>\n<p>WireGuard використовує <strong>UDP</strong>. Порт за замовчуванням у багатьох прикладах — <strong>51820</strong>, але це <strong>не магічне число</strong>: на MikroTik і клієнті порт має збігатися з тим, що слухає сервер, і з тим, що пропущено firewall.</p>\n<p>Чому це важливо:</p>\n<ul>\n<li>NAT і мобільні мережі інколи агресивно «чистять» UDP-стани — звідси <code>PersistentKeepalive</code>.</li>\n<li>Блокування UDP на вхід до MikroTik = <strong>немає handshake</strong>, навіть якщо ключі ідеальні.</li>\n<li>Діагностика починається з: «чи доходить UDP до endpoint?»</li>\n</ul>\n<h3>Чому немає паролів</h3>\n<p>Автентифікація peer у WireGuard — <strong>криптографічна</strong>:</p>\n<ul>\n<li>ви доводите володіння <strong>private key</strong>, що відповідає <strong>public key</strong>, який peer уже знає;</li>\n<li>немає бази користувачів, немає «forgot password»;</li>\n<li>компрометація = витік <strong>private key</strong> (або PresharedKey), а не вгадування пароля.</li>\n</ul>\n<p>Наслідки для безпеки:</p>\n<ul>\n<li>private key = <strong>секрет пристрою</strong>, не «пароль, який можна скинути в support»;</li>\n<li>кожен пристрій — <strong>окремий peer</strong> і окрема пара ключів;</li>\n<li>відкликання доступу = вимкнути/видалити peer на MikroTik, а не «змінити пароль усім».</li>\n</ul>\n<h3>Що робить WireGuard, а що — ні</h3>\n<p><strong>WireGuard робить:</strong></p>\n<ul>\n<li>шифрує й автентифікує пакети між peers;</li>\n<li>асоціює peer із набором IP (<code>AllowedIPs</code> / <code>allowed-address</code>);</li>\n<li>підтримує peer-to-peer UDP і оновлення endpoint (roaming).</li>\n</ul>\n<p><strong>WireGuard не робить сам по собі:</strong></p>\n<ul>\n<li>не відкриває firewall на MikroTik;</li>\n<li>не додає NAT для full-tunnel (це окремо);</li>\n<li>не налаштовує DNS;</li>\n<li>не гарантує доступ до LAN, якщо route/forward заборонені;</li>\n<li>не замінює політику «кому куди можна ходити».</li>\n</ul>\n<p>Тому типова схема курсу:</p>\n<pre class=\"code-block language-text\"><code>Mac ⇄ Internet ⇄ MikroTik ⇄ LAN</code></pre>\n<ol>\n<li><strong>Mac</strong> — клієнт WireGuard (<code>wg</code> / App), свій private key, VPN-адреса.</li>\n<li><strong>Internet</strong> — UDP до public IP:51820 (або DDNS).</li>\n<li><strong>MikroTik</strong> — WireGuard interface + peer + address + firewall + routes.</li>\n<li><strong>LAN</strong> — цільові хости (<code>10.0.0.0/24</code> тощо), доступні лише якщо forward/route дозволені.</li>\n</ol>\n<h2>Практика</h2>\n<p>Перевірити, що на macOS встановлені інструменти WireGuard (CLI).</p>\n<h3>Крок 1. Знайти <code>wg</code></h3>\n<pre class=\"code-block language-bash\"><code>command -v wg</code></pre>\n<p><strong>Очікуваний результат:</strong> шлях на кшталт <code>/opt/homebrew/bin/wg</code> або <code>/usr/local/bin/wg</code>.  </p>\n<p>Якщо порожньо — CLI не в PATH (встановіть WireGuard tools, наприклад через Homebrew, або використовуйте лише GUI-додаток WireGuard).</p>\n<h3>Крок 2. Знайти <code>wg-quick</code></h3>\n<pre class=\"code-block language-bash\"><code>command -v wg-quick</code></pre>\n<p><strong>Очікуваний результат:</strong> шлях до <code>wg-quick</code>. Це скрипт, який піднімає інтерфейс, адреси та маршрути з <code>.conf</code>.</p>\n<h3>Крок 3. Версія</h3>\n<pre class=\"code-block language-bash\"><code>wg --version</code></pre>\n<p><strong>Очікуваний результат:</strong> рядок із версією <code>wireguard-tools</code>. Запам’ятайте, що версія tools і kernel/userspace backend можуть відрізнятися; для навчання достатньо, що команда відповідає.</p>\n<h3>Крок 4. Зафіксувати схему</h3>\n<p>Накресліть або збережіть у нотатках:</p>\n<pre class=\"code-block language-text\"><code>Mac ⇄ Internet ⇄ MikroTik ⇄ LAN</code></pre>\n<p>Підпишіть для себе:</p>\n<ul>\n<li>де endpoint (public IP MikroTik);</li>\n<li>де peer (ваш Mac);</li>\n<li>де LAN-адреси, до яких ви хочете ходити пізніше.</li>\n</ul>\n<h2>Результат</h2>\n<p>Учень:</p>\n<ul>\n<li>пояснює VPN як захищений мережевий шлях, а не «логін у роутер»;</li>\n<li>розрізняє tunnel / peer / endpoint;</li>\n<li>порівнює WireGuard з OpenVPN, IPsec і SSH на рівні призначення;</li>\n<li>знає роль UDP 51820 і відсутність паролів;</li>\n<li>перевірив наявність <code>wg</code> і <code>wg-quick</code> на Mac;</li>\n<li>тримає в голові схему <strong>Mac ⇄ Internet ⇄ MikroTik ⇄ LAN</strong>.</li>\n</ul>",
      "quiz": [
        {
          "title": "Призначення VPN",
          "question": "Що головне робить VPN у схемі доступу Mac → віддалена мережа через інтернет?",
          "options": [
            "Замінює firewall і DNS на MikroTik",
            "Будує захищений мережевий шлях (тунель) через ненадійну мережу",
            "Автоматично відкриває SSH-порт 22 у всьому інтернеті"
          ],
          "correct": 1,
          "feedback": "VPN шифрує й інкапсулює трафік між точками. Firewall, DNS і сервіси (SSH) залишаються окремими шарами."
        },
        {
          "title": "Endpoint у WireGuard",
          "question": "Що таке endpoint у контексті WireGuard?",
          "options": [
            "IP:порт, куди надсилаються UDP-пакети WireGuard",
            "Логін і пароль для входу на MikroTik",
            "Приватний ключ клієнта на macOS"
          ],
          "correct": 0,
          "feedback": "Endpoint — адреса (і порт) peer, куди клієнт шле UDP. Ключі й облікові записи MikroTik — це інші поняття."
        },
        {
          "title": "WireGuard і паролі",
          "question": "Чому в WireGuard зазвичай немає логінів і паролів для peers?",
          "options": [
            "Бо протокол працює лише всередині LAN без автентифікації",
            "Бо автентифікація базується на криптографічних ключах, а не на облікових записах",
            "Бо пароль закодовано всередині UDP-порту 51820"
          ],
          "correct": 1,
          "feedback": "Peer ідентифікується public key і доводить володіння відповідним private key. Порт — лише транспорт, не «пароль»."
        },
        {
          "title": "Порівняння з SSH",
          "question": "Яке твердження найкраще описує різницю між WireGuard і SSH?",
          "options": [
            "SSH — повноцінний L3-VPN; WireGuard лише відкриває shell",
            "Вони ідентичні протоколи з різними назвами портів",
            "WireGuard дає мережевий шлях (L3); SSH — доступ до сервісу поверх мережі"
          ],
          "correct": 2,
          "feedback": "WireGuard будує тунель на рівні IP. SSH — окремий сервіс (часто TCP 22), який можна безпечно використовувати вже всередині VPN."
        },
        {
          "title": "Роль UDP 51820",
          "question": "Що станеться, якщо firewall на MikroTik блокує вхідний UDP на listen-port WireGuard?",
          "options": [
            "Handshake не встановиться, навіть якщо ключі правильні",
            "WireGuard автоматично перейде на TCP 443",
            "Тунель працюватиме, але лише для DNS"
          ],
          "correct": 0,
          "feedback": "WireGuard — UDP-only. Без доставки UDP до endpoint криптографічно правильні ключі не допоможуть: handshake не відбудеться."
        },
        {
          "title": "Межі відповідальності WG",
          "question": "Інтерфейс WireGuard піднятий і handshake є, але до хоста в LAN доступу немає. Що з цього найімовірніше?",
          "options": [
            "WireGuard «сам» завжди відкриває весь LAN — проблема лише в кабелі Mac",
            "Проблема може бути в маршрутизації або firewall forward, а не в самому шифруванні тунелю",
            "Обов’язково зламаний private key клієнта, інакше LAN завжди доступний"
          ],
          "correct": 1,
          "feedback": "WireGuard забезпечує захищений шлях між peers. Доступ у LAN залежить від AllowedIPs/routes і правил firewall на MikroTik."
        }
      ]
    },
    {
      "id": "02",
      "file": "02-kryptografichni-kliuchi.md",
      "title": "Криптографічні ключі",
      "accent": "keys",
      "hasQuiz": true,
      "html": "<h1>Модуль 2. Криптографічні ключі</h1>\n<h2>Мета</h2>\n<p>Навчитися генерувати, перевіряти та безпечно зберігати ключі WireGuard: PrivateKey, PublicKey і PresharedKey. Після модуля private key ніколи не потрапляє в Git, чати чи публічну документацію.</p>\n<h2>Теорія</h2>\n<h3>Три типи матеріалу в WireGuard</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>Параметр</th><th>Хто бачить</th><th>Навіщо</th></tr>\n<tr><td><strong>PrivateKey</strong></td><td>Тільки власник інтерфейсу/пристрою</td><td>Підпис і розшифрування «своєї» сторони</td></tr>\n<tr><td><strong>PublicKey</strong></td><td>Peer, адмін, документація peers</td><td>Ідентифікація сторони: «цей peer — ось цей public key»</td></tr>\n<tr><td><strong>PresharedKey</strong> (PSK)</td><td>Обидві сторони тунелю (секрет)</td><td>Додатковий спільний секрет (defense in depth / post-quantum hygiene)</td></tr>\n</table></div>\n<p>WireGuard <strong>не використовує</strong> логіни/паролі. Якщо хтось має ваш PrivateKey — він <strong>є</strong> вами для peer, який довіряє відповідному PublicKey.</p>\n<h3>PrivateKey</h3>\n<ul>\n<li>Генерується локально (<code>wg genkey</code>).</li>\n<li><strong>Ніколи</strong> не копіюється в Telegram, email, GitHub, Notion «для зручності», скріншоти, тікети.</li>\n<li>На сервері (MikroTik) private key живе на <strong>інтерфейсі</strong> WireGuard; на клієнті — у <code>.conf</code> секції <code>[Interface]</code>.</li>\n<li>Компрометація private key = <strong>негайна ротація</strong>: нова пара, оновити peer, старий peer вимкнути.</li>\n</ul>\n<h3>PublicKey</h3>\n<ul>\n<li>Обчислюється з private: <code>echo &#x27;&lt;private&gt;&#x27; | wg pubkey</code>.</li>\n<li>Саме public key клієнта ви вставляєте в peer на MikroTik.</li>\n<li>Саме public key MikroTik (сервера) ви вставляєте в <code>[Peer]</code> на Mac.</li>\n<li>Public key <strong>можна</strong> передавати: це не секрет у класичному сенсі, але його не варто плутати з private.</li>\n</ul>\n<p>Зв’язок:</p>\n<pre class=\"code-block language-text\"><code>PrivateKey  ──wg pubkey──►  PublicKey\n     │                          │\n  тримати в секреті      віддати peer / admin</code></pre>\n<p>Перевірка відповідності: якщо з вашого private не виходить той public, який записаний у peer — handshake <strong>не</strong> буде, незалежно від firewall.</p>\n<h3>PresharedKey</h3>\n<ul>\n<li>Опційний спільний секрет (<code>wg genpsk</code>).</li>\n<li>Має бути <strong>однаковий</strong> з обох боків (клієнт і peer на роутері).</li>\n<li>Це <strong>теж секрет</strong> — поводьтеся як із private key (права файлів, не в Git).</li>\n<li>Без PSK WireGuard працює; PSK підсилює криптографічний профіль пари peers.</li>\n</ul>\n<h3>Права файлів: 600 і 700</h3>\n<p>На macOS/Linux:</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Об’єкт</th><th>Права</th><th>Значення</th></tr>\n<tr><td>Файл із private key / <code>.conf</code></td><td><strong>600</strong> (<code>rw-------</code>)</td><td>Читає/пише лише власник</td></tr>\n<tr><td>Каталог для ключів</td><td><strong>700</strong> (<code>rwx------</code>)</td><td>Лише власник заходить у теку</td></tr>\n</table></div>\n<p>Навіщо:</p>\n<ul>\n<li>інші локальні користувачі не читають ключі;</li>\n<li>звичка «секрет = вузькі права» зменшує випадковий витік;</li>\n<li>у Git все одно <strong>не</strong> коміть <code>.conf</code> з PrivateKey — навіть з 600.</li>\n</ul>\n<h3>Де зберігати</h3>\n<p>Рекомендована модель для курсу:</p>\n<pre class=\"code-block language-text\"><code>~/.wireguard/          # поза проєктом Git\n  lab.conf             # 600\n  keys/\n    client.key         # 600 — private\n    client.pub         # public (можна окремо)</code></pre>\n<ul>\n<li><strong>Поза</strong> репозиторієм <code>Learning_course_WireGuard</code> і будь-яким shared clone.</li>\n<li>Backup ключів — окремий захищений носій/менеджер секретів, не «архів у iCloud у відкритому вигляді».</li>\n<li>У документації курсу — <strong>плейсхолдери</strong>: <code>PrivateKey = &lt;CLIENT_PRIVATE_KEY&gt;</code>.</li>\n</ul>\n<h3>Один пристрій — одна пара</h3>\n<p>Не використовуйте <strong>один</strong> PrivateKey на Mac, iPhone і ноутбуці:</p>\n<ul>\n<li>складно відкликати один пристрій;</li>\n<li>важче аудитити «хто online»;</li>\n<li>на MikroTik peer зазвичай прив’язаний до <code>/32</code> адреси — конфлікти адрес і плутанина.</li>\n</ul>\n<h2>Практика</h2>\n<p>Усі команди — на macOS. Створюємо <strong>навчальну</strong> пару ключів (не продакшен).</p>\n<h3>Крок 1. Захищена папка</h3>\n<pre class=\"code-block language-bash\"><code>mkdir -p ~/.wireguard/keys\nchmod 700 ~/.wireguard\nchmod 700 ~/.wireguard/keys</code></pre>\n<p><strong>Очікувано:</strong> каталоги існують; <code>ls -ld ~/.wireguard ~/.wireguard/keys</code> показує <code>drwx------</code>.</p>\n<h3>Крок 2. Згенерувати private key</h3>\n<pre class=\"code-block language-bash\"><code>umask 077\nwg genkey | tee ~/.wireguard/keys/lab-client.key | wg pubkey &gt; ~/.wireguard/keys/lab-client.pub\nchmod 600 ~/.wireguard/keys/lab-client.key\nchmod 600 ~/.wireguard/keys/lab-client.pub</code></pre>\n<p><strong>Що відбувається:</strong></p>\n<ol>\n<li><code>wg genkey</code> — новий private key (один рядок base64).</li>\n<li><code>tee</code> — зберігає private у файл і одночасно передає в <code>wg pubkey</code>.</li>\n<li><code>wg pubkey</code> — пише відповідний public key у <code>.pub</code>.</li>\n</ol>\n<p><strong>Перевірка прав:</strong></p>\n<pre class=\"code-block language-bash\"><code>ls -l ~/.wireguard/keys/</code></pre>\n<p>Очікувано: <code>-rw-------</code> для файлів ключів.</p>\n<h3>Крок 3. Перевірити відповідність</h3>\n<pre class=\"code-block language-bash\"><code>wg pubkey &lt; ~/.wireguard/keys/lab-client.key\ncat ~/.wireguard/keys/lab-client.pub</code></pre>\n<p>Обидва рядки <strong>мають збігатися</strong>. Якщо ні — помилка в пайплайні або пошкоджений файл.</p>\n<h3>Крок 4. Показати лише public (без витоку private)</h3>\n<pre class=\"code-block language-bash\"><code>cat ~/.wireguard/keys/lab-client.pub</code></pre>\n<p>Саме цей рядок можна безпечно передати адміну MikroTik для створення peer.  </p>\n<p><strong>Не</strong> робіть <code>cat lab-client.key</code> у shared screen / лог сесії.</p>\n<h3>Крок 5. Опційно: PresharedKey</h3>\n<pre class=\"code-block language-bash\"><code>wg genpsk | tee ~/.wireguard/keys/lab-client.psk\nchmod 600 ~/.wireguard/keys/lab-client.psk</code></pre>\n<p>PSK — спільний секрет; зберігайте як private.</p>\n<h3>Крок 6. Переконатися, що ключі поза Git</h3>\n<pre class=\"code-block language-bash\"><code># з кореня навчального репозиторію\ngit status\n# не повинно з’являтися ~/.wireguard — це home, не workspace</code></pre>\n<p>Якщо колись скопіюєте <code>.conf</code> у проєкт — додайте в <code>.gitignore</code> і <strong>не</strong> комітьте історію з секретами.</p>\n<h2>Результат</h2>\n<p>Учень:</p>\n<ul>\n<li>розрізняє PrivateKey, PublicKey і PresharedKey;</li>\n<li>генерує пару через <code>wg genkey</code> / <code>wg pubkey</code> і опційно <code>wg genpsk</code>;</li>\n<li>виставляє <code>700</code> на каталоги та <code>600</code> на файли;</li>\n<li>перевіряє, що public відповідає private;</li>\n<li>зберігає ключі <strong>поза Git</strong> і не світить private в чатах.</li>\n</ul>",
      "quiz": [
        {
          "title": "Що тримати в секреті",
          "question": "Який матеріал WireGuard ніколи не можна передавати peer, у Git чи в чат підтримки?",
          "options": [
            "PublicKey сервера (MikroTik interface)",
            "PrivateKey вашого інтерфейсу/клієнта",
            "Коментар peer на кшталт lab-mac-client"
          ],
          "correct": 1,
          "feedback": "PrivateKey — повний секрет сторони. PublicKey навпаки потрібен peer для ідентифікації; коментарі не є крипто-секретом."
        },
        {
          "title": "Зв’язок ключів",
          "question": "Як public key пов’язаний із private key у WireGuard?",
          "options": [
            "Public key — це просто private key, записаний у зворотному порядку base64",
            "Вони незалежні: public генерується окремою командою без private",
            "Public key обчислюється з private (наприклад через wg pubkey) і має йому відповідати"
          ],
          "correct": 2,
          "feedback": "З private однозначно виводиться public. Якщо peer знає «не той» public, handshake з вашим private не зійдеться."
        },
        {
          "title": "Права на файл ключа",
          "question": "Які права найдоречніші для файлу з PrivateKey на macOS?",
          "options": [
            "600 (rw-------) — лише власник",
            "777 (rwxrwxrwx) — щоб wg-quick завжди мав доступ",
            "644 (rw-r--r--) — стандарт для конфігів у /etc"
          ],
          "correct": 0,
          "feedback": "Секретні файли обмежують читання власником (600). 644/777 дозволяють іншим локальним користувачам читати ключ."
        },
        {
          "title": "PresharedKey",
          "question": "Яке твердження про PresharedKey правильне?",
          "options": [
            "PSK замінює PublicKey і його можна публікувати в документації",
            "PSK — опційний спільний секрет обох сторін; його теж треба захищати",
            "PSK потрібен лише для TCP-режиму WireGuard"
          ],
          "correct": 1,
          "feedback": "PresharedKey — додатковий секрет (wg genpsk), однаковий з обох боків. Це не публічний ідентифікатор і не «TCP-опція»."
        },
        {
          "title": "Команда генерації",
          "question": "Який пайплайн коректно створює пару private+public?",
          "options": [
            "wg genpsk | wg genkey",
            "wg pubkey | tee private.key",
            "wg genkey | tee client.key | wg pubkey > client.pub"
          ],
          "correct": 2,
          "feedback": "genkey дає private; його зберігають і одночасно передають у pubkey. genpsk — окремо для PSK; pubkey сам private не створює."
        },
        {
          "title": "Зберігання поза Git",
          "question": "Чому навчальні/робочі ключі краще тримати в ~/.wireguard, а не в репозиторії курсу?",
          "options": [
            "Бо WireGuard читає ключі лише з домашнього каталогу за специфікацією протоколу",
            "Бо Git-історія легко випадково публікує секрети, навіть якщо файл потім видалили",
            "Бо chmod 600 не працює всередині git clone"
          ],
          "correct": 1,
          "feedback": "Головний ризик — потрапляння PrivateKey у commit/push/історію. Права chmod і «де лежить wg» — другорядні порівняно з витоком через VCS."
        }
      ]
    },
    {
      "id": "03",
      "file": "03-konfiguratsiya-wireguard.md",
      "title": "Конфігурація WireGuard",
      "accent": "config",
      "hasQuiz": true,
      "html": "<h1>Модуль 3. Конфігурація WireGuard</h1>\n<h2>Мета</h2>\n<p>Навчитися читати й складати клієнтський <code>.conf</code>: розрізняти <code>[Interface]</code> і <code>[Peer]</code>, розуміти Address, Endpoint, AllowedIPs і PersistentKeepalive. Після модуля ви пояснюєте кожен рядок мінімального конфігу.</p>\n<h2>Теорія</h2>\n<h3>Файл конфігурації</h3>\n<p>Типовий клієнтський файл (macOS / <code>wg-quick</code>):</p>\n<pre class=\"code-block language-ini\"><code>[Interface]\nPrivateKey =\nAddress =\n\n[Peer]\nPublicKey =\nEndpoint =\nAllowedIPs =\nPersistentKeepalive =</code></pre>\n<p>Це <strong>не</strong> «логін-форма». Кожен параметр має мережеве або криптографічне значення.</p>\n<h3><code>[Interface]</code> — «я»</h3>\n<p>Секція описує <strong>локальну</strong> сторону тунелю (ваш Mac).</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Параметр</th><th>Роль</th></tr>\n<tr><td><strong>PrivateKey</strong></td><td>Ваш секрет. Відповідає public key, який peer на MikroTik знає як «цей клієнт»</td></tr>\n<tr><td><strong>Address</strong></td><td>VPN-адреса інтерфейсу, напр. <code>10.0.99.13/32</code>. Це IP <strong>всередині</strong> тунельної мережі</td></tr>\n<tr><td><strong>DNS</strong> (опційно)</td><td>Резолвер після підняття тунелю; WireGuard сам DNS не «є» — це зручність wg-quick/App</td></tr>\n<tr><td><strong>ListenPort</strong> (рідко на клієнті)</td><td>Локальний UDP-порт; зазвичай не задають road-warrior клієнту</td></tr>\n</table></div>\n<p><strong>Address</strong> — це не Endpoint і не LAN-адреса MikroTik. Це ваш ідентифікатор у VPN-підмережі (у курсі часто <code>10.0.99.0/24</code>, клієнт <code>.13</code>).</p>\n<p>Маска <code>/32</code> на клієнті звична: «лише ця одна адреса — моя».</p>\n<h3><code>[Peer]</code> — «той, з ким з’єднуюсь»</h3>\n<p>Секція описує <strong>віддалену</strong> сторону (MikroTik або інший peer).</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Параметр</th><th>Роль</th></tr>\n<tr><td><strong>PublicKey</strong></td><td>Public key <strong>серверного</strong> WireGuard interface на MikroTik (не ваш client public!)</td></tr>\n<tr><td><strong>Endpoint</strong></td><td>Куди слати UDP: <code>public-ip:51820</code> або <code>hostname:51820</code></td></tr>\n<tr><td><strong>AllowedIPs</strong></td><td>Які IP (з погляду <strong>клієнта</strong>) «належать» цьому peer: і <strong>крипто-маршрутизація</strong>, і підказка для системних маршрутів (wg-quick)</td></tr>\n<tr><td><strong>PersistentKeepalive</strong></td><td>Інтервал (сек) keepalive UDP, часто <code>25</code>, щоб NAT не «забув» сесію</td></tr>\n<tr><td><strong>PresharedKey</strong> (опційно)</td><td>Той самий PSK, що й на peer MikroTik</td></tr>\n</table></div>\n<h3>Різниця: адреса інтерфейсу vs AllowedIPs</h3>\n<p>Це найчастіша плутанина:</p>\n<pre class=\"code-block language-text\"><code>Address = 10.0.99.13/32\n    → «Хто я у VPN-мережі»\n\nAllowedIPs = 10.0.99.0/24\n    → «Які пакети відправляти в цей peer / шифрувати до нього»</code></pre>\n<ul>\n<li>Якщо <code>AllowedIPs</code> занадто вузький — ви не дійдете до потрібних LAN.</li>\n<li>Якщо <code>0.0.0.0/0</code> — full-tunnel: майже весь IPv4 піде в peer (потрібен NAT/маршрут на роутері).</li>\n<li>На <strong>MikroTik</strong> у peer є <code>allowed-address</code> — симетрична ідея з боку сервера (які IP клієнт може «представляти»). Для одного road-warrior зазвичай <strong><code>/32</code> клієнта</strong>.</li>\n</ul>\n<h3>Endpoint</h3>\n<pre class=\"code-block language-ini\"><code>Endpoint = public-ip:51820</code></pre>\n<ul>\n<li><code>public-ip</code> — адреса, досяжна <strong>з інтернету</strong> (WAN MikroTik або порт-форвард на UDP 51820).</li>\n<li>Порт має збігатися з <code>listen-port</code> на <code>/interface wireguard</code>.</li>\n<li>З дому «всередині LAN» інколи працює local IP роутера — але зовнішній тест (mobile hotspot) потребує саме <strong>публічного</strong> endpoint.</li>\n</ul>\n<h3>PersistentKeepalive</h3>\n<p>За клієнтом часто стоїть NAT (домашній роутер, мобільний оператор). Без періодичних вихідних UDP-пакетів mapping може зникнути, і MikroTik «не знає», куди слати відповідь.</p>\n<p><code>PersistentKeepalive = 25</code> — типова практика для <strong>ініціатора</strong> (ноутбук/телефон за NAT). На сервері (стабільний public IP) keepalive часто не обов’язковий.</p>\n<h3>Мінімальний робочий приклад (навчальний)</h3>\n<p>Плейсхолдери замість секретів:</p>\n<pre class=\"code-block language-ini\"><code>[Interface]\nPrivateKey = &lt;CLIENT_PRIVATE_KEY&gt;\nAddress = 10.0.99.13/32\n\n[Peer]\nPublicKey = &lt;MIKROTIK_WG_PUBLIC_KEY&gt;\nEndpoint = public-ip:51820\nAllowedIPs = 10.0.99.0/24\nPersistentKeepalive = 25</code></pre>\n<p>Читання рядків:</p>\n<ol>\n<li>Я — <code>10.0.99.13</code> у тунелі.</li>\n<li>Peer — MikroTik з відомим public key.</li>\n<li>UDP йде на <code>public-ip:51820</code>.</li>\n<li>У тунель ідуть пакети до <code>10.0.99.0/24</code> (сама VPN-мережа; для LAN додасте інші підмережі в AllowedIPs — модуль 6).</li>\n<li>Кожні 25 с — keepalive.</li>\n</ol>\n<h2>Практика</h2>\n<h3>Крок 1. Створити мінімальний конфіг</h3>\n<pre class=\"code-block language-bash\"><code>umask 077\ncat &gt; ~/.wireguard/lab.conf &lt;&lt; &#x27;EOF&#x27;\n[Interface]\nPrivateKey = &lt;CLIENT_PRIVATE_KEY&gt;\nAddress = 10.0.99.13/32\n\n[Peer]\nPublicKey = &lt;MIKROTIK_WG_PUBLIC_KEY&gt;\nEndpoint = public-ip:51820\nAllowedIPs = 10.0.99.0/24\nPersistentKeepalive = 25\nEOF\nchmod 600 ~/.wireguard/lab.conf</code></pre>\n<p>Замініть плейсхолдери <strong>локально</strong> (редактор), не вставляючи private key у навчальний репозиторій.</p>\n<h3>Крок 2. Підставити реальний private з файлу ключів (без виводу в термінал-історію shared)</h3>\n<pre class=\"code-block language-bash\"><code># приклад обережної підстановки — робіть свідомо\n# sed / редактори: вставте private лише у ~/.wireguard/lab.conf</code></pre>\n<p>Або вручну: відкрийте <code>~/.wireguard/lab.conf</code>, вставте:</p>\n<ul>\n<li>PrivateKey з <code>~/.wireguard/keys/lab-client.key</code></li>\n<li>PublicKey MikroTik (з <code>/interface wireguard print</code> — public-key інтерфейсу)</li>\n<li>Endpoint — ваш public IP або DNS</li>\n</ul>\n<h3>Крок 3. Переглянути файл із прихованим PrivateKey</h3>\n<pre class=\"code-block language-bash\"><code>grep -v &#x27;^PrivateKey&#x27; ~/.wireguard/lab.conf\n# або:\nsed &#x27;s/^PrivateKey = .*/PrivateKey = &lt;hidden&gt;/&#x27; ~/.wireguard/lab.conf</code></pre>\n<p><strong>Очікувано:</strong> видно Address, Peer, Endpoint, AllowedIPs, Keepalive — без сирого private. Саме такий вигляд підходить для скрінів і SESSION_LOG.</p>\n<h3>Крок 4. Сам собі «поясни кожен рядок»</h3>\n<p>Пройдіться вголос або в нотатках:</p>\n<ul>\n<li>Чому Address <code>/32</code>, а AllowedIPs <code>/24</code>?</li>\n<li>Чий PublicKey у <code>[Peer]</code>?</li>\n<li>Чи endpoint досяжний з тієї мережі, звідки ви тестуєте?</li>\n</ul>\n<p>Поки <strong>не</strong> піднімайте тунель, якщо peer на MikroTik ще не створений (модуль 4–5) — спочатку конфіг має бути <strong>зрозумілим</strong>.</p>\n<h2>Результат</h2>\n<p>Учень:</p>\n<ul>\n<li>читає <code>.conf</code> і пояснює кожен параметр;</li>\n<li>відрізняє локальний <code>[Interface]</code> від віддаленого <code>[Peer]</code>;</li>\n<li>розуміє різницю Address vs AllowedIPs vs Endpoint;</li>\n<li>має мінімальний навчальний конфіг з <code>10.0.99.13/32</code> і вміє показувати його без витоку PrivateKey.</li>\n</ul>",
      "quiz": [
        {
          "title": "Секція Interface",
          "question": "Що описує секція [Interface] у клієнтському .conf?",
          "options": [
            "Локальну сторону тунелю: свій PrivateKey і Address",
            "Тільки public key і Endpoint MikroTik",
            "Список firewall-правил на роутері"
          ],
          "correct": 0,
          "feedback": "[Interface] — «я»: private key і VPN-адреса. Endpoint і public key сервера живуть у [Peer]."
        },
        {
          "title": "Address vs AllowedIPs",
          "question": "У конфігу Address = 10.0.99.13/32 і AllowedIPs = 10.0.99.0/24. Що це означає?",
          "options": [
            "Address — мережі peer; AllowedIPs — ваш логін",
            "Address — хто ви в VPN; AllowedIPs — які IP направляти/шифрувати цьому peer",
            "Обидва параметри задають один і той самий Endpoint"
          ],
          "correct": 1,
          "feedback": "Address ідентифікує клієнта в тунельній мережі. AllowedIPs визначає, який трафік іде в цей peer (і які routes додасть wg-quick)."
        },
        {
          "title": "PublicKey у Peer",
          "question": "Чий PublicKey має стояти в [Peer] на Mac для доступу до MikroTik?",
          "options": [
            "Public key WireGuard-інтерфейсу на MikroTik",
            "Public key вашого lab-client (той самий, що PrivateKey клієнта)",
            "Будь-який ключ з output wg genpsk"
          ],
          "correct": 0,
          "feedback": "У [Peer] — ідентифікатор віддаленої сторони: public key серверного WG-інтерфейсу. Свій public віддають у peer на MikroTik, а не собі в [Peer]."
        },
        {
          "title": "PersistentKeepalive",
          "question": "Навіщо клієнту за NAT часто ставлять PersistentKeepalive = 25?",
          "options": [
            "Щоб збільшити MTU тунелю до 25 байт",
            "Щоб замінити AllowedIPs на full-tunnel",
            "Щоб періодично надсилати UDP і підтримувати NAT mapping / досяжність peer"
          ],
          "correct": 2,
          "feedback": "Keepalive тримає UDP-стан на NAT, щоб відповіді від MikroTik могли дійти до клієнта. Це не MTU і не заміна AllowedIPs."
        },
        {
          "title": "Endpoint",
          "question": "Що має містити рядок Endpoint у типовому road-warrior клієнті?",
          "options": [
            "Лише порт без IP, наприклад :51820",
            "Досяжний host/IP і UDP-порт listen WireGuard, напр. public-ip:51820",
            "VPN-адресу клієнта 10.0.99.13/32"
          ],
          "correct": 1,
          "feedback": "Endpoint = куди слати UDP (адреса + порт сервера). VPN Address клієнта — окреме поле Address у [Interface]."
        },
        {
          "title": "Безпечний перегляд conf",
          "question": "Як безпечніше показати .conf колезі або в навчальному лозі?",
          "options": [
            "cat conf і замаскувати/прибрати рядок PrivateKey",
            "Завжди надсилати повний файл з private — інакше peer не перевірять",
            "Замінити PublicKey сервера на genpsk перед відправкою"
          ],
          "correct": 0,
          "feedback": "PrivateKey приховують (grep -v / sed). PublicKey сервера й Endpoint потрібні для розуміння конфігу і не замінюють private клієнта."
        }
      ]
    },
    {
      "id": "04",
      "file": "04-wireguard-na-mikrotik.md",
      "title": "WireGuard на MikroTik",
      "accent": "mikrotik",
      "hasQuiz": true,
      "html": "<h1>Модуль 4. WireGuard на MikroTik</h1>\n<h2>Мета</h2>\n<p>Орієнтуватися в об’єктах RouterOS для WireGuard, безпечно додавати peer без конфлікту адрес і без поломки існуючих доступів. Після модуля — backup перед зміною і peer спочатку disabled.</p>\n<h2>Теорія</h2>\n<h3>Об’єкти RouterOS, з якими працюємо</h3>\n<pre class=\"code-block language-text\"><code>/interface wireguard          — сам тунельний інтерфейс (listen-port, private/public key)\n/interface wireguard peers    — список peers (клієнти, site-to-site)\n/ip address                   — адреса WG-інтерфейсу, напр. 10.0.99.1/24\n/ip firewall filter           — input UDP 51820, forward у LAN\n/ip route                     — маршрути (часто автоматичні + політики для LAN/VPN)</code></pre>\n<p>Логіка «хто є хто»:</p>\n<pre class=\"code-block language-text\"><code>/interface wireguard\n    private-key  →  public-key (як у wg pubkey)\n    listen-port  →  зазвичай 51820\n\n/interface wireguard peers\n    public-key   →  public key КЛІЄНТА (Mac)\n    allowed-address → які IP клієнт може використовувати (часто /32)\n    endpoint     → для road-warrior часто динамічний (порожній до handshake)</code></pre>\n<h3>Private/public на інтерфейсі</h3>\n<ul>\n<li><strong>Один</strong> WireGuard interface на MikroTik має <strong>свою</strong> пару ключів.</li>\n<li>Public key <strong>інтерфейсу</strong> потрапляє в <code>[Peer] PublicKey = ...</code> на Mac.</li>\n<li>Private key інтерфейсу <strong>не</strong> віддають клієнтам і не кладуть у Git.</li>\n</ul>\n<p>Клієнт <strong>не</strong> є «логіном на роутері» — клієнт є <strong>окремим peer</strong> з власним public key.</p>\n<h3>Клієнт як peer</h3>\n<p>На MikroTik ви <strong>не</strong> створюєте «акаунт WireGuard». Ви:</p>\n<ol>\n<li>отримуєте <strong>public key</strong> клієнта;</li>\n<li>виділяєте унікальну VPN-адресу, напр. <code>10.0.99.13/32</code>;</li>\n<li>додаєте peer з <code>allowed-address=10.0.99.13/32</code>;</li>\n<li>переконуєтесь, що firewall/route дозволяють потрібний трафік (детальніше в пізніших модулях курсу).</li>\n</ol>\n<h3><code>allowed-address</code> і <code>/32</code></h3>\n<p>Для road-warrior (один ноутбук):</p>\n<pre class=\"code-block language-text\"><code>allowed-address = 10.0.99.13/32</code></pre>\n<p>Чому не <code>/24</code> на peer клієнта:</p>\n<ul>\n<li><code>/24</code> у allowed-address клієнта означає «цей peer може видавати себе за <strong>всю</strong> підмережу» — небезпечно й конфліктно, якщо кілька peers;</li>\n<li>унікальна <code>/32</code> = один peer → одна адреса → передбачувана маршрутизація.</li>\n</ul>\n<p><strong>Один tunnel IP не можна видавати двом peers.</strong> Другий peer з тією ж <code>/32</code> або overlapping — класична причина «у одного працює, у другого дивно».</p>\n<h3>Firewall і route (коротко, щоб не ламати очікування)</h3>\n<p>WireGuard interface «піднятий» ≠ «доступ у LAN є».</p>\n<p>Мінімальна карта відповідальності:</p>\n<ul>\n<li><strong>input</strong> UDP listen-port — щоб був handshake ззовні;</li>\n<li><strong>address</strong> на WG-інтерфейсі — щоб роутер відповідав у VPN-мережі (напр. <code>10.0.99.1</code>);</li>\n<li><strong>forward</strong> — щоб клієнт ходив у LAN;</li>\n<li><strong>route</strong> — куди слати відповіді/LAN-трафік.</li>\n</ul>\n<p>У цьому модулі фокус — <strong>peer і адресація</strong>; firewall-глибина — окремо, але не ігноруйте backup.</p>\n<h3>Безпечна зміна конфігурації</h3>\n<ol>\n<li><strong>Backup + export</strong> перед будь-якою зміною.</li>\n<li>Додавати peer <strong>disabled=yes</strong>, перевірити параметри, потім увімкнути.</li>\n<li>Не чіпати чужі peers «для тесту».</li>\n<li>Коментарі: <code>comment=&quot;mac-admin-lab&quot;</code> — щоб через місяць зрозуміти, кого вимикати.</li>\n</ol>\n<h2>Практика</h2>\n<p>Працюйте в WinBox / WebFig / SSH. Нижче — CLI RouterOS.</p>\n<h3>Крок 1. Read-only: інтерфейси WireGuard</h3>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard print detail</code></pre>\n<p><strong>На що дивитись:</strong></p>\n<ul>\n<li><code>name</code> (наприклад <code>wg-home</code>);</li>\n<li><code>listen-port</code> (51820 або ваш);</li>\n<li><code>public-key</code> — <strong>цей</strong> ключ іде в клієнтський <code>[Peer]</code>;</li>\n<li><code>running</code> / стан інтерфейсу.</li>\n</ul>\n<p>Private key у detail може відображатися — <strong>не</strong> копіюйте його в чати й логи курсу.</p>\n<h3>Крок 2. Read-only: адреси на WG</h3>\n<pre class=\"code-block language-routeros\"><code>/ip address print detail where interface~&quot;wg&quot;</code></pre>\n<p><strong>Очікувано:</strong> адреса на кшталт <code>10.0.99.1/24</code> на інтерфейсі WireGuard. Це «шлюз» VPN-мережі з погляду багатьох лабораторій.</p>\n<h3>Крок 3. Read-only: існуючі peers</h3>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers print detail</code></pre>\n<p><strong>На що дивитись:</strong></p>\n<ul>\n<li><code>public-key</code> кожного peer;</li>\n<li><code>allowed-address</code> — чи немає дублікатів <code>/32</code>;</li>\n<li><code>current-endpoint-address</code> / handshake time (якщо peer вже працював);</li>\n<li><code>disabled</code>.</li>\n<li><code>rx</code>/<code>tx</code> — чи є трафік.</li>\n</ul>\n<p>Зафіксуйте вільну адресу, напр. <code>10.0.99.13/32</code>, якої ще <strong>немає</strong> в allowed-address.</p>\n<h3>Крок 4. Backup перед зміною</h3>\n<p>Підставте дату:</p>\n<pre class=\"code-block language-routeros\"><code>/system backup save name=pre-wg-task-YYYYMMDD\n/export verbose file=pre-wg-task-YYYYMMDD</code></pre>\n<p><strong>Очікувано:</strong> файли з’явилися в файловій системі роутера (<code>/file print</code>). За потреби скопіюйте export собі <strong>без</strong> розповсюдження private keys.</p>\n<h3>Крок 5. Додати peer спочатку вимкненим</h3>\n<p>Приклад (плейсхолдери):</p>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers add \\\n    interface=wg-home \\\n    public-key=&quot;&lt;CLIENT_PUBLIC_KEY&gt;&quot; \\\n    allowed-address=10.0.99.13/32 \\\n    comment=&quot;lab-mac-client&quot; \\\n    disabled=yes</code></pre>\n<p>Перевірка:</p>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers print detail where comment=&quot;lab-mac-client&quot;</code></pre>\n<p><strong>Переконайтесь:</strong></p>\n<ul>\n<li>public-key збігається з <code>wg pubkey</code> клієнта;</li>\n<li>allowed-address унікальний;</li>\n<li>interface — правильний WG.</li>\n</ul>\n<h3>Крок 6. Увімкнути peer</h3>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers enable [find comment=&quot;lab-mac-client&quot;]</code></pre>\n<p>Або <code>disabled=no</code> через set. Після цього клієнт (модуль 5) може встановлювати handshake. Якщо щось не так — <code>disable</code>, не «ломайте всіх».</p>\n<h3>Крок 7. Rollback-менталітет</h3>\n<p>Якщо конфіг «поплив»:</p>\n<pre class=\"code-block language-routeros\"><code># peer off\n/interface wireguard peers disable [find comment=&quot;lab-mac-client&quot;]\n# за потреби — відновлення з backup (обережно, з розумінням наслідків)</code></pre>\n<p>Не видаляйте чужі peers і не міняйте listen-port «на льоту» без плану доступу.</p>\n<h2>Результат</h2>\n<p>Учень:</p>\n<ul>\n<li>орієнтується в <code>/interface wireguard</code>, peers, address, firewall, route;</li>\n<li>розуміє, що private/public на <strong>інтерфейсі</strong>, а клієнт — <strong>peer</strong>;</li>\n<li>задає <code>allowed-address</code> як унікальну <code>/32</code>;</li>\n<li>робить backup/export перед зміною;</li>\n<li>додає peer <strong>disabled</strong>, перевіряє, потім enable — без конфлікту зі старими доступами.</li>\n</ul>",
      "quiz": [
        {
          "title": "Де ключі сервера",
          "question": "Де на MikroTik «живуть» private/public key самого WireGuard-сервера?",
          "options": [
            "Лише в /ip firewall filter",
            "На /interface wireguard (пара ключів інтерфейсу)",
            "У кожному peer як PrivateKey клієнта"
          ],
          "correct": 1,
          "feedback": "Інтерфейс WireGuard має власну пару ключів. Peers зберігають public key клієнтів і allowed-address, а не private сервера як «логін»."
        },
        {
          "title": "Клієнт як peer",
          "question": "Як правильно додати Mac-клієнт на MikroTik?",
          "options": [
            "Створити user у /user з паролем WireGuard",
            "Додати peer з public-key клієнта та унікальним allowed-address",
            "Вписати PrivateKey Mac у /interface wireguard peers"
          ],
          "correct": 1,
          "feedback": "Клієнт — peer: його PublicKey + allowed-address (зазвичай /32). Private key клієнта на роутер не завантажують."
        },
        {
          "title": "allowed-address /32",
          "question": "Чому для одного road-warrior peer зазвичай ставлять allowed-address як /32?",
          "options": [
            "Бо WireGuard підтримує лише маску /32 на будь-якому peer",
            "Щоб один клієнт не «представляв» усю підмережу і не конфліктував з іншими peers",
            "Бо /32 автоматично вмикає full-tunnel на клієнті"
          ],
          "correct": 1,
          "feedback": "Унікальна /32 прив’язує peer до однієї VPN-адреси. Ширший префікс дозволяє impersonation підмережі й створює конфлікти між peers."
        },
        {
          "title": "Конфлікт адрес",
          "question": "Що буде, якщо двом peers видати одну й ту саму tunnel IP у allowed-address?",
          "options": [
            "RouterOS об’єднає їх у load-balancing peer group",
            "Це нормально, якщо різні public key",
            "Можливі конфлікти маршрутизації/трафіку; адреси peers мають бути унікальними"
          ],
          "correct": 2,
          "feedback": "Один tunnel IP — один peer. Дублікати allowed-address призводять до непередбачуваної поведінки незалежно від різних ключів."
        },
        {
          "title": "Backup перед зміною",
          "question": "Який крок обов’язково зробити перед додаванням/зміною peer на робочому MikroTik?",
          "options": [
            "Видалити всі старі peers, щоб «очистити таблицю»",
            "Зберегти backup і export конфігурації",
            "Змінити listen-port на випадковий без фіксації"
          ],
          "correct": 1,
          "feedback": "Backup/export дають rollback. Масове видалення peers або зміна порту без плану легко відрізають існуючі доступи."
        },
        {
          "title": "Disabled peer",
          "question": "Навіщо додавати нового peer спочатку з disabled=yes?",
          "options": [
            "Щоб перевірити public-key, interface й allowed-address до появи трафіку/ризику помилки",
            "Бо увімкнений peer не підтримує /32",
            "Бо інакше RouterOS не збереже comment"
          ],
          "correct": 0,
          "feedback": "Спочатку створюють вимкнений peer, перевіряють параметри, потім enable. Так менше шансів одразу зламати або змішати продуктивний трафік."
        }
      ]
    },
    {
      "id": "05",
      "file": "05-zapusk-tuneliu-macos.md",
      "title": "Запуск тунелю на macOS",
      "accent": "macos",
      "hasQuiz": true,
      "html": "<h1>Модуль 5. Запуск тунелю на macOS</h1>\n<h2>Мета</h2>\n<p>Підняти WireGuard-тунель на macOS, відрізнити «інтерфейс up» від «є handshake», перевірити маршрут і ping. Після модуля ви читаєте <code>wg show</code> і розумієте utun, endpoint, RX/TX.</p>\n<h2>Теорія</h2>\n<h3>WireGuard App vs <code>wg-quick</code></h3>\n<div class=\"table-wrap\"><table>\n<tr><th>Спосіб</th><th>Як працює</th><th>Коли зручно</th></tr>\n<tr><td><strong>WireGuard App</strong> (App Store)</td><td>Імпорт <code>.conf</code> / QR, тумблер On/Off, системна інтеграція</td><td>Щоденне використання, менше CLI</td></tr>\n<tr><td><strong><code>wg-quick</code></strong></td><td>Скрипт: створює інтерфейс, Address, маршрути з AllowedIPs, up/down</td><td>Лабораторії, скрипти, точний контроль, навчання</td></tr>\n</table></div>\n<p>Обидва використовують той самий протокол. У курсі CLI корисніший для <strong>діагностики</strong>: ви бачите кожен крок.</p>\n<p>Права: <code>wg-quick up/down</code> зазвичай потребують <code>sudo</code> (маршрути, інтерфейси).</p>\n<h3>Що таке <code>utun</code></h3>\n<p>На macOS віртуальний тунельний інтерфейс часто називається <strong><code>utun0</code></strong>, <code>utun1</code>, …  </p>\n<p>Це <strong>не</strong> Ethernet-кабель і не Wi‑Fi — це мережевий інтерфейс ядра, куди ОС віддає пакети, призначені для VPN-маршрутів.</p>\n<pre class=\"code-block language-text\"><code>Додаток / ping → маршрут ОС → utunX → WireGuard шифрує → UDP на Endpoint</code></pre>\n<p>Номер <code>utun</code> може змінюватися між підключеннями — орієнтуйтесь на <code>wg show</code> і <code>ifconfig</code>, не на «завжди utun3».</p>\n<h3>Як macOS додає маршрут</h3>\n<p>Коли <code>wg-quick</code> читає:</p>\n<pre class=\"code-block language-ini\"><code>AllowedIPs = 10.0.99.0/24</code></pre>\n<p>він (спрощено) додає маршрут: «мережа <code>10.0.99.0/24</code> — через інтерфейс WireGuard».</p>\n<p>Тому:</p>\n<ul>\n<li><strong>AllowedIPs</strong> впливає і на крипто-роутинг WireGuard, і на <strong>таблицю маршрутів</strong> ОС (через wg-quick/App);</li>\n<li>«Тунель увімкнено», але AllowedIPs без цільової мережі → ping у LAN <strong>не</strong> піде в VPN.</li>\n</ul>\n<h3>Handshake vs «тунель up»</h3>\n<p>Критична різниця:</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Стан</th><th>Що видно</th><th>Що це означає</th></tr>\n<tr><td>Інтерфейс <strong>up</strong></td><td><code>utun</code> є, Address призначено</td><td>Локально тунель піднятий</td></tr>\n<tr><td><strong>Handshake</strong> є</td><td><code>wg show</code>: latest handshake, transfer</td><td>Peer відповів, ключі/UDP/path ок</td></tr>\n<tr><td>Handshake <strong>немає</strong></td><td>sent росте, received 0; handshake never</td><td>Endpoint/UDP/firewall/ключі/peer</td></tr>\n</table></div>\n<p><strong>Активний тунель ≠ обов’язково робочий peer.</strong> Завжди перевіряйте handshake і RX/TX, потім ping.</p>\n<p>Типова послідовність перевірки:</p>\n<ol>\n<li><code>wg-quick up</code> без помилок.</li>\n<li><code>sudo wg show</code> — peer, endpoint, handshake, transfer.</li>\n<li><code>route -n get &lt;vpn-ip&gt;</code> — чи маршрут через utun.</li>\n<li><code>ping</code> — чи L3 реально ходить.</li>\n</ol>\n<h2>Практика</h2>\n<p>Передумови:</p>\n<ul>\n<li>валідний <code>~/.wireguard/lab.conf</code> (модуль 3);</li>\n<li>peer на MikroTik з вашим public key і <code>/32</code> (модуль 4);</li>\n<li>UDP до endpoint не заблокований з вашої поточної мережі.</li>\n</ul>\n<h3>Крок 1. Підняти тунель</h3>\n<pre class=\"code-block language-bash\"><code>sudo wg-quick up ~/.wireguard/lab.conf</code></pre>\n<p><strong>Очікуваний вивід (схематично):</strong></p>\n<ul>\n<li><code>[#] ipconfig</code> / налаштування адрес;</li>\n<li>додавання маршрутів для AllowedIPs;</li>\n<li>без traceback помилок.</li>\n</ul>\n<p>Якщо помилка «Address already in use» / interface exists — спочатку <code>down</code>, перевірте, чи App уже не тримає той самий тунель.</p>\n<h3>Крок 2. Стан WireGuard</h3>\n<pre class=\"code-block language-bash\"><code>sudo wg show</code></pre>\n<p><strong>На що дивитись:</strong></p>\n<pre class=\"code-block language-text\"><code>interface: utunX\n  public key: ...\n  private key: (hidden)\n  listening port: ...\n\npeer: &lt;MIKROTIK_PUBLIC_KEY&gt;\n  endpoint: a.b.c.d:51820\n  allowed ips: 10.0.99.0/24\n  latest handshake: 5 seconds ago    ← головний індикатор\n  transfer: 1.23 KiB received, 4.56 KiB sent\n  persistent keepalive: every 25 seconds</code></pre>\n<p>Висновки:</p>\n<ul>\n<li><strong>handshake кілька секунд/хвилин тому</strong> + received &gt; 0 → крипто-шлях живий;</li>\n<li><strong>handshake відсутній</strong>, sent &gt; 0, received = 0 → пакети йдуть «у порожнечу» (endpoint, firewall, peer, ключі);</li>\n<li><strong>немає peer</strong> у виводі → конфіг не підхопився або інший interface.</li>\n</ul>\n<h3>Крок 3. Перевірити маршрут до VPN-шлюза</h3>\n<pre class=\"code-block language-bash\"><code>route -n get 10.0.99.1</code></pre>\n<p><strong>Очікувано:</strong> <code>interface: utunX</code> (або gateway, пов’язаний із VPN), а не ваш звичайний Wi‑Fi default route для цієї адреси.</p>\n<p>Якщо маршрут іде в <code>en0</code> / домашній router — AllowedIPs/wg-quick не направили <code>10.0.99.1</code> у тунель.</p>\n<h3>Крок 4. Ping</h3>\n<pre class=\"code-block language-bash\"><code>ping -c 3 10.0.99.1</code></pre>\n<p><strong>Очікувано:</strong> відповіді від адреси WG на MikroTik (якщо address на інтерфейсі є і firewall дозволяє ICMP input/forward за вашою політикою).</p>\n<p>Інтерпретація:</p>\n<ul>\n<li>handshake є, ping fail → часто firewall/ICMP/address, не «WireGuard зламаний»;</li>\n<li>handshake немає, ping fail → спочатку лагодити path/ключі/peer.</li>\n</ul>\n<h3>Крок 5. Відключення</h3>\n<pre class=\"code-block language-bash\"><code>sudo wg-quick down ~/.wireguard/lab.conf</code></pre>\n<p><strong>Очікувано:</strong> інтерфейс зникає, маршрути AllowedIPs прибрані. Перевірка:</p>\n<pre class=\"code-block language-bash\"><code>sudo wg show\nroute -n get 10.0.99.1</code></pre>\n<p>Після down <code>wg show</code> порожній (або без вашого peer), маршрут до <code>10.0.99.1</code> більше не через utun.</p>\n<h3>Крок 6. (Опційно) Порівняти з App</h3>\n<p>Імпортуйте той самий <code>.conf</code> у WireGuard App, увімкніть тумблер, знову <code>sudo wg show</code> і <code>ping</code>. Не тримайте <strong>одночасно</strong> App і wg-quick на одному й тому ж conf — конфлікт інтерфейсів.</p>\n<h2>Результат</h2>\n<p>Учень бачить і інтерпретує:</p>\n<ul>\n<li>інтерфейс <strong>utun</strong>;</li>\n<li><strong>endpoint</strong>;</li>\n<li><strong>handshake</strong>;</li>\n<li><strong>RX/TX</strong> (received/sent);</li>\n<li>маршрут через VPN (<code>route -n get</code>);</li>\n<li>вміє <code>wg-quick up</code> / <code>down</code> і не плутає «up» з «handshake є».</li>\n</ul>",
      "quiz": [
        {
          "title": "utun на macOS",
          "question": "Що таке utun у контексті WireGuard на macOS?",
          "options": [
            "Віртуальний тунельний мережевий інтерфейс, через який йде VPN-трафік",
            "Обов’язкова назва файлу конфігурації в /etc",
            "Тип сертифіката для handshake"
          ],
          "correct": 0,
          "feedback": "utun0/utun1/… — tunnel interface в ядрі macOS. Номер може змінюватися; це не ім’я .conf і не сертифікат."
        },
        {
          "title": "App проти wg-quick",
          "question": "Чим wg-quick корисний у навчальній лабораторії порівняно з лише тумблером у WireGuard App?",
          "options": [
            "wg-quick єдиний спосіб, який підтримує UDP",
            "CLI явніше показує up/down, маршрути й зручний для покрокової діагностики",
            "App ніколи не використовує той самий .conf протокол"
          ],
          "correct": 1,
          "feedback": "Протокол той самий. wg-quick зручний для контролю кроків і діагностики; App зручний щодня. Обидва — WireGuard."
        },
        {
          "title": "Handshake vs up",
          "question": "Тунель піднято (utun є), але latest handshake відсутній, received = 0. Що це означає?",
          "options": [
            "Локальний інтерфейс up, але peer ще не відповів — шлях/ключі/endpoint/firewall треба перевірити",
            "VPN гарантовано працює, бо utun існує",
            "AllowedIPs автоматично став 0.0.0.0/0"
          ],
          "correct": 0,
          "feedback": "Інтерфейс up ≠ робочий peer. Без handshake і incoming transfer віддаленої сторони немає підтвердженого тунелю."
        },
        {
          "title": "Читання wg show",
          "question": "У sudo wg show видно latest handshake: 5 seconds ago і ненульовий received. Який висновок найкоректніший?",
          "options": [
            "Крипто-шлях до peer живий; UDP і ключі в цілому збігаються",
            "Обов’язково відкритий увесь LAN за MikroTik",
            "DNS на macOS тепер завжди резолвить лише через VPN"
          ],
          "correct": 0,
          "feedback": "Свіжий handshake + received підтверджують peer connectivity. Доступ до LAN і DNS — окремі налаштування (routes/firewall/DNS)."
        },
        {
          "title": "Перевірка маршруту",
          "question": "Навіщо після wg-quick up виконувати route -n get 10.0.99.1?",
          "options": [
            "Щоб згенерувати новий PrivateKey",
            "Щоб переконатися, що трафік до VPN-адреси йде через utun, а не мімо тунелю",
            "Щоб відкрити UDP 51820 на MikroTik"
          ],
          "correct": 1,
          "feedback": "route -n get показує, який інтерфейс/gateway обере ОС. Для VPN-IP очікується шлях через тунель."
        },
        {
          "title": "Коректне вимкнення",
          "question": "Як правильно опустити тунель, піднятий через wg-quick up ~/.wireguard/lab.conf?",
          "options": [
            "sudo wg-quick down ~/.wireguard/lab.conf",
            "rm ~/.wireguard/lab.conf під час активного тунелю",
            "killall -9 Finder"
          ],
          "correct": 0,
          "feedback": "wg-quick down з тим самим conf прибирає інтерфейс і маршрути. Видалення conf або killall не є штатним down."
        }
      ]
    },
    {
      "id": "06",
      "file": "06-allowedips-i-marshrutyzatsiya.md",
      "title": "AllowedIPs і маршрутизація",
      "accent": "routing",
      "hasQuiz": true,
      "html": "<h1>Модуль 6. AllowedIPs і маршрутизація</h1>\n<h2>Мета</h2>\n<p>Передбачати, куди піде пакет до заданої IP-адреси: split-tunnel, full-tunnel, longest prefix match, конфлікти й overlapping subnets. Після модуля <code>route -n get</code> стає основним інструментом перевірки.</p>\n<h2>Теорія</h2>\n<h3>AllowedIPs — найчастіше джерело плутанини</h3>\n<p>У клієнтському <code>.conf</code>:</p>\n<pre class=\"code-block language-ini\"><code>AllowedIPs = ...</code></pre>\n<p>одночасно означає (для wg-quick / типового клієнта):</p>\n<ol>\n<li><strong>Крипто-маршрутизація WireGuard:</strong> пакети до цих IP шифруються <strong>цьому</strong> peer.</li>\n<li><strong>Системні маршрути:</strong> ОС отримує routes «ці мережі → utun».</li>\n</ol>\n<p>На MikroTik у peer поле <strong><code>allowed-address</code></strong> — дзеркальна ідея з боку роутера: з яких IP peer <strong>дозволено</strong> приймати/відправляти трафік у тунелі. Для одного клієнта зазвичай одна <code>/32</code>.</p>\n<p>Якщо AllowedIPs «не ті» — handshake може бути ідеальним, а потрібний хост усе одно <strong>не</strong> піде в VPN (або навпаки, увесь інтернет «поїде» в MikroTik).</p>\n<h3>Приклад 1. Тільки VPN-мережа</h3>\n<pre class=\"code-block language-ini\"><code>AllowedIPs = 10.0.99.0/24</code></pre>\n<ul>\n<li>У тунель: адреси <code>10.0.99.0</code>–<code>10.0.99.255</code>.</li>\n<li>Інтернет (<code>8.8.8.8</code>), домашня/офісна LAN <code>10.0.0.0/24</code> — <strong>як раніше</strong>, через звичайний default route.</li>\n<li>Це <strong>split-tunnel</strong> у вузькому вигляді: лише службова WG-підмережа.</li>\n</ul>\n<p>Корисно для перевірки ping <code>10.0.99.1</code>, але <strong>недостатньо</strong>, щоб відкрити <code>10.0.0.254</code> у LAN за MikroTik.</p>\n<h3>Приклад 2. Доступ до віддалених LAN (split-tunnel)</h3>\n<pre class=\"code-block language-ini\"><code>AllowedIPs = 10.0.0.0/24, 10.0.98.0/24, 10.0.99.0/24</code></pre>\n<ul>\n<li>У тунель ідуть кілька віддалених підмереж + VPN-мережа.</li>\n<li>Решта трафіку (YouTube, звичайний DNS провайдера тощо) — <strong>поза</strong> VPN.</li>\n<li>Це класичний <strong>split-tunnel для адміна</strong>: доступ до LAN без гонити весь інтернет через дім.</li>\n</ul>\n<p>Потрібно, щоб на MikroTik були:</p>\n<ul>\n<li>forward з WG у ці LAN;</li>\n<li>коректні routes;</li>\n<li>peer <code>allowed-address</code> клієнта (його <code>/32</code>), а не «всі LAN» як impersonation з боку клієнта.</li>\n</ul>\n<h3>Приклад 3. Full-tunnel IPv4</h3>\n<pre class=\"code-block language-ini\"><code>AllowedIPs = 0.0.0.0/0</code></pre>\n<ul>\n<li>Майже <strong>весь</strong> IPv4-трафік іде в peer.</li>\n<li>macOS default route фактично через VPN (wg-quick додає спеціальні маршрути / policy).</li>\n<li>На MikroTik зазвичай потрібен <strong>NAT</strong> (masquerade) для виходу клієнтів в інтернет і firewall forward.</li>\n<li>Публічна IP «з ноутбука» стає IP дому/офісу.</li>\n</ul>\n<p>Full-tunnel — не «краще», а <strong>інша мета</strong>: приховати/винести вихід в інтернет через MikroTik. Для доступу лише до LAN часто надлишково.</p>\n<p>IPv6 окремо: <code>::/0</code> — full IPv6; якщо забути IPv6, частина трафіку обійде VPN.</p>\n<h3>Longest prefix match</h3>\n<p>ОС і роутери вибирають маршрут за <strong>найдовшою маскою</strong> (найбільш специфічний префікс).</p>\n<p>Приклад:</p>\n<pre class=\"code-block language-text\"><code>default        0.0.0.0/0      → Wi‑Fi gateway\nvpn lan        10.0.0.0/24    → utun (з AllowedIPs)\nhost route     10.0.0.254/32  → utun</code></pre>\n<p>Пакет до <code>10.0.0.254</code> вибере <code>/32</code> або <code>/24</code> VPN, а не default.  </p>\n<p>Пакет до <code>8.8.8.8</code> — default (якщо немає <code>0.0.0.0/0</code> у VPN).</p>\n<p>Якщо одночасно:</p>\n<ul>\n<li>Wi‑Fi роздає <code>10.0.0.0/24</code> (локальна мережа кафе/офісу),</li>\n<li>і VPN хоче <code>10.0.0.0/24</code> (домашня LAN),</li>\n</ul>\n<p>ви отримуєте <strong>overlapping subnets</strong>: однакові адреси в різних місцях. Longest prefix match не врятує семантику «яка з двох 10.0.0.1 справжня». Рішення: різні підмережі, policy routing, або не ходити в VPN до «тієї ж» мережі, поки сидите всередині неї.</p>\n<h3>Split-tunnel vs full-tunnel</h3>\n<div class=\"table-wrap\"><table>\n<tr><th></th><th>Split-tunnel</th><th>Full-tunnel</th></tr>\n<tr><td>AllowedIPs</td><td>конкретні підмережі</td><td><code>0.0.0.0/0</code> (+ часто IPv6)</td></tr>\n<tr><td>Інтернет</td><td>локальний провайдер</td><td>через MikroTik (NAT)</td></tr>\n<tr><td>Ризик</td><td>«забули додати LAN»</td><td>ламається NAT/DNS/MTU; весь трафік залежить від VPN</td></tr>\n<tr><td>Типове застосування</td><td>адмінський доступ до LAN</td><td>безпечний вихід / geo / єдина точка виходу</td></tr>\n</table></div>\n<h3>Конфлікти маршрутів</h3>\n<p>Типові сценарії:</p>\n<ol>\n<li><strong>AllowedIPs занадто вузький</strong> — handshake ok, LAN недоступна, <code>route -n get 10.0.0.254</code> показує не utun.</li>\n<li><strong>AllowedIPs занадто широкий</strong> — локальний принтер/NAS у тій самій підмережі «зникає», бо префікс перехопив VPN.</li>\n<li><strong>Два peers / два тунелі</strong> з перетином AllowedIPs — непередбачуваний вибір peer.</li>\n<li><strong>Той самий IP у двох peers</strong> на MikroTik — конфлікт allowed-address.</li>\n<li><strong>Сидите в домашній LAN</strong> і піднімаєте VPN додому з AllowedIPs = домашня підмережа — петлі/плутанина; тестуйте split-доступ з <strong>зовні</strong> (hotspot).</li>\n</ol>\n<h3>Як думати про пакет</h3>\n<p>Перед ping завжди питання:</p>\n<pre class=\"code-block language-text\"><code>1. Яка destination IP?\n2. Який маршрут обере macOS? (route -n get)\n3. Чи цей маршрут через utun?\n4. Чи AllowedIPs включає цю IP?\n5. Чи MikroTik forward/route/firewall пускає далі?</code></pre>\n<p>Handshake відповідає лише на «чи живий peer», не на «чи AllowedIPs правильний для цієї IP».</p>\n<h2>Практика</h2>\n<p>Підніміть тунель (модуль 5) із відомим AllowedIPs. Нижче — перевірки маршрутів.</p>\n<h3>Крок 1. VPN-адреса / шлюз тунелю</h3>\n<pre class=\"code-block language-bash\"><code>route -n get 10.0.99.1</code></pre>\n<p><strong>Очікувано при</strong> <code>AllowedIPs</code>, що покриває <code>10.0.99.0/24</code>:</p>\n<ul>\n<li>interface = <code>utun…</code>;</li>\n<li>не default Wi‑Fi для цієї адреси.</li>\n</ul>\n<p>Якщо <code>10.0.99.1</code> не через utun — тунель не маршрутизує VPN-мережу.</p>\n<h3>Крок 2. Віддалена LAN (якщо є в AllowedIPs)</h3>\n<pre class=\"code-block language-bash\"><code>route -n get 10.0.0.254</code></pre>\n<p><strong>Якщо AllowedIPs містить <code>10.0.0.0/24</code>:</strong> interface utun.  </p>\n<p><strong>Якщо лише <code>10.0.99.0/24</code>:</strong> піде «звичайним» шляхом (часто — у нікуди або в локальну мережу з overlapping).</p>\n<p>Зробіть висновок <strong>до</strong> ping: маршрут уже показує, чи є шанс.</p>\n<h3>Крок 3. Звичайний інтернет</h3>\n<pre class=\"code-block language-bash\"><code>route -n get 8.8.8.8</code></pre>\n<div class=\"table-wrap\"><table>\n<tr><th>AllowedIPs</th><th>Очікування для 8.8.8.8</th></tr>\n<tr><td>split, без 0.0.0.0/0</td><td>default через Wi‑Fi/Ethernet, <strong>не</strong> utun</td></tr>\n<tr><td>full <code>0.0.0.0/0</code></td><td>через VPN/utun (або спеціальні /1 routes wg-quick)</td></tr>\n</table></div>\n<p>Це швидкий litmus-тест: «я split чи full?»</p>\n<h3>Крок 4. Зіставити з конфігом</h3>\n<pre class=\"code-block language-bash\"><code># без витоку private:\nsed &#x27;s/^PrivateKey = .*/PrivateKey = &lt;hidden&gt;/&#x27; ~/.wireguard/lab.conf\nsudo wg show</code></pre>\n<p>Порівняйте <code>allowed ips</code> у <code>wg show</code> з тим, що бачить <code>route -n get</code>.</p>\n<h3>Крок 5. Експеримент (навчальний)</h3>\n<ol>\n<li>Зафіксуйте поточний AllowedIPs.</li>\n<li><code>wg-quick down</code>, змініть AllowedIPs (наприклад додайте LAN <code>/24</code>), <code>up</code>.</li>\n<li>Повторіть три <code>route -n get</code>.</li>\n<li>Поверніть робочий варіант.</li>\n</ol>\n<p>Не експериментуйте з <code>0.0.0.0/0</code> на проді без розуміння NAT на MikroTik — можете втратити зручний інтернет на час сесії.</p>\n<h2>Результат</h2>\n<p>Учень:</p>\n<ul>\n<li>читає AllowedIPs і передбачає split vs full;</li>\n<li>застосовує longest prefix match на інтуїтивному рівні;</li>\n<li>знає про конфлікти маршрутів і overlapping subnets;</li>\n<li>перевіряє <code>route -n get 10.0.99.1</code>, <code>10.0.0.254</code>, <code>8.8.8.8</code> і <strong>передбачає</strong>, куди піде пакет до заданої IP.</li>\n</ul>",
      "quiz": [
        {
          "title": "Тільки VPN-мережа",
          "question": "AllowedIPs = 10.0.99.0/24 на клієнті. Куди піде типовий трафік до 8.8.8.8?",
          "options": [
            "Обов’язково через utun і MikroTik",
            "Зазвичай через звичайний default route (не в цей WG peer)",
            "Нікуди: WireGuard блокує весь не-VPN трафік"
          ],
          "correct": 1,
          "feedback": "Split: у peer лише 10.0.99.0/24. Інтернет-адреси лишаються на default маршруті ОС, якщо немає 0.0.0.0/0."
        },
        {
          "title": "Split до LAN",
          "question": "Потрібен доступ до 10.0.0.0/24 за MikroTik без full-tunnel. Який AllowedIPs доречніший?",
          "options": [
            "0.0.0.0/0 як єдина мережа",
            "10.0.0.0/24, 10.0.99.0/24 (і інші потрібні LAN за потреби)",
            "Лише 127.0.0.1/32"
          ],
          "correct": 1,
          "feedback": "Додають віддалені LAN і VPN-підмережу. 0.0.0.0/0 — full-tunnel; loopback не дає доступу до LAN."
        },
        {
          "title": "Full-tunnel",
          "question": "Що означає AllowedIPs = 0.0.0.0/0 на клієнті?",
          "options": [
            "Лише ICMP дозволено через тунель",
            "Вимкнено шифрування WireGuard",
            "Майже весь IPv4-трафік направляється в peer (full-tunnel)"
          ],
          "correct": 2,
          "feedback": "0.0.0.0/0 захоплює IPv4 default через VPN. На сервері часто потрібен NAT; це не про вимкнення шифрування."
        },
        {
          "title": "Longest prefix match",
          "question": "Є маршрути 0.0.0.0/0 → Wi‑Fi і 10.0.0.0/24 → utun. Куди піде пакет до 10.0.0.254?",
          "options": [
            "Через utun, бо /24 специфічніший за default /0",
            "Завжди через Wi‑Fi, бо default має пріоритет",
            "Випадково 50/50 між інтерфейсами"
          ],
          "correct": 0,
          "feedback": "Обирається найдовший префікс. /24 виграє у /0 для адрес у 10.0.0.0/24."
        },
        {
          "title": "Overlapping subnets",
          "question": "Ви в гостьовій мережі 10.0.0.0/24 і піднімаєте VPN з AllowedIPs = 10.0.0.0/24 (домашня LAN). Який ризик?",
          "options": [
            "Немає ризику: WireGuard автоматично перейменовує підмережі",
            "Конфлікт однакових адрес/префіксів — пакети можуть піти «не в ту» 10.0.0.x",
            "Handshake стане неможливим назавжди на цьому Mac"
          ],
          "correct": 1,
          "feedback": "Overlapping subnets плутають маршрутизацію: однакові IP з різних місць. WG не «перейменовує» LAN автоматично."
        },
        {
          "title": "Діагностика маршруту",
          "question": "Handshake є, ping 10.0.0.254 не йде. route -n get 10.0.0.254 показує en0, не utun. Що перевірити першим?",
          "options": [
            "Чи входить 10.0.0.0/24 (або хост) у AllowedIPs клієнта",
            "Чи не занадто довгий comment у peer на MikroTik",
            "Чи genpsk згенеровано рівно 25 разів"
          ],
          "correct": 0,
          "feedback": "Якщо ОС не шле адресу в utun, AllowedIPs/маршрути клієнта не покривають ціль. Спочатку маршрутизація, потім firewall на роутері."
        }
      ]
    },
    {
      "id": "07",
      "file": "07-firewall-i-nat-mikrotik.md",
      "title": "Firewall і NAT",
      "accent": "firewall",
      "hasQuiz": true,
      "html": "<h1>Модуль 7. Firewall і NAT на MikroTik</h1>\n<h2>Мета</h2>\n<p>Навчитися відрізняти проблему <strong>handshake</strong> від проблеми <strong>доступу до LAN</strong>, і налаштовувати (або аудитити) firewall/NAT так, щоб WireGuard працював передбачувано:</p>\n<ul>\n<li>UDP <code>51820</code> доходить до RouterOS (<code>chain=input</code>);</li>\n<li>VPN-клієнт може ходити в LAN (<code>chain=forward</code>);</li>\n<li>full-tunnel (інтернет через MikroTik) коректно проходить NAT;</li>\n<li>порядок правил і interface list не «з’їдають» трафік.</li>\n</ul>\n<h2>Теорія</h2>\n<h3>Що WireGuard робить, а що — firewall</h3>\n<p>WireGuard шифрує й доставляє пакети між peers. Він <strong>не</strong> відкриває порти в firewall і <strong>не</strong> створює NAT сам по собі. Після handshake трафік з’являється на інтерфейсі <code>wg*</code> і далі обробляється звичайними правилами RouterOS:</p>\n<pre class=\"code-block language-text\"><code>Internet UDP:51820 → input (дозвіл WireGuard)\n      ↓\n  peer handshake OK\n      ↓\n  encrypted → decrypted on wg*\n      ↓\n  forward / routing / NAT</code></pre>\n<p>Типова помилка: «тунель піднявся» (є handshake), але <code>ping</code> до <code>10.0.0.x</code> не йде — це вже <strong>forward/filter/route</strong>, не ключі.</p>\n<h3>1. Input: дозволити UDP до самого MikroTik</h3>\n<p>Щоб peer міг встановити handshake, RouterOS має приймати <strong>вхідний</strong> UDP на порт WireGuard (за замовчуванням <code>51820</code>):</p>\n<pre class=\"code-block language-text\"><code>chain=input\nprotocol=udp\ndst-port=51820\naction=accept</code></pre>\n<p>Без цього правила (або якщо вище стоїть <code>drop</code>/<code>reject</code> для input) клієнт часто бачить:</p>\n<ul>\n<li><code>sent &gt; 0</code>, <code>received = 0</code>;</li>\n<li>handshake відсутній або «давній» / ніколи не оновлюється.</li>\n</ul>\n<p>Рекомендації:</p>\n<ul>\n<li>коментувати правило: <code>WireGuard listen</code>;</li>\n<li>за можливості обмежувати <code>in-interface-list=WAN</code> (або конкретний WAN), щоб не відкривати порт «звідусіль» без потреби на внутрішніх інтерфейсах;</li>\n<li>не плутати <strong>input</strong> (трафік <em>до</em> роутера) з <strong>forward</strong> (трафік <em>через</em> роутер).</li>\n</ul>\n<h3>2. Forward: VPN-підмережа → LAN</h3>\n<p>Після розшифрування пакет з адреси peer (наприклад <code>10.0.99.13</code>) іде в LAN (<code>10.0.0.0/24</code>). Це <strong>forward</strong>:</p>\n<pre class=\"code-block language-text\"><code>chain=forward\nsrc-address=10.0.99.0/24\ndst-address=10.0.0.0/24\naction=accept</code></pre>\n<p>Може знадобитися і зворотний напрямок (відповіді, або ініціація з LAN до VPN-клієнта):</p>\n<pre class=\"code-block language-text\"><code>chain=forward\nsrc-address=10.0.0.0/24\ndst-address=10.0.99.0/24\naction=accept</code></pre>\n<p>Або connection-state:</p>\n<pre class=\"code-block language-text\"><code>chain=forward\nconnection-state=established,related\naction=accept</code></pre>\n<p>(часто вже є в базовому наборі; нове — лише для <strong>new</strong> з VPN.)</p>\n<p>Мінімальний принцип: дозволити <strong>лише потрібні</strong> підмережі й сервіси, а не «все з wg* у будь-який dst».</p>\n<h3>3. NAT для full-tunnel</h3>\n<p>Якщо на macOS:</p>\n<pre class=\"code-block language-ini\"><code>AllowedIPs = 0.0.0.0/0</code></pre>\n<p>то інтернет-трафік іде через тунель, виходить з MikroTik у WAN і <strong>має</strong> мати source NAT (masquerade), інакше відповіді з інтернету не повернуться:</p>\n<pre class=\"code-block language-text\"><code>chain=srcnat\nsrc-address=10.0.99.0/24\nout-interface-list=WAN\naction=masquerade</code></pre>\n<p>Для <strong>split-tunnel</strong> (тільки <code>10.0.0.0/24</code>, <code>10.0.99.0/24</code>) NAT для «звичайного» доступу до LAN часто <strong>не</strong> потрібен — достатньо маршрутизації й forward. NAT потрібен, коли VPN-клієнт «маскується» під WAN MikroTik (full-tunnel / вихід в інтернет).</p>\n<h3>4. Порядок правил важливіший за коментарі</h3>\n<p>RouterOS обходить filter <strong>згори вниз</strong> і застосовує <strong>перше</strong> збіжне правило. Типові пастки:</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Ситуація</th><th>Наслідок</th></tr>\n<tr><td>Загальний <code>drop</code> у input вище UDP 51820</td><td>Немає handshake</td></tr>\n<tr><td><code>drop</code> forward для «не LAN» вище accept з WG</td><td>Ping до LAN «німий»</td></tr>\n<tr><td>Правило accept є, але <code>disabled=yes</code></td><td>Лічильники не ростуть</td></tr>\n<tr><td>Accept лише для <code>in-interface=ether1</code>, а WAN — <code>pppoe-out1</code></td><td>UDP не потрапляє в правило</td></tr>\n<tr><td>Interface list WAN не містить реального WAN</td><td>NAT/filter «не чіпає» потрібний трафік</td></tr>\n</table></div>\n<p>Правило: <strong>спочатку специфічні accept</strong>, потім загальні drop; після зміни — дивитись <code>print stats</code>.</p>\n<h3>5. Interface list</h3>\n<p>Багато шаблонів MikroTik використовують <code>LAN</code> / <code>WAN</code> lists:</p>\n<pre class=\"code-block language-routeros\"><code>/interface list member print</code></pre>\n<p>Перевірте:</p>\n<ul>\n<li><code>wg*</code> або bridge LAN — у списках, які очікують forward-правила;</li>\n<li>WAN-інтерфейс(и) — у <code>WAN</code> для NAT і input з інтернету.</li>\n</ul>\n<h3>6. Handshake vs LAN access (діагностична матриця)</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>Спостереження</th><th>Ймовірна зона</th></tr>\n<tr><td>Немає latest handshake</td><td>input UDP, endpoint, ключі, NAT/CGNAT на шляху</td></tr>\n<tr><td>Handshake є, ping WG IP роутера OK, LAN fail</td><td>forward, route, AllowedIPs на клієнті</td></tr>\n<tr><td>Ping LAN OK, інтернет через тунель fail</td><td>NAT srcnat, default route, DNS</td></tr>\n<tr><td>Лічильники input UDP 0</td><td>пакет не доходить (провайдер, порт, wrong public IP)</td></tr>\n<tr><td>Лічильники input UDP ростуть, peer received=0</td><td>не той public key / peer, wrong allowed-address</td></tr>\n</table></div>\n<h2>Практика</h2>\n<h3>Крок 0 — backup (обов’язково перед змінами)</h3>\n<pre class=\"code-block language-routeros\"><code>/system backup save name=pre-wg-fw-YYYYMMDD\n/export verbose file=pre-wg-fw-YYYYMMDD</code></pre>\n<h3>Крок 1 — read-only аудит filter</h3>\n<pre class=\"code-block language-routeros\"><code>/ip firewall filter print detail\n/ip firewall filter print stats</code></pre>\n<p>Знайдіть (або зафіксуйте відсутність):</p>\n<ol>\n<li><code>chain=input</code> + <code>udp</code> + <code>dst-port=51820</code> (або ваш listen-port);</li>\n<li>правила <code>forward</code> для VPN subnet;</li>\n<li>загальні <code>drop</code>/<code>reject</code> <strong>вище</strong> потрібних accept.</li>\n</ol>\n<h3>Крок 2 — аудит NAT</h3>\n<pre class=\"code-block language-routeros\"><code>/ip firewall nat print detail\n/ip firewall nat print stats</code></pre>\n<p>Для full-tunnel перевірте masquerade/srcnat з <code>src-address</code> VPN-підмережі на WAN.</p>\n<h3>Крок 3 — interface list</h3>\n<pre class=\"code-block language-routeros\"><code>/interface list member print\n/interface print</code></pre>\n<h3>Крок 4 — зіставити з клієнтом</h3>\n<p>На macOS (тунель увімкнено):</p>\n<pre class=\"code-block language-bash\"><code>sudo wg show\nping -c 3 10.0.99.1\nping -c 3 10.0.0.254</code></pre>\n<p>Інтерпретація:</p>\n<ul>\n<li>немає handshake → спочатку <strong>input</strong> / endpoint / ключі;</li>\n<li>є handshake, WG IP OK, LAN fail → <strong>forward</strong> / AllowedIPs / routes;</li>\n<li>full-tunnel, LAN OK, «інтернет мертвий» → <strong>NAT</strong> / default route.</li>\n</ul>\n<h3>Крок 5 (опційно) — мінімальні accept-правила</h3>\n<p>Лише якщо аудит показав відсутність і є дозвіл на зміну. Приклад імен — під вашу схему:</p>\n<pre class=\"code-block language-routeros\"><code>/ip firewall filter add chain=input protocol=udp dst-port=51820 action=accept comment=&quot;WireGuard listen&quot; place-before=0\n/ip firewall filter add chain=forward src-address=10.0.99.0/24 dst-address=10.0.0.0/24 action=accept comment=&quot;WG to LAN&quot;</code></pre>\n<p>Після додавання — знову <code>print stats</code> під час <code>ping</code> з клієнта: <strong>packets</strong> мають рости на відповідному правилі.</p>\n<h3>Крок 6 — full-tunnel NAT (лише якщо потрібен)</h3>\n<pre class=\"code-block language-routeros\"><code>/ip firewall nat add chain=srcnat src-address=10.0.99.0/24 out-interface-list=WAN action=masquerade comment=&quot;WG full-tunnel&quot;</code></pre>\n<p>Перевірка: з Mac <code>AllowedIPs = 0.0.0.0/0</code>, відкрити <code>https://ifconfig.me</code> / <code>curl ifconfig.me</code> — IP має бути публічною адресою дому.</p>\n<h2>Результат</h2>\n<ul>\n<li>Ви розрізняєте <strong>input (handshake)</strong> і <strong>forward (доступ до LAN)</strong>.</li>\n<li>Умієте read-only аудитити filter, nat і interface list.</li>\n<li>Розумієте, коли потрібен masquerade для full-tunnel.</li>\n<li>Знаєте, що порядок правил визначає поведінку, а не «намір у коментарі».</li>\n</ul>",
      "quiz": [
        {
          "title": "Input UDP для handshake",
          "question": "Яке правило RouterOS найперше потрібне, щоб peer міг встановити WireGuard handshake з інтернету?",
          "options": [
            "chain=input, protocol=udp, dst-port=51820, action=accept",
            "chain=forward, protocol=tcp, dst-port=51820, action=accept",
            "chain=output, protocol=icmp, action=accept"
          ],
          "correct": 0,
          "feedback": "Handshake — це вхідний UDP на listen-port до самого роутера, тобто chain=input. Forward стосується трафіку через роутер; TCP і ICMP тут не замінюють UDP 51820."
        },
        {
          "title": "Handshake vs LAN",
          "question": "Є свіжий handshake і ping до 10.0.99.1 працює, але ping до 10.0.0.254 з VPN-клієнта — ні. Що перевірити першим?",
          "options": [
            "Згенерувати новий private key клієнта",
            "Forward/AllowedIPs/маршрути до LAN, а не input UDP",
            "Вимкнути PersistentKeepalive"
          ],
          "correct": 1,
          "feedback": "Крипто-шлях уже живий (handshake + WG IP). Доступ до LAN — це forward, маршрутизація й AllowedIPs. Новий ключ тут лише відволікає."
        },
        {
          "title": "Коли потрібен NAT",
          "question": "У якому сценарії найімовірніше потрібен srcnat/masquerade для підмережі WireGuard?",
          "options": [
            "Лише ping між двома WG-адресами в одній /24",
            "Split-tunnel тільки до 10.0.0.0/24 без виходу в інтернет через MT",
            "Full-tunnel: клієнт з AllowedIPs=0.0.0.0/0 виходить в інтернет через MikroTik"
          ],
          "correct": 2,
          "feedback": "При full-tunnel відповіді з інтернету мають повертатись на WAN-адресу роутера; без masquerade/srcnat зворотний шлях ламається. Чистий split до LAN зазвичай обходиться routing+forward."
        },
        {
          "title": "Порядок правил",
          "question": "Чому правило accept для UDP 51820 може «не працювати», хоча воно є в конфігурації?",
          "options": [
            "Бо WireGuard ігнорує всі firewall-правила RouterOS",
            "Бо вище стоїть загальний drop/reject, або in-interface/list не збігається",
            "Бо коментар правила написаний не англійською"
          ],
          "correct": 1,
          "feedback": "Filter обходиться згори вниз; перше збіжне правило перемагає. Невідповідний інтерфейс/list також дає нульові counters. Мова коментаря на матчинг не впливає."
        },
        {
          "title": "Аудит перед змінами",
          "question": "Який набір команд найкраще підходить для read-only аудиту firewall під WireGuard?",
          "options": [
            "/ip firewall filter print detail; print stats; /ip firewall nat print detail; /interface list member print",
            "/interface wireguard reset-counters; /system reset-configuration",
            "/tool torch eth0; /user remove admin"
          ],
          "correct": 0,
          "feedback": "Потрібні filter (detail+stats), nat і interface list — без руйнівних команд. reset-configuration і remove admin — небезпечні й не є аудитом."
        },
        {
          "title": "Counters input UDP",
          "question": "Під час спроб клієнта з інтернету counters на accept UDP 51820 лишаються 0. Який висновок найкоректніший?",
          "options": [
            "Handshake точно є, проблема лише в DNS",
            "Пакет, ймовірно, не доходить до правила (не той IP/порт/інтерфейс) або блокується раніше на шляху",
            "Обов’язково зламаний лише private key на Mac"
          ],
          "correct": 1,
          "feedback": "Нульові counters на очікуваному accept означають, що матчингу немає: трафік не приходить, інший порт/WAN, або drop вище. Це ще не доводить «лише DNS» чи «лише ключ»."
        }
      ]
    },
    {
      "id": "08",
      "file": "08-diagnostyka-wireguard.md",
      "title": "Діагностика WireGuard",
      "accent": "diag",
      "hasQuiz": true,
      "html": "<h1>Модуль 8. Діагностика WireGuard</h1>\n<h2>Мета</h2>\n<p>Опанувати <strong>семирівневу</strong> методику діагностики: не перебирати команди навмання, а ізолювати шар несправності — від відсутності <code>wg</code> на Mac до пакетного sniffer на MikroTik.</p>\n<h2>Теорія</h2>\n<h3>Принцип</h3>\n<p>WireGuard «падає» рідко «взагалі»; частіше ламається <strong>один шар</strong>:</p>\n<pre class=\"code-block language-text\"><code>інструменти → конфіг → маршрут → handshake → peer MT → firewall → sniffer</code></pre>\n<p>Йдіть <strong>зверху вниз</strong>. Не починайте зі sniffer, якщо ще не перевірили ключі й endpoint.</p>\n<h3>Рівень 1 — інструменти</h3>\n<p>На macOS:</p>\n<pre class=\"code-block language-bash\"><code>command -v wg\ncommand -v wg-quick\nwg --version</code></pre>\n<p>Якщо <code>wg</code> немає — App / brew / CLI не встановлені коректно. Без інструментів немає об’єктивного <code>wg show</code>.</p>\n<h3>Рівень 2 — конфіг</h3>\n<p>Перевірте <strong>по рядках</strong> (private key у термінал/чат не копіювати):</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Параметр</th><th>Що перевірити</th></tr>\n<tr><td><code>PrivateKey</code> (Interface)</td><td>Пара до public, який стоїть у peer на MikroTik</td></tr>\n<tr><td><code>PublicKey</code> (Peer)</td><td>Public <strong>сервера</strong> (MikroTik wireguard interface), не peer-сусіда</td></tr>\n<tr><td><code>Endpoint</code></td><td>Актуальний public IP/DNS + порт <code>51820</code> (або ваш)</td></tr>\n<tr><td><code>Address</code></td><td>Унікальна <code>/32</code> у VPN-підмережі, без дубля з іншими peers</td></tr>\n<tr><td><code>AllowedIPs</code></td><td>Відповідає цілі (split/full); не конфліктує з локальною мережею</td></tr>\n<tr><td><code>PersistentKeepalive</code></td><td>Часто <code>25</code> за NAT/CGNAT на клієнті</td></tr>\n</table></div>\n<p>На MikroTik peer:</p>\n<ul>\n<li><code>public-key</code> = public клієнта;</li>\n<li><code>allowed-address</code> зазвичай <code>/32</code> tunnel IP клієнта (для road-warrior);</li>\n<li>один tunnel IP — <strong>один</strong> peer.</li>\n</ul>\n<h3>Рівень 3 — маршрут</h3>\n<pre class=\"code-block language-bash\"><code>route -n get 10.0.99.1\nroute -n get 10.0.0.254\nroute -n get 8.8.8.8</code></pre>\n<p>Питання: чи пакет іде в <code>utun</code> (VPN), чи в звичайний Wi‑Fi/Ethernet gateway?</p>\n<ul>\n<li>split-tunnel: LAN/VPN-префікси → utun; <code>8.8.8.8</code> → звичайний default;</li>\n<li>full-tunnel: майже все → utun (крім endpoint exception, який додає wg-quick).</li>\n</ul>\n<h3>Рівень 4 — handshake</h3>\n<pre class=\"code-block language-bash\"><code>sudo wg show</code></pre>\n<p>Дивіться:</p>\n<ul>\n<li><code>latest handshake</code> — секунди/хвилини тому (добре) чи відсутній;</li>\n<li><code>transfer</code> — sent / received;</li>\n<li><code>endpoint</code> — чи збігається з очікуваним.</li>\n</ul>\n<h3>Рівень 5 — peer на MikroTik</h3>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard print detail\n/interface wireguard peers print detail\n/ip address print detail where interface~&quot;wg&quot;</code></pre>\n<p>Перевірте: peer <code>enabled</code>, правильний public key, <code>current-endpoint</code> після спроби клієнта, <code>last-handshake</code>, RX/TX, <code>allowed-address</code> без перетину з іншим peer.</p>\n<h3>Рівень 6 — firewall counters</h3>\n<pre class=\"code-block language-routeros\"><code>/ip firewall filter print stats detail\n/ip firewall nat print stats</code></pre>\n<p>Під час <code>ping</code> / <code>wg-quick up</code> лічильники <strong>потрібного</strong> правила мають рости. Якщо accept для UDP 51820 = 0 при активних спробах — пакет не доходить або правило не матчиться.</p>\n<h3>Рівень 7 — пакетний аналіз</h3>\n<pre class=\"code-block language-routeros\"><code>/tool sniffer quick port=51820</code></pre>\n<p>Бачите UDP на listen-port з публічного IP клієнта? Тоді L3/L4 до роутера є; шукайте ключі/peer/config. Не бачите — проблема <strong>до</strong> RouterOS (NAT провайдера, wrong IP, блокування UDP, клієнт не шле).</p>\n<h3>Типові сценарії</h3>\n<h4>1. <code>sent &gt; 0</code>, <code>received = 0</code></h4>\n<p>Клієнт шле, відповіді немає.</p>\n<p>Можливі причини: закритий input UDP, невірний endpoint/порт, peer disabled, wrong public key на MT, фільтр провайдера, «тихий» drop.</p>\n<p>Дії: рівні 2 → 4 → 5 → 6 → 7.</p>\n<h4>2. Handshake є, ping не працює</h4>\n<p>Крипто OK, data path — ні.</p>\n<p>Можливі: AllowedIPs без цілі, немає маршруту, firewall forward drop, wrong Address на інтерфейсі, ICMP блокується (рідше для WG IP).</p>\n<p>Дії: <code>route -n get</code>, <code>ping</code> WG gateway, forward stats.</p>\n<h4>3. Ping WireGuard IP OK, LAN — ні</h4>\n<p>Тунель живий, <strong>доступ до LAN</strong> зламаний.</p>\n<p>Можливі: AllowedIPs без LAN prefix, немає route на MT, forward drop WG→LAN, host firewall на цілі.</p>\n<h4>4. LAN по IP OK, DNS — ні</h4>\n<p>Мережа ≠ імена. Див. модуль 11: <code>DNS=</code> у conf, split DNS, <code>scutil --dns</code>.</p>\n<h4>5. Вдома працює, через mobile hotspot — ні</h4>\n<p>Локальний тест ≠ інтернет-вхід.</p>\n<p>Можливі: endpoint = private IP (працює лише в LAN), CGNAT/блок UDP у мобільного оператора, hairpin/NAT, firewall input лише з певного інтерфейсу.</p>\n<p>Lab 3 курсу спеціально ловить цей клас.</p>\n<h4>6. Один peer працює, другий — конфлікт</h4>\n<p>Однакова <code>allowed-address</code> / той самий tunnel IP / скопійований private key на двох пристроях.</p>\n<p>Правило: <strong>один peer = один пристрій = один <code>/32</code></strong>.</p>\n<h4>7. Overlapping subnets</h4>\n<p>Дім <code>192.168.0.0/24</code> і клієнт у кав’ярні теж <code>192.168.0.0/24</code> + AllowedIPs LAN — маршрути «з’їдають» локальну мережу або навпаки.</p>\n<p>Рішення: унікальні префікси вдома, або вужчі AllowedIPs, або policy routing (складніше).</p>\n<h3>Чеклист «не навмання»</h3>\n<ol>\n<li>Чи є <code>wg</code> / чи піднятий інтерфейс?</li>\n<li>Чи conf синтаксично й криптографічно узгоджений з peer?</li>\n<li>Чи маршрут до цілі йде в utun?</li>\n<li>Чи є свіжий handshake і received &gt; 0?</li>\n<li>Чи peer на MT enabled і з правильним key/IP?</li>\n<li>Чи ростуть firewall counters на accept?</li>\n<li>Чи sniffer бачить UDP 51820?</li>\n</ol>\n<h2>Практика</h2>\n<h3>Вправа A — повний прохід шарів (read-only)</h3>\n<ol>\n<li>Рівень 1–2: інструменти + перегляд conf (приховати PrivateKey).</li>\n<li><code>sudo wg-quick up …</code> → <code>sudo wg show</code>.</li>\n<li><code>route -n get</code> для WG gateway, LAN host, <code>8.8.8.8</code>.</li>\n<li>На MT: peers detail + filter stats.</li>\n<li>Зафіксувати в нотатці: який <strong>перший</strong> шар failed (або all green).</li>\n</ol>\n<h3>Вправа B — симуляція сценаріїв (навчання)</h3>\n<p>Не ламайте prod без backup. У lab-середовищі по черзі:</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Дія</th><th>Очікуваний шар fail</th></tr>\n<tr><td>Невірний Endpoint порт</td><td>handshake / sniffer</td></tr>\n<tr><td>Peer disabled на MT</td><td>sent&gt;0 received=0</td></tr>\n<tr><td>Прибрати LAN з AllowedIPs</td><td>route; LAN ping fail</td></tr>\n<tr><td>Drop forward WG→LAN</td><td>handshake OK, LAN fail</td></tr>\n</table></div>\n<p>Після кожної — пройти рівні 1–7 і записати «діагноз до зміни / після».</p>\n<h3>Вправа C — зовнішній tunnel (hotspot)</h3>\n<ol>\n<li>Від’єднатись від домашнього Wi‑Fi.</li>\n<li>Увімкнути mobile hotspot.</li>\n<li>Підняти той самий conf.</li>\n<li>Порівняти з локальним PASS/FAIL (як у Lab 3).</li>\n</ol>\n<h2>Результат</h2>\n<p>Учень не «тицяє» випадкові команди: ізолює шар, зіставляє з типовим сценарієм і перевіряє гіпотезу counters/sniffer/route.</p>",
      "quiz": [
        {
          "title": "Порядок шарів",
          "question": "Який порядок діагностики відповідає методиці курсу?",
          "options": [
            "sniffer → firewall → handshake → tools",
            "tools → config → route → handshake → peer MT → firewall → sniffer",
            "лише reboot MikroTik, потім повтор ping"
          ],
          "correct": 1,
          "feedback": "Йдемо від простих перевірок (інструменти, conf) до handshake, peer, firewall і лише потім sniffer. Reboot без гіпотези маскує причину."
        },
        {
          "title": "sent>0 received=0",
          "question": "На Mac transfer: sent зростає, received=0, latest handshake відсутній. Що найімовірніше?",
          "options": [
            "Клієнт шле UDP, відповіді немає: endpoint/input/peer/key/фільтр на шляху",
            "Обов’язково зламаний лише DNS на macOS",
            "AllowedIPs занадто вузькі, але handshake уже є"
          ],
          "correct": 0,
          "feedback": "Немає received і handshake — відповідь не повертається. DNS тут ні до чого. Вузькі AllowedIPs зазвичай ламають data path уже після handshake."
        },
        {
          "title": "Handshake без ping",
          "question": "Handshake є, але ping до цілі в AllowedIPs не працює. Який шар перевірити далі?",
          "options": [
            "Лише wg genkey заново",
            "Маршрут (route -n get), Address/AllowedIPs, forward counters",
            "Видалити всі peers на MikroTik"
          ],
          "correct": 1,
          "feedback": "Крипто OK — далі L3/policy: чи пакет іде в utun, чи MT forward/route пропускає. Масова заміна ключів і peers — ескалація без ізоляції."
        },
        {
          "title": "Hotspot fail",
          "question": "Тунель працює в домашньому Wi‑Fi, але не через mobile hotspot. Що підозріло в першу чергу?",
          "options": [
            "Endpoint вказаний як private IP LAN, або inbound UDP 51820 з інтернету не доходить",
            "Занадто довгий коментар peer на MikroTik",
            "SSH Remote Login вимкнено на Mac"
          ],
          "correct": 0,
          "feedback": "Локально може «працювати» доступ до private endpoint; ззовні потрібен public IP/DNS і відкритий шлях UDP. SSH і коментарі peer на handshake не впливають."
        },
        {
          "title": "Конфлікт peer",
          "question": "Другий пристрій з тим самим tunnel IP / скопійованим conf ламає перший. Чому?",
          "options": [
            "WireGuard дозволяє лише один peer у світі",
            "Один allowed-address/IP і один private key не повинні ділитись між пристроями",
            "Треба завжди ставити AllowedIPs=0.0.0.0/0"
          ],
          "correct": 1,
          "feedback": "Один peer = один пристрій = унікальний /32 і ключ. Клонування conf дає конфлікт крипто-routing і неможливість передбачуваного revoke."
        },
        {
          "title": "Overlapping subnets",
          "question": "У кав’ярні LAN 192.168.0.0/24, вдома те саме, AllowedIPs включає 192.168.0.0/24. Який ризик?",
          "options": [
            "Маршрути конфліктують: трафік може піти не в ту «домашню» мережу",
            "UDP 51820 автоматично зміниться на 51821",
            "MikroTik відмовить у backup"
          ],
          "correct": 0,
          "feedback": "Однакові префікси з обох боків дають неоднозначний longest-prefix/route choice. Порт і backup тут ні до чого."
        }
      ]
    },
    {
      "id": "09",
      "file": "09-dostup-do-lan-i-ssh.md",
      "title": "Доступ до LAN і SSH",
      "accent": "ssh",
      "hasQuiz": true,
      "html": "<h1>Модуль 9. Доступ до LAN і SSH</h1>\n<h2>Мета</h2>\n<p>Отримати <strong>безпечний адміністративний доступ</strong> до Mac і/або MikroTik через WireGuard <strong>без</strong> відкриття SSH-порту в публічний інтернет. Розуміти, що VPN — це шлях, а SSH — окремий сервіс.</p>\n<h2>Теорія</h2>\n<h3>Два різні шари</h3>\n<pre class=\"code-block language-text\"><code>[ WireGuard ]  →  мережевий шлях (L3 tunnel, AllowedIPs, firewall forward)\n[ SSH / Winbox / HTTPS ]  →  сервіс поверх шляху (порт, auth, binding)</code></pre>\n<ul>\n<li>WireGuard key ≠ SSH key.</li>\n<li>Handshake WireGuard <strong>не</strong> означає, що <code>sshd</code> слухає або приймає ваш ключ.</li>\n<li>Доступ до LAN-хоста по ICMP (<code>ping</code>) не гарантує доступ до TCP/22.</li>\n</ul>\n<h3>WireGuard path vs SSH service</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>Перевірка</th><th>Успіх означає</th></tr>\n<tr><td><code>sudo wg show</code> + handshake</td><td>Тунель живий</td></tr>\n<tr><td><code>ping 10.0.99.x</code> / LAN IP</td><td>L3 reachability</td></tr>\n<tr><td><code>nc -vz 10.0.99.x 22</code> / <code>ssh</code></td><td>Сервіс SSH доступний і відповідає</td></tr>\n<tr><td>Login по ключу</td><td><code>authorized_keys</code> + права + User</td></tr>\n</table></div>\n<h3>Різні ключі</h3>\n<ul>\n<li><strong>WireGuard</strong>: <code>PrivateKey</code> / <code>PublicKey</code> у conf і <code>/interface wireguard peers</code>.</li>\n<li><strong>SSH</strong>: <code>~/.ssh/id_ed25519</code> (+ <code>.pub</code>), на сервері <code>~/.ssh/authorized_keys</code>.</li>\n</ul>\n<p>Ніколи не «перевикористовуйте» WG private key як SSH і навпаки — різні протоколи, різні формати, різна модель загроз.</p>\n<h3>macOS Remote Login</h3>\n<p>SSH на Mac = <strong>System Settings → General → Sharing → Remote Login</strong> (або <code>systemsetup</code>/launchd <code>ssh</code>).</p>\n<p>Без Remote Login:</p>\n<ul>\n<li>WireGuard до Mac може працювати;</li>\n<li><code>ssh user@10.0.99.x</code> — connection refused / timeout (залежно від firewall).</li>\n</ul>\n<p>Перевірка порту:</p>\n<pre class=\"code-block language-bash\"><code># на Mac-сервері\nsudo lsof -iTCP:22 -sTCP:LISTEN\n# або\nnc -vz 127.0.0.1 22</code></pre>\n<h3>Firewall і binding</h3>\n<ul>\n<li>На MikroTik: input/forward для TCP 22 <strong>лише</strong> з VPN-підмережі (або admin list), не з <code>0.0.0.0/0</code> на WAN.</li>\n<li>На macOS: Application Firewall / pf — дозволити Remote Login з VPN-інтерфейсу за потреби.</li>\n<li>Ідеал: SSH <strong>не</strong> слухає на публічному WAN; доступ лише через WG IP.</li>\n</ul>\n<h3>Авторизація SSH</h3>\n<ol>\n<li>Згенерувати ed25519 (окремо від WG).</li>\n<li>Public → <code>~/.ssh/authorized_keys</code> на цілі (<code>chmod 700 ~/.ssh</code>, <code>600 authorized_keys</code>).</li>\n<li>Підключення: <code>ssh -i ~/.ssh/id_ed25519 user@10.0.99.13</code> (WG IP цілі).</li>\n<li>Після стабільної роботи ключа — вимкнути парольний вхід (<code>PasswordAuthentication no</code>) як окремий hardening-крок; не блокуйте себе до перевірки ключа.</li>\n</ol>\n<h3>MikroTik management через VPN</h3>\n<p>Типово:</p>\n<pre class=\"code-block language-bash\"><code>ssh admin@10.0.99.1</code></pre>\n<p>або Winbox/WebFig на WG-адресу роутера — якщо сервіси дозволені з VPN subnet у <code>/ip service</code> і filter input.</p>\n<p>Не відкривайте <code>22</code>/<code>8291</code> на WAN «на всяк випадок», якщо є робочий WireGuard.</p>\n<h3>Безпекова модель курсу</h3>\n<pre class=\"code-block language-text\"><code>Internet ──UDP 51820 only──► MikroTik\n                │\n           WireGuard peers\n                │\n     admin SSH/Winbox only from 10.0.99.0/24</code></pre>\n<p>Мета: <strong>жодного</strong> management-порту, свідомо виставленого в інтернет.</p>\n<h2>Практика</h2>\n<h3>Частина A — LAN reachability через WG</h3>\n<p>Передумова: split-tunnel з LAN у <code>AllowedIPs</code>, forward WG→LAN на MT.</p>\n<pre class=\"code-block language-bash\"><code>sudo wg-quick up ~/.wireguard/lab.conf\nsudo wg show\nping -c 3 10.0.99.1\nping -c 3 10.0.0.254\nping -c 3 10.0.0.2\nping -c 3 10.0.0.4</code></pre>\n<p>Успіх Lab 4: усі потрібні LAN-хости відповідають <strong>через тунель</strong> (перевірити <code>route -n get</code>).</p>\n<h3>Частина B — Remote Login на macOS (ціль)</h3>\n<p>На Mac, до якого підключаєтесь:</p>\n<ol>\n<li>Увімкнути Remote Login.</li>\n<li>Дозволити потрібних користувачів.</li>\n<li>Перевірити listen на 22.</li>\n</ol>\n<pre class=\"code-block language-bash\"><code>sudo systemsetup -getremotelogin   # за наявності\nsudo lsof -iTCP:22 -sTCP:LISTEN</code></pre>\n<h3>Частина C — SSH keys</h3>\n<p>На клієнті (адмінський Mac):</p>\n<pre class=\"code-block language-bash\"><code>ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_wg_lab -C &quot;wg-lab-admin&quot;\nchmod 600 ~/.ssh/id_ed25519_wg_lab</code></pre>\n<p>На сервері (цільовий Mac):</p>\n<pre class=\"code-block language-bash\"><code>mkdir -p ~/.ssh\nchmod 700 ~/.ssh\n# додати вміст id_ed25519_wg_lab.pub у authorized_keys\nchmod 600 ~/.ssh/authorized_keys</code></pre>\n<h3>Частина D — підключення через WireGuard IP</h3>\n<pre class=\"code-block language-bash\"><code># з клієнта, тунель UP\nssh -i ~/.ssh/id_ed25519_wg_lab user@10.0.99.13\n# або MikroTik:\nssh admin@10.0.99.1</code></pre>\n<p>Перевірка, що <strong>не</strong> йдете в публічний IP:</p>\n<pre class=\"code-block language-bash\"><code># має бути WG/LAN адреса, не WAN\nssh -v user@10.0.99.13 2&gt;&amp;1 | head</code></pre>\n<h3>Частина E — заборонити «SSH в інтернет» (аудит)</h3>\n<p>На MikroTik:</p>\n<pre class=\"code-block language-routeros\"><code>/ip service print\n/ip firewall filter print where chain=input</code></pre>\n<p>Переконайтесь: немає accept TCP 22 (або Winbox) з WAN/<code>0.0.0.0/0</code> без жорсткої потреби. Доступ management — з VPN subnet.</p>\n<h3>Частина F (опційно) — вимкнути паролі SSH</h3>\n<p>Лише після успішного входу по ключу. На macOS/<code>sshd_config</code> — окрема процедура з локальним console fallback.</p>\n<h2>Результат</h2>\n<ul>\n<li>Є робочий шлях WireGuard до LAN і/або WG IP цілі.</li>\n<li>SSH працює <strong>через VPN IP</strong>, ключі WG і SSH розділені.</li>\n<li>Management не залежить від відкритого SSH на публічному інтерфейсі.</li>\n</ul>",
      "quiz": [
        {
          "title": "Шлях vs сервіс",
          "question": "Що правильно описує зв’язок WireGuard і SSH?",
          "options": [
            "WireGuard автоматично відкриває SSH на WAN",
            "WireGuard дає мережевий шлях; SSH — окремий сервіс з власними ключами й портом",
            "Один PrivateKey WireGuard замінює authorized_keys"
          ],
          "correct": 1,
          "feedback": "VPN ≠ увімкнений sshd і ≠ SSH-ключі. Після handshake треба окремо Remote Login, порт 22 і auth."
        },
        {
          "title": "Різні ключі",
          "question": "Чи можна використовувати WireGuard PrivateKey як SSH-ключ?",
          "options": [
            "Так, це рекомендована практика MikroTik",
            "Так, якщо додати PersistentKeepalive=25",
            "Ні: різні протоколи, формати й моделі доступу; ключі мають бути окремі"
          ],
          "correct": 2,
          "feedback": "WG і SSH — різні криптосистеми. Тримати окремі key pairs; не «універсалізувати» один файл."
        },
        {
          "title": "Безпечний admin",
          "question": "Яка модель доступу найкраще відповідає курсу?",
          "options": [
            "SSH/Winbox лише через WG IP; не відкривати management на весь інтернет",
            "Обов’язково TCP/22 accept з 0.0.0.0/0 на WAN «для надійності»",
            "Вимкнути WireGuard і лишити лише telnet на 23"
          ],
          "correct": 0,
          "feedback": "Мета — management без публічного SSH. Відкритий 22/0.0.0.0/0 і telnet збільшують поверхню атаки."
        },
        {
          "title": "Remote Login",
          "question": "Handshake до Mac по WG є, ping WG IP OK, ssh user@WG-IP — connection refused. Що ймовірно?",
          "options": [
            "Не ввімкнено Remote Login / sshd не слухає 22",
            "Обов’язково невірний Endpoint WireGuard",
            "AllowedIPs не може містити /32"
          ],
          "correct": 0,
          "feedback": "L3 живий (ping). Connection refused типово означає, що на порту ніхто не слухає (Remote Login off). Endpoint уже відпрацював для handshake."
        },
        {
          "title": "authorized_keys",
          "question": "Після додавання SSH public key логін паролем ще працює, ключем — ні. Що перевірити?",
          "options": [
            "Права ~/.ssh (700) і authorized_keys (600), формат ключа, правильний user",
            "Видалити peer WireGuard на MikroTik",
            "Змінити listen-port WG на 22"
          ],
          "correct": 0,
          "feedback": "sshd жорсткий до permissions і шляху keys. WG peer і порт 22 як WG listen тут плутають шари."
        },
        {
          "title": "Перевірка перед hardening",
          "question": "Коли безпечно вимикати парольний вхід SSH?",
          "options": [
            "Одразу після встановлення WireGuard App, ще до першого ssh",
            "Після успішного входу саме по ключу з console fallback планом",
            "Ніколи не можна вимикати паролі, якщо є VPN"
          ],
          "correct": 1,
          "feedback": "Спочатку доведіть key-based login, інакше можна втратити доступ. VPN не скасовує потребу в робочій SSH auth."
        }
      ]
    },
    {
      "id": "10",
      "file": "10-site-to-site-wireguard.md",
      "title": "Site-to-site WireGuard",
      "accent": "s2s",
      "hasQuiz": true,
      "html": "<h1>Модуль 10. Site-to-site WireGuard</h1>\n<h2>Мета</h2>\n<p>Об’єднати дві LAN <strong>без full-tunnel</strong>: Home <code>10.0.0.0/24</code> ↔ Remote <code>192.168.88.0/24</code> через peer між MikroTik A і MikroTik B (router-to-router), з двостороннім forward і коректними <code>allowed-address</code> / routes.</p>\n<h2>Теорія</h2>\n<h3>Схема</h3>\n<pre class=\"code-block language-text\"><code>Home LAN                    Remote LAN\n10.0.0.0/24                 192.168.88.0/24\n     |                            |\n MikroTik A  ←── WireGuard ──→  MikroTik B\n  (site A)                      (site B)</code></pre>\n<p>Кожен роутер:</p>\n<ul>\n<li>має WireGuard interface + ключі;</li>\n<li>peer — <strong>інший</strong> роутер (не ноутбук road-warrior);</li>\n<li>у <code>allowed-address</code> peer — <strong>тунель + LAN</strong> віддаленої сторони;</li>\n<li>має route до чужої LAN через <code>wg*</code>;</li>\n<li>firewall <strong>forward</strong> у обох напрямках (і/або established).</li>\n</ul>\n<h3>Road-warrior vs site-to-site</h3>\n<div class=\"table-wrap\"><table>\n<tr><th></th><th>Road-warrior (client-to-site)</th><th>Site-to-site (router-to-router)</th></tr>\n<tr><td>Peer</td><td>Ноутбук/телефон</td><td>Другий MikroTik (або firewall)</td></tr>\n<tr><td><code>allowed-address</code> на сервері</td><td>зазвичай <code>/32</code> клієнта</td><td><code>/32</code> або tunnel + <strong>віддалена LAN</strong></td></tr>\n<tr><td>Endpoint</td><td>часто динамічний; keepalive з клієнта</td><td>часто стабільний public IP з обох або одного боку</td></tr>\n<tr><td>Мета</td><td>адмін/користувач → одна мережа</td><td>дві мережі «як одна» (L3)</td></tr>\n<tr><td>Full-tunnel</td><td>опційно на клієнті</td><td>зазвичай <strong>ні</strong> — лише LAN↔LAN</td></tr>\n</table></div>\n<p><strong>Client-to-site</strong> — окремий випадок road-warrior: клієнт у тунелі, LAN тільки на боці сервера.</p>\n<p><strong>Router-to-router</strong> — обидва боки маршрутизують чужі префікси через WG.</p>\n<h3>Allowed-address (критично)</h3>\n<p>На <strong>MikroTik A</strong> peer «B» типово:</p>\n<pre class=\"code-block language-text\"><code>allowed-address = &lt;WG IP B&gt;/32, 192.168.88.0/24</code></pre>\n<p>На <strong>MikroTik B</strong> peer «A»:</p>\n<pre class=\"code-block language-text\"><code>allowed-address = &lt;WG IP A&gt;/32, 10.0.0.0/24</code></pre>\n<p>WireGuard використовує allowed IPs і як <strong>крипто-routing</strong> (який peer отримає пакет), і як фільтр джерела. Якщо забути LAN peer:</p>\n<ul>\n<li>handshake може бути;</li>\n<li>трафік у віддалену LAN <strong>не</strong> піде на потрібний peer (або буде drop за policy).</li>\n</ul>\n<h3>Маршрути</h3>\n<p>RouterOS часто додає connected routes для WG-адрес; для <strong>чужої LAN</strong> потрібен explicit route:</p>\n<pre class=\"code-block language-routeros\"><code># на A: шлях до remote LAN\n/ip route add dst-address=192.168.88.0/24 gateway=wg-s2s comment=&quot;to remote via WG&quot;</code></pre>\n<p>(або gateway = WG IP peer B, залежно від моделі; для WG часто <code>gateway=&lt;wg-interface&gt;</code>.)</p>\n<p>Перевірка:</p>\n<pre class=\"code-block language-routeros\"><code>/ip route print where dst-address~&quot;192.168.88&quot;</code></pre>\n<h3>Firewall forward (обидва боки)</h3>\n<p>На A:</p>\n<ul>\n<li>forward: <code>10.0.0.0/24</code> → <code>192.168.88.0/24</code></li>\n<li>forward: <code>192.168.88.0/24</code> → <code>10.0.0.0/24</code> (або established,related)</li>\n</ul>\n<p>На B — дзеркально.</p>\n<p>Input UDP 51820 — на стороні, яка приймає endpoint (часто обидві, якщо обидва можуть ініціювати).</p>\n<h3>NAT</h3>\n<p>Site-to-site <strong>зазвичай без NAT</strong> між LAN: збережіть реальні адреси хостів. NAT маскує джерело й ускладнює ACL/логування. NAT лишайте для виходу в інтернет, не для LAN↔LAN.</p>\n<h3>Overlap і унікальність</h3>\n<p>Не можна склеїти дві однакові <code>192.168.0.0/24</code> «просто WG» без NAT/policy — буде неоднозначний routing. Плануйте <strong>неперетинні</strong> префікси.</p>\n<h3>Keepalive і NAT</h3>\n<p>Якщо один сайт за CGNAT (немає inbound UDP):</p>\n<ul>\n<li>сторона з публічним endpoint — «сервер»;</li>\n<li>peer за NAT: <code>persistent-keepalive=25</code> (або еквівалент у peers);</li>\n<li>інакше зворотний ініційований трафік може «засинати».</li>\n</ul>\n<h2>Практика</h2>\n<h3>Крок 0 — backup на обох роутерах</h3>\n<pre class=\"code-block language-routeros\"><code>/system backup save name=pre-s2s-YYYYMMDD\n/export verbose file=pre-s2s-YYYYMMDD</code></pre>\n<h3>Крок 1 — адреси (приклад)</h3>\n<div class=\"table-wrap\"><table>\n<tr><th></th><th>Home A</th><th>Remote B</th></tr>\n<tr><td>LAN</td><td>10.0.0.0/24</td><td>192.168.88.0/24</td></tr>\n<tr><td>WG interface</td><td>10.0.99.1/24</td><td>10.0.99.2/24</td></tr>\n<tr><td>Listen port</td><td>51820</td><td>51820 (або інший)</td></tr>\n</table></div>\n<p>Підлаштуйте під вашу лабораторію; головне — <strong>без overlap</strong> LAN і унікальні WG IP.</p>\n<h3>Крок 2 — WireGuard interface + keys на A і B</h3>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard print detail\n# або створити wg-s2s, згенерувати keys у RouterOS</code></pre>\n<p>Обмінятись <strong>public</strong> keys (не private).</p>\n<h3>Крок 3 — peers</h3>\n<p>На A (peer B):</p>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers add \\\n  interface=wg-s2s \\\n  public-key=&quot;&lt;PUBLIC_B&gt;&quot; \\\n  endpoint-address=&lt;public-or-dns-B&gt; \\\n  endpoint-port=51820 \\\n  allowed-address=10.0.99.2/32,192.168.88.0/24 \\\n  persistent-keepalive=25s \\\n  comment=&quot;site-B&quot;</code></pre>\n<p>На B (peer A) — дзеркально з <code>10.0.0.0/24</code> у allowed-address.</p>\n<p>Спочатку peer можна <code>disabled=yes</code>, увімкнути після перевірки параметрів.</p>\n<h3>Крок 4 — routes</h3>\n<pre class=\"code-block language-routeros\"><code># A\n/ip route add dst-address=192.168.88.0/24 gateway=wg-s2s\n# B\n/ip route add dst-address=10.0.0.0/24 gateway=wg-s2s</code></pre>\n<h3>Крок 5 — firewall</h3>\n<ul>\n<li>input: UDP listen-port;</li>\n<li>forward: обидва LAN префікси в обидва боки (мінімально необхідне).</li>\n</ul>\n<h3>Крок 6 — перевірки</h3>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers print detail</code></pre>\n<p>Очікування: <code>last-handshake</code> свіжий, RX/TX &gt; 0.</p>\n<p>З хоста в Home LAN:</p>\n<pre class=\"code-block language-bash\"><code>ping -c 3 192.168.88.1\nping -c 3 &lt;host-in-remote-lan&gt;</code></pre>\n<p>З Remote LAN:</p>\n<pre class=\"code-block language-bash\"><code>ping -c 3 10.0.0.254\nping -c 3 &lt;host-in-home-lan&gt;</code></pre>\n<p>Обидва напрямки — обов’язковий критерій site-to-site.</p>\n<h3>Крок 7 — road-warrior не плутати</h3>\n<p>Окремий peer для Mac (<code>/32</code>) <strong>не</strong> замінює site-to-site peer. Не кладіть remote LAN тільки в conf ноутбука, якщо мета — щоб <strong>уся</strong> home LAN ходила в remote без клієнта на кожному ПК (тоді потрібен саме router-to-router + routes на A).</p>\n<h2>Результат</h2>\n<ul>\n<li>Дві LAN доступні одна одній через WireGuard без full-tunnel.</li>\n<li>Учень відрізняє road-warrior і site-to-site.</li>\n<li>LAN-префікси в <code>allowed-address</code>, routes і forward перевірені <strong>в обидва боки</strong>.</li>\n</ul>",
      "quiz": [
        {
          "title": "Road-warrior vs s2s",
          "question": "Чим site-to-site (router-to-router) відрізняється від road-warrior?",
          "options": [
            "S2S з’єднує дві LAN через peers на роутерах; road-warrior — клієнтський пристрій до сайту",
            "S2S завжди вимагає AllowedIPs=0.0.0.0/0 на ноутбуці",
            "Road-warrior забороняє PersistentKeepalive"
          ],
          "correct": 0,
          "feedback": "Site-to-site — маршрутизація між мережами на роутерах. Road-warrior — окремий клієнт. Full-tunnel на ноутбуці для s2s не обов’язковий."
        },
        {
          "title": "allowed-address LAN",
          "question": "На MikroTik A peer «B» для remote LAN 192.168.88.0/24. Що має бути в allowed-address (логіка курсу)?",
          "options": [
            "Лише 0.0.0.0/0 без WG IP peer",
            "Адреса peer B (тунель) і 192.168.88.0/24",
            "Лише 10.0.0.0/24 домашньої LAN A"
          ],
          "correct": 1,
          "feedback": "Allowed address peer описує, які джерела/призначення крипто-route йдуть на цього peer: тунель B + його LAN. Домашня LAN A — не «адреса peer B»."
        },
        {
          "title": "Два напрямки",
          "question": "Після s2s ping з Home у Remote OK, зі зворотної сторони — fail. Що перевірити?",
          "options": [
            "Routes і forward (і allowed-address) у зворотному напрямку на обох роутерах",
            "Видалити WG на Home",
            "Обов’язково увімкнути full-tunnel на всіх ПК Home"
          ],
          "correct": 0,
          "feedback": "Асиметрія — класика: один бік має route/forward/allowed, інший ні. Full-tunnel на ПК не замінює router-to-router policy."
        },
        {
          "title": "NAT між LAN",
          "question": "Чи потрібен NAT між двома LAN у типовому site-to-site WireGuard?",
          "options": [
            "Так, завжди masquerade обох LAN один в одного",
            "Зазвичай ні: краще чиста маршрутизація реальних префіксів",
            "Так, інакше handshake неможливий"
          ],
          "correct": 1,
          "feedback": "LAN↔LAN без NAT простіше для ACL і діагностики. Handshake від NAT між LAN не залежить."
        },
        {
          "title": "Overlap префіксів",
          "question": "Обидві сторони мають 192.168.0.0/24. Який висновок?",
          "options": [
            "Потрібні неперетинні префікси (або складний NAT/policy); «просто WG» не розведе однозначність",
            "WireGuard автоматично перенумерує обидві мережі",
            "Досить вимкнути firewall forward"
          ],
          "correct": 0,
          "feedback": "Однакові subnet дають неоднозначний routing. WG не робить auto-renumber; вимкнення forward проблему overlap не лікує."
        },
        {
          "title": "Keepalive за NAT",
          "question": "Сайт B за CGNAT без inbound UDP. Що допоможе підтримувати тунель?",
          "options": [
            "persistent-keepalive з боку peer за NAT + публічний endpoint на A",
            "Вимкнути всі ключі на 1 годину",
            "Відкрити SSH 22/tcp на WAN замість WG"
          ],
          "correct": 0,
          "feedback": "Сторона за NAT ініціює/підтримує mapping keepalive; A має бути досяжний. SSH на WAN — не заміна s2s keepalive."
        }
      ]
    },
    {
      "id": "11",
      "file": "11-dns-cherez-wireguard.md",
      "title": "DNS через WireGuard",
      "accent": "dns",
      "hasQuiz": true,
      "html": "<h1>Модуль 11. DNS через WireGuard</h1>\n<h2>Мета</h2>\n<p>Відокремити проблеми <strong>мережі (L3)</strong> від проблем <strong>імен (DNS)</strong>: розуміти, що DNS не входить у протокол WireGuard; налаштовувати <code>DNS=</code> у conf, split DNS і перевіряти резолвер macOS та MikroTik.</p>\n<h2>Теорія</h2>\n<h3>DNS ≠ WireGuard</h3>\n<p>WireGuard:</p>\n<ul>\n<li>тунель, ключі, AllowedIPs, UDP.</li>\n</ul>\n<p>DNS:</p>\n<ul>\n<li>окремий сервіс (зазвичай UDP/TCP 53, іноді DoH/DoT);</li>\n<li>клієнт запитує резолвер: «яка IP у <code>router.home</code>?»;</li>\n<li>без робочого DNS <strong>ping по IP</strong> може працювати, а <code>ping router.home</code> — ні.</li>\n</ul>\n<p>Типовий симптом:</p>\n<pre class=\"code-block language-text\"><code>ping 10.0.0.254     → OK\nping nas.home       → cannot resolve / unknown host</code></pre>\n<p>Діагноз: <strong>не ламати WG</strong>, перевіряти DNS.</p>\n<h3>Рядок <code>DNS=</code> у конфігурації</h3>\n<p>У <code>.conf</code> для <code>wg-quick</code> / WireGuard App:</p>\n<pre class=\"code-block language-ini\"><code>[Interface]\nPrivateKey = ...\nAddress = 10.0.99.13/32\nDNS = 10.0.99.1</code></pre>\n<p>або</p>\n<pre class=\"code-block language-ini\"><code>DNS = 10.0.0.254, 1.1.1.1</code></pre>\n<p>На macOS <code>wg-quick</code> інтегрує DNS через системні механізми (часто <code>scutil</code>/resolver config). Це <strong>не</strong> «частина handshake»: тунель може бути UP, а DNS-рядок — порожній або ігнорований App-ом інакше.</p>\n<h3>Split DNS</h3>\n<p>Повна підміна всіх резолверів на VPN-DNS може зламати локальні імена кав’ярні / корпоративний split.</p>\n<p><strong>Split DNS</strong> (ідея):</p>\n<ul>\n<li>запити <code>*.home</code> / внутрішні зони → DNS за тунелем (MikroTik <code>/ip dns</code>);</li>\n<li>решта → звичайний резолвер ISP/Wi‑Fi.</li>\n</ul>\n<p>macOS: домени й resolver dicts видно в <code>scutil --dns</code>. WireGuard App і <code>wg-quick</code> поводяться дещо по-різному; перевіряйте факт, а не «має бути».</p>\n<h3>Локальні імена</h3>\n<p>На MikroTik:</p>\n<pre class=\"code-block language-routeros\"><code>/ip dns static</code></pre>\n<p>Статичні A-записи (<code>router.home</code> → <code>10.0.0.254</code>) працюють для клієнтів, які <strong>запитують</strong> цей DNS. Якщо Mac ходить у <code>8.8.8.8</code> напряму — static на MT «невидимий».</p>\n<h3>Чому IP працює, hostname — ні</h3>\n<ol>\n<li>AllowedIPs/route до <code>10.0.0.254</code> є.</li>\n<li>DNS-запит іде не в той резолвер, або</li>\n<li>резолвер не знає зону, або</li>\n<li>UDP/53 до DNS-сервера блокується forward/filter, або</li>\n<li>macOS кеш / порядок resolver.</li>\n</ol>\n<h3>Full-tunnel і DNS</h3>\n<p>При <code>AllowedIPs = 0.0.0.0/0</code> DNS-трафік теж часто йде в тунель — потрібен досяжний DNS <strong>всередині</strong> (наприклад <code>10.0.99.1</code> з увімкненим allow-remote-requests) і/або NAT. Інакше: «інтернет ніби є, сайти по імені — ні».</p>\n<h3>allow-remote-requests на MikroTik</h3>\n<pre class=\"code-block language-routeros\"><code>/ip dns print</code></pre>\n<p><code>allow-remote-requests=yes</code> — DNS-сервер RouterOS відповідає клієнтам (у т.ч. з VPN). Без цього static/cache на MT не обслужить <code>10.0.99.13</code>.</p>\n<p><strong>Безпека:</strong> не відкривайте DNS на WAN (<code>0.0.0.0/0</code> input UDP 53) — ризик amplifier/abuse. Дозволяйте input accept DNS лише з LAN/VPN subnet.</p>\n<h2>Практика</h2>\n<h3>Крок 1 — зафіксувати мережу окремо від DNS</h3>\n<pre class=\"code-block language-bash\"><code>sudo wg show\nping -c 2 10.0.99.1\nping -c 2 10.0.0.254</code></pre>\n<p>Якщо IP fail — модулі 7–8, не DNS.</p>\n<h3>Крок 2 — що бачить macOS</h3>\n<pre class=\"code-block language-bash\"><code>scutil --dns</code></pre>\n<p>Знайдіть:</p>\n<ul>\n<li><code>nameserver[0]</code>;</li>\n<li><code>domain</code> / <code>search domain</code>;</li>\n<li>resolver, пов’язаний з utun/VPN (якщо є).</li>\n</ul>\n<h3>Крок 3 — dig / nslookup</h3>\n<pre class=\"code-block language-bash\"><code>dig router.home\ndig @10.0.99.1 router.home\nnslookup router.home\nnslookup router.home 10.0.99.1</code></pre>\n<p>Інтерпретація:</p>\n<div class=\"table-wrap\"><table>\n<tr><th>Команда</th><th>OK</th><th>Fail</th></tr>\n<tr><td><code>dig @10.0.99.1 name</code></td><td>MT DNS + шлях OK</td><td>DNS service / firewall 53 / allow-remote</td></tr>\n<tr><td><code>dig name</code> (без @)</td><td>системний resolver OK</td><td>split DNS / порядок / DNS= не застосований</td></tr>\n<tr><td><code>ping IP</code> OK, dig fail</td><td>чисто DNS</td><td></td></tr>\n</table></div>\n<h3>Крок 4 — MikroTik DNS</h3>\n<pre class=\"code-block language-routeros\"><code>/ip dns print\n/ip dns static print</code></pre>\n<p>За потреби (lab, з backup):</p>\n<ul>\n<li>static A для навчального імені;</li>\n<li><code>allow-remote-requests=yes</code> лише з розумінням ACL;</li>\n<li>filter: accept UDP/TCP 53 з <code>10.0.99.0/24</code>, <strong>не</strong> з WAN.</li>\n</ul>\n<h3>Крок 5 — conf з DNS=</h3>\n<pre class=\"code-block language-ini\"><code>[Interface]\nPrivateKey = ...\nAddress = 10.0.99.13/32\nDNS = 10.0.99.1\n\n[Peer]\nPublicKey = ...\nEndpoint = ...\nAllowedIPs = 10.0.99.0/24, 10.0.0.0/24\nPersistentKeepalive = 25</code></pre>\n<p>Після <code>wg-quick down</code> / <code>up</code>:</p>\n<pre class=\"code-block language-bash\"><code>scutil --dns | head -80\ndig @10.0.99.1 router.home</code></pre>\n<h3>Крок 6 — типовий troubleshooting tree</h3>\n<pre class=\"code-block language-text\"><code>hostname fail?\n  ├─ ping by IP fail → routing/firewall/WG\n  └─ ping by IP OK\n        ├─ dig @VPN-DNS fail → MT DNS / :53 ACL\n        └─ dig @VPN-DNS OK, dig default fail → client resolver / DNS= / App</code></pre>\n<h2>Результат</h2>\n<ul>\n<li>Учень не плутає «тунель мертвий» з «ім’я не резолвиться».</li>\n<li>Уміє читати <code>scutil --dns</code>, <code>dig</code>, <code>nslookup</code> і <code>/ip dns</code> на MikroTik.</li>\n<li>Розуміє роль <code>DNS=</code> і split DNS.</li>\n</ul>",
      "quiz": [
        {
          "title": "DNS не в WG",
          "question": "Чи є DNS частиною протоколу WireGuard?",
          "options": [
            "Так, handshake завжди передає зону DNS",
            "Ні: DNS — окремий сервіс; у conf рядок DNS= — зручність клієнта/ОС",
            "Так, AllowedIPs замінює резолвер"
          ],
          "correct": 1,
          "feedback": "WG шифрує IP-трафік peers. Резолвінг імен налаштовується окремо (DNS=, системний resolver, /ip dns)."
        },
        {
          "title": "IP OK hostname fail",
          "question": "ping 10.0.0.254 OK, ping nas.home — cannot resolve. Висновок?",
          "options": [
            "Тунель повністю мертвий, треба нові WG keys",
            "L3 до хоста є; проблема в DNS/resolver/імені",
            "Обов’язково закритий лише UDP 51820"
          ],
          "correct": 1,
          "feedback": "Успішний ping по IP доводить шлях. Імена — шар DNS. Keys і 51820 тут не перший підозрюваний."
        },
        {
          "title": "dig з @",
          "question": "dig @10.0.99.1 router.home працює, dig router.home без @ — ні. Що це означає?",
          "options": [
            "MikroTik DNS і шлях до нього OK; системний resolver Mac не використовує цей DNS",
            "WireGuard peer disabled",
            "На MT немає інтерфейсу eth0"
          ],
          "correct": 0,
          "feedback": "Явний @server доводить, що VPN-DNS відповідає. Default dig іде в інший nameserver — дивіться DNS= і scutil --dns."
        },
        {
          "title": "allow-remote-requests",
          "question": "VPN-клієнт має питати DNS у RouterOS (10.0.99.1). Що критично крім маршруту?",
          "options": [
            "allow-remote-requests і ACL: DNS не з WAN, а з VPN/LAN",
            "Обов’язково AllowedIPs тільки 8.8.8.8/32",
            "Вимкнути static DNS назавжди"
          ],
          "correct": 0,
          "feedback": "Без allow-remote-requests RouterOS не відповість клієнтам. Відкривати DNS на весь інтернет небезпечно."
        },
        {
          "title": "scutil",
          "question": "Навіщо scutil --dns під час lab WireGuard?",
          "options": [
            "Щоб згенерувати WG private key",
            "Щоб побачити nameserver/search/resolver order, які реально використовує macOS",
            "Щоб увімкнути Remote Login"
          ],
          "correct": 1,
          "feedback": "scutil --dns показує фактичну DNS-конфігурацію ОС після up тунелю — ключ до split DNS troubleshooting."
        },
        {
          "title": "Full-tunnel DNS",
          "question": "Full-tunnel (0.0.0.0/0), сайти по IP/інколи працюють дивно, імена не резолвляться. Що перевірити?",
          "options": [
            "Чи DNS-запити йдуть у тунель і чи є досяжний DNS (напр. 10.0.99.1) + NAT/filter :53",
            "Чи вимкнено peer назавжди",
            "Чи порт WG змінено на 53"
          ],
          "correct": 0,
          "feedback": "При full-tunnel DNS часто теж у VPN: потрібен робочий резолвер всередині path. Listen WG на 53 — плутанина сервісів."
        }
      ]
    },
    {
      "id": "12",
      "file": "12-bezpeka-ta-ekspluatatsiya.md",
      "title": "Безпека та експлуатація",
      "accent": "security",
      "hasQuiz": true,
      "html": "<h1>Модуль 12. Безпека та експлуатація</h1>\n<h2>Мета</h2>\n<p>Перевести WireGuard зі статусу «один раз налаштували» у <strong>керовану систему</strong>: ротація й відкликання ключів, один peer на пристрій, мінімальні AllowedIPs, backup/rollback, секрети поза Git, моніторинг handshake.</p>\n<h2>Теорія</h2>\n<h3>Модель загроз (коротко)</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>Подія</th><th>Ризик</th><th>Базова відповідь</th></tr>\n<tr><td>Втрачений ноутбук</td><td>Private key + SSH keys</td><td>Disable peer <strong>негайно</strong>; ротація; audit</td></tr>\n<tr><td>Витік <code>.conf</code> у Git/чат</td><td>Повний impersonation peer</td><td>Revoke + нові keys; rotate PSK</td></tr>\n<tr><td>Один private key на 2 ПК</td><td>Конфлікт, неможливість audit</td><td>Завжди 1 peer = 1 device</td></tr>\n<tr><td>AllowedIPs = 0.0.0.0/0 без потреби</td><td>Весь трафік + більша blast radius</td><td>Мінімальні префікси</td></tr>\n<tr><td>SSH на WAN «поки що»</td><td>Брутфорс/0-day surface</td><td>Тільки management через WG</td></tr>\n<tr><td>Немає backup перед зміною</td><td>Довгий downtime</td><td>backup + export + rollback plan</td></tr>\n</table></div>\n<h3>Ротація ключів</h3>\n<p>Періодично або після інциденту:</p>\n<ol>\n<li>Згенерувати <strong>нову</strong> пару для пристрою (<code>wg genkey</code> / <code>wg pubkey</code>).</li>\n<li>Оновити <code>PrivateKey</code> у клієнтському conf (локально, права 600).</li>\n<li>На MikroTik замінити <code>public-key</code> у <strong>тому ж</strong> peer (або новий peer + disable старого).</li>\n<li>Перевірити handshake новим ключем.</li>\n<li>Переконатись, що <strong>старий</strong> public більше ніде не приймається.</li>\n</ol>\n<p>Ротація <strong>серверного</strong> interface key важча: треба оновити <code>PublicKey</code> peer у <strong>всіх</strong> клієнтів — плануйте вікно й документ.</p>\n<h3>Відкликання peer (revoke)</h3>\n<p>Найшвидший kill-switch:</p>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers set [find comment=&quot;mac-alice&quot;] disabled=yes</code></pre>\n<p>або <code>remove</code>. Disable зберігає конфіг для forensics; remove — чистіше, якщо ключ скомпрометовано назавжди.</p>\n<p>Після revoke: <code>last-handshake</code> у клієнта перестає оновлюватись; <code>received</code> на MT від цього key — 0.</p>\n<h3>Втрата пристрою — runbook</h3>\n<ol>\n<li><strong>Disable</strong> peer на MikroTik (хвилини, не години).</li>\n<li>Якщо був SSH/VPN admin — перевірити інші peers, логи, незвичні handshake.</li>\n<li>Новий пристрій = <strong>нова</strong> key pair + новий peer (не «відновити той самий private з iCloud-сміття» без оцінки).</li>\n<li>Ротація суміжних секретів (SSH keys на серверах, якщо були на втраченому диску).</li>\n<li>Запис у <code>SESSION_LOG.md</code> / inventory: коли, хто, який peer.</li>\n</ol>\n<h3>Один peer на пристрій</h3>\n<ul>\n<li>Mac, iPhone, iPad, робочий Linux — <strong>окремі</strong> peers і <code>/32</code>.</li>\n<li>Не клонувати conf між сім’єю «щоб швидше».</li>\n<li>Іменування: <code>comment=mac-alice-2026</code>, <code>phone-bob</code> — щоб revoke був точковим.</li>\n</ul>\n<h3>Іменування й коментарі</h3>\n<p>На MT:</p>\n<pre class=\"code-block language-text\"><code>comment=peer-mac-admin-sz-lab</code></pre>\n<p>У файлах (без private key):</p>\n<pre class=\"code-block language-text\"><code>lab-alice-10.0.99.13.conf.example  # тільки public-side шаблон</code></pre>\n<p>Інвентар: peer name, <code>/32</code>, owner, device, date created, last rotation.</p>\n<h3>Backup і export</h3>\n<p>Перед <strong>будь-якою</strong> зміною peers/firewall:</p>\n<pre class=\"code-block language-routeros\"><code>/system backup save name=pre-wg-YYYYMMDD\n/export verbose file=pre-wg-YYYYMMDD</code></pre>\n<p>Зберігати backup <strong>поза</strong> публічним Git. Export може містити secrets — режим зберігання як для ключів.</p>\n<p>Rollback: restore backup або точково <code>peers set</code> / re-import відомого good export.</p>\n<h3>Git і секрети</h3>\n<p><strong>Ніколи в репозиторій:</strong></p>\n<ul>\n<li><code>PrivateKey</code>, <code>PresharedKey</code>;</li>\n<li>повні робочі <code>.conf</code> з ключами;</li>\n<li><code>*.backup</code> RouterOS з ключами;</li>\n<li>скріни <code>wg show</code> з private (зазвичай private не показує, але conf — так).</li>\n</ul>\n<p>Можна в Git:</p>\n<ul>\n<li><code>.conf.example</code> з плейсхолдерами;</li>\n<li>публічні keys <strong>якщо</strong> політика дозволяє (часто public peers ок у внутрішній wiki);</li>\n<li>runbooks, SESSION_LOG без секретів;</li>\n<li>діагностичні виводи з замаскованими ключами.</li>\n</ul>\n<p>Права на Mac: каталог <code>700</code>, conf <code>600</code>.</p>\n<h3>Мінімальні AllowedIPs</h3>\n<p>Принцип least privilege:</p>\n<pre class=\"code-block language-ini\"><code># адмін дом. мережі\nAllowedIPs = 10.0.99.0/24, 10.0.0.0/24</code></pre>\n<p>уникайте <code>0.0.0.0/0</code>, доки full-tunnel не є <strong>явною</strong> вимогою (обхід цензури/captive, exit node). На MT peer <code>allowed-address</code> — лише потрібні <code>/32</code> (+ LAN для s2s).</p>\n<h3>Обмеження VPN ↔ LAN</h3>\n<p>Firewall:</p>\n<ul>\n<li>не «accept all from WG»;</li>\n<li>лише потрібні dst (mgmt hosts, SSH, Winbox) або підмережі;</li>\n<li>заборонити lateral movement з guest-VPN у sensitive VLAN, якщо є сегментація.</li>\n</ul>\n<h3>Моніторинг handshake</h3>\n<p>Регулярно:</p>\n<pre class=\"code-block language-bash\"><code>sudo wg show</code></pre>\n<pre class=\"code-block language-routeros\"><code>/interface wireguard peers print detail</code></pre>\n<p>Алерти (ідея): peer без handshake N днів при «очікуваному» використанні; несподіваний <code>current-endpoint</code> з дивної гео; раптовий новий peer у export diff.</p>\n<p>Логи RouterOS / зовнішній моніторинг — за політикою середовища.</p>\n<h3>Експлуатаційний цикл</h3>\n<pre class=\"code-block language-text\"><code>inventory → backup → change → verify handshake/route → document → monitor → rotate/revoke</code></pre>\n<p>Без document і inventory через пів року «невідомий peer 10.0.99.7» стає ризиком.</p>\n<h2>Практика</h2>\n<h3>Вправа 1 — revoke втраченого peer</h3>\n<pre class=\"code-block language-routeros\"><code>/system backup save name=pre-revoke-YYYYMMDD\n/interface wireguard peers print detail\n/interface wireguard peers set [find comment=&quot;TARGET&quot;] disabled=yes</code></pre>\n<p>З «втраченого» conf (lab): <code>wg-quick up</code> → handshake <strong>не</strong> встановлюється / не оновлюється.</p>\n<h3>Вправа 2 — ротація ключа пристрою</h3>\n<pre class=\"code-block language-bash\"><code>umask 077\nwg genkey | tee new.key | wg pubkey &gt; new.pub\nchmod 600 new.key</code></pre>\n<ul>\n<li>Оновити conf: новий PrivateKey.</li>\n<li>На MT: <code>set public-key=...</code> для peer (з <code>new.pub</code>).</li>\n<li><code>wg-quick up</code> → handshake OK.</li>\n<li>Старий private (якщо збережений окремо) більше не працює після заміни public на MT.</li>\n</ul>\n<h3>Вправа 3 — audit secrets</h3>\n<pre class=\"code-block language-bash\"><code># з кореня навчального репо (приклад)\ngrep -R &quot;PrivateKey&quot; --include=&#x27;*&#x27; . 2&gt;/dev/null | head\n# переконатись, що реальних ключів немає</code></pre>\n<p>Перевірити <code>.gitignore</code> на <code><em>.conf</code>, <code></em>.key</code>, <code>*.backup</code> (якщо використовуєте git).</p>\n<h3>Вправа 4 — мінімальні AllowedIPs</h3>\n<p>Порівняти conf з <code>0.0.0.0/0</code> і з лише LAN/VPN: <code>route -n get 8.8.8.8</code> vs <code>route -n get 10.0.0.254</code>.</p>\n<h3>Вправа 5 — іменування</h3>\n<p>Усім lab peers — осмислений <code>comment</code> + запис у SESSION_LOG (без private keys).</p>\n<h2>Результат</h2>\n<p>WireGuard — керована підсистема: revoke/rotate відпрацьовані, секрети поза Git, least privilege, backup перед змінами, peer inventory.</p>",
      "quiz": [
        {
          "title": "Втрата пристрою",
          "question": "Адмін втратив ноутбук з WG conf. Яка перша дія на MikroTik?",
          "options": [
            "Disabled=yes (або remove) відповідного peer якомога швидше",
            "Опублікувати private key у Git для «відновлення»",
            "Відкрити SSH 22 на WAN для emergency"
          ],
          "correct": 0,
          "feedback": "Revoke peer миттєво відсікає impersonation. Витік ключа в Git і публічний SSH погіршують інцидент."
        },
        {
          "title": "Один peer на пристрій",
          "question": "Чому не варто копіювати один .conf з private key на Mac і iPhone?",
          "options": [
            "WireGuard App не читає conf",
            "Конфлікт одного identity: audit/revoke і стабільність session страждають; потрібні окремі peers",
            "AllowedIPs не підтримує більше одного IP у світі"
          ],
          "correct": 1,
          "feedback": "Один private key = один peer identity. Окремі пристрої — окремі keys і /32."
        },
        {
          "title": "Ротація",
          "question": "Що входить у коректну ротацію ключа клієнта?",
          "options": [
            "Нова пара keys на клієнті + оновлення public на MT + перевірка, що старий більше не приймається",
            "Лише змінити Endpoint у conf",
            "Лише перейменувати comment peer"
          ],
          "correct": 0,
          "feedback": "Ротація = новий крипто-матеріал і оновлення peer public; інакше старий ключ лишається валідним."
        },
        {
          "title": "Git і секрети",
          "question": "Що НЕ можна комітити в Git навчального репо?",
          "options": [
            "README з описом AllowedIPs без ключів",
            "Робочий .conf з PrivateKey / RouterOS backup з секретами",
            "Шаблони .conf.example з плейсхолдерами"
          ],
          "correct": 1,
          "feedback": "PrivateKey, PSK, «живі» conf і backup з ключами — секрети. Example і документація без секретів — OK."
        },
        {
          "title": "Мінімальні AllowedIPs",
          "question": "Який принцип least privilege для адмінського split-tunnel?",
          "options": [
            "Лише потрібні VPN/LAN префікси, а не 0.0.0.0/0 «на всяк випадок»",
            "Завжди 0.0.0.0/0 і ::/0",
            "Порожній AllowedIPs для максимальної безпеки"
          ],
          "correct": 0,
          "feedback": "Мінімальний набір мереж зменшує blast radius. Порожній AllowedIPs ламає корисний трафік; full-tunnel — лише за вимогою."
        },
        {
          "title": "Backup перед зміною",
          "question": "Перед додаванням peer у prod-lab ви…",
          "options": [
            "Робите /system backup save і export, знаєте rollback, потім змінюєте",
            "Одразу remove всіх старих peers «для чистоти»",
            "Комітите private keys у SESSION_LOG.md"
          ],
          "correct": 0,
          "feedback": "Backup+export і план відкату — стандарт експлуатації. Масове remove і секрети в логах — антипатерни."
        }
      ]
    },
    {
      "id": "13",
      "file": "13-laboratorni-roboty.md",
      "title": "Лабораторні роботи",
      "accent": "labs",
      "hasQuiz": false,
      "html": "<h1>Модуль 13. Лабораторні роботи</h1>\n<h2>Мета</h2>\n<p>Закріпити модулі 1–12 на восьми labs з <strong>чіткими чеклистами</strong> і критеріями успіху. Працювати з backup, не викладати private keys у Git/чати.</p>\n<p>Загальні правила для всіх labs:</p>\n<ul>\n<li>[ ] Перед змінами на MikroTik: <code>/system backup save</code> + <code>/export verbose</code></li>\n<li>[ ] Private keys лише локально, права <code>600</code> / каталог <code>700</code></li>\n<li>[ ] Фіксувати PASS/FAIL і короткий висновок (можна в <code>SESSION_LOG.md</code>)</li>\n<li>[ ] Rollback-план відомий до risky step</li>\n</ul>\n<hr>\n<h2>Lab 1 — створення ключів</h2>\n<h3>Мета</h3>\n<p>Створити навчальну private/public пару, перевірити відповідність і права файлів.</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] Створено захищений каталог поза Git (напр. <code>~/.wireguard/lab/</code>), <code>chmod 700</code></li>\n<li>[ ] Згенеровано private key: <code>wg genkey</code></li>\n<li>[ ] З public: <code>wg pubkey</code> (pipe або окремий крок)</li>\n<li>[ ] (Опційно) <code>wg genpsk</code> для PSK-лабораторії</li>\n<li>[ ] Файли ключів: <code>chmod 600</code></li>\n<li>[ ] Перевірено: з private знову <code>wg pubkey</code> → <strong>той самий</strong> public</li>\n<li>[ ] Public можна показати/передати; private — <strong>нікому</strong> й нікуди в чат/репо</li>\n<li>[ ] У conf/прикладах для документації — лише плейсхолдери</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Є пара keys, public детерміновано відповідає private</td></tr>\n<tr><td>2</td><td>Права каталогу/файлів обмежують читання</td></tr>\n<tr><td>3</td><td>У Git/нотатках курсу немає реального PrivateKey</td></tr>\n</table></div>\n<h3>Артефакти</h3>\n<ul>\n<li>Локальні файли keys (не в репо)</li>\n<li>1–2 рядки в SESSION_LOG: «Lab1 PASS, keys generated offline»</li>\n</ul>\n<hr>\n<h2>Lab 2 — локальний тунель Mac → MikroTik</h2>\n<h3>Мета</h3>\n<p>Підняти WireGuard з Mac <strong>у домашній мережі</strong> до MikroTik WG gateway (напр. <code>10.0.99.1</code>).</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] Peer на MikroTik додано (краще спочатку disabled → verify → enable)</li>\n<li>[ ] Унікальна client Address <code>/32</code>, узгоджена з <code>allowed-address</code> peer</li>\n<li>[ ] Клієнтський <code>.conf</code>: PrivateKey, Address, Peer PublicKey (MT), Endpoint, AllowedIPs, Keepalive</li>\n<li>[ ] <code>sudo wg-quick up …</code> без помилок</li>\n<li>[ ] <code>sudo wg show</code>: інтерфейс, endpoint, <strong>latest handshake</strong>, transfer</li>\n<li>[ ] <code>route -n get 10.0.99.1</code> → через utun/WG</li>\n<li>[ ] <code>ping -c 3 10.0.99.1</code> → OK</li>\n<li>[ ] <code>sudo wg-quick down …</code> коректно знімає тунель</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Handshake свіжий після up</td></tr>\n<tr><td>2</td><td>Ping WG IP роутера стабільний</td></tr>\n<tr><td>3</td><td>Статус <strong>локальний tunnel: PASS</strong></td></tr>\n</table></div>\n<h3>Примітка курсу</h3>\n<p>У програмі: локальний tunnel — <strong>PASS</strong> (очікувана база для Lab 3).</p>\n<hr>\n<h2>Lab 3 — зовнішній tunnel test</h2>\n<h3>Мета</h3>\n<p>Той самий conf через <strong>mobile hotspot</strong> (інтернет «ззовні»), не з home Wi‑Fi.</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] Lab 2 PASS зафіксовано</li>\n<li>[ ] Mac від’єднано від домашнього Wi‑Fi / Ethernet</li>\n<li>[ ] Увімкнено mobile hotspot (інший uplink)</li>\n<li>[ ] Endpoint у conf — <strong>публічний</strong> IP/DNS дому, не private <code>192.168.x</code></li>\n<li>[ ] <code>wg-quick up</code> + <code>sudo wg show</code></li>\n<li>[ ] Оцінка handshake / sent / received</li>\n<li>[ ] Якщо FAIL: <strong>read-only</strong> діагностика UDP <code>51820</code> (модуль 8):  </li>\n</ul>\n<p>  input filter stats → peers detail → sniffer <code>port=51820</code> → endpoint/NAT/CGNAT</p>\n<ul>\n<li>[ ] Не «лікувати» навмання firewall prod без backup і гіпотези шару</li>\n<li>[ ] Записати: PASS або FAIL + підозрюваний шар</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Тест виконано саме з зовнішнього uplink</td></tr>\n<tr><td>2</td><td>Якщо PASS: handshake + ping WG IP з hotspot</td></tr>\n<tr><td>3</td><td>Якщо FAIL: є структурований діагноз (не «просто не працює»)</td></tr>\n</table></div>\n<h3>Статус з програми</h3>\n<ul>\n<li>локальний — PASS  </li>\n<li>зовнішній — <strong>FAIL</strong> (потрібна окрема read-only діагностика UDP 51820)  </li>\n</ul>\n<p>Оновіть статус після повторного тесту.</p>\n<hr>\n<h2>Lab 4 — доступ до LAN</h2>\n<h3>Мета</h3>\n<p>Через VPN дістатися хостів домашньої LAN (не лише WG gateway).</p>\n<h3>Цільові адреси (з програми)</h3>\n<pre class=\"code-block language-text\"><code>10.0.0.254\n10.0.0.2\n10.0.0.4</code></pre>\n<p>(підставте актуальні, якщо lab-адресація інша)</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] У клієнта AllowedIPs містить LAN prefix (напр. <code>10.0.0.0/24</code>)</li>\n<li>[ ] <code>route -n get 10.0.0.254</code> → VPN</li>\n<li>[ ] На MT: forward WG subnet → LAN (і replies/established)</li>\n<li>[ ] Handshake живий</li>\n<li>[ ] <code>ping -c 3</code> до кожного з цільових хостів</li>\n<li>[ ] (Опційно) <code>nc -vz</code> / HTTP до сервісу на LAN-хості</li>\n<li>[ ] Якщо WG IP OK, LAN fail — не крутити keys; дивитись forward/AllowedIPs (мод. 7–8)</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Усі заявлені LAN-цілі відповідають з Mac через тунель</td></tr>\n<tr><td>2</td><td>Маршрути підтверджені <code>route -n get</code></td></tr>\n<tr><td>3</td><td>Короткий запис: які IP PASS</td></tr>\n</table></div>\n<hr>\n<h2>Lab 5 — SSH через WireGuard</h2>\n<h3>Мета</h3>\n<p>Адмін-сесія SSH на Mac і/або MikroTik <strong>по WG IP</strong>, без відкриття SSH у публічний інтернет.</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] Lab 2/4: L3 path до цілі є</li>\n<li>[ ] Remote Login (macOS) увімкнено <strong>або</strong> SSH service на MT</li>\n<li>[ ] Порт 22 слухає на цілі</li>\n<li>[ ] Окрема SSH key pair (не WG keys)</li>\n<li>[ ] Public у <code>authorized_keys</code> (Mac) / users ssh-keys (MT за схемою)</li>\n<li>[ ] <code>ssh user@&lt;WG-IP&gt;</code> успішний</li>\n<li>[ ] Аудит: немає потреби в accept TCP/22 на WAN</li>\n<li>[ ] (Опційно) після key-login — hardening password auth (обережно)</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Інтерактивний SSH через VPN IP</td></tr>\n<tr><td>2</td><td>WG key ≠ SSH key</td></tr>\n<tr><td>3</td><td>Management path не вимагає публічного SSH</td></tr>\n</table></div>\n<hr>\n<h2>Lab 6 — full-tunnel</h2>\n<h3>Мета</h3>\n<p>Направити IPv4-інтернет Mac через домашній MikroTik; перевірити public IP і NAT.</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] Backup MT</li>\n<li>[ ] Клієнт: <code>AllowedIPs = 0.0.0.0/0</code> (окремий conf або профіль lab-full)</li>\n<li>[ ] MT: srcnat/masquerade для VPN subnet → WAN</li>\n<li>[ ] Forward/input не ріжуть трафік клієнта в інтернет</li>\n<li>[ ] <code>wg-quick up</code> full-профілю</li>\n<li>[ ] <code>route -n get 8.8.8.8</code> → utun</li>\n<li>[ ] <code>curl -4 ifconfig.me</code> / аналог → <strong>home public IP</strong></li>\n<li>[ ] Порівняти з split-tunnel (має бути IP мобільного/кафе)</li>\n<li>[ ] DNS: при проблемах імен — мод. 11</li>\n<li>[ ] Після lab: повернути split-профіль, щоб не тримати full без потреби</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Public IP = вихід дому під час full-tunnel</td></tr>\n<tr><td>2</td><td>NAT counters/маршрут підтверджені</td></tr>\n<tr><td>3</td><td>Є спосіб повернутись на split-tunnel</td></tr>\n</table></div>\n<hr>\n<h2>Lab 7 — site-to-site</h2>\n<h3>Мета</h3>\n<p>Підключити віддалений MikroTik і його LAN (напр. Home <code>10.0.0.0/24</code> ↔ Remote <code>192.168.88.0/24</code>).</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] Backup <strong>обох</strong> роутерів</li>\n<li>[ ] WG interfaces + обмін public keys</li>\n<li>[ ] Peers router-to-router: allowed-address включає <strong>віддалену LAN</strong></li>\n<li>[ ] Routes до чужої LAN через <code>wg*</code></li>\n<li>[ ] Forward firewall <strong>обидва</strong> напрямки</li>\n<li>[ ] Input UDP listen-port (де потрібно)</li>\n<li>[ ] Handshake між A і B</li>\n<li>[ ] Ping з home-хоста в remote LAN</li>\n<li>[ ] Ping з remote-хоста в home LAN</li>\n<li>[ ] Не плутати з road-warrior peer ноутбука</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Двосторонній доступ LAN↔LAN без full-tunnel на клієнтах</td></tr>\n<tr><td>2</td><td>allowed-address + routes + forward узгоджені</td></tr>\n<tr><td>3</td><td>Документована схема префіксів</td></tr>\n</table></div>\n<hr>\n<h2>Lab 8 — відновлення доступу</h2>\n<h3>Мета</h3>\n<p>Навмисний revoke peer → ротація ключа → повернення доступу; довести, що старий ключ мертвий.</p>\n<h3>Чеклист</h3>\n<ul>\n<li>[ ] Backup</li>\n<li>[ ] Зафіксувати working state (handshake OK)</li>\n<li>[ ] <code>peers set disabled=yes</code> (або remove) для lab peer</li>\n<li>[ ] Підтвердити: клієнт більше не отримує handshake</li>\n<li>[ ] Нова key pair на клієнті</li>\n<li>[ ] Оновити public на MT (enable peer)</li>\n<li>[ ] Новий conf: handshake + ping OK</li>\n<li>[ ] Старий private (якщо збережений у lab) <strong>не</strong> піднімає тунель</li>\n<li>[ ] SESSION_LOG: revoke + rotate timestamp, peer name</li>\n<li>[ ] Жодного private key у логах</li>\n</ul>\n<h3>Критерії успіху</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій</th></tr>\n<tr><td>1</td><td>Revoke миттєво відсікає доступ</td></tr>\n<tr><td>2</td><td>Новий ключ відновлює лише новий peer/config</td></tr>\n<tr><td>3</td><td>Інші peers не зламані</td></tr>\n</table></div>\n<hr>\n<h2>Підсумок labs (self-check)</h2>\n<div class=\"table-wrap\"><table>\n<tr><th>Lab</th><th>Тема</th><th>PASS?</th></tr>\n<tr><td>1</td><td>Ключі</td><td></td></tr>\n<tr><td>2</td><td>Локальний тунель</td><td></td></tr>\n<tr><td>3</td><td>Зовнішній / hotspot</td><td></td></tr>\n<tr><td>4</td><td>LAN</td><td></td></tr>\n<tr><td>5</td><td>SSH via WG</td><td></td></tr>\n<tr><td>6</td><td>Full-tunnel + NAT</td><td></td></tr>\n<tr><td>7</td><td>Site-to-site</td><td></td></tr>\n<tr><td>8</td><td>Revoke + rotate</td><td></td></tr>\n</table></div>\n<p>Рекомендація: Lab 3 FAIL не блокує вивчення 4–8 у lab-мережі, але <strong>зовнішній handshake</strong> обов’язковий для підсумкового проєкту (модуль 14).</p>",
      "quiz": null
    },
    {
      "id": "14",
      "file": "14-pidsumkovyi-proekt.md",
      "title": "Підсумковий проєкт",
      "accent": "project",
      "hasQuiz": false,
      "html": "<h1>Модуль 14. Підсумковий проєкт</h1>\n<h2>Мета</h2>\n<p>Створити <strong>повністю задокументований</strong> WireGuard-доступ для <strong>нового</strong> адміністратора або пристрою — від ключів і peer до зовнішнього handshake, SSH через VPN, backup/rollback і чистого SESSION_LOG. Жодного private key у Git чи відкритій документації.</p>\n<h2>Контекст</h2>\n<p>Це інтеграція модулів 1–13. Оцінюється не «чи conf існує», а чи ви можете <strong>повторити</strong> процес безпечно й пояснити кожен параметр незнайомому conf.</p>\n<hr>\n<h2>Deliverables (обов’язковий склад)</h2>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Артефакт</th><th>Вимога</th></tr>\n<tr><td>1</td><td>Окрема key pair</td><td>Тільки для цього peer/пристрою; не shared</td></tr>\n<tr><td>2</td><td>Унікальна <code>/32</code></td><td>Не конфліктує з іншими peers</td></tr>\n<tr><td>3</td><td>Peer на MikroTik</td><td>comment/і’мя, allowed-address <code>/32</code>, enabled після verify</td></tr>\n<tr><td>4</td><td>Клієнтський <code>.conf</code></td><td>Локально, <code>chmod 600</code>; у репо — лише <code>.example</code> без секретів</td></tr>\n<tr><td>5</td><td>Split-tunnel</td><td>AllowedIPs = VPN + потрібні LAN, <strong>не</strong> <code>0.0.0.0/0</code> без обґрунтування</td></tr>\n<tr><td>6</td><td>Firewall least privilege</td><td>Доступ лише до потрібних мереж/сервісів</td></tr>\n<tr><td>7</td><td>Зовнішній handshake</td><td>Перевірка не лише з home Wi‑Fi (hotspot/інший uplink)</td></tr>\n<tr><td>8</td><td>SSH через VPN</td><td>Login по WG IP; SSH key ≠ WG key</td></tr>\n<tr><td>9</td><td>Backup перед зміною</td><td><code>backup</code> + <code>export</code> з іменем/датою</td></tr>\n<tr><td>10</td><td>Rollback</td><td>Описані кроки відкату (restore / disable peer / re-export)</td></tr>\n<tr><td>11</td><td><code>SESSION_LOG.md</code></td><td>Короткий запис дій <strong>без</strong> private keys</td></tr>\n<tr><td>12</td><td>Secrets hygiene</td><td>grep/audit: немає PrivateKey у Git</td></tr>\n</table></div>\n<hr>\n<h2>Покроковий чеклист виконання</h2>\n<h3>Фаза A — підготовка</h3>\n<ul>\n<li>[ ] Інвентар існуючих peers / зайнятих <code>/32</code> (read-only print)</li>\n<li>[ ] Обрано ім’я: <code>peer-&lt;device&gt;-&lt;person&gt;-&lt;YYYYMM&gt;</code></li>\n<li>[ ] Обрано вільну Address, напр. <code>10.0.99.N/32</code></li>\n<li>[ ] Каталог ключів поза репо, <code>700</code></li>\n<li>[ ] Backup MikroTik: <code>pre-onboard-YYYYMMDD</code></li>\n</ul>\n<h3>Фаза B — ключі й conf</h3>\n<ul>\n<li>[ ] <code>wg genkey</code> / <code>wg pubkey</code> (нова пара)</li>\n<li>[ ] (Опційно) PSK, якщо політика lab вимагає</li>\n<li>[ ] Написано клієнтський conf (Interface + Peer)</li>\n<li>[ ] AllowedIPs: split (VPN + LAN prefixes за ТЗ)</li>\n<li>[ ] Endpoint: актуальний public IP/DNS:port</li>\n<li>[ ] PersistentKeepalive (типово 25 за NAT)</li>\n<li>[ ] Шаблон <code>.conf.example</code> для документації — <strong>без</strong> секретів</li>\n</ul>\n<h3>Фаза C — MikroTik peer</h3>\n<ul>\n<li>[ ] Додано peer (рекомендовано спочатку <code>disabled=yes</code>)</li>\n<li>[ ] public-key = client public</li>\n<li>[ ] allowed-address = client <code>/32</code></li>\n<li>[ ] comment = узгоджене ім’я</li>\n<li>[ ] Enable після double-check</li>\n<li>[ ] Не змінено чужі peers</li>\n</ul>\n<h3>Фаза D — firewall / маршрутизація</h3>\n<ul>\n<li>[ ] Input UDP listen-port існує / counters зрозумілі</li>\n<li>[ ] Forward з WG subnet лише куди треба (LAN/mgmt)</li>\n<li>[ ] Не додано зайвого accept all</li>\n<li>[ ] Interface list узгоджений з правилами (якщо використовується)</li>\n</ul>\n<h3>Фаза E — перевірка split-tunnel</h3>\n<ul>\n<li>[ ] <code>wg-quick up</code></li>\n<li>[ ] <code>sudo wg show</code> — handshake, RX/TX</li>\n<li>[ ] <code>ping</code> WG gateway</li>\n<li>[ ] <code>ping</code> / доступ до дозволених LAN</li>\n<li>[ ] <code>route -n get 8.8.8.8</code> — <strong>не</strong> через VPN (split)</li>\n<li>[ ] <code>route -n get &lt;LAN-IP&gt;</code> — через utun</li>\n</ul>\n<h3>Фаза F — зовнішній handshake</h3>\n<ul>\n<li>[ ] Uplink ≠ home LAN (mobile hotspot)</li>\n<li>[ ] Повтор <code>wg show</code> + ping WG IP</li>\n<li>[ ] Якщо fail — діагностика за модулем 8, фіксація шару; проєкт не «закритий» на FAIL без діагнозу</li>\n<li>[ ] Ціль: <strong>PASS</strong> зовнішнього handshake</li>\n</ul>\n<h3>Фаза G — SSH через VPN</h3>\n<ul>\n<li>[ ] Remote Login / SSH service на цілі</li>\n<li>[ ] Окрема SSH key, authorized_keys</li>\n<li>[ ] <code>ssh user@&lt;WG-IP&gt;</code> OK</li>\n<li>[ ] Аудит: management не вимагає публічного TCP/22</li>\n</ul>\n<h3>Фаза H — документація й hygiene</h3>\n<ul>\n<li>[ ] SESSION_LOG: дата, peer name, <code>/32</code>, що змінено, backup name, результат тестів</li>\n<li>[ ] Немає private key, PSK, повних conf у Git</li>\n<li>[ ] Описано rollback: disable peer / restore backup</li>\n<li>[ ] Інвентар оновлено (хто owner пристрою)</li>\n</ul>\n<h3>Фаза I — acceptance demo (самоперевірка)</h3>\n<p>Отримайте (або самі «замаскуйте») conf і пройдіть критерії курсу нижче.</p>\n<hr>\n<h2>Критерії завершення курсу</h2>\n<p>Учень отримує <strong>незнайомий</strong> WireGuard-конфіг і може:</p>\n<ol>\n<li><strong>Пояснити кожен параметр</strong> (<code>PrivateKey</code>, <code>Address</code>, <code>PublicKey</code>, <code>Endpoint</code>, <code>AllowedIPs</code>, <code>PersistentKeepalive</code>; на MT — peer fields).</li>\n<li><strong>Безпечно додати нового peer</strong> (backup → unique /32 → keys → enable → verify).</li>\n<li><strong>Перевірити маршрути</strong> (<code>route -n get</code>, split vs full).</li>\n<li><strong>Підтвердити handshake</strong> (<code>wg show</code>, peers print, RX/TX).</li>\n<li><strong>Знайти причину відсутності доступу</strong> (7 шарів: tools → config → route → handshake → peer → firewall → sniffer).</li>\n<li><strong>Відкликати доступ</strong> без поломки інших peers (<code>disabled=yes</code> / remove + перевірка).</li>\n</ol>\n<h3>Self-check таблиця</h3>\n<div class=\"table-wrap\"><table>\n<tr><th>#</th><th>Критерій курсу</th><th>Демонстрація (як довести)</th><th>OK</th></tr>\n<tr><td>1</td><td>Пояснити параметри</td><td>Усна/письмова розборка conf по рядках</td><td></td></tr>\n<tr><td>2</td><td>Додати peer</td><td>Новий peer у проєкті, чужі без змін</td><td></td></tr>\n<tr><td>3</td><td>Маршрути</td><td>Вивід <code>route -n get</code> для 2–3 цілей</td><td></td></tr>\n<tr><td>4</td><td>Handshake</td><td>Свіжий latest handshake + ping</td><td></td></tr>\n<tr><td>5</td><td>Діагностика</td><td>Розбір одного fail-сценарію по шарах</td><td></td></tr>\n<tr><td>6</td><td>Revoke</td><td>Disable peer → старий conf мертвий</td><td></td></tr>\n</table></div>\n<hr>\n<h2>Мінімальний шаблон SESSION_LOG (без секретів)</h2>\n<pre class=\"code-block language-markdown\"><code>## YYYY-MM-DD — onboard peer-mac-newadmin\n\n- Backup: pre-onboard-YYYYMMDD\n- Peer: peer-mac-newadmin / 10.0.99.N\n- AllowedIPs (client): 10.0.99.0/24, 10.0.0.0/24\n- Local handshake: PASS\n- External handshake: PASS|FAIL (+ шар)\n- SSH via WG IP: PASS\n- Rollback: disable peer peer-mac-newadmin; restore pre-onboard-YYYYMMDD if needed\n- Secrets: private key only on device path ~/.wireguard/... (not in git)</code></pre>\n<hr>\n<h2>Rollback (тримати під рукою)</h2>\n<ol>\n<li><strong>М’який:</strong> <code>/interface wireguard peers set [find comment=&quot;peer-…&quot;] disabled=yes</code></li>\n<li><strong>Повний:</strong> <code>/system backup load name=pre-onboard-YYYYMMDD</code> (розуміти impact на інші зміни після backup)</li>\n<li><strong>Клієнт:</strong> <code>wg-quick down</code>; видалити/архівувати conf на втраченому пристрої за runbook мод. 12</li>\n</ol>\n<hr>\n<h2>Результат проєкту</h2>\n<ul>\n<li>Новий пристрій/адмін має робочий split-tunnel WireGuard з доведеним <strong>зовнішнім</strong> handshake.</li>\n<li>SSH management іде через VPN IP.</li>\n<li>Зміни відкатні, задокументовані, секрети не в Git.</li>\n<li>Виконані 6 критеріїв завершення курсу — готовність підтримувати систему, а не лише «один раз підключитись».</li>\n</ul>",
      "quiz": null
    }
  ]
};
