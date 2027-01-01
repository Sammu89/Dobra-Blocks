# Checks

What checks the plugin. Run the commands in the folder that has `composer.json`.

| Check | What it looks for | Command |
| --- | --- | --- |
| [PHP_CodeSniffer](https://github.com/PHPCSStandards/PHP_CodeSniffer) with the [WordPress Coding Standards](https://github.com/WordPress/WordPress-Coding-Standards) | Style, escaping, sanitizing, nonces, database queries, translations, names, deprecated WordPress functions | `composer lint` |
| [PHPCompatibilityWP](https://github.com/PHPCompatibility/PHPCompatibilityWP) | PHP that does not exist, or changed, in PHP 7.4 or later | `composer lint` |
| The build | Options that do not reach the sidebar, the page or the themes, unknown names, different version numbers | `npm run build` |
| [Plugin Check](https://wordpress.org/plugins/plugin-check/) | What WordPress.org asks for: readme, header, files, security, privacy, translations, speed | `composer check:plugin` |

`composer check` does all of them, in this order, and stops at the first one that fails.

## Install

- PHP 7.4 or later and [Composer](https://getcomposer.org). On a Mac: `brew install php composer`.
- Node.js 18 or later.
- Docker running, only for Plugin Check. It starts a WordPress of its own at port 8880 and stops it at the end. The first time takes a few minutes.

```
composer install
npm ci
```

The packages stay in `vendor/` and `node_modules/`. Neither goes in the zip, which only has what is in `tools/plugin-files.js`.

## Correct by itself

`composer lint:fix` corrects spaces, alignment and the like. It never touches what depends on meaning, such as escaping. Read the changes before you commit them, and run `composer lint` again.

## Read the results

- **Error:** has to be corrected. The command fails.
- **Warning:** is listed and does not stop anything. Read each one: correct it, or explain below why it stays. Today there are none.
- PHP_CodeSniffer ends each line with the name of the rule when it runs as `composer lint -- -s`. Look it up in the [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/php/).
- `composer lint -- server/settings.php` checks one file.
- `composer check:plugin -- --include-experimental` adds the experimental checks of Plugin Check. Every option of `wp plugin check` works there.

## New rules

Plugin Check is always the newest version, as in WordPress.org, so a new rule can fail a commit that passed before. The rules of PHP_CodeSniffer only change with `composer update`.

## A new version

Every check passes before a version is published, and a published release never changes. The text of the release is its "Changelog" in `readme.txt`, or `docs/releases/1.2.3.md` when it exists.

## Before sending a version to WordPress.org

1. Run `composer check`.
2. Take the zip made for WordPress.org, which has no updates from GitHub. Install that zip on a site with the oldest WordPress accepted (6.2) and on one with the newest. Make a page with each block, save it, open it again and see it as a visitor.
3. Confirm that "Tested up to" in `readme.txt` is the newest WordPress.
4. Send that same zip, and not another one made later.

Passing the checks does not mean WordPress.org accepts the plugin. People review it too, and they look at things no tool sees: whether the data sent is explained, whether the name is free, whether the code is clear.

## Exceptions

One for a group of files, in `phpcs.xml.dist`:

- `*-generated.php`: the two rules that align lists do not apply. The build writes these files, one entry per line. Aligned, they would be larger and the next build would undo it. Every other rule applies.

The others are next to the line, each with its rule and its reason:

| Where | Why |
| --- | --- |
| `server/api/css.php`, late styles | CSS, not HTML: every value passes `dobra_blocks_css_safe()` |
| `server/themes-screen.php`, preview | Draws blocks that come with the plugin, for people who can edit the posts of others |
| `server/native/convert-all.php`, reading the address | Only a number to show |
| `server/native/convert-all.php`, `server/storage/theme-usage.php`, `server/usage-totals.php`, queries | No WordPress function searches several texts in all kinds of content. They are prepared, and run only in the dashboard or in the weekly report |
| `server/examples.php`, search by field | Only in the settings screen and when the example pages are created |
| `server/examples.php`, `server/storage/builtin-themes.php`, `server/backdrop.php`, reading and renaming files | Files of the plugin or of the uploads folder, never an address |
| `server/backdrop.php`, `uninstall.php`, `@` | A photo the server cannot read, or a folder with other files, is not an error here |
| `server/editor.php`, script without a version | The version is already in its address |
| `server/theme-markup.php`, `!=` | The order of the keys does not matter |

A new exception names one rule, covers one line and says why. Never one to make a check pass.
