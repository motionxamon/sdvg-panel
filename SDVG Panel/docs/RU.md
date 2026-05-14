# SDVG Panel: гайд по редактированию

## Установка в After Effects

1. Запустите установщик из папки панели:

```powershell
.\install.ps1
```

2. Перезапустите After Effects.
3. Откройте `Window > Extensions > СДВГ Панель`.

## Где править тексты

Основной файл с сообщениями:

```text
client/index.js
```

Ищите массивы:

- `typingPhrases` - строки "кто-то печатает".
- `alerts` - короткие системные сообщения от After Effects.
- `gifIntros` - подводки перед GIF.
- `memeNames` - имена случайных пользователей.
- `memeTexts` - мемные сообщения.
- `messages` - клиентские, продюсерские, пользовательские и After Effects сообщения.

Сообщения имеют формат:

```js
{ sender: "Клиент", side: "client", text: "Текст сообщения" }
```

Значения `side`:

- `client` - сообщение слева.
- `self` - сообщение справа.
- `system` - системное сообщение справа.
- `alert` - предупреждение по центру.

## Где править GIF

GIF лежат здесь:

```text
client/assets/gifs/
```

Список GIF, которые использует панель:

```text
client/assets/gifs/local-gifs.js
```

Если вы удалили, добавили или переименовали GIF, пересоздайте список. Быстрый PowerShell из папки панели:

```powershell
$gifDir = Resolve-Path '.\client\assets\gifs'
$files = Get-ChildItem -LiteralPath $gifDir.Path -Filter '*.gif' | Sort-Object Name | ForEach-Object { './assets/gifs/' + [uri]::EscapeDataString($_.Name) }
$json = $files | ConvertTo-Json -Depth 2
Set-Content -LiteralPath (Join-Path $gifDir.Path 'local-gifs.js') -Value "window.SDVG_LOCAL_GIFS = $json;" -Encoding UTF8
```

Панель выбирает GIF через перемешанную очередь, поэтому повторы идут редко.

## GIPHY API

GIPHY API оставлен в настройках панели. Ключ не хранится в коде и не сохраняется в `localStorage`: поле всегда пустое при старте.

## Проверка перед релизом

```powershell
node --check ".\client\index.js"
node --check ".\client\assets\gifs\local-gifs.js"
```

Затем пересоберите архив:

```powershell
Compress-Archive -LiteralPath "." -DestinationPath "..\SDVG Panel.zip" -Force
```
