import * as ast from './ast.js';

// These AST node types are compile-time constants and can be folded safely.
const literalTypes = new Set(['NumberLiteral', 'StringLiteral', 'BooleanLiteral', 'NullLiteral']);
const isLiteral = (node) => literalTypes.has(node.type);

// Short literal constructors keep folding code readable.
const bool = (value) => ast.booleanLiteral(value);
const num = (value) => ast.numberLiteral(value);
const str = (value) => ast.stringLiteral(value);

// Entry point for safe AST optimizations.
function optimize(program) {
  return optimizeNode(program);
}

// Dispatches optimization by AST node type.
function optimizeNode(node) {
  const handlers = {
    Program: optimizeProgram,
    VariableDeclaration: optimizeVariableDeclaration,
    Assignment: optimizeAssignment,
    FunctionDeclaration: optimizeFunctionDeclaration,
    Block: optimizeBlock,
    IfStatement: optimizeIfStatement,
    LoopStatement: optimizeLoopStatement,
    ReturnStatement: optimizeReturnStatement,
    PrintStatement: optimizePrintStatement,
    ExpressionStatement: optimizeExpressionStatement,
    BinaryExpression: optimizeBinaryExpression,
    UnaryExpression: optimizeUnaryExpression,
    CallExpression: optimizeCallExpression,
    Identifier: (n) => n,
    NumberLiteral: (n) => n,
    StringLiteral: (n) => n,
    BooleanLiteral: (n) => n,
    NullLiteral: (n) => n,
  };
  return handlers[node.type](node);
}

// Optimizes a complete Program node.
function optimizeProgram(node) {
  return ast.program(optimizeStatements(node.statements));
}

// Optimizes statements and removes statements after a same-block return.
function optimizeStatements(statements) {
  const optimized = [];
  for (const statement of statements) {
    optimized.push(optimizeNode(statement));
    if (statement.type === 'ReturnStatement') {
      break;
    }
  }
  return optimized;
}

// Optimizes a variable initializer.
function optimizeVariableDeclaration(node) {
  return ast.variableDeclaration(node.name, optimizeNode(node.initializer));
}

// Optimizes the value assigned to an existing variable.
function optimizeAssignment(node) {
  return ast.assignment(node.name, optimizeNode(node.expression));
}

// Optimizes a function body while preserving its name and parameter list.
function optimizeFunctionDeclaration(node) {
  return ast.functionDeclaration(node.name, node.params, optimizeNode(node.body));
}

// Optimizes statements inside a block.
function optimizeBlock(node) {
  return ast.block(optimizeStatements(node.statements));
}

// Simplifies if statements with constant boolean conditions.
function optimizeIfStatement(node) {
  const condition = optimizeNode(node.condition);
  const consequent = optimizeNode(node.consequent);
  const alternate = node.alternate === null ? null : optimizeNode(node.alternate);
  if (condition.type === 'BooleanLiteral') {
    return condition.value ? consequent : alternate ?? ast.block([]);
  }
  return ast.ifStatement(condition, consequent, alternate);
}

// Removes repeat loops whose condition is statically false.
function optimizeLoopStatement(node) {
  const condition = optimizeNode(node.condition);
  const body = optimizeNode(node.body);
  if (condition.type === 'BooleanLiteral' && condition.value === false) {
    return ast.block([]);
  }
  return ast.loopStatement(condition, body);
}

// Optimizes the returned expression, if one is present.
function optimizeReturnStatement(node) {
  return ast.returnStatement(node.expression === null ? null : optimizeNode(node.expression));
}

// Optimizes all whisper arguments.
function optimizePrintStatement(node) {
  return ast.printStatement(node.args.map(optimizeNode));
}

// Optimizes a standalone expression statement.
function optimizeExpressionStatement(node) {
  return ast.expressionStatement(optimizeNode(node.expression));
}

// Optimizes call arguments while preserving the call itself.
function optimizeCallExpression(node) {
  return ast.callExpression(node.callee, node.args.map(optimizeNode));
}

// Folds constant unary expressions such as not false and -5.
function optimizeUnaryExpression(node) {
  const operand = optimizeNode(node.operand);
  if (!isLiteral(operand)) {
    return ast.unaryExpression(node.operator, operand);
  }
  if (node.operator === 'not' && operand.type === 'BooleanLiteral') {
    return bool(!operand.value);
  }
  if (node.operator === '-' && operand.type === 'NumberLiteral') {
    return num(-operand.value);
  }
  return ast.unaryExpression(node.operator, operand);
}

// Folds constant binary expressions and preserves non-constant expressions.
function optimizeBinaryExpression(node) {
  const left = optimizeNode(node.left);
  const right = optimizeNode(node.right);
  if (!isLiteral(left) || !isLiteral(right)) {
    return ast.binaryExpression(node.operator, left, right);
  }
  return foldBinary(node.operator, left, right) ?? ast.binaryExpression(node.operator, left, right);
}

// Evaluates one binary operator when both operands are literal constants.
function foldBinary(operator, left, right) {
  const l = left.value;
  const r = right.value;
  const folds = {
    '+': () => (typeof l === 'string' || typeof r === 'string' ? str(String(l) + String(r)) : num(l + r)),
    '-': () => num(l - r),
    '*': () => num(l * r),
    '/': () => num(l / r),
    '%': () => num(l % r),
    '==': () => bool(l === r),
    '!=': () => bool(l !== r),
    '<': () => bool(l < r),
    '<=': () => bool(l <= r),
    '>': () => bool(l > r),
    '>=': () => bool(l >= r),
    and: () => bool(Boolean(l && r)),
    or: () => bool(Boolean(l || r)),
  };
  return folds[operator]?.();
}

export { optimize, optimizeNode, foldBinary };
