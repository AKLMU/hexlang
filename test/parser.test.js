import { parse, sourceLocation } from '../src/parser.js';
import { ParseError } from '../src/errors.js';

describe('parser', () => {
  test('parses major syntax features', () => {
    const ast = parse(`
      summon x = 10;
      x = x + 2 * 3;
      whisper("sum", x);
      ritual add(a, b) { offer a + b; }
      summon y = add(1, 2);
      omen y >= 3 and not false { whisper(y); } otherwise { whisper(null); }
      repeat y < 5 { whisper(y); }
    `);
    expect(ast.type).toBe('Program');
    expect(ast.statements.map((s) => s.type)).toEqual([
      'VariableDeclaration',
      'Assignment',
      'PrintStatement',
      'FunctionDeclaration',
      'VariableDeclaration',
      'IfStatement',
      'LoopStatement',
    ]);
  });

  test('parses unary, grouping, void, comments, and expression statements', () => {
    const ast = parse(`
      // line comment
      /* block comment */
      summon x = -(1 + 2);
      summon nothing = void;
      not false;
    `);
    expect(ast.statements[0].initializer.type).toBe('UnaryExpression');
    expect(ast.statements[1].initializer.type).toBe('NullLiteral');
    expect(ast.statements[2].type).toBe('ExpressionStatement');
  });

  test('throws helpful parse errors', () => {
    expect(() => parse('summon = ;')).toThrow(ParseError);
    try {
      parse('summon = ;');
    } catch (error) {
      expect(error.stage).toBe('parse');
      expect(error.line).toBe(1);
      expect(error.column).toBeGreaterThan(1);
      expect(error.toString()).toContain('parse');
    }
  });

  test('computes source locations', () => {
    expect(sourceLocation('a\nbc', 3)).toEqual({ line: 2, column: 2 });
  });

  test('parses empty whisper argument lists', () => {
    const ast = parse('whisper();');
    expect(ast.statements[0].args).toEqual([]);
  });

  test('parses nested call expressions in initializers', () => {
    const ast = parse('summon total = add(double(1), 2);');
    expect(ast.statements[0].initializer.type).toBe('CallExpression');
    expect(ast.statements[0].initializer.args[0].type).toBe('CallExpression');
  });

  test('parses conditionals without otherwise branches', () => {
    const ast = parse('omen true { whisper(1); }');
    expect(ast.statements[0].alternate).toBeNull();
  });

  test('reports multiline parse error positions', () => {
    try {
      parse('summon x = 1;\nomen true {\n whisper(1);\n');
    } catch (error) {
      expect(error).toBeInstanceOf(ParseError);
      expect(error.line).toBe(4);
      expect(error.column).toBe(1);
    }
  });
});
