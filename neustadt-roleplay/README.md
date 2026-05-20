# Neustadt Roleplay Discord Portal

Diese Version enthält eine eigene Discord-Abfrage-Seite:

```txt
discord-portal.html
```

Features:
- Discord OAuth2 Login
- automatische Abfrage von Discord Name, Discord ID und Avatar
- Prüfung, ob der User auf deinem Discord ist
- Team-Bewerbung über Webseite
- Webseiten-Ticket über Bot
- optional: Bot erstellt echten Discord-Ticket-Channel

## Discord Developer Portal

1. Neue Application erstellen
2. Bot erstellen
3. Bot zum Server einladen
4. OAuth2 Redirect URL eintragen:

```txt
https://DEINE-DOMAIN.netlify.app/.netlify/functions/discord-callback
```

## Benötigte Bot-Rechte

Für Bewerbungen:
- Send Messages
- Embed Links
- View Channels

Für echte Ticket-Channels zusätzlich:
- Manage Channels
- Manage Permissions

## Netlify Environment Variables

In Netlify unter:

```txt
Site settings → Environment variables
```

eintragen:

```txt
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_REDIRECT_URI=https://DEINE-DOMAIN.netlify.app/.netlify/functions/discord-callback

DISCORD_BOT_TOKEN=
DISCORD_GUILD_ID=
DISCORD_APPLICATION_CHANNEL_ID=
DISCORD_TICKET_LOG_CHANNEL_ID=
DISCORD_TICKET_CATEGORY_ID=
DISCORD_SUPPORT_ROLE_ID=

TICKET_MODE=channel
```

Wenn du keine automatischen Ticket-Channel willst:

```txt
TICKET_MODE=embed
```

Dann sendet der Bot nur ein Embed in den Ticket-Log-Channel.

## Wichtig

Bot Token und Client Secret niemals in HTML, CSS oder normales JavaScript schreiben.
Diese Werte gehören ausschließlich in Netlify Environment Variables.


## Support Chat über Webseite

Neu enthalten:

```txt
netlify/functions/list-ticket-messages.js
netlify/functions/send-ticket-message.js
```

Ablauf:
1. User meldet sich im Portal mit Discord an.
2. User erstellt ein Webseiten-Ticket.
3. Bot erstellt einen Discord-Ticket-Channel.
4. Die Webseite speichert die Ticket-Channel-ID lokal im Browser.
5. User kann im Portal mit dem Support schreiben.
6. Support antwortet im Discord-Channel, User sieht die Antworten im Portal.

Wichtig:
- `TICKET_MODE=channel` muss gesetzt sein.
- Bot braucht `Manage Channels`, `Send Messages`, `Embed Links`, `View Channels`.
- Die Funktion prüft, ob die Discord-ID des eingeloggten Users im Channel-Topic steht.
