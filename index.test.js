const assert = require('node:assert/strict')
const { test } = require('node:test')
const prettier = require('prettier')
const plugin = require('./index.js')

const options = { plugins: [plugin], filepath: 'src/my script.py' }
const source = "def greet(name='Café'):\n  return name+'!'"
const formatted = "def greet(name='Café'):\n  return name + '!'\n"

test('infers Python by extension and formats it idempotently', async () => {
    assert.equal(await prettier.format(source, options), formatted)
    assert.equal(await prettier.format(formatted, options), formatted)
})

test('honors the explicit parser, print width and line endings', async () => {
    const input = 'result = combine(first_value, second_value, third_value)\n'
    const output = await prettier.format(input, {
        plugins: [plugin],
        parser: 'python',
        printWidth: 30,
        endOfLine: 'crlf',
    })
    assert.equal(
        output,
        [
            'result = combine(',
            '    first_value,',
            '    second_value,',
            '    third_value',
            ')',
            '',
        ].join('\r\n')
    )
    assert.equal(
        await prettier.format(output, {
            ...options,
            printWidth: 30,
            endOfLine: 'crlf',
        }),
        output
    )
})

test('uses continuation indentation without changing block indentation', async () => {
    const input =
        'def example[T]():\n    return combine(first_value,second_value)\n'
    const settings = { ...options, printWidth: 24, tabWidth: 2 }
    const expected =
        'def example[T]():\n    return combine(\n      first_value,\n      second_value\n    )\n'
    assert.equal(await prettier.format(input, settings), expected)
    assert.equal(await prettier.format(expected, settings), expected)
})

test('preserves comments and multiline string contents', async () => {
    const literal = '"""first line  \n  indented line\nlast line"""'
    const input = `# Keep this comment\nvalue=${literal}\n`
    assert.equal(
        await prettier.format(input, options),
        `# Keep this comment\nvalue = ${literal}\n`
    )
})

test('infers the parser for stub and GUI scripts', async () => {
    assert.equal(
        await prettier.format('def greeting( )->str: ...\n', {
            ...options,
            filepath: 'types.pyi',
        }),
        'def greeting() -> str: ...\n'
    )
    assert.equal(
        await prettier.format('value=1', { ...options, filepath: 'app.pyw' }),
        'value = 1\n'
    )
})

test('reports invalid Python instead of returning unformatted input', async () => {
    await assert.rejects(
        prettier.format('def broken(:\n', options),
        /Invalid or unsupported Python syntax/
    )
})

test('formats modern Python syntax without rewriting f-strings', async () => {
    const input =
        'match item:\n    case {"value":value}:\n        result=f"{value + 1=}"\n'
    const expected =
        'match item:\n    case {"value": value}:\n        result = f"{value + 1=}"\n'
    assert.equal(await prettier.format(input, options), expected)
})

test('formats nested suites after parenthesized with items', async () => {
    const input = [
        'def example():',
        '    with (',
        '        first() as handle,',
        '        second(),',
        '    ):',
        '        with third():',
        '            result=handle',
        '    return result',
        '',
    ].join('\n')
    const expected = input.replace('result=handle', 'result = handle')
    assert.equal(await prettier.format(input, options), expected)
    assert.equal(await prettier.format(expected, options), expected)
})

test('preserves raw f-strings with backslashes before braces', async () => {
    for (const literal of [
        String.raw`rf"(\^\{{\}})?"`,
        String.raw`fr"\{name}"`,
    ]) {
        const expected = `result = ${literal}\n`
        assert.equal(
            await prettier.format(`result=${literal}`, options),
            expected
        )
        assert.equal(await prettier.format(expected, options), expected)
    }
})

test('formats whitespace-only input as an empty file', async () => {
    assert.equal(await prettier.format('  \n', options), '')
})
