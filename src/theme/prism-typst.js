// src/theme/prism-typst.js
// Mc-Zen/prism-typst, with changes to register the grammar in Docusaurus.
/*
MIT License

Copyright (c) 2024-2025 Mc-Zen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
/* global Prism */
const comment = [
    {
        pattern: /\/\*[\s\S]*?\*\//,
        greedy: true,
    },
    {
        pattern: /\/\/.*/,
        greedy: true,
    },
];

const raw = [
    {
        pattern: /^```[\s\S]*?^```$/m,
        greedy: true,
    },
    {
        pattern: /`[\s\S]*?`/,
        greedy: true,
    },
];

const label = {
    pattern: /<[\w\-.:]*>/,
};

const general_escapes = [/\\u{[\da-fA-F]+?\}/, /\\\S/, /\\\s/];

Prism.languages['typst-math'] = {
    comment: comment,
    raw: raw,
    escaped: general_escapes,
    operator: [
        /<=>|<==>|<-->|\[\||\|\]|\|\||:=|::=|\.\.\.|=:|!=|>>>|>=|<<<|<==|<=|\|->|=>|\|=>|==>|-->|~~>|~>|>->|->>|<--|<~~|<~|<-<|<<-|<->|->|<-|<<|>>/,
        /[_\\\^\+\-\*\/&']/,
    ],
    string: [/"(?:\\.|[^\\"])*"/, /\$/],
    function: /\b[a-zA-Z][\w-]*(?=\[|\()/,
    symbol: [/[a-zA-Z][\w]+/, /#[a-zA-Z][\w]*/],
};

const math = [
    {
        pattern: /\$(?:\\.|[^\\$])*?\$/,
        inside: Prism.languages['typst-math'],
    },
];

Prism.languages['typst-code'] = {
    comment: comment,
    math: math,
    function: [
        {
            pattern: /#?[a-zA-Z][\w\-]*?(?=\[|\()/,
            greedy: true,
        },
        /(?<=show [\w.]*)[a-zA-Z][\w-]*\s*:/,
        /(?<=show\s*:\s*)[a-zA-Z][\w-]*/,
    ],
    keyword:
        /(?:#|\b)(?:none|auto|let|return|if|else|set|show|context|for|while|not|in|continue|break|include|import|as)\b/,
    boolean: /(?:#|\b)(?:true|false)\b/,
    string: {
        pattern: /"(?:\\.|[^\\"])*"/,
        greedy: true,
    },
    label: label,
    number: [
        /0b[01]+/,
        /0o[0-7]+/,
        /0x[\da-fA-F]+/,
        /(?<![\w-])-?[\d]+\.?[\d]*(e\d+)?(?:in|mm|cm|pt|em|deg|rad|fr|%)?/,
    ],
    symbol: /#[\w\-.]+\./,
    operator: /==|=|\+|\-|\*|\/|\+=|\-=|\*=|\/=|=>|<=|\.\.|<|>/,
    punctuation: /[\{\}\(\):\,\;\.]/,
};

Prism.languages.typst = {
    comment: comment,
    raw: raw,
    math: math,
    'code-mode': [
        {
            pattern:
                /(?<!\\)#.*?\((?:[^)(]|\((?:[^)(]|\((?:[^)(]|\((?:[^)(]|\((?:[^)(]|\([^)(]*\))*\))*\))*\))*\))*\)(?![ \t]*=)/,
            inside: Prism.languages['typst-code'],
            greedy: true,
        },
        {
            pattern:
                /(?<!\\)#.*?(?:\((?:[^)(]|\((?:[^)(]|\((?:[^)(]|\((?:[^)(]|\((?:[^)(]|\([^)(]*\))*\))*\))*\))*\))*\))?.*?\{(?:[^}{]|\{(?:[^}{]|\{(?:[^}{]|\{[^}{]*\})*\})*\})*\}/,
            inside: Prism.languages['typst-code'],
            greedy: true,
        },
        {
            pattern: /(?<=set .*?) if/,
            inside: Prism.languages['typst-code'],
            greedy: true,
        },
        {
            pattern: /(?<!\\)#(?:import|let|if|context|set|show|include).*/,
            inside: Prism.languages['typst-code'],
            greedy: true,
        },
    ],
    function: [
        {
            pattern: /#[a-zA-Z][\w-]*(?=\[|\()/,
            greedy: true,
        },
        /(?<=#[\w.]+)[a-zA-Z][\w-]*(?=\[|\()/,
    ],
    string: {
        pattern: /#"(?:\\.|[^\\"])*"/,
        greedy: true,
    },
    url: {
        pattern: /https?\:\/\/[\w.\/\-@:%._\+~#=]*[\w\/]/,
        greedy: true,
    },
    escaped: general_escapes.concat([/~|---|--|-\?|\.\.\.|-/]),
    label: label,
    reference: {
        pattern: /@[\w\-.:]+/,
        alias: 'symbol',
    },
    boldItalic: [/_\*.*?\*_/, /\*_.*?_\*/],
    bold: /\*.*?\*/,
    italic: /_.*?_/,
    heading: { pattern: /^\s*=+ .*/m, alias: 'keyword' },
    symbol: /#[\w\-.]*[\w-]+/,
};

Prism.languages['typst-code'].typst = {
    pattern: /\[(?:[^\]\[]|\[(?:[^\]\[]|\[(?:[^\]\[]|\[[^\]\[]*\])*\])*\])*\]/,
    inside: Prism.languages['typst'],
    greedy: true,
};

Prism.languages.typ = Prism.languages.typst;
Prism.languages.typc = Prism.languages['typst-code'];
