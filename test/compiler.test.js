import vm from 'node:vm';
import * as compiler from '../src/compiler.js';
import { CompileError, HexLangError, ParseError, SemanticError } from '../src/errors.js';
import { TYPES, isSameKnownType } from '../src/core.js';

describe('compiler', () => {
  test('full pipeline compiles and generated JavaScript runs', () => {
    const js = compiler.compile('summon x = 2 + 3; whisper(x);');
    const output = [];
    vm.runInNewContext(js, { console: { log: (...args) => output.push(args.join(' ')) } });
    expect(js).toContain('let x = 5;');
    expect(output).toEqual(['5']);
  });

  test('can compile without optimization', () => {
    const js = compiler.compile('summon x = 2 + 3;', { optimize: false });
    expect(js).toContain('2 + 3');
  });

  test('invalid syntax and semantics fail at the correct stages', () => {
    expect(() => compiler.compile('summon = ;')).toThrow(/Expected/);
    expect(() => compiler.compile('whisper(x);')).toThrow(/declared before use/);
  });

  test('CompileError and base error formatting are useful', () => {
    const error = new CompileError('broken', 'generate', { line: 2, column: 4 });
    const defaultCompile = new CompileError('plain');
    const base = new HexLangError('base', 'stage');
    const parseError = new ParseError('bad');
    const semanticError = new SemanticError('wrong');
    expect(error.toString()).toBe('CompileError during generate at 2:4: broken');
    expect(defaultCompile.stage).toBe('compile');
    expect(base.toString()).toBe('HexLangError during stage: base');
    expect(parseError.stage).toBe('parse');
    expect(semanticError.stage).toBe('analyze');
  });

  test('core type helper identifies same known types', () => {
    expect(isSameKnownType(TYPES.NUMBER, TYPES.NUMBER)).toBe(true);
    expect(isSameKnownType(TYPES.UNKNOWN, TYPES.NUMBER)).toBe(false);
    expect(isSameKnownType(TYPES.STRING, TYPES.NUMBER)).toBe(false);
  });

  test('re-exports parse, analyze, optimize, and generate helpers', () => {
    const parsed = compiler.parse('summon x = 1;');
    expect(compiler.analyze(parsed)).toBe(parsed);
    expect(compiler.optimize(parsed).type).toBe('Program');
    expect(compiler.generate(parsed)).toContain('let x = 1;');
  });

  test('compile can preserve non-optimized control flow', () => {
    const js = compiler.compile('repeat false { whisper(1); }', { optimize: false });
    expect(js).toContain('while (false)');
  });

  test('compile handles string concatenation programs', () => {
    const js = compiler.compile('summon spell = "hex" + "lang"; whisper(spell);');
    const output = [];
    vm.runInNewContext(js, { console: { log: (...args) => output.push(args.join(' ')) } });
    expect(output).toEqual(['hexlang']);
  });

  test('analyze and optimize produce ASTs that can be generated later', () => {
    const parsed = compiler.parse('summon value = 1 + 2;');
    const analyzed = compiler.analyze(parsed);
    const optimized = compiler.optimize(analyzed);
    expect(compiler.generate(optimized)).toContain('let value = 3;');
  });
});
