const { spawn } = require('node:child_process')

const blackScript = `
import sys

try:
    import black
except ModuleNotFoundError as error:
    if error.name != 'black':
        raise
    sys.exit('Black is not installed. Run python -m pip install black with the same Python interpreter.')

source = sys.stdin.buffer.read().decode('utf-8')
mode = black.Mode(line_length=int(sys.argv[1]), is_pyi=sys.argv[2] == '1')
try:
    formatted = black.format_file_contents(source, fast=False, mode=mode)
except black.NothingChanged:
    formatted = source
except black.InvalidInput as error:
    sys.exit(str(error))
sys.stdout.buffer.write(formatted.encode('utf-8'))
`

function formatPython(source, options) {
    if (!source.trim()) return ''

    const python = process.env.PRETTIER_PY_PYTHON || 'python'
    const isStub = options.filepath?.toLowerCase().endsWith('.pyi')
    return new Promise((resolve, reject) => {
        const child = spawn(
            python,
            ['-c', blackScript, String(options.printWidth), isStub ? '1' : '0'],
            { windowsHide: true }
        )
        let output = ''
        let errors = ''
        child.stdout
            .setEncoding('utf8')
            .on('data', (chunk) => (output += chunk))
        child.stderr
            .setEncoding('utf8')
            .on('data', (chunk) => (errors += chunk))
        child.on('error', (error) => {
            reject(
                new Error(`Cannot start Python (${python}): ${error.message}`, {
                    cause: error,
                })
            )
        })
        child.stdin.on('error', (error) => {
            // If Python exits early, report its stderr instead of the broken pipe.
            if (error.code !== 'EPIPE') reject(error)
        })
        child.on('close', (code, signal) => {
            if (code === 0) resolve(output)
            else
                reject(
                    new Error(
                        `Black failed: ${errors.trim() || (signal ?? `exit code ${code}`)}`
                    )
                )
        })
        child.stdin.end(source, 'utf8')
    })
}

module.exports = {
    languages: [
        {
            name: 'Python',
            parsers: ['python'],
            extensions: ['.py', '.pyi', '.pyw'],
            vscodeLanguageIds: ['python'],
        },
    ],
    parsers: {
        python: {
            astFormat: 'python-output',
            locStart: () => 0,
            locEnd: (node) => node.length,
            async parse(source, options) {
                return {
                    length: source.length,
                    formatted: await formatPython(source, options),
                }
            },
        },
    },
    printers: {
        'python-output': {
            print: (path) => path.node.formatted,
        },
    },
}
