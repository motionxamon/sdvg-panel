(function () {
  "use strict";

  var MAX_ITEMS = 9;
  var MAX_LIVE_GIFS = 3;
  var chatStream = document.getElementById("chatStream");
  var typingLine = document.getElementById("typingLine");
  var typingText = document.getElementById("typingText");
  var settingsToggle = document.getElementById("settingsToggle");
  var settingsPanel = document.getElementById("settingsPanel");
  var settingsClose = document.getElementById("settingsClose");
  var speedSelect = document.getElementById("speedSelect");
  var gifModeSelect = document.getElementById("gifModeSelect");
  var gifSourceSelect = document.getElementById("gifSourceSelect");
  var apiKeyInput = document.getElementById("apiKeyInput");
  var saveSettingsButton = document.getElementById("saveSettingsButton");
  var timer = null;
  var sequenceTimer = null;

  var speedPresets = {
    verySlow: { min: 6200, max: 9600, typingMin: 1100, typingMax: 1900 },
    slow: { min: 4200, max: 7000, typingMin: 900, typingMax: 1600 },
    normal: { min: 1600, max: 4200, typingMin: 520, typingMax: 1200 },
    fast: { min: 850, max: 2100, typingMin: 300, typingMax: 720 },
    chaos: { min: 430, max: 1150, typingMin: 160, typingMax: 420 }
  };

  var settings = {
    speed: localStorage.getItem("sdvg.speed") || "normal",
    gifMode: localStorage.getItem("sdvg.gifMode") || "on",
    gifSource: localStorage.getItem("sdvg.gifSource") || "local",
    apiKey: ""
  };

  localStorage.removeItem("sdvg.apiKey");
  localStorage.removeItem("sdvg.giphyKey");

  if (!speedPresets[settings.speed]) settings.speed = "normal";
  if (["off", "on", "often"].indexOf(settings.gifMode) === -1) settings.gifMode = "on";
  if (["local", "giphy"].indexOf(settings.gifSource) === -1) settings.gifSource = "local";

  var typingPhrases = [
    "Заказчик печатает...",
    "Клиент печатает...",
    "Продюсер печатает...",
    "After Effects формулирует ошибку...",
    "Пользователь набирает ответ...",
    "Кто-то согласовывает правку...",
    "Семейный совет клиента печатает...",
    "Голосовое превращается в правку...",
    "AE думает, куда делся кеш..."
  ];

  var giphyTags = [
    "reaction meme", "client reaction", "confused reaction", "shocked meme",
    "computer crash", "office panic", "deadline reaction", "rendering meme",
    "what reaction", "funny reaction", "facepalm", "editing"
  ];

  var localGifs = window.SDVG_LOCAL_GIFS || [];
  var gifQueue = [];
  var lastLocalGif = "";

  var fallbackGifMessages = [
    "GIF не доехал, но правки уже рядом.",
    "Интернет задумался. Заказчик пока печатает словами.",
    "GIPHY ушел на рендер. Держи текстовую тревогу.",
    "Картинка не загрузилась, зато дедлайн загрузился.",
    "GIF решил не участвовать в созвоне."
  ];

  var alerts = [
    "After Effects error: Cached Preview needs 2 or more frames to playback.",
    "After Effects error: Unable to allocate 0.002 MB of memory.",
    "After Effects error: Out of memory.",
    "After Effects warning: 19 footage files are missing since you last saved this project.",
    "After Effects error: Unable to obtain Dynamic Link server connection.",
    "After Effects error: Could not read from the source.",
    "After Effects error: Unable to create image buffer.",
    "After Effects error: Cached preview needs more memory.",
    "After Effects error: file is damaged or unsupported."
  ];

  var gifIntros = [
    { sender: "Клиент", side: "client", text: "Клиент думает, что проект выглядит вот так:" },
    { sender: "Заказчик", side: "client", text: "Когда заказчик посмотрел проект:" },
    { sender: "Клиент", side: "client", text: "POV: мы показали это бренд-команде:" },
    { sender: "Заказчик", side: "client", text: "Вот такой вайб нужен, только аккуратнее." },
    { sender: "Клиент", side: "client", text: "Референс по эмоции:" },
    { sender: "Продюсер", side: "client", text: "Клиент прислал видео вместо комментария:" },
    { sender: "Клиент", side: "client", text: "Когда мы сказали, что правок почти нет:" },
    { sender: "Реакция клиента", side: "client", text: "Клиент: когда посмотрел проект." },
    { sender: "POV department", side: "client", text: "POV: ты получил правки в 23:47." },
    { sender: "Продюсер", side: "client", text: "Продюсер после слов «там одна мелочь»:" },
    { sender: "After Effects", side: "system", text: "Когда AE сказал «Unable to allocate memory»:" },
    { sender: "Заказчик", side: "client", text: "Заказчик ищет кнопку «сделать красиво»:" },
    { sender: "Монтажер", side: "self", text: "Я после шестого финала:" },
    { sender: "Рендер", side: "system", text: "Когда рендер дошел до 99%:" },
    { sender: "Артдиректор", side: "client", text: "Артдиректор увидел первый превью:" },
    { sender: "Проект", side: "system", text: "Ты открываешь проект без исходников:" }
  ];

  var memeNames = [
    "Денис из чата", "Анонимный эксперт", "Пиксельный философ", "Случайный зритель",
    "Голос из созвона", "Комментатор 2007", "Главный по базе", "Человек с правками",
    "Свидетель рендера", "Знаток вайба", "Пользователь форума", "Мастер очевидности",
    "анонимус_с_брифа", "правки из ада", "Светка Render", "дедлайн горит",
    "креативный коуч", "Виталя Монтажер", "бриф в голосовом", "prod_final_v8"
  ];

  var memeTexts = [
    "Жесть.", "Потрачено.", "Это фиаско, братан.", "Штош.", "Пон.", "Непон.", "Кек.", "Рофл.",
    "Рофлан поминки.", "Астанавитесь.", "Это база.", "База, стул.", "Осуждаю.", "Одобряю.",
    "Сильно.", "Мощно.", "Жир.", "Кринж.", "Имба.", "Легенда.", "Вот это поворот.",
    "Не баг, а фича.", "И так сойдет.", "Работает? Не трогай.", "Ничего не понятно, но очень интересно.",
    "Я уже ничего не жду.", "Я просто оставлю это здесь.", "Вы кто такие? Я вас не звал.",
    "Опять работа?", "Ну, бывает.", "Так, стоп.", "Это другое.", "Карл!", "Они сделали это, Карл.",
    "Денег нет, но вы держитесь.", "Все идет по плану.", "Мое почтение.", "Хоба!", "Опаньки.",
    "Прикол в том, что прикола нет.", "Кажется, началось.", "Ну все, приехали.", "Плюсую.",
    "Автор, продолжай.", "Ставлю класс.", "Все ясно. Расходимся.", "Хуяк-хуяк и в продакшн.",
    "Пиздец, товарищи.", "Ну и говно ты прислал, переделывай.", "Какого хуя оно не рендерится?",
    "Опять скрипты по пизде пошли.", "Я ебал ваш рендер.", "Чисто поржать, а потом в правки.",
    "Ебать ты мастер.", "Можно я просто полежу в After Effects?", "Наташа, вставай, мы все уронили.",
    "Галя, у нас отмена.", "Славик, че-то я очкую.", "Как тебе такое, Илон Маск?"
  ];

  var messages = [
    { sender: "Заказчик", side: "client", text: "Привет! Быстрый вопрос..." },
    { sender: "Клиент", side: "client", text: "А можно сделать чуть более премиально?" },
    { sender: "Заказчик", side: "client", text: "Все супер, только один маленький момент: надо поменять все." },
    { sender: "Клиент", side: "client", text: "Я показал команде. Теперь у нас 47 комментариев." },
    { sender: "Заказчик", side: "client", text: "А можно логотип чуть-чуть побольше? Но чтобы не кричал." },
    { sender: "Клиент", side: "client", text: "Это надо сразу в 9:16, 16:9, 1:1, 4:5 и для экрана в лифте." },
    { sender: "Заказчик", side: "client", text: "Нам нравится, но хочется больше вау!" },
    { sender: "Клиент", side: "client", text: "Можем быстро созвониться на 5 минут?" },
    { sender: "Заказчик", side: "client", text: "Мы тут немного поменяли сценарий." },
    { sender: "Клиент", side: "client", text: "А исходники сможете скинуть? Нам просто посмотреть." },
    { sender: "Заказчик", side: "client", text: "Тут не хватает динамики. Надо как в Apple." },
    { sender: "Клиент", side: "client", text: "Можно добавить движения, но чтобы было спокойно?" },
    { sender: "Заказчик", side: "client", text: "Цвет какой-то не тот." },
    { sender: "Клиент", side: "client", text: "Можем вернуть как было?" },
    { sender: "Заказчик", side: "client", text: "Мы решили пойти в другом направлении. Направление пока ищем." },
    { sender: "Клиент", side: "client", text: "Референс прикрепил. Нужно примерно так же, только не похоже." },
    { sender: "Заказчик", side: "client", text: "Это финальная правка!" },
    { sender: "Клиент", side: "client", text: "А можно еще одну версию, просто чтобы нам понять." },
    { sender: "Заказчик", side: "client", text: "Нужно, чтобы выглядело дорого, но без увеличения бюджета." },
    { sender: "Клиент", side: "client", text: "Классно! А можно теперь сделать спокойнее, но динамичнее?" },
    { sender: "Муж заказчицы", side: "client", text: "Мне кажется, надо добавить объема." },
    { sender: "Сестра клиента", side: "client", text: "А почему все так быстро двигается? Я не успела почувствовать бренд." },
    { sender: "Друг заказчика", side: "client", text: "Я видел в рекламе Nike похожее, только там было круче." },
    { sender: "Брат клиента", side: "client", text: "А можно добавить 3D?" },
    { sender: "Жена заказчика", side: "client", text: "Шрифт какой-то грустный." },
    { sender: "Племянник клиента", side: "client", text: "Я такое сам в нейросетях сделаю." },
    { sender: "Мама заказчика", side: "client", text: "А почему цвета такие несочетаемые?" },
    { sender: "Кум клиента", side: "client", text: "Сделайте, чтобы прям цепляло. Я в маркетинге работал, понимаю." },
    { sender: "Продюсер", side: "client", text: "Нужно срочно." },
    { sender: "Продюсер", side: "client", text: "Через 10 минут созвон." },
    { sender: "Продюсер", side: "client", text: "Клиент почти все согласовал, кроме стиля." },
    { sender: "Продюсер", side: "client", text: "Там правок немного." },
    { sender: "Продюсер", side: "client", text: "Можно сегодня до конца дня?" },
    { sender: "Продюсер", side: "client", text: "Бюджет маленький, но если вы нам понравитесь, проектов будет много!" },
    { sender: "Продюсер", side: "client", text: "Давай пока сделаем черновик." },
    { sender: "Продюсер", side: "client", text: "Клиент хочет больше эмоции." },
    { sender: "Продюсер", side: "client", text: "Там надо просто перекинуть пару сцен местами. Возьми трубку." },
    { sender: "Продюсер Настя", side: "client", text: "Клиент просит посочнее и поспокойнее одновременно." },
    { sender: "Продюсер Кирилл", side: "client", text: "Надо добавить динамики, но не мельтешить." },
    { sender: "Продюсер Дима", side: "client", text: "Давайте быстро в 3D, бюджет как на сторис." },
    { sender: "Продюсер Лена", side: "client", text: "Концепция поменялась, но почти ничего менять не надо." },
    { sender: "Продюсер", side: "client", text: "Нужно среднее между премиумом и мемом." },
    { sender: "Продюсер", side: "client", text: "Поднажмите, мы все в одной лодке." },
    { sender: "Продюсер", side: "client", text: "А можно рендер без рендера?" },
    { sender: "Продюсер", side: "client", text: "Я понимаю, что ночь, но клиент проснулся." },
    { sender: "After Effects", side: "system", text: "After Effects error: Cached Preview needs 2 or more frames to playback." },
    { sender: "After Effects", side: "system", text: "After Effects error: Unable to allocate 0.000 MB of memory." },
    { sender: "After Effects", side: "system", text: "After Effects error: Unable to allocate 0.002 MB of memory." },
    { sender: "After Effects", side: "system", text: "After Effects error: Out of memory." },
    { sender: "After Effects", side: "system", text: "After Effects error: Cached preview needs more memory." },
    { sender: "After Effects", side: "system", text: "After Effects warning: 19 footage files are missing since you last saved this project." },
    { sender: "After Effects", side: "system", text: "After Effects warning: 19 footage files were saved as missing because they couldn't be located." },
    { sender: "After Effects", side: "system", text: "After Effects error: Unable to obtain Dynamic Link server connection." },
    { sender: "After Effects", side: "system", text: "After Effects error: Could not read from the source." },
    { sender: "After Effects", side: "system", text: "After Effects error: Unable to create image buffer." },
    { sender: "After Effects", side: "system", text: "After Effects error: file is damaged or unsupported." },
    { sender: "After Effects", side: "system", text: "After Effects error: Rendering error while writing to file." },
    { sender: "After Effects", side: "system", text: "After Effects error: internal verification failure, sorry!" },
    { sender: "After Effects", side: "system", text: "After Effects error: invalid image buffer size." },
    { sender: "After Effects", side: "system", text: "After Effects warning: The source footage file could not be found." },
    { sender: "After Effects", side: "system", text: "After Effects error: overflow converting ratio denominators." },
    { sender: "Пользователь", side: "self", text: "Я просто хотел чуть поправить тайминг." },
    { sender: "Пользователь", side: "self", text: "Почему этот null вообще главный?" },
    { sender: "Пользователь", side: "self", text: "Я открыл проект на пять минут." },
    { sender: "Пользователь", side: "self", text: "Так-то я свободный человек." },
    { sender: "Пользователь", side: "self", text: "Можно было сделать проще." },
    { sender: "Кожаный мешок", side: "self", text: "Сохранись. Просто сохранись." },
    { sender: "Кожаный мешок", side: "self", text: "Ты снова анимируешь руками то, что можно было сделать expression'ом." },
    { sender: "Кожаный мешок", side: "self", text: "Надо было сделать бекап." },
    { sender: "Кожаный мешок", side: "self", text: "Ты точно хочешь включить motion blur на всех слоях?" }
  ];

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function randomBetween(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function currentPreset() {
    return speedPresets[settings.speed] || speedPresets.normal;
  }

  function currentApiKey() {
    return settings.apiKey.trim();
  }

  function gifRollLimit() {
    if (settings.gifMode === "often") return 0.46;
    if (settings.gifMode === "on") return 0.23;
    return 0;
  }

  function randomDelay() {
    var preset = currentPreset();
    return randomBetween(preset.min, preset.max);
  }

  function randomTypingDelay() {
    var preset = currentPreset();
    return randomBetween(preset.typingMin, preset.typingMax);
  }

  function saveSettings() {
    localStorage.setItem("sdvg.speed", settings.speed);
    localStorage.setItem("sdvg.gifMode", settings.gifMode);
    localStorage.setItem("sdvg.gifSource", settings.gifSource);
    localStorage.removeItem("sdvg.apiKey");
    localStorage.removeItem("sdvg.giphyKey");
    localStorage.removeItem("sdvg.gifsEnabled");
    localStorage.removeItem("sdvg.customGifs");
  }

  function applySettingsToUI() {
    speedSelect.value = settings.speed;
    gifModeSelect.value = settings.gifMode;
    gifSourceSelect.value = settings.gifSource;
    apiKeyInput.value = settings.apiKey;
  }

  function insertBeforeTyping(node) {
    chatStream.insertBefore(node, typingLine);
    chatStream.scrollTop = chatStream.scrollHeight;
    cleanupItems();
    trimLiveGifs();
  }

  function makeMessageShell(side, sender) {
    var wrapper = document.createElement("article");
    wrapper.className = "chat-item " + side;

    var bubble = document.createElement("div");
    bubble.className = "bubble";

    var meta = document.createElement("span");
    meta.className = "sender";
    meta.textContent = sender;

    bubble.appendChild(meta);
    wrapper.appendChild(bubble);
    return { wrapper: wrapper, bubble: bubble };
  }

  function addTextMessage(message) {
    var shell = makeMessageShell(message.side, message.sender);
    var text = document.createElement("p");
    text.className = "message-text";
    text.textContent = message.text;
    shell.bubble.appendChild(text);
    insertBeforeTyping(shell.wrapper);
  }

  function addMemeMessage() {
    addTextMessage({ sender: pick(memeNames), side: "self", text: pick(memeTexts) });
  }

  function addAlert() {
    var shell = makeMessageShell("alert", "AE");
    var text = document.createElement("p");
    text.className = "message-text";
    text.textContent = pick(alerts);
    shell.bubble.appendChild(text);
    insertBeforeTyping(shell.wrapper);
  }

  function addGifCard(url, title, sender, side) {
    var shell = makeMessageShell(side || "client", sender || "Клиент");
    var imageWrap = document.createElement("div");
    imageWrap.className = "gif-frame";

    var image = document.createElement("img");
    image.alt = title || "GIF reaction";
    image.loading = "lazy";
    image.src = url;

    image.onerror = function () {
      if (shell.wrapper.parentNode) shell.wrapper.remove();
      addTextMessage({ sender: sender || "Клиент", side: side || "client", text: pick(fallbackGifMessages) });
    };

    imageWrap.appendChild(image);
    shell.bubble.appendChild(imageWrap);
    insertBeforeTyping(shell.wrapper);
  }

  function addFallbackGifMessage() {
    addTextMessage({ sender: "Клиент", side: "client", text: pick(fallbackGifMessages) });
  }

  function getGiphyGif() {
    if (!currentApiKey()) {
      return Promise.reject(new Error("GIPHY API key is empty"));
    }

    var tag = pick(giphyTags);
    var url = "https://api.giphy.com/v1/gifs/random?api_key=" + encodeURIComponent(currentApiKey()) + "&tag=" + encodeURIComponent(tag) + "&rating=pg-13";

    return fetch(url)
      .then(function (response) {
        if (!response.ok) throw new Error("GIPHY request failed");
        return response.json();
      })
      .then(function (payload) {
        var data = payload && payload.data;
        var gifUrl = data && data.images && data.images.fixed_height && data.images.fixed_height.url;
        if (!gifUrl) throw new Error("No GIF URL");
        return { url: gifUrl, title: data.title || tag };
      });
  }

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function refillGifQueue() {
    gifQueue = shuffle(localGifs);
    if (gifQueue.length > 1 && gifQueue[0] === lastLocalGif) {
      gifQueue.push(gifQueue.shift());
    }
  }

  function nextLocalGif() {
    if (!localGifs.length) {
      return "";
    }
    if (!gifQueue.length) {
      refillGifQueue();
    }
    lastLocalGif = gifQueue.shift();
    return lastLocalGif;
  }

  function getLocalGif() {
    return Promise.resolve({ url: nextLocalGif(), title: "local GIF" });
  }

  function getGif() {
    if (settings.gifSource === "giphy") return getGiphyGif();
    return getLocalGif();
  }

  function addGifSequence() {
    var intro = pick(gifIntros);
    addTextMessage(intro);

    sequenceTimer = window.setTimeout(function () {
      getGif()
        .then(function (gif) {
          addGifCard(gif.url, gif.title, intro.sender, intro.side);
        })
        .catch(addFallbackGifMessage);
    }, Math.max(220, Math.floor(randomTypingDelay() * 0.45)));
  }

  function showTyping() {
    typingText.textContent = pick(typingPhrases);
    typingLine.classList.add("is-visible");
    chatStream.scrollTop = chatStream.scrollHeight;
  }

  function hideTyping() {
    typingLine.classList.remove("is-visible");
  }

  function cleanupItems() {
    var items = Array.prototype.slice.call(chatStream.querySelectorAll(".chat-item:not(.is-leaving)"));
    var overflow = items.length - MAX_ITEMS;

    for (var i = 0; i < overflow; i += 1) {
      removeItem(items[i]);
    }
  }

  function trimLiveGifs() {
    var gifItems = Array.prototype.slice.call(chatStream.querySelectorAll(".chat-item:not(.is-leaving) .gif-frame img"));
    var overflow = gifItems.length - MAX_LIVE_GIFS;

    for (var i = 0; i < overflow; i += 1) {
      gifItems[i].removeAttribute("src");
      gifItems[i].closest(".chat-item").classList.add("gif-slept");
    }
  }

  function removeItem(item) {
    if (!item || item.classList.contains("is-leaving")) return;
    item.classList.add("is-leaving");
    window.setTimeout(function () {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 520);
  }

  function addNextItem() {
    var roll = Math.random();
    var gifLimit = gifRollLimit();

    if (gifLimit > 0 && roll < gifLimit) {
      addGifSequence();
      return;
    }

    if (roll < gifLimit + 0.34) {
      addTextMessage(pick(messages));
      return;
    }

    if (roll < 0.94) {
      addMemeMessage();
      return;
    }

    addAlert();
  }

  function scheduleNext() {
    timer = window.setTimeout(function () {
      showTyping();
      window.setTimeout(function () {
        hideTyping();
        addNextItem();
        scheduleNext();
      }, randomTypingDelay());
    }, randomDelay());
  }

  function toggleSettings(forceOpen) {
    var shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !settingsPanel.classList.contains("is-open");
    settingsPanel.classList.toggle("is-open", shouldOpen);
    settingsPanel.setAttribute("aria-hidden", shouldOpen ? "false" : "true");
  }

  function wireSettings() {
    settingsToggle.addEventListener("click", function () {
      toggleSettings();
    });
    settingsClose.addEventListener("click", function () {
      toggleSettings(false);
    });
    saveSettingsButton.addEventListener("click", function () {
      settings.speed = speedSelect.value;
      settings.gifMode = gifModeSelect.value;
      settings.gifSource = gifSourceSelect.value;
      settings.apiKey = apiKeyInput.value.trim();
      saveSettings();
      addTextMessage({ sender: "Настройки", side: "system", text: "Сохранено." });
      toggleSettings(false);
    });
  }

  function seed() {
    applySettingsToUI();
    wireSettings();
    addTextMessage({ sender: "After Effects", side: "system", text: "Панель открылась и делает вид, что помогает." });
    addTextMessage(pick(messages));
    addMemeMessage();
    scheduleNext();
  }

  window.addEventListener("beforeunload", function () {
    if (timer) window.clearTimeout(timer);
    if (sequenceTimer) window.clearTimeout(sequenceTimer);
  });

  seed();
}());
