import { SemanticError } from './errors.js';
import { TYPES, ARITHMETIC_OPERATORS, COMPARISON_OPERATORS, LOGICAL_OPERATORS } from './core.js';

class Scope {
  // Creates a lexical scope that can delegate name lookup to a parent scope.
  constructor(parent = null) {
    this.parent = parent;
    this.symbols = new Map();
  }

  // Checks whether a name exists only in this exact scope.
  containsInCurrentScope(name) {
    return this.symbols.has(name);
  }

  // Adds a name and rejects redeclaration in the same scope.
  add(name, entity) {
    if (this.containsInCurrentScope(name)) {
      throw new SemanticError(`${name} is already declared in this scope`);
    }
    this.symbols.set(name, entity);
    return entity;
  }

  // Searches this scope first, then walks outward through parent scopes.
  lookup(name) {
    return this.symbols.get(name) ?? this.parent?.lookup(name) ?? null;
  }
}

// Raises a semantic error; keeps call sites compact and readable.
const fail = (message) => {
  throw new SemanticError(message);
};

// Looks up a name and produces the language's declaration-before-use error.
const requireDeclared = (scope, name) => scope.lookup(name) ?? fail(`${name} must be declared before use`);

// Unknown types are allowed when static analysis cannot safely infer more.
const allowUnknown = (type) => type === TYPES.UNKNOWN;
const isNumeric = (type) => type === TYPES.NUMBER || allowUnknown(type);
const isBoolean = (type) => type === TYPES.BOOLEAN || allowUnknown(type);
const isString = (type) => type === TYPES.STRING || allowUnknown(type);

// Entry point for semantic analysis over a complete Program node.
function analyze(program) {
  const scope = new Scope();
  analyzeStatements(program.statements, scope, false);
  return program;
}

// Analyzes a list of statements in sequence within one scope.
function analyzeStatements(statements, scope, insideFunction) {
  statements.forEach((statement) => analyzeStatement(statement, scope, insideFunction));
}

// Dispatches statement analysis by AST node type.
function analyzeStatement(statement, scope, insideFunction) {
  const handlers = {
    VariableDeclaration: analyzeVariableDeclaration,
    Assignment: analyzeAssignment,
    FunctionDeclaration: analyzeFunctionDeclaration,
    Block: analyzeBlock,
    IfStatement: analyzeIfStatement,
    LoopStatement: analyzeLoopStatement,
    ReturnStatement: analyzeReturnStatement,
    PrintStatement: analyzePrintStatement,
    ExpressionStatement: analyzeExpressionStatement,
  };
  return handlers[statement.type](statement, scope, insideFunction);
}

// Checks an initializer, then declares the variable in the current scope.
function analyzeVariableDeclaration(statement, scope) {
  const type = analyzeExpression(statement.initializer, scope);
  scope.add(statement.name, { kind: 'variable', type });
}

// Checks that assignment targets already exist and are mutable variables.
function analyzeAssignment(statement, scope) {
  const entity = requireDeclared(scope, statement.name);
  if (entity.kind === 'function') {
    fail(`${statement.name} is a function and cannot be assigned`);
  }
  entity.type = analyzeExpression(statement.expression, scope);
}

// Declares a function, validates unique parameters, and analyzes its body in a function scope.
function analyzeFunctionDeclaration(statement, scope) {
  const names = statement.params.map((param) => param.name);
  const uniqueNames = new Set(names);
  if (uniqueNames.size !== names.length) {
    fail(`Function ${statement.name} has duplicate parameter names`);
  }
  scope.add(statement.name, { kind: 'function', params: names });
  const functionScope = new Scope(scope);
  statement.params.forEach((param) => functionScope.add(param.name, { kind: 'parameter', type: TYPES.UNKNOWN }));
  analyzeStatements(statement.body.statements, functionScope, true);
}

// Analyzes a block in a new child scope so local declarations do not leak out.
function analyzeBlock(statement, scope, insideFunction) {
  analyzeStatements(statement.statements, new Scope(scope), insideFunction);
}

// Validates an omen condition and analyzes each branch in its own block scope.
function analyzeIfStatement(statement, scope, insideFunction) {
  requireBooleanLike(analyzeExpression(statement.condition, scope), 'omen condition');
  analyzeBlock(statement.consequent, scope, insideFunction);
  if (statement.alternate !== null) {
    analyzeBlock(statement.alternate, scope, insideFunction);
  }
}

// Validates a repeat while-loop condition and analyzes its body in a block scope.
function analyzeLoopStatement(statement, scope, insideFunction) {
  requireBooleanLike(analyzeExpression(statement.condition, scope), 'repeat condition');
  analyzeBlock(statement.body, scope, insideFunction);
}

// Ensures offer appears only inside rituals and analyzes the returned expression.
function analyzeReturnStatement(statement, scope, insideFunction) {
  if (!insideFunction) {
    fail('offer can only appear inside a ritual');
  }
  if (statement.expression !== null) {
    analyzeExpression(statement.expression, scope);
  }
}

// Checks every expression passed to whisper.
function analyzePrintStatement(statement, scope) {
  statement.args.forEach((expression) => analyzeExpression(expression, scope));
}

// Allows standalone function calls or expressions while still validating them.
function analyzeExpressionStatement(statement, scope) {
  analyzeExpression(statement.expression, scope);
}

// Dispatches expression analysis and returns the inferred expression type.
function analyzeExpression(expression, scope) {
  const handlers = {
    NumberLiteral: () => TYPES.NUMBER,
    StringLiteral: () => TYPES.STRING,
    BooleanLiteral: () => TYPES.BOOLEAN,
    NullLiteral: () => TYPES.NULL,
    Identifier: analyzeIdentifier,
    CallExpression: analyzeCallExpression,
    UnaryExpression: analyzeUnaryExpression,
    BinaryExpression: analyzeBinaryExpression,
  };
  return handlers[expression.type](expression, scope);
}

// Resolves identifiers and prevents using function names as plain values.
function analyzeIdentifier(expression, scope) {
  const entity = requireDeclared(scope, expression.name);
  if (entity.kind === 'function') {
    fail(`${expression.name} is a ritual and must be called with parentheses`);
  }
  return entity.type ?? TYPES.UNKNOWN;
}

// Checks that a call targets a declared function and has the correct arity.
function analyzeCallExpression(expression, scope) {
  const entity = requireDeclared(scope, expression.callee);
  if (entity.kind !== 'function') {
    fail(`${expression.callee} is not a ritual`);
  }
  if (entity.params.length !== expression.args.length) {
    fail(`${expression.callee} expects ${entity.params.length} argument(s) but got ${expression.args.length}`);
  }
  expression.args.forEach((argument) => analyzeExpression(argument, scope));
  return TYPES.UNKNOWN;
}

// Validates unary operator operand categories and returns the result type.
function analyzeUnaryExpression(expression, scope) {
  const operandType = analyzeExpression(expression.operand, scope);
  if (expression.operator === 'not') {
    requireBooleanLike(operandType, 'not operand');
    return TYPES.BOOLEAN;
  }
  requireNumberLike(operandType, 'negative operand');
  return TYPES.NUMBER;
}

// Validates binary operator operand categories and returns the result type.
function analyzeBinaryExpression(expression, scope) {
  const left = analyzeExpression(expression.left, scope);
  const right = analyzeExpression(expression.right, scope);
  const operator = expression.operator;
  if (LOGICAL_OPERATORS.has(operator)) {
    requireBooleanLike(left, `${operator} left operand`);
    requireBooleanLike(right, `${operator} right operand`);
    return TYPES.BOOLEAN;
  }
  if (ARITHMETIC_OPERATORS.has(operator)) {
    return analyzeArithmetic(operator, left, right);
  }
  if (COMPARISON_OPERATORS.has(operator)) {
    return analyzeComparison(operator, left, right);
  }
  fail(`Unsupported operator ${operator}`);
}

// Handles arithmetic operators, including string concatenation for plus.
function analyzeArithmetic(operator, left, right) {
  if (operator === '+' && isString(left) && isString(right)) {
    return left === TYPES.STRING || right === TYPES.STRING ? TYPES.STRING : TYPES.UNKNOWN;
  }
  requireNumberLike(left, `${operator} left operand`);
  requireNumberLike(right, `${operator} right operand`);
  return TYPES.NUMBER;
}

// Handles equality and ordering comparisons.
function analyzeComparison(operator, left, right) {
  if (operator === '==' || operator === '!=') {
    return TYPES.BOOLEAN;
  }
  requireNumberLike(left, `${operator} left operand`);
  requireNumberLike(right, `${operator} right operand`);
  return TYPES.BOOLEAN;
}

// Enforces boolean-like operands for conditions and logical operations.
function requireBooleanLike(type, label) {
  if (!isBoolean(type)) {
    fail(`${label} must be boolean-like`);
  }
}

// Enforces number-like operands for arithmetic and numeric comparisons.
function requireNumberLike(type, label) {
  if (!isNumeric(type)) {
    fail(`${label} must be number-like`);
  }
}

export { analyze, Scope, analyzeExpression };
