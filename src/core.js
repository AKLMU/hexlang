// Shared type names used by the analyzer to describe expression categories.
const TYPES = Object.freeze({
  NUMBER: 'number',
  STRING: 'string',
  BOOLEAN: 'boolean',
  NULL: 'null',
  VOID: 'void',
  UNKNOWN: 'unknown',
});

// Operator groups make semantic validation easier to read and maintain.
const ARITHMETIC_OPERATORS = new Set(['+', '-', '*', '/', '%']);
const COMPARISON_OPERATORS = new Set(['==', '!=', '<', '<=', '>', '>=']);
const LOGICAL_OPERATORS = new Set(['and', 'or']);

// Returns true only when both operands have the same concrete known type.
const isSameKnownType = (left, right) =>
  left !== TYPES.UNKNOWN && right !== TYPES.UNKNOWN && left === right;

export {
  TYPES,
  ARITHMETIC_OPERATORS,
  COMPARISON_OPERATORS,
  LOGICAL_OPERATORS,
  isSameKnownType,
};
