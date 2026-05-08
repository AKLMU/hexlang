# HexLang

<p align="center">
  <img src="./docs/hexlang-logo.svg" alt="HexLang star logo" width="112">
</p>

HexLang is a small horror/occult-themed programming language implemented in JavaScript with [Ohm-JS](https://ohmjs.org/) for parsing and Jest for testing. It is designed as a compact compiler project with a readable grammar, separate compiler stages, static semantic analysis, safe optimizations, JavaScript code generation, examples, tests, and GitHub Pages documentation.

I'm a big horror fan, so I had to choose this theme for my own project! I was also working on a horror game concept that involved cultists, so it was very fitting as well.

Building the compiler pipeline was difficult, since the parser, optimization, etc had to be connected in a clean way. The compiler should output helpful error messages.

## Concept

HexLang source files use the `.hex` extension. The language uses horror-themed keywords while keeping compiler internals conventional.

```hex
summon x = 10;
summon y = 20;
whisper(x + y);

ritual add(a, b) {
  offer a + b;
}

summon result = add(3, 4);

omen result > 5 {
  whisper("The ritual succeeded");
} otherwise {
  whisper("The ritual failed");
}

summon i = 0;
repeat i < 5 {
  whisper(i);
  i = i + 1;
}
```

## Features

- Number, string, boolean, and null literals
- Variable declarations with `summon`
- Variable assignment
- Arithmetic, comparison, equality, and logical expressions
- Unary `not` and numeric negation
- Print statements with `whisper(...)`
- `omen` / `otherwise` conditionals
- `repeat` while loops
- `ritual` function declarations and function calls
- Return statements
- Block scopes
- Static semantic checking
- Constant folding and conservative dead-code elimination
- JavaScript generation executable with Node.js

## Installation

```bash
npm install
```

## CLI usage

```bash
node src/cli.js parse examples/hello.hex
node src/cli.js analyze examples/hello.hex
node src/cli.js optimize examples/hello.hex
node src/cli.js generate examples/hello.hex
node src/cli.js compile examples/hello.hex
node src/cli.js run examples/hello.hex
```

Equivalent npm scripts are provided:

```bash
npm run parse -- examples/hello.hex
npm run analyze -- examples/hello.hex
npm run optimize -- examples/hello.hex
npm run generate -- examples/hello.hex
npm run compile -- examples/hello.hex
npm run run -- examples/hello.hex
```

## Language syntax

### Variables

```hex
summon candles = 13;
candles = candles + 1;
```

### Functions

```hex
ritual add(a, b) {
  offer a + b;
}

summon total = add(2, 3);
```

### Conditionals

```hex
omen total >= 5 {
  whisper("strong omen");
} otherwise {
  whisper("weak omen");
}
```

### Loops

`repeat` runs while its boolean condition remains true.

```hex
summon i = 0;
repeat i < 3 {
  whisper(i);
  i = i + 1;
}
```

## Static semantic rules

- Declaration before use: variables and functions must be declared before they are referenced.
- No redeclaration in the same scope: a name cannot be declared twice in one block or function scope.
- Scope behavior: blocks create scopes; inner scopes may shadow outer scopes intentionally.
- Function declarations and calls: `ritual` declarations create function symbols; calls must target functions.
- Parameter count checking: function calls must pass exactly the declared number of arguments.
- Duplicate parameter checking: function parameter names must be unique.
- Return placement: `offer` is valid only inside a `ritual` body.
- Assignment rules: assignment targets must already be declared and cannot be function names.
- Operator rules: arithmetic is numeric except `+`, which also supports strings; logical operators require boolean-like operands; ordering comparisons require number-like operands.
- Condition expression rules: `omen` conditions must be boolean-like expressions. Comparisons and logical expressions produce booleans.

## Compiler pipeline

1. `parser.js` loads `grammar.ohm`, parses source text, and builds a serializable AST.
2. `analyzer.js` walks the AST with nested scopes and validates static semantics.
3. `optimizer.js` performs safe constant folding and dead-code elimination.
4. `generator.js` emits readable JavaScript.
5. `compiler.js` exposes the high-level API for each stage and full compilation.
6. `cli.js` exposes stage-specific commands for users and tests.

## Repository structure

```text
.
├── docs
├── examples
├── src
├── test
├── README.md
├── LICENSE
├── package.json
└── package-lock.json
```

## Example programs

- `examples/hello.hex`: simple `whisper` output
- `examples/variables.hex`: declarations and arithmetic
- `examples/functions.hex`: function declaration and call
- `examples/conditionals.hex`: `omen` / `otherwise`
- `examples/loops.hex`: `repeat` loop
- `examples/errors.hex`: intentionally invalid semantic example

## Tests and coverage

```bash
npm test
npm run test:coverage
```

Jest is configured with global 100% coverage thresholds for branches, functions, lines, and statements over compiler source files.

## GitHub Pages docs

The `docs/` folder contains a static GitHub Pages site. After publishing, the site can be viewed at: https://aklmu.github.io/hexlang/

Repository link: https://github.com/AKLMU/hexlang

## Grammar

The HexLang grammar link: [src/grammar.ohm](src/grammar.ohm).

## Generated JavaScript Example

HexLang:

```hex
summon x = 10;
whisper(x + 5);
```

Generated JavaScript:

```js
let x = 10;
console.log(x + 5);
```

## Developer

- Ahamad Aldousari — project developer and maintainer.

## License

HexLang is released under the MIT License.
