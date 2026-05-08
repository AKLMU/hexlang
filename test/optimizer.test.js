import * as ast from '../src/ast.js';
import { parse } from '../src/parser.js';
import { optimize, optimizeNode, foldBinary } from '../src/optimizer.js';

describe('optimizer', () => {
  test('folds constant arithmetic, strings, booleans, comparisons, and unary expressions', () => {
    const optimized = optimize(
      parse(`
        summon a = 2 + 3 * 4;
        summon b = true and false;
        summon c = 10 > 5;
        summon d = "a" + "b";
        summon e = not false;
        summon f = -5;
        summon g = 8 / 2;
        summon h = 8 % 3;
        summon i = 1 == 1;
        summon j = 1 != 2;
        summon k = 1 < 2;
        summon l = 1 <= 1;
        summon m = 2 >= 1;
        summon n = true or false;
      `)
    );
    expect(optimized.statements.map((s) => s.initializer.value)).toEqual([
      14,
      false,
      true,
      'ab',
      true,
      -5,
      4,
      2,
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
  });

  test('removes dead code after return inside a block', () => {
    const optimized = optimize(parse('ritual f() { offer 1; whisper(2); }'));
    expect(optimized.statements[0].body.statements).toHaveLength(1);
  });

  test('simplifies constant if true and false', () => {
    const trueCase = optimize(parse('omen true { whisper(1); } otherwise { whisper(2); }'));
    const falseCase = optimize(parse('omen false { whisper(1); } otherwise { whisper(2); }'));
    const emptyFalse = optimize(parse('omen false { whisper(1); }'));
    expect(trueCase.statements[0].statements[0].args[0].value).toBe(1);
    expect(falseCase.statements[0].statements[0].args[0].value).toBe(2);
    expect(emptyFalse.statements[0].statements).toEqual([]);
  });

  test('removes statically empty loops and keeps possible loops', () => {
    const removed = optimize(parse('repeat false { whisper(1); }'));
    const kept = optimize(parse('repeat true { whisper(1); }'));
    expect(removed.statements[0].type).toBe('Block');
    expect(kept.statements[0].type).toBe('LoopStatement');
  });

  test('optimizes assignments, calls, expressions, and non-foldable operations', () => {
    const optimized = optimize(
      parse(`
        ritual id(x) { offer x; }
        summon a = 1;
        a = id(a);
        id(a);
        summon b = not a;
        summon c = a + 1;
      `)
    );
    expect(optimized.statements[2].expression.type).toBe('CallExpression');
    expect(optimized.statements[3].expression.type).toBe('CallExpression');
    expect(optimized.statements[4].initializer.type).toBe('UnaryExpression');
    expect(optimized.statements[5].initializer.type).toBe('BinaryExpression');
    expect(optimizeNode(ast.identifier('x'))).toEqual(ast.identifier('x'));
  });

  test('optimizes literal identities and preserves unsupported literal unary expressions', () => {
    expect(optimizeNode(ast.numberLiteral(1))).toEqual(ast.numberLiteral(1));
    expect(optimizeNode(ast.stringLiteral('x'))).toEqual(ast.stringLiteral('x'));
    expect(optimizeNode(ast.booleanLiteral(true))).toEqual(ast.booleanLiteral(true));
    expect(optimizeNode(ast.nullLiteral())).toEqual(ast.nullLiteral());
    expect(optimizeNode(ast.unaryExpression('not', ast.numberLiteral(1))).type).toBe('UnaryExpression');
    expect(optimizeNode(ast.returnStatement()).expression).toBeNull();
    expect(optimize(parse('omen 1 == x { whisper(1); }')).statements[0].type).toBe('IfStatement');
  });

  test('foldBinary fallback preserves unsupported operators', () => {
    expect(foldBinary('???', ast.numberLiteral(1), ast.numberLiteral(2))).toBeUndefined();
    expect(optimizeNode(ast.binaryExpression('???', ast.numberLiteral(1), ast.numberLiteral(2))).type).toBe(
      'BinaryExpression'
    );
    expect(foldBinary('+', ast.numberLiteral(1), ast.numberLiteral(2))).toEqual(ast.numberLiteral(3));
    expect(foldBinary('-', ast.numberLiteral(5), ast.numberLiteral(2))).toEqual(ast.numberLiteral(3));
    expect(foldBinary('or', ast.booleanLiteral(false), ast.booleanLiteral(false))).toEqual(
      ast.booleanLiteral(false)
    );
  });

  test('folds string concatenation when either operand is a string', () => {
    expect(foldBinary('+', ast.stringLiteral('hex'), ast.numberLiteral(13))).toEqual(
      ast.stringLiteral('hex13')
    );
    expect(foldBinary('+', ast.numberLiteral(13), ast.stringLiteral('hex'))).toEqual(
      ast.stringLiteral('13hex')
    );
  });

  test('optimizes return expressions recursively', () => {
    const optimized = optimize(parse('ritual f() { offer 2 * 3; }'));
    expect(optimized.statements[0].body.statements[0].expression).toEqual(ast.numberLiteral(6));
  });

  test('optimizes call arguments recursively', () => {
    const optimized = optimize(parse('ritual f(x) {} f(1 + 2);'));
    expect(optimized.statements[1].expression.args[0]).toEqual(ast.numberLiteral(3));
  });

  test('preserves loops whose conditions are not static booleans', () => {
    const optimized = optimize(parse('repeat keepGoing() { whisper(1 + 2); }'));
    expect(optimized.statements[0].type).toBe('LoopStatement');
    expect(optimized.statements[0].body.statements[0].args[0]).toEqual(ast.numberLiteral(3));
  });
});
