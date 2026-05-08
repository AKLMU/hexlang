import { parse } from '../src/parser.js';
import { generate, generateExpression } from '../src/generator.js';
import * as ast from '../src/ast.js';

describe('generator', () => {
  test('generates variables, print statements, functions, calls, conditionals, loops, and returns', () => {
    const js = generate(
      parse(`
        summon x = 1;
        x = x + 1;
        whisper(x);
        ritual add(a, b) { offer a + b; }
        omen x > 0 { whisper(add(x, 2)); } otherwise { whisper(null); }
        repeat y < 5 { whisper(y); }
      `)
    );
    expect(js).toContain('let x = 1;');
    expect(js).toContain('x = x + 1;');
    expect(js).toContain('console.log(x);');
    expect(js).toContain('function add(a, b)');
    expect(js).toContain('if (x > 0)');
    expect(js).toContain('else');
    expect(js).toContain('while (y < 5)');
  });

  test('generates empty blocks, expression statements, unary expressions, and empty return', () => {
    const js = generate(parse('ritual f() { offer; } omen true {} not false;'));
    expect(js).toContain('return;');
    expect(js).toContain('if (true) {}');
    expect(js).toContain('!false;');
  });

  test('generates expression forms directly', () => {
    expect(generateExpression(ast.stringLiteral('x'))).toBe('"x"');
    expect(generateExpression(ast.booleanLiteral(false))).toBe('false');
    expect(generateExpression(ast.nullLiteral())).toBe('null');
    expect(generateExpression(ast.callExpression('f', [ast.numberLiteral(1)]))).toBe('f(1)');
    expect(
      generateExpression(
        ast.binaryExpression('and', ast.booleanLiteral(true), ast.binaryExpression('+', ast.numberLiteral(1), ast.numberLiteral(2)))
      )
    ).toBe('true && (1 + 2)');
    expect(generateExpression(ast.unaryExpression('-', ast.numberLiteral(1)))).toBe('-1');
  });

  test('generates block statements directly', () => {
    expect(generate(ast.program([ast.block([])]))).toBe('{}');
    expect(ast.ifStatement(ast.booleanLiteral(true), ast.block([])).alternate).toBeNull();
  });

  test('generates nested binary expressions inside call arguments', () => {
    expect(
      generateExpression(
        ast.callExpression('invoke', [ast.binaryExpression('+', ast.numberLiteral(1), ast.numberLiteral(2))])
      )
    ).toBe('invoke(1 + 2)');
  });

  test('generates multi-argument whisper output', () => {
    const js = generate(parse('whisper("hex", 13, true);'));
    expect(js).toBe('console.log("hex", 13, true);');
  });

  test('preserves grouping for unary expressions applied to binary operands', () => {
    expect(
      generateExpression(ast.unaryExpression('not', ast.binaryExpression('and', ast.identifier('a'), ast.identifier('b'))))
    ).toBe('!(a && b)');
  });
});
