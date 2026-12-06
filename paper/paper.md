---
title: "A TypeScript Parser for the Q# Quantum Programming Language"
tags:
  - quantum computing
  - TypeScript
  - parser
authors:
  - name: Marcus Edwards
    affiliation: 1
affiliations:
  - name: Computing, Mathematics and Physics; University of Portsmouth
    index: 1
date: 2026-12-06
bibliography: biblio.bib
---

# Abstract

We present a TypeScript implementation for parsing the Microsoft
Q# quantum programming language. The package provides a lexer,
recursive-descent parser, and JSON-compatible abstract syntax tree (AST),
allowing the lexical and syntactic stages to be used independently in
JavaScript and TypeScript applications. The parser supports core Q# constructs,
including operations, functions, expressions, gates, rotations, control flow,
qubit allocation, and conjugations. It provides a portable representation of
Q# source code that can enable compilers and static analyzers, as well as
browser-based editors, educational tools, and interoperability experiments.

# Summary

Quantum software is increasingly developed for heterogeneous execution
environments, yet many language toolchains remain tied to particular platforms
or runtimes.
Q# is a high-level language for quantum algorithms, with operations,
functions, classical control flow, and quantum memory management [@Svore_2018].
We present a modular TypeScript parser, complementing work on scalable
quantum-program compilation and analysis such as Quipper and
ScaffCC [@green_quipper_2013; @javadiabhari_scaffcc_2014].

The software lexes Q# source and parses it into a JSON-compatible AST. Both
stages can run independently, enabling applications to inspect, transform,
visualize, or serialize parsed programs. Its modular design lets JavaScript and
TypeScript applications use lexical and syntactic processing separately.

# Statement of Need

Because existing Q# tooling is largely tied to Microsoft's ecosystem, reuse
in portable web applications can be limited. This package provides JavaScript
lexical and syntactic components for downstream compilers and static analyzers,
browser-based editors, educational visualizations, and interoperability tools.
It complements existing TypeScript quantum parsing work, including Qasm-ts and
earlier implementations [@Kim_enabling_2025;
@edwards_three_2023].
The package is intended primarily for downstream tools that consume a
structured Q# AST, including compilers and static analyzers.

# State of the Field

Q# is a strongly typed language for quantum and quantum-classical programs,
with operations, functions, quantum memory management, control flow, and
higher-level gate modifiers and expressions for classical control [@Svore_2018].
This parser focuses on source analysis rather than code generation, as one part
of a broader tradition of quantum programming abstractions
including functional and higher-order approaches dating back to 2004
[@selinger_towards_2004; @green_quipper_2013].

Tools such as PennyLane and Qiskit represent programs at different levels
[@bergholm2022pennylane; @javadi_abhari_quantum_2024], while parsers are
often runtime-specific or unavailable as reusable JavaScript components. This
recursive-descent Q# parser supports source analysis rather than replacing
Microsoft's toolchain or targeting hardware [@microsoftQSharpRepository].

# Software Design

## Lexical Analysis

The lexer tokenizes Q# source into typed keywords, identifiers, numeric and
string literals, operators, delimiters, comments, and ranges. It recognizes
compound operators, including bitwise and logical operator sequences. It also
supplies predicates and convenience methods to distinguish expressions,
parameters, and other token categories, allowing the parser to delegate
constructs without reinterpreting their lexical form.

## Parsing

The recursive-descent parser builds an object-oriented AST. Its top-level
`parseNode()` dispatches constructs to specialized handlers; operation
and function subparsers interpret declarations and references in lexical scope.
This keeps construct-specific parsing separate while preserving the context
needed to interpret declarations and references.

The AST represents clauses, expressions, variables, qubits, operations,
functions, gates, modifiers, conjugations, imports, arrays, ranges, control
flow, parameter lists, and intrinsic and user-defined operators. Nested
expressions contain recursively nested parameters and subexpressions. Each node
also maintains a string representation alongside its structured fields, making
source inspection convenient for language tooling and static
analysis.

The test suite checks lexical boundaries and edge cases, AST invariants, and
expression precedence. Its Q# type model also verifies that nodes represent
the expected language constructs and relationships, making parser behavior
explicit and reproducible. Lexer and parser checks complement examples and
timing measurements by testing each stage's expected behavior.

For example, the following Q# operation declares an output qubit, uses a
`within`/`apply` conjugation, and applies a controlled
`X` operation:

```qsharp
operation ReflectAboutMarked(inputQubits : Qubit[]) : Unit {
    use outputQubit = Qubit();
    within {
        // We initialize the outputQubit to (|0> - |1>) / sqrt(2), so that
        // toggling it results in a (-1) phase.
        X(outputQubit);
        H(outputQubit);
        // Flip the outputQubit for marked states.
        // Here, we get the state with alternating 0s and 1s by using the X
        // operation on every other qubit.
        for q in inputQubits[...2...] {
            X(q);
        }
    } apply {
        Controlled X(inputQubits, outputQubit);
    }
}
```

The following highlights illustrate the corresponding AST structure. Ellipses
mark fields and nested structures that are omitted from this abbreviated view:

```java
// operation (abridged)
{
    "name": "ReflectAboutMarked",
    "nodes": [
        // qubit allocation
        {
            "name": {
                ...
                "val": "outputQubit"
            },
            "qubits": {
                ...
                "name": "outputQubit",
                "length": {
                    ...
                    "val": 1
                }
            }
        },
        // within / apply closure
        {
            "within": [
                // Pauli X gate
                {
                    "target": {
                        ...
                        "id": "outputQubit"
                    }
                },
                ...
                // for loop
                {
                    "variable": {
                        ...
                        "name": "q"
                    },
                    "inside": [
                        // Pauli X gate
                        {
                            "target": {
                                ...
                                "id": "q"
                            }
                        },
                    ],
                    "vals": {
                        ...
                        "vals": [
                            // expression for loop iterable
                            {
                                ...
                                "instance": "inputQubits",
                                "index": {
                                    "repr": "...2...",
                                    ...
                                }
                            }
                        ],
                        "size": 1
                    }
                }
            ],
            ...
        }
    ],
    ...
}
```

The highlighted nodes show how the parser separates the operation's interface
from its executable structure. Qubit allocation, range iteration, gate
applications, and the controlled gate within the conjugation are retained as
distinct, typed AST nodes. This representation preserves nested scope and
source expressions so downstream compilers and static analyzers can traverse
or inspect the program without reimplementing Q# syntax analysis.

## Parser Use

The lexer and parser can be invoked separately or through the exported
functions in `main.ts`. `example.ts` provides an example for
processing source files. This separation allows applications to perform lexical
validation, syntax analysis, AST visualization, or serialization without
requiring a quantum execution backend.

# Evaluation

Local measurements on one Grover search program compared this implementation
with Microsoft's Q# tooling. Lexing took approximately 1.72 ms, parsing
4.76 ms, and the combined workflow 7.60 ms; Microsoft's measurement was 7.29 ms.

| Stage or implementation | Reported time (ms) | Relative difference |
| --- | ---: | --- |
| Presented lexer | 1.72 | --- |
| Presented parser | 4.76 | --- |
| Presented lex-and-parse workflow | 7.60 | 4.3% slower |
| Microsoft Q# tooling | 7.29 | baseline |

Table: Local source-processing measurements for a representative Grover
search program. The relative difference for the presented workflow is
calculated against the reported Microsoft tooling value.

These single-program measurements use different processing pipelines and do
not establish general performance superiority. The difference is insufficient
to support a claim of statistical superiority, and Microsoft's measurement
covers a different pipeline than this package's lex-and-parse workflow, which
measures lexical analysis and parsing only. The
results suggest the TypeScript implementation is practical for interactive,
browser-oriented workloads, as it executes in within 4.3\% of Microsoft's more robust toolchain.


## Correctness and representation trade-offs

Runtime alone does not establish parser quality. The test suite checks lexical
and syntactic behavior, AST structure, and expression precedence; its Q# type
model verifies that nodes and relationships match the language's semantics,
rather than merely producing plausible objects. Independent lexer checks,
structural parser tests, and type-level assertions provide stronger correctness
evidence than timing or examples alone.

The Grover example illustrates allocation, range iteration, nested operations,
and `within`/`apply`, but is only one input; the test suite remains
the primary evidence for tokenization and AST behavior.

The object-oriented, JSON-compatible AST retains rich syntax without depending
on Microsoft's implementation. Nodes expose nested syntax, typed fields, and
language relationships, and consumers can serialize, visualize, or extend them
with semantic information such as symbols, types, ownership, and control flow.
Consumers should define explicitly which annotations accompany serialized fields.

## Discussion

Separating lexing, parsing, and AST construction gives each stage an
independently testable contract: lexing can be checked for exact token streams,
parsing for accepted and rejected syntax, and AST consumers for structural
invariants. It lets browser applications analyze syntax without initializing a
quantum runtime. The structured AST supports downstream type checking, name
resolution, resource validation, and other semantic analyses. This work
demonstrates that a cross-platform JavaScript parser can
preserve substantial Q# structure in a navigable form; it is a source-analysis
component, not a replacement for Microsoft's compiler. Consumers can add
semantic analysis, lowering, or hardware targeting by extending or annotating
the AST, or by maintaining semantic information alongside it.

# Limitations and Future Work

Passing the lexer and parser test suite does not establish full Q# conformance
or validate the implementation against a formal grammar. Without a robust
import system, built-in resolution of external declarations is limited;
variables and identifiers without sufficient lexical context may need
downstream analysis. The AST exposes syntax and typed categories, while name
resolution and full program analysis remain extension points. Consumers can add
resolved symbols, type annotations, ownership information, or diagnostics, and
implement type checking and quantum resource validation on the existing AST.

Future work could add import and symbol analysis or a JavaScript transpiler
for Q\#, OpenQASM [@kim_enabling_2025], QMASM, and Blackbird [@edwards_three_2023]. A portable transpiler could consume the AST
and emit or transform code for each target, enabling browser and Node.js
applications to interoperate without a native compiler dependency. Such a tool
must account for semantic differences: it would map qubit and register models,
gates and modifiers, classical control, measurement, and target-specific
intrinsics, and preserve or reject constructs such as conjugations that lack
direct equivalents. It would test whether the AST supports reversible or lossy
translation, where information is lost, and which constructs need new
intermediate representations.

This could enable hybrid programs that interleave code for different backend
ISAs. A JavaScript AST could combine them into a single JavaScript Quantum
Intermediate Representation (JQIR).

# Research Impact Statement

This project provides a portable, modular TypeScript implementation of Q#
lexical analysis and parsing. It supports core quantum operations and classical
control constructs and exposes parsed programs through a structured AST.
Although not intended to replace the official Microsoft toolchain, it offers
a practical foundation for web-based editors, language experiments,
educational software, and syntax-analysis research. Its immediate
value lies in separable syntax processing and structured reuse in web environments where this 
was previously impossible, not in claims
of compiler equivalence or universal performance superiority.
The package has received over 1000 downloads thus far, and has benefited from community
contributions, indicating that it fills a need and is in use for scientific research.

# AI Usage Disclosure

The first version of this paper and the software package were both written entirely without AI assistance.
AI assistance was used to revise and structure portions of this paper,
including the scientific discussion, evaluation interpretation, limitations,
and future-work sections. The AI helped clarify technical arguments, improve
LaTeX formatting, and assess the wording of claims about parser correctness,
AST extensibility, benchmarking, and interoperability. All technical
information supplied by the author, including the project's implementation
features and test suite, was used to guide these revisions. The author reviewed
and revised the output and remains responsible for the accuracy of the
manuscript and any final technical claims.
