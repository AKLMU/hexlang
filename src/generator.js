// Maps HexLang logical operators to their JavaScript equivalents.
const expressionOperators = Object.freeze({ and: '&&', or: '||', not: '!' });

// Produces indentation for readable generated JavaScript.
const pad = (level) => '  '.repeat(level);

// Entry point for JavaScript code generation.
function generate(program) {
  return generateProgram(program);
}

// Emits all top-level statements in order.
function generateProgram(program) {
  return program.statements.map((statement) => generateStatement(statement, 0)).join('\n');
}

// Dispatches statement generation by AST node type.
function generateStatement(statement, level) {
  const handlers = {
    VariableDeclaration: generateVariableDeclaration,
    Assignment: generateAssignment,
    FunctionDeclaration: generateFunctionDeclaration,
    Block: generateBlockStatement,
    IfStatement: generateIfStatement,
    LoopStatement: generateLoopStatement,
    ReturnStatement: generateReturnStatement,
    PrintStatement: generatePrintStatement,
    ExpressionStatement: generateExpressionStatement,
  };
  return handlers[statement.type](statement, level);
}

// Emits a JavaScript let declaration.
function generateVariableDeclaration(statement, level) {
  return `${pad(level)}let ${statement.name} = ${generateExpression(statement.initializer)};`;
}

// Emits an assignment to an existing JavaScript binding.
function generateAssignment(statement, level) {
  return `${pad(level)}${statement.name} = ${generateExpression(statement.expression)};`;
}

// Emits a JavaScript function declaration from a HexLang ritual.
function generateFunctionDeclaration(statement, level) {
  const params = statement.params.map((param) => param.name).join(', ');
  return `${pad(level)}function ${statement.name}(${params}) ${generateBlock(statement.body, level)}`;
}

// Emits a standalone block statement.
function generateBlockStatement(statement, level) {
  return `${pad(level)}${generateBlock(statement, level)}`;
}

// Emits a braced JavaScript block with nested indentation.
function generateBlock(statement, level) {
  const body = statement.statements.map((child) => generateStatement(child, level + 1)).join('\n');
  return body === '' ? '{}' : `{\n${body}\n${pad(level)}}`;
}

// Emits if/else JavaScript from omen/otherwise.
function generateIfStatement(statement, level) {
  const head = `${pad(level)}if (${generateExpression(statement.condition)}) ${generateBlock(
    statement.consequent,
    level
  )}`;
  return statement.alternate === null
    ? head
    : `${head} else ${generateBlock(statement.alternate, level)}`;
}

// Emits a JavaScript while loop for repeat.
function generateLoopStatement(statement, level) {
  return `${pad(level)}while (${generateExpression(statement.condition)}) ${generateBlock(
    statement.body,
    level
  )}`;
}

// Emits a JavaScript return statement with or without a value.
function generateReturnStatement(statement, level) {
  return statement.expression === null
    ? `${pad(level)}return;`
    : `${pad(level)}return ${generateExpression(statement.expression)};`;
}

// Emits console.log for HexLang whisper.
function generatePrintStatement(statement, level) {
  return `${pad(level)}console.log(${statement.args.map(generateExpression).join(', ')});`;
}

// Emits a standalone JavaScript expression statement.
function generateExpressionStatement(statement, level) {
  return `${pad(level)}${generateExpression(statement.expression)};`;
}

// Dispatches expression generation by AST node type.
function generateExpression(expression) {
  const handlers = {
    NumberLiteral: (node) => String(node.value),
    StringLiteral: (node) => JSON.stringify(node.value),
    BooleanLiteral: (node) => String(node.value),
    NullLiteral: () => 'null',
    Identifier: (node) => node.name,
    CallExpression: generateCallExpression,
    UnaryExpression: generateUnaryExpression,
    BinaryExpression: generateBinaryExpression,
  };
  return handlers[expression.type](expression);
}

// Emits a JavaScript function call.
function generateCallExpression(expression) {
  return `${expression.callee}(${expression.args.map(generateExpression).join(', ')})`;
}

// Emits unary expressions, translating not to !.
function generateUnaryExpression(expression) {
  return `${expressionOperators[expression.operator] ?? expression.operator}${generateParenthesized(
    expression.operand
  )}`;
}

// Emits binary expressions, translating and/or to &&/||.
function generateBinaryExpression(expression) {
  const operator = expressionOperators[expression.operator] ?? expression.operator;
  return `${generateParenthesized(expression.left)} ${operator} ${generateParenthesized(expression.right)}`;
}

// Wraps nested binary expressions in parentheses to preserve evaluation order.
function generateParenthesized(expression) {
  const generated = generateExpression(expression);
  return expression.type === 'BinaryExpression' ? `(${generated})` : generated;
}

export { generate, generateExpression };
