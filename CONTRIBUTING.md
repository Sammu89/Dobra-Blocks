# Contributing

## Report a problem

Open an [issue](https://github.com/Sammu89/dobra-blocks/issues) with what you did, what you expected and what happened. Add the versions of the plugin, WordPress and PHP, and the name of the theme of your site.

## Suggest a change

1. For anything large, open an issue first.
2. Change the source, never the files with `generated` in the name.
3. Run `npm run build`. It stops if an option is missing somewhere.
4. If you changed PHP, run `composer lint`. See [docs/checks.md](docs/checks.md).
5. Open a pull request that says what changes for the person who uses the plugin.

Accepted changes are added to the next version by the author, so the pull request may be closed instead of merged.

Contributions are under the license of the plugin, GPL-2.0-or-later.
