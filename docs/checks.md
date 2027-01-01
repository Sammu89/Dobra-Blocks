# Checks

What checks the plugin, on GitHub and on a computer. Run the commands in the folder that has `composer.json`.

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

- **Error:** has to be corrected. The command fails, and so does GitHub.
- **Warning:** is listed and does not stop anything. Read each one: correct it, or explain below why it stays. Today there are none.
- PHP_CodeSniffer ends each line with the name of the rule when it runs as `composer lint -- -s`. Look it up in the [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/php/).
- `composer lint -- server/settings.php` checks one file.
- `composer check:plugin -- --include-experimental` adds the experimental checks of Plugin Check. Every option of `wp plugin check` works there.

## On GitHub

The workflow "Checks and zip" runs on every pull request, on every push to `main`, and by hand in Actions > Checks and zip > Run workflow.

- **Coding standards and PHP versions** runs `composer lint` with PHP 7.4.
- **Zip and Plugin Check** builds the plugin, stops if a generated file is not up to date, opens the zip and runs Plugin Check on what is inside. The zip is only kept when there are no errors.

Results also show next to the code in the pull request.

Plugin Check is always the newest version, as in WordPress.org, so a new rule can fail a commit that passed before. The rules of PHP_CodeSniffer only change with `composer update`.

## A new version

1. Run `npm version 1.2.3 --no-git-tag-version`, with the new number. It writes the number in `package.json` and in `dobra-blocks.php`, and builds. Changing them by hand and running `npm run build` does the same, and the build stops if they differ.
2. Say what changed under "Changelog", in `readme/wordpress-org.json`, and build again. For a longer text, write `docs/releases/1.2.3.md`, which is then the whole text of the release.
3. Commit and push.

GitHub does the rest on `main`. When every check passes and the version has no release yet, it makes the tag `v1.2.3` and publishes the release with its text and the zip. When a check fails, nothing is published: correct it and push again, with the same number. A push without a new number never makes a release, and a published release never changes.

## Before sending a version to WordPress.org

1. Wait for the release on GitHub, or run `composer check`.
2. Take the zip of the release. Install that zip on a site with the oldest WordPress accepted (6.2) and on one with the newest. Make a page with each block, save it, open it again and see it as a visitor.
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
| `server/themes-screen.php`, reading the address | The nonce and the permission are verified a few lines below |
| `server/native/convert-all.php`, reading the address | Only a number to show |
| `server/native/convert-all.php`, `server/storage/theme-usage.php`, `server/usage-totals.php`, queries | No WordPress function searches several texts in all kinds of content. They are prepared, and run only in the dashboard or in the weekly report |
| `server/examples.php`, search by field | Only in the settings screen and when the example pages are created |
| `server/examples.php`, `server/storage/builtin-themes.php`, `server/backdrop.php`, reading and renaming files | Files of the plugin or of the uploads folder, never an address |
| `server/backdrop.php`, `uninstall.php`, `@` | A photo the server cannot read, or a folder with other files, is not an error here |
| `server/editor.php`, script without a version | The version is already in its address |
| `server/theme-markup.php`, `!=` | The order of the keys does not matter |

A new exception names one rule, covers one line and says why. Never one to make a check pass.
