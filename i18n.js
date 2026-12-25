(() => {
  // one "Українська|English" pair per line
  const D = new Map(`Ігри|Games
← Назад|← Back
Тебе викликають: вгадай ті самі треки|You are challenged: guess the same tracks
За одним екраном|On one screen
Зрозуміло, граємо|Got it, let’s play
Назад|Back
Усі функції|All features
Простий режим|Simple mode
Бліц|Blitz
Рік|Year
Дуель|Duel
Значки|Badges
Досягнення|Achievements
Вечірка|Party
Плейлист|Playlist
Лідери|Leaders
Увійти|Sign in
Звук|Sound
Вимк.|Muted
Новий|New
Касета|Tape
Неон|Neon
Лід|Ice
Порада: спочатку слухай 0.5s–2s, а підказки бери лише коли впевнений у вайбі.|Tip: listen to 0.5s–2s first and take hints only when you feel the vibe.
Stage Pulse: синхронізація з плеєром|Stage Pulse: synced with the player
Живі шпалери з караоке та голосовий асистент на ПК — скоро у каталозі.|Live karaoke wallpapers and a PC voice assistant, coming soon.
Відкрити досягнення|Open achievements
Закрити|Close
Звичайний звук|Normal sound
Як грати|How to play
1. Натисни ▶ і послухай уривок.|1. Press ▶ and listen to the clip.
2. Напиши назву треку та вибери його з підказок.|2. Type the title and pick it from the list.
3. Не впізнав? Тисни «Пропустити», щоб почути довше.|3. Not sure? Press “Skip” to hear more.
Є 6 спроб. Що раніше вгадаєш, то більше очок.|You get 6 tries. The earlier you guess, the more points.
На комп’ютері: пробіл вмикає трек, Enter відповідає.|On a computer: Space plays, Enter answers.
Твоя статистика|Your stats
Вгадай рік|Guess the year
Свій плейлист|Your playlist
Виконавці через кому|Artists, separated by commas
Зібрати|Build
Повернути стандартні треки|Restore default tracks
Шукаю...|Searching...
Замало треків. Спробуй інших виконавців.|Too few tracks. Try other artists.
Завантаження...|Loading...
Ще раз|Replay
Відповісти|Answer
Правильно|Correct
Надішли це посилання другу:|Send this link to a friend:
Створити виклик|Create a challenge
Встав посилання друга|Paste your friend’s link
Прийняти|Accept
Виклик на дуель|Duel challenge
Почати|Start
Скільки гравців? Хто перший набере 5, той переміг.|How many players? First to 5 wins.
2 гравці|2 players
3 гравці|3 players
4 гравці|4 players
Приготуйтесь|Get ready
Треки закінчилися|No more tracks
Слухайте! Тисни свою клавішу, щойно впізнаєш|Listen! Press your key as soon as you know it
Наступний трек|Next track
Нова гра|New game
Вгадано з 0,5 секунди|Guessed in 0.5 seconds
5 перемог поспіль|5 wins in a row
10 українських треків поспіль|10 Ukrainian tracks in a row
5000 очок|5000 points
10 у бліці|10 in Blitz
Зіграна дуель|Played a duel
Рік точно в ціль|Exact year
Акаунт|Account
Акаунти ще не налаштовані: заповни config.js.|Accounts are not set up yet: fill in config.js.
Нік (тільки для реєстрації)|Nickname (sign-up only)
Пароль (від 6 символів)|Password (6+ characters)
Вийти|Sign out
Зареєструватися|Sign up
Зачекай...|Please wait...
Введи нік від 2 символів|Enter a nickname of 2+ characters
Перевір пошту й підтверди реєстрацію|Check your email to confirm
Таблиця лідерів|Leaderboard
Не вдалося завантажити таблицю|Could not load the leaderboard
Поки порожньо|Nothing here yet
Потрібно 50 очок|You need 50 points
Більше прибирати нічого|Nothing left to remove
Жанр|Genre
Статистика|Statistics
Гучність|Volume`.split("\n").map((l) => l.split("|")));
  // strings that carry numbers or names
  const P = [
    [/^Порада: .*/, "Tip: listen to 0.5s–2s first and take hints only when you feel the vibe."],
    [/^Прогрес раунду: (.*)/, "Round progress: $1"], [/^Каталог: (\d+) треків/, "Catalog: $1 tracks"],
    [/^Рік і жанр (.*)/, "Year and genre $1"], [/^Перша літера назви (.*)/, "First letter $1"], [/^Виконавець (\(.*)/, "Artist $1"], [/^Довжина назви (.*)/, "Title length $1"],
    [/^Прибрати мову (.*)/, "Remove a language $1"], [/^Рік: (.*), жанр: (.*)/, "Year: $1, genre: $2"], [/^Назва починається на «(.*)»/, "Title starts with “$1”"],
    [/^Виконавець: (.*)/, "Artist: $1"], [/^У назві (\d+) символів/, "Title has $1 characters"], [/^Новий трек дня через (.*)/, "Next daily track in $1"],
    [/^⏱ (\d+) с, вгадано: (\d+)/, "⏱ $1 s, guessed: $2"], [/^Трек (\S+), очки: (\d+)(, суперник: (\d+))?/, (m, a, b, c, d) => `Track ${a}, points: ${b}${d ? `, rival: ${d}` : ""}`],
    [/^Результат: (\d+)(.*)/, (m, a, rest) => `Result: ${a}` + rest.replace("суперник", "rival").replace("Перемога!", "You win!").replace("Поразка.", "You lose.").replace("Нічия.", "Draw.")],
    [/^Суперник набрав (\d+)/, "Your rival scored $1"], [/^Гравець (.*)/, "Player $1"], [/^Відповідає гравець (\d+)/, "Player $1 answers"],
    [/^Переміг гравець (\d+)!/, "Player $1 wins!"], [/^Ніхто не вгадав: (.*)/, "Nobody got it: $1"], [/^Час вийшов: (.*)/, "Time is up: $1"],
    [/^Зіграно: (.*), вгадано: (.*), найкраща серія: (.*)/, "Played: $1, won: $2, best streak: $3"], [/^Очки: (\d+)/, "Points: $1"],
  ];
  const tr = (text) => {
    const [, pre, body, post] = text.match(/^([^0-9A-Za-zА-Яа-яІіЇїЄєҐґ⏱«]*(?:⏱ )?)([\s\S]*?)(\s*)$/);
    const core = pre.includes("⏱") ? pre.slice(pre.indexOf("⏱")) + body : body;
    const head = pre.includes("⏱") ? pre.slice(0, pre.indexOf("⏱")) : pre;
    if (D.has(core)) return head + D.get(core) + post;
    for (const [re, to] of P) if (re.test(core)) return head + core.replace(re, to) + post;
    return text;
  };
  // remember the original so switching back to Ukrainian restores it
  const put = (obj, key, value, set) => {
    const mem = (obj._i18n ||= {})[key] ||= {};
    if (value !== mem.out) mem.src = value;
    mem.out = uiLang === "en" ? tr(mem.src) : mem.src;
    if (mem.out !== value) set(mem.out);
  };
  const skip = "script,style,#autocomplete,#result-title,#result-artist";
  const run = () => {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode()); ) if (n.nodeValue.trim() && !n.parentElement.closest(skip)) put(n, "text", n.nodeValue, (v) => (n.nodeValue = v));
    document.querySelectorAll("[placeholder],[title],[aria-label]").forEach((e) => ["placeholder", "title", "aria-label"].forEach((a) => e.hasAttribute(a) && put(e, a, e.getAttribute(a), (v) => e.setAttribute(a, v))));
    document.documentElement.lang = uiLang;
  };
  new MutationObserver(run).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title"] });
  document.querySelectorAll(".ui-lang-btn").forEach((b) => b.addEventListener("click", run));
  run();
})();
