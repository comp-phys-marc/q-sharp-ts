import "jasmine";
import Lexer from "../src/lexer";
import Parser from "../src/parser";
import { Token } from "../src/token";
import {
    And, ApplyOperator, Arr, Bool, Borrow, Double, Ex, Expression, FunctionType, GetParam,
    Int, Let, Mutable, OperationType, Pauli, Paulis, Qubit, Range, Result, Str, Struct,
    UnitType, Use, Variable
} from "../src/ast";
import { Complex, ComplexMatrix } from "../src/complex";
import {
    BadApplicationError, BadArgumentError, BadIntError, BadStructError, UninitializedVariableError
} from "../src/errors";

function parse(source: string) {
    return new Parser(new Lexer(source).lex()).parse();
}

function expr(...elements: Array<any>): Expression {
    return new Expression(elements);
}

describe("parseNode literal dispatch", () => {
    it("reads a Zero token as a false result", () => {
        expect(new Parser([]).parseNode([[Token.Zero]] as any)).toEqual([new Result(false)]);
    });

    it("reads a One token as a true result", () => {
        expect(new Parser([]).parseNode([[Token.One]] as any)).toEqual([new Result(true)]);
    });

    it("reads an AND token as a conjunction node", () => {
        expect(new Parser([]).parseNode([[Token.AND]] as any)).toEqual([new And()]);
    });

    it("reads an Exp token as an exponentiation node", () => {
        expect(new Parser([]).parseNode([[Token.Ex]] as any)).toEqual([new Ex()]);
    });

    it("reads an Operation type token as an operation type", () => {
        expect(new Parser([]).parseNode([[Token.OperationType]] as any)).toEqual([new OperationType()]);
    });

    it("reads a Function type token as a function type", () => {
        expect(new Parser([]).parseNode([[Token.FunctionType]] as any)).toEqual([new FunctionType()]);
    });

    [
        {token: Token.PauliX, val: Paulis.PauliX},
        {token: Token.PauliY, val: Paulis.PauliY},
        {token: Token.PauliZ, val: Paulis.PauliZ},
    ].forEach(({token, val}) => {
        it(`reads Pauli token ${token} as the matching basis`, () => {
            expect(new Parser([]).parseNode([[token]] as any)).toEqual([new Pauli(val)]);
        });
    });
});

describe("unitary matrix parsing", () => {
    it("parses an empty matrix", () => {
        expect(new Parser([]).unitary([[Token.Rsqbrac]] as any)).toEqual([new ComplexMatrix([])]);
    });

    it("parses a single-entry matrix", () => {
        expect(new Parser([]).unitary([[Token.Int, 5], [Token.Rsqbrac]] as any)).toEqual([
            new ComplexMatrix([new Complex(5, undefined)])
        ]);
    });

    it("parses a complex entry written as 1+2j", () => {
        expect(new Parser([]).unitary([
            [Token.Int, 1], [Token.Plus], [Token.Int, 2], [Token.Identifier, "j"], [Token.Rsqbrac]
        ] as any)).toEqual([new ComplexMatrix([new Complex(1, 2)])]);
    });

    it("parses several comma-separated entries", () => {
        expect(new Parser([]).unitary([
            [Token.Int, 3], [Token.Comma], [Token.Int, 4], [Token.Rsqbrac]
        ] as any)).toEqual([new ComplexMatrix([new Complex(3, undefined), new Complex(4, undefined)])]);
    });
});

describe("struct parsing", () => {
    it("parses an empty struct body", () => {
        expect(new Parser([]).struct([[Token.Rcurlbrac]] as any, "Pair")).toEqual([new Struct([], [])]);
    });

    it("rejects a struct field without a colon", () => {
        const tokens = [[Token.Identifier, "field"], [Token.Int, 1], [Token.Rcurlbrac]];
        expect(() => new Parser([]).struct(tokens as any, "Pair")).toThrow(BadStructError);
    });


});

describe("mutable handler", () => {
    it("builds a mutable node from let-shaped tokens", () => {
        const tokens = new Lexer("let count = 1;\n").lex();
        expect(new Parser([]).mutable(tokens as any)).toEqual([
            new Mutable(expr(new Int(1)), new Variable("count"))
        ]);
    });
});

describe("borrow handler", () => {
    it("converts a use into a borrow", () => {
        const tokens = new Lexer("q = Qubit();\n").lex();
        expect(new Parser([]).borrow(tokens as any)).toEqual([
            new Borrow(new Str("q"), new Qubit("q"))
        ]);
    });
});

describe("variable type lookup", () => {
    it("throws for an undeclared variable", () => {
        expect(() => new Parser([]).variableType(new Variable("ghost"))).toThrow(UninitializedVariableError);
    });

    it("finds a declared variable", () => {
        const parser = new Parser([]);
        parser.variables.push(new Variable("count"));
        expect(parser.variableType(new Variable("count"))).toBeUndefined();
    });
});

describe("register index parsing", () => {
    it("rejects a non-integer index", () => {
        const tokens = [[Token.Lsqbrac], [Token.Identifier, "idx"]];
        expect(() => new Parser([]).matchIndex(tokens as any)).toThrow(BadArgumentError);
    });

    it("rejects an unterminated index", () => {
        const tokens = [[Token.Lsqbrac], [Token.Int, 1], [Token.Comma]];
        expect(() => new Parser([]).matchIndex(tokens as any)).toThrow(BadArgumentError);
    });

    it("reads indexed and bare registers", () => {
        const tokens = [
            [Token.Identifier, "qa"], [Token.Lsqbrac], [Token.Int, 2], [Token.Rsqbrac],
            [Token.Comma], [Token.Identifier, "qb"], [Token.Newline]
        ];
        expect(new Parser([]).matchIndexList(tokens as any)).toEqual([
            new Qubit("qa", new Int(1)), new Qubit("qb", new Int(1))
        ]);
    });
});

describe("integer matching", () => {
    it("rejects a non-integer token", () => {
        expect(() => new Parser([]).matchInt([[Token.Double, 1.5]] as any)).toThrow(BadIntError);
    });
});

describe("application handler", () => {
    it("rejects a call without parentheses", () => {
        const tokens = new Lexer("Foo;\n").lex();
        expect(() => new Parser([]).application(tokens as any)).toThrow(BadApplicationError);
    });
});
