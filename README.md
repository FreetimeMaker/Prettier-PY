# Prettier-PY

A Prettier 3 plugin for Python (`.py`, `.pyi`, and `.pyw`), inspired by the archived [`@prettier/plugin-python`](https://github.com/prettier/plugin-python). It parses Python with a locally patched Lezer grammar and prints with Prettier's document API. It requires Node.js 20 or newer, but no Python interpreter or external formatter.

## Usage

From this checkout:

```sh
npm ci
npx prettier --plugin ./index.js --write "**/*.{py,pyi,pyw}"
```

To use the plugin in another project, run `npm install --save-dev prettier prettier-py` or `npm install -D prettier prettier-py` and add it to your Prettier configuration:

```json
{
    "plugins": ["prettier-py"]
}
```

For stdin without a filename, pass `--parser python`.

## Formatting scope

The printer normalizes spacing around common operators and punctuation and can wrap comma-separated calls, parameters, and collection literals. It uses `printWidth` (default 79), `tabWidth` (default 4), and `useTabs` for new line breaks and continuation indentation. Prettier's `endOfLine` controls line endings.

The printer preserves existing block indentation, line breaks, comments, and string spelling. It does not enforce a quote style or insert trailing commas, and it is not a drop-in replacement for Black. The plugin is intended for whole-file formatting. Syntax not recognized by the parser is reported rather than rewritten.

## Parser development

The grammar and tokenizer in `parser/` are based on the MIT-licensed `@lezer/python` 1.1.21; see `parser/LICENSE`. Run `npm run build:parser` after editing the grammar and include the regenerated parser files in the change.

## Tests

```sh
npm test
```
