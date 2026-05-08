import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildProgram, execute, main } from '../src/cli.js';

const makeFile = (source) => {
  const file = path.join(os.tmpdir(), `hexlang-${Date.now()}-${Math.random()}.hex`);
  fs.writeFileSync(file, source);
  return file;
};

describe('cli', () => {
  test('parse, analyze, optimize, generate, and compile commands work', () => {
    const file = makeFile('summon x = 1 + 2; whisper(x);');
    const output = [];
    ['parse', 'analyze', 'optimize', 'generate', 'compile'].forEach((command) =>
      execute(command, file, (line) => output.push(line))
    );
    expect(output[0]).toContain('Program');
    expect(output[1]).toBe('HexLang analysis succeeded.');
    expect(output[2]).toContain('NumberLiteral');
    expect(output[3]).toContain('console.log');
    expect(output[4]).toContain('console.log');
  });

  test('run command executes generated JavaScript', () => {
    const file = makeFile('whisper("opened");');
    const originalLog = console.log;
    console.log = () => {};
    try {
      expect(() => execute('run', file, () => {})).not.toThrow();
    } finally {
      console.log = originalLog;
    }
  });

  test('invalid command shows an error', () => {
    const errors = [];
    const program = buildProgram(() => {}, (message) => errors.push(message));
    program.configureOutput({ writeOut: () => {}, writeErr: () => {} });
    program.exitOverride();
    expect(() => program.parse(['node', 'hexlang', 'banish', 'x.hex'])).toThrow();
    expect(errors[0]).toContain('Unknown command');
  });

  test('optimize command prints folded AST JSON', () => {
    const file = makeFile('summon x = 1 + 2;');
    const output = [];
    execute('optimize', file, (line) => output.push(line));
    expect(output[0]).toContain('"value": 3');
  });

  test('generate command emits function JavaScript', () => {
    const file = makeFile('ritual add(a, b) { offer a + b; }');
    const output = [];
    execute('generate', file, (line) => output.push(line));
    expect(output[0]).toContain('function add(a, b)');
  });

  test('analyze command surfaces semantic failures', () => {
    const file = makeFile('whisper(missing);');
    expect(() => execute('analyze', file, () => {})).toThrow('missing must be declared before use');
  });

  test('main sets exit code when command execution fails', () => {
    const file = makeFile('whisper(missing);');
    const originalError = console.error;
    const originalExitCode = process.exitCode;
    const errors = [];
    console.error = (message) => errors.push(String(message));
    process.exitCode = 0;
    try {
      main(['node', 'hexlang', 'analyze', file]);
      expect(process.exitCode).toBe(1);
      expect(errors[0]).toContain('SemanticError');
    } finally {
      console.error = originalError;
      process.exitCode = originalExitCode;
    }
  });
});
