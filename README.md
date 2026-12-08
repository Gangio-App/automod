<div align="center">
<h1>Gangio AutoMod</h1>
The moderation bot and dashboard for <a href="https://gangio.chromemt2.fun">Gangio</a>
</div>
<br/>

Gangio AutoMod keeps Gangio communities safe: anti-spam, a bad-word filter that can warn, kick or ban, an infraction history, event logging, and a web dashboard where server owners manage all of it with their Gangio account.

## Credits

Gangio AutoMod is a fork of **[AutoMod](https://github.com/DeclanChidlow/AutoMod)**, developed and maintained by **[Vale](https://vale.rocks)** (Declan Chidlow), originally created by [janderedev](https://github.com/janderedev). Nearly all of the bot, API and dashboard is their work. Thank you, Vale! 💜

If you use AutoMod outside Gangio, please use and support the original: [automod.vale.rocks](https://automod.vale.rocks) · [support Vale](https://vale.rocks/support).

## What Gangio changed

- Gangio branding across the dashboard and bot messages.
- One-click dashboard login with your existing Gangio account.
- "Add AutoMod to a server" button that opens Gangio's bot invite page.
- Bad-word filter can also kick or ban, or escalate (warn → kick on the 3rd strike → ban on the 4th within 30 days); whole-word matching works for Turkish and German letters.
- Channel slowmode enforcement (Gangio stores slowmode outside the Stoat API).

## Features

- Moderation commands: warn, kick, ban, temp-ban, timeout.
- Web dashboard for configuration.
- Message filtering with a word list.
- Logging of message edits/deletions and moderator actions.
- Infraction system to keep track of problematic users.
- Configurable command prefix and anti-spam rules.

## Packages

- `bot`: the bot itself; handles commands and takes action in servers.
- `lib`: shared types used across the bot.
- `web`: the web dashboard.
- `api`: connects the bot, the databases and the dashboard.

## License

[AGPL-3.0](LICENSE), same as the original AutoMod. Because Gangio runs this as a network service, this repository is public so anyone using it can get the source.
