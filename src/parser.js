import fs from 'node:fs';
import * as ohm from 'ohm-js';
import * as ast from './ast.js';
import { ParseError } from './errors.js';

const grammarSource = fs.readFileSync(new URL('./grammar.ohm', import.meta.url), 'utf8');
const grammar = ohm.grammar(grammarSource);

// Converts an optional Ohm node into either a mapped value or a default.
const optional = (node, mapper, fallback) =>
  node.children.length === 0 ? fallback : mapper(node.children[0]);

// Converts comma-separated Ohm list pieces into ordinary JavaScript arrays.
const list = (first, rest, mapper) => [mapper(first), ...rest.children.map(mapper)];

// Computes a 1-based line/column pair from an absolute character offset.
const sourceLocation = (source, index) => {
  const prefix = source.slice(0, index);
  const lines = prefix.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
};

// Semantic actions convert the concrete parse tree produced by Ohm into the
// smaller AST shape consumed by later compiler stages.
const semantics = grammar.createSemantics().addOperation('ast', {
  Program(statements) {
    return ast.program(statements.children.map((statement) => statement.ast()));
  },
  VarDecl(_summon, id, _eq, expression, _semi) {
    return ast.variableDeclaration(id.sourceString, expression.ast());
  },
  Assignment(id, _eq, expression, _semi) {
    return ast.assignment(id.sourceString, expression.ast());
  },
  FuncDecl(_ritual, id, _open, params, _close, body) {
    return ast.functionDeclaration(
      id.sourceString,
      optional(params, (p) => p.ast(), []),
      body.ast()
    );
  },
  Params(first, _commas, rest) {
    return list(first, rest, (id) => ast.parameter(id.sourceString));
  },
  Block(_open, statements, _close) {
    return ast.block(statements.children.map((statement) => statement.ast()));
  },
  IfStmt(_omen, condition, consequent, alternate) {
    return ast.ifStatement(
      condition.ast(),
      consequent.ast(),
      optional(alternate, (node) => node.ast(), null)
    );
  },
  ElsePart(_otherwise, body) {
    return body.ast();
  },
  LoopStmt(_repeat, condition, body) {
    return ast.loopStatement(condition.ast(), body.ast());
  },
  ReturnStmt(_return, expression, _semi) {
    return ast.returnStatement(optional(expression, (node) => node.ast(), null));
  },
  PrintStmt(_chant, _open, args, _close, _semi) {
    return ast.printStatement(optional(args, (node) => node.ast(), []));
  },
  ExprStmt(expression, _semi) {
    return ast.expressionStatement(expression.ast());
  },
  Args(first, _commas, rest) {
    return list(first, rest, (expression) => expression.ast());
  },
  Exp(expression) {
    return expression.ast();
  },
  OrExp_or(left, operator, right) {
    return ast.binaryExpression(operator.sourceString, left.ast(), right.ast());
  },
  OrExp_base(expression) {
    return expression.ast();
  },
  AndExp_and(left, operator, right) {
    return ast.binaryExpression(operator.sourceString, left.ast(), right.ast());
  },
  AndExp_base(expression) {
    return expression.ast();
  },
  EqualityExp_equality(left, operator, right) {
    return ast.binaryExpression(operator.sourceString, left.ast(), right.ast());
  },
  EqualityExp_base(expression) {
    return expression.ast();
  },
  RelExp_relational(left, operator, right) {
    return ast.binaryExpression(operator.sourceString, left.ast(), right.ast());
  },
  RelExp_base(expression) {
    return expression.ast();
  },
  AddExp_additive(left, operator, right) {
    return ast.binaryExpression(operator.sourceString, left.ast(), right.ast());
  },
  AddExp_base(expression) {
    return expression.ast();
  },
  MulExp_multiplicative(left, operator, right) {
    return ast.binaryExpression(operator.sourceString, left.ast(), right.ast());
  },
  MulExp_base(expression) {
    return expression.ast();
  },
  UnaryExp_not(_not, operand) {
    return ast.unaryExpression('not', operand.ast());
  },
  UnaryExp_neg(_minus, operand) {
    return ast.unaryExpression('-', operand.ast());
  },
  UnaryExp_base(expression) {
    return expression.ast();
  },
  Primary_call(id, _open, args, _close) {
    return ast.callExpression(id.sourceString, optional(args, (node) => node.ast(), []));
  },
  Primary_number(number) {
    return ast.numberLiteral(Number(number.sourceString));
  },
  Primary_string(string) {
    return ast.stringLiteral(JSON.parse(string.sourceString));
  },
  Primary_true(_true) {
    return ast.booleanLiteral(true);
  },
  Primary_false(_false) {
    return ast.booleanLiteral(false);
  },
  Primary_null(_null) {
    return ast.nullLiteral();
  },
  Primary_ident(id) {
    return ast.identifier(id.sourceString);
  },
  Primary_parens(_open, expression, _close) {
    return expression.ast();
  },
});

// Parses HexLang source text and throws a ParseError with line/column on failure.
function parse(source) {
  const match = grammar.match(source);
  if (match.failed()) {
    const position = match.getRightmostFailurePosition();
    throw new ParseError(match.message, sourceLocation(source, position));
  }
  return semantics(match).ast();
}

export { parse, grammar, sourceLocation };
