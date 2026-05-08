#!/usr/bin/env node
import fs from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { Command } from 'commander';
import * as compiler from './compiler.js';

// Reads a HexLang source file from disk.
function readSource(file) {
  return fs.readFileSync(file, 'utf8');
}

// Prints AST objects with stable pretty JSON formatting.
function printJson(value, out) {
  out(JSON.stringify(value, null, 2));
}

// Executes one CLI stage against a source file.
function execute(command, file, out = console.log) {
  const source = readSource(file);
  if (command === 'parse') {
    printJson(compiler.parse(source), out);
    return;
  }
  if (command === 'analyze') {
    compiler.analyze(compiler.parse(source));
    out('HexLang analysis succeeded.');
    return;
  }
  if (command === 'optimize') {
    const ast = compiler.parse(source);
    compiler.analyze(ast);
    printJson(compiler.optimize(ast), out);
    return;
  }
  if (command === 'generate' || command === 'compile' || command === 'run') {
    const js = compiler.compile(source);
    if (command === 'run') {
      vm.runInNewContext(js, { console }, { timeout: 1000 });
      return;
    }
    out(js);
  }
}

// Builds the Commander program; injectable output functions keep it testable.
function buildProgram(out = console.log, err = console.error) {
  const program = new Command();
  program
    .name('hexlang')
    .description('HexLang compiler CLI')
    .argument('<command>', 'parse | analyze | optimize | generate | compile | run')
    .argument('<file>', 'HexLang source file')
    .action((command, file) => {
      const commands = new Set(['parse', 'analyze', 'optimize', 'generate', 'compile', 'run']);
      if (!commands.has(command)) {
        err(`Unknown command: ${command}`);
        program.help({ error: true });
      }
      execute(command, file, out);
    });
  return program;
}

// Top-level CLI entry point with consistent error reporting.
function main(argv = process.argv) {
  try {
    buildProgram().parse(argv);
  } catch (error) {
    console.error(error.toString());
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}

export { execute, buildProgram, main };
