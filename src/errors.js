class HexLangError extends Error {
  // Stores a compiler-stage-aware error with optional source coordinates.
  constructor(message, stage, location = {}) {
    super(message);
    this.name = this.constructor.name;
    this.stage = stage;
    this.line = location.line ?? null;
    this.column = location.column ?? null;
  }

  // Formats errors consistently for CLI output and tests.
  toString() {
    const place = this.line === null ? '' : ` at ${this.line}:${this.column}`;
    return `${this.name} during ${this.stage}${place}: ${this.message}`;
  }
}

class ParseError extends HexLangError {
  // Represents grammar or tokenization failures raised by the parser stage.
  constructor(message, location = {}) {
    super(message, 'parse', location);
  }
}

class SemanticError extends HexLangError {
  // Represents static semantic rule failures raised by the analyzer stage.
  constructor(message, location = {}) {
    super(message, 'analyze', location);
  }
}

class CompileError extends HexLangError {
  // Represents general pipeline failures that do not belong to a narrower class.
  constructor(message, stage = 'compile', location = {}) {
    super(message, stage, location);
  }
}

export { HexLangError, ParseError, SemanticError, CompileError };
