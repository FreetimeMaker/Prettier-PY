# Prettier-PY

A Prettier 3 plugin that formats Python (`.py`, `.pyi`, and `.pyw`) with [Black](https://black.readthedocs.io/).

## Setup

Requires Node.js 20 or newer and a Python installation with Black. To try the plugin from this repository:

```sh
npm ci
python -m pip install black
npx prettier --plugin ./index.js --write "**/*.{py,pyi,pyw}"
```

The plugin uses `python` from `PATH` by default. Activate the virtual environment where Black is installed before running Prettier, or set `PRETTIER_PY_PYTHON` to the path of its Python executable. If Python is available as `python3`, set `PRETTIER_PY_PYTHON=python3`.

To use it in another project, install Prettier and this checkout with `npm install --save-dev prettier ../Prettier-PY`, then add `prettier-py` to `plugins` in your Prettier configuration:

```json
{
    "plugins": ["prettier-py"]
}
```

## Formatting behavior

`printWidth` sets Black's target line length, and Prettier applies `endOfLine` to the result. Black controls indentation, quote style, and trailing commas, so Prettier options such as `tabWidth`, `useTabs`, and `singleQuote` do not apply. The plugin does not load `[tool.black]` settings from `pyproject.toml`.

Use `--parser python` when formatting stdin without a filename. This plugin formats complete files, not selections.

## Tests

With Black installed and available to the selected Python interpreter, run `npm test`.
