import { parse } from './parser.js';
import { analyze } from './analyzer.js';
import { optimize } from './optimizer.js';
import { generate } from './generator.js';

// Runs the full compiler pipeline and returns generated JavaScript.
function compile(source, options = {}) {
  const parsed = parse(source);
  analyze(parsed);
  const ast = options.optimize === false ? parsed : optimize(parsed);
  return generate(ast);
}

export { parse, analyze, optimize, generate, compile };
