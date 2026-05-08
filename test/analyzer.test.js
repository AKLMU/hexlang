import { parse } from '../src/parser.js';
import { analyze, Scope, analyzeExpression } from '../src/analyzer.js';
import { SemanticError } from '../src/errors.js';
import * as ast from '../src/ast.js';

const check = (source) => analyze(parse(source));
const fail = (source, message) => expect(() => check(source)).toThrow(message);

describe('analyzer', () => {
  test('accepts valid declarations, assignments, scopes, functions, returns, and calls', () => {
    expect(() =>
      check(`
        summon x = 1;
        x = x + 2;
        ritual add(a, b) {
          summon x = a + b;
          omen x > 0 { summon x = 3; whisper(x); }
          omen not false { whisper(-1); } otherwise { whisper(0); }
          offer x;
        }
        summon y = add(1, 2);
        repeat y < 5 { whisper(y); }
      `)
    ).not.toThrow();
  });

  test('rejects use before declaration and redeclaration', () => {
    fail('whisper(x);', 'x must be declared before use');
    fail('summon x = 1; summon x = 2;', 'already declared');
    fail('ritual f() {} ritual f() {}', 'already declared');
  });

  test('rejects invalid assignments', () => {
    fail('x = 1;', 'x must be declared before use');
    fail('ritual f() {} f = 1;', 'cannot be assigned');
  });

  test('checks functions and parameters', () => {
    fail('summon x = 1; x();', 'x is not a ritual');
    fail('missing();', 'missing must be declared before use');
    fail('ritual f(a) {} f(1, 2);', 'expects 1 argument');
    fail('ritual f(a, a) {}', 'duplicate parameter');
    fail('ritual f() {} whisper(f);', 'must be called with parentheses');
  });

  test('checks return placement', () => {
    fail('offer 1;', 'offer can only appear inside a ritual');
    expect(() => check('ritual f() { offer; }')).not.toThrow();
  });

  test('checks operator and condition rules', () => {
    fail('summon x = "a" - "b";', '- left operand must be number-like');
    fail('summon x = 1 and true;', 'and left operand must be boolean-like');
    fail('summon x = "a" < "b";', '< left operand must be number-like');
    fail('summon x = not 1;', 'not operand must be boolean-like');
    fail('summon x = -true;', 'negative operand must be number-like');
    fail('omen 1 { whisper(1); }', 'omen condition must be boolean-like');
    fail('repeat 1 { whisper(1); }', 'repeat condition must be boolean-like');
    fail('repeat "z" { whisper(1); }', 'repeat condition must be boolean-like');
    expect(() => check('summon s = "a" + "b"; summon b = s == "ab";')).not.toThrow();
    expect(() => check('summon b = true or false;')).not.toThrow();
  });

  test('scope helper methods work', () => {
    const parent = new Scope();
    parent.add('x', { kind: 'variable', type: 'number' });
    const child = new Scope(parent);
    expect(parent.containsInCurrentScope('x')).toBe(true);
    expect(child.containsInCurrentScope('x')).toBe(false);
    expect(child.lookup('x').type).toBe('number');
    expect(child.lookup('missing')).toBeNull();
    expect(() => parent.add('x', { kind: 'variable' })).toThrow(SemanticError);
  });

  test('analyzeExpression handles literals directly', () => {
    const scope = new Scope();
    scope.add('mystery', { kind: 'variable' });
    expect(analyzeExpression(ast.numberLiteral(1), scope)).toBe('number');
    expect(analyzeExpression(ast.stringLiteral('x'), scope)).toBe('string');
    expect(analyzeExpression(ast.booleanLiteral(true), scope)).toBe('boolean');
    expect(analyzeExpression(ast.nullLiteral(), scope)).toBe('null');
    expect(analyzeExpression(ast.identifier('mystery'), scope)).toBe('unknown');
  });

  test('analyzeExpression rejects unsupported operators in malformed ASTs', () => {
    const scope = new Scope();
    const expression = ast.binaryExpression('???', ast.numberLiteral(1), ast.numberLiteral(2));
    expect(() => analyzeExpression(expression, scope)).toThrow('Unsupported operator ???');
  });

  test('allows inner scopes to shadow outer bindings', () => {
    expect(() =>
      check(`
        summon value = 1;
        omen true {
          summon value = 2;
          whisper(value);
        }
        whisper(value);
      `)
    ).not.toThrow();
  });

  test('allows equality checks across different known types', () => {
    expect(() => check('summon same = 1 == "1";')).not.toThrow();
    expect(() => check('summon different = false != 0;')).not.toThrow();
  });

  test('analyzeExpression returns boolean for logical and comparison nodes', () => {
    const scope = new Scope();
    expect(
      analyzeExpression(
        ast.binaryExpression('and', ast.booleanLiteral(true), ast.booleanLiteral(false)),
        scope
      )
    ).toBe('boolean');
    expect(
      analyzeExpression(ast.binaryExpression('>=', ast.numberLiteral(2), ast.numberLiteral(1)), scope)
    ).toBe('boolean');
  });

  test('analyzeExpression validates call expressions and returns unknown', () => {
    const scope = new Scope();
    scope.add('invoke', { kind: 'function', params: ['x'] });
    expect(
      analyzeExpression(ast.callExpression('invoke', [ast.numberLiteral(1)]), scope)
    ).toBe('unknown');
    expect(() => analyzeExpression(ast.callExpression('invoke', []), scope)).toThrow('expects 1 argument');
  });
});
