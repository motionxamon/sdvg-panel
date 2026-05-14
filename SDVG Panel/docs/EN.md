# SDVG Panel: editing guide

## Install into After Effects

1. Run the installer from the panel folder:

```powershell
.\install.ps1
```

2. Restart After Effects.
3. Open `Window > Extensions > СДВГ Панель`.

## Editing text

Main message file:

```text
client/index.js
```

Look for these arrays:

- `typingPhrases` - "someone is typing" lines.
- `alerts` - short After Effects system/error messages.
- `gifIntros` - text messages shown before a GIF.
- `memeNames` - random usernames.
- `memeTexts` - meme messages.
- `messages` - client, producer, user, and After Effects messages.

Message format:

```js
{ sender: "Client", side: "client", text: "Message text" }
```

Supported `side` values:

- `client` - left-side bubble.
- `self` - right-side bubble.
- `system` - right-side system bubble.
- `alert` - centered warning bubble.

## Editing GIFs

GIF files live here:

```text
client/assets/gifs/
```

The panel reads the local GIF list from:

```text
client/assets/gifs/local-gifs.js
```

If you delete, add, or rename GIFs, regenerate the list. Run this PowerShell from the panel folder:

```powershell
$gifDir = Resolve-Path '.\client\assets\gifs'
$files = Get-ChildItem -LiteralPath $gifDir.Path -Filter '*.gif' | Sort-Object Name | ForEach-Object { './assets/gifs/' + [uri]::EscapeDataString($_.Name) }
$json = $files | ConvertTo-Json -Depth 2
Set-Content -LiteralPath (Join-Path $gifDir.Path 'local-gifs.js') -Value "window.SDVG_LOCAL_GIFS = $json;" -Encoding UTF8
```

The panel uses a shuffled queue for local GIFs, so it avoids obvious repeats.

## GIPHY API

GIPHY API mode is still available in the settings panel. The API key is not stored in code and is not saved to `localStorage`; the field starts empty every time.

## Release check

```powershell
node --check ".\client\index.js"
node --check ".\client\assets\gifs\local-gifs.js"
```

Then rebuild the ZIP:

```powershell
Compress-Archive -LiteralPath "." -DestinationPath "..\SDVG Panel.zip" -Force
```
