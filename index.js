const { parser } = require('./parser/parser.js')
const { doc } = require('prettier')

const { align, group, hardline, indent, line, softline } = doc.builders
const lists = new Set([
    'ArgList',
    'ParamList',
    'TypeParamList',
    'ArrayExpression',
    'DictionaryExpression',
    'SetExpression',
    'TupleExpression',
])
const operators = new Set([
    'ArithOp',
    'BitOp',
    'CompareOp',
    'LogicOp',
    'in',
    'is',
    'not',
    'and',
    'or',
])
const closing = new Set([')', ']', '}'])
const horizontal = /^[ \t]*$/

function spacing(parent, left, right, original) {
    if (!horizontal.test(original) || right === 'Comment' || left === 'Comment')
        return original
    if (right === ',' || right === ';' || closing.has(right)) return ''
    if (left === ',' || left === ';') return ' '
    if (parent === 'FunctionDefinition' && right === 'TypeDef') return ' '
    if (
        parent === 'BinaryExpression' &&
        (operators.has(left) || operators.has(right))
    )
        return ' '
    if (parent === 'AssignStatement' || parent === 'UpdateStatement') {
        if (
            left === 'AssignOp' ||
            right === 'AssignOp' ||
            left === 'UpdateOp' ||
            right === 'UpdateOp'
        )
            return ' '
    }
    if (parent === 'ArgList' || parent === 'ParamList') {
        if (right === 'AssignOp')
            return parent === 'ParamList' && left === 'TypeDef' ? ' ' : ''
    }
    if (
        ['DictionaryExpression', 'MappingPattern', 'TypeDef'].includes(parent)
    ) {
        if (right === ':') return ''
        if (left === ':') return ' '
    }
    return original
}

function childrenOf(node) {
    const children = []
    for (let child = node.firstChild; child; child = child.nextSibling)
        children.push(child)
    return children
}

function printNode(node, source, options, layout = null) {
    const raw = source.slice(node.from, node.to)
    if (node.name === 'TypeDef' && raw.startsWith('->')) {
        return ['-> ', raw.slice(2).replace(/^[ \t]+/, '')]
    }
    // String fragments, escapes, and f-string replacement fields are kept verbatim.
    if (node.name === 'String' || node.name === 'FormatString') return raw
    const children = childrenOf(node)
    if (!children.length) return raw

    const wrap =
        lists.has(node.name) &&
        children.length > 2 &&
        ['(', '[', '{'].includes(children[0].name) &&
        closing.has(children.at(-1).name) &&
        children.some((child) => child.name === ',') &&
        !raw.includes('\n')
    const parts = []
    for (const [index, child] of children.entries()) {
        const previous = children[index - 1]
        const gap = source.slice(previous?.to ?? node.from, child.from)
        if (wrap && (index === 1 || index === children.length - 1)) {
            // The opening and closing breaks are emitted around the contents below.
        } else if (wrap && previous?.name === ',') {
            parts.push(line)
        } else if (
            previous?.name === 'AssignOp' &&
            horizontal.test(gap) &&
            ['ArgList', 'ParamList'].includes(node.name)
        ) {
            parts.push(
                node.name === 'ParamList' &&
                    children[index - 2]?.name === 'TypeDef'
                    ? ' '
                    : ''
            )
        } else {
            parts.push(
                previous
                    ? spacing(node.name, previous.name, child.name, gap)
                    : gap
            )
        }
        parts.push(printNode(child, source, options, wrap ? true : layout))
    }
    parts.push(source.slice(children.at(-1).to, node.to))
    if (!wrap) return parts

    const content = group([
        parts[1],
        indent([softline, ...parts.slice(2, -2)]),
        softline,
        parts.at(-2),
    ])
    if (layout) return content

    const start = source.lastIndexOf('\n', node.from - 1) + 1
    const prefix = source.slice(start, node.from).match(/^[ \t]*/)[0]
    const columns = [...prefix].reduce(
        (width, char) =>
            char === '\t'
                ? width + options.tabWidth - (width % options.tabWidth)
                : width + 1,
        0
    )
    return columns ? align(columns, content) : content
}

module.exports = {
    defaultOptions: { printWidth: 79, tabWidth: 4 },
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
            astFormat: 'python-cst',
            locStart: (node) => node.from,
            locEnd: (node) => node.to,
            parse(source) {
                source = source.trimEnd()
                const tree = parser.parse(source)
                tree.iterate({
                    enter(node) {
                        if (!node.type.isError) return
                        const before = source.slice(0, node.from).split('\n')
                        const error = new SyntaxError(
                            'Invalid or unsupported Python syntax'
                        )
                        error.loc = {
                            start: {
                                line: before.length,
                                column: before.at(-1).length + 1,
                            },
                        }
                        throw error
                    },
                })
                return {
                    from: 0,
                    to: source.length,
                    source,
                    root: tree.topNode,
                }
            },
        },
    },
    printers: {
        'python-cst': {
            print(path, options) {
                const { root, source } = path.node
                if (!source) return ''
                const content = doc.utils.mapDoc(
                    printNode(root, source, options),
                    (part) =>
                        typeof part === 'string'
                            ? doc.utils.replaceEndOfLine(part)
                            : part
                )
                return [content, hardline]
            },
        },
    },
}
