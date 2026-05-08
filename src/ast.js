// Creates the common serializable object shape used by every AST node.
const node = (type, fields) => ({ type, ...fields });

// Program and statement node builders.
const program = (statements) => node('Program', { statements });
const variableDeclaration = (name, initializer) =>
  node('VariableDeclaration', { name, initializer });
const assignment = (name, expression) => node('Assignment', { name, expression });
const functionDeclaration = (name, params, body) =>
  node('FunctionDeclaration', { name, params, body });
const parameter = (name) => node('Parameter', { name });
const block = (statements) => node('Block', { statements });
const ifStatement = (condition, consequent, alternate = null) =>
  node('IfStatement', { condition, consequent, alternate });
const loopStatement = (condition, body) => node('LoopStatement', { condition, body });
const returnStatement = (expression = null) => node('ReturnStatement', { expression });
const printStatement = (args) => node('PrintStatement', { args });
const expressionStatement = (expression) => node('ExpressionStatement', { expression });

// Expression node builders.
const binaryExpression = (operator, left, right) =>
  node('BinaryExpression', { operator, left, right });
const unaryExpression = (operator, operand) => node('UnaryExpression', { operator, operand });
const callExpression = (callee, args) => node('CallExpression', { callee, args });
const identifier = (name) => node('Identifier', { name });

// Literal node builders.
const numberLiteral = (value) => node('NumberLiteral', { value });
const stringLiteral = (value) => node('StringLiteral', { value });
const booleanLiteral = (value) => node('BooleanLiteral', { value });
const nullLiteral = () => node('NullLiteral', { value: null });

export {
  program,
  variableDeclaration,
  assignment,
  functionDeclaration,
  parameter,
  block,
  ifStatement,
  loopStatement,
  returnStatement,
  printStatement,
  expressionStatement,
  binaryExpression,
  unaryExpression,
  callExpression,
  identifier,
  numberLiteral,
  stringLiteral,
  booleanLiteral,
  nullLiteral,
};
