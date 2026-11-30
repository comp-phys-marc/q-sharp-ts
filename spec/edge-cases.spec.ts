import "jasmine";
import Lexer from "../src/lexer";
import Parser from "../src/parser";
import { Token } from "../src/token";
import {
    ApplyOperator, Arr, AstNode, Bool, Condition, Conjugation, Continue, Expression, For, Function,
    GetParam, H, Id, Import, Int, Let, Qubit, Range, Return, Rx, Str, UnitType, Use, Variable, X
} from "../src/ast";
import { BadApplicationError, BadIndexError, BadStructError } from "../src/errors";

function parse(source: string): Array<AstNode> {
    return new Parser(new Lexer(source).lex()).parse();
}

function expr(...elements: Array<any>): Expression {
    return new Expression(elements);
}

const hq = new H(new Id("q") as any);

describe("for loop iterator forms", () => {
    it("expands a continued integer list", () => {
        const expected: any = new For(null, [new Int(1), new Int(3), new Int(5), new Int(7), new Int(7)], new Variable("idx"));
        expected.inside = [hq];
        expect(parse("for idx in [1, 3, ..., 7\n] {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("iterates a single symbol", () => {
        const expected: any = new For(null, [new Id("qa")] as any, new Variable("idx"));
        expected.inside = [hq];
        expect(parse("import Std;\nfor idx in qa {\nH(q);\n}\n")).toEqual([new Import(new Id("Std")), expected]);
    });
});

describe("symbol references", () => {
    it("references a field of an instance", () => {
        expect(parse("use q = Qubit();\nH(q.field);\n")).toEqual([
            new Use(new Str("q"), new Qubit("q")),
            new H(new GetParam("q", expr(new Id("field"))) as any)
        ]);
    });

    it("rejects an undeclared register index", () => {
        expect(() => parse("use reg = Qubit[3];\nH(reg[ghost]);\n")).toThrow(BadIndexError);
    });
});

describe("library applications", () => {
    it("binds the result of a library call", () => {
        expect(parse("import Std;\nlet res = Foo(1);\n")).toEqual([
            new Import(new Id("Std")),
            new Let(expr(new ApplyOperator("Foo", [[expr(new Int(1))]])), new Variable("res"))
        ]);
    });

    it("accepts a parenthesized argument", () => {
        expect(parse("import Std;\nFoo((1));\n")).toEqual([
            new Import(new Id("Std")),
            new ApplyOperator("Foo", [[expr(new Int(1))]])
        ]);
    });
});

describe("rotation gates", () => {
    it("rejects a rotation that is missing its angle", () => {
        expect(() => parse("Rx(q);\n")).toThrow(BadApplicationError);
    });

    it("rejects an ising rotation missing its first target", () => {
        expect(() => parse("Rxx(0.5);\n")).toThrow(BadApplicationError);
    });
});

describe("functions without a return type", () => {
    it("defaults the return type to Unit", () => {
        expect(parse("function Bar() {\nreturn 1;\n}\n")).toEqual([
            new Function("Bar", [new Return(expr(new Int(1)))], [], new UnitType())
        ]);
    });
});

describe("conjugations with nested blocks", () => {
    it("keeps a nested conditional inside the within block", () => {
        const cond = new Condition(expr(new Bool(true)), [hq]);
        expect(parse("within {\nif true {\nH(q);\n}\n} apply {\nX(q);\n}\n")).toEqual([
            new Conjugation([cond], [new X(new Id("q") as any)])
        ]);
    });
});

describe("struct field parsing", () => {
    it("rejects a struct body that leaves its values unconsumed", () => {
        const tokens = [
            [Token.Identifier, "field"], [Token.Colon], [Token.Int, 1], [Token.Rcurlbrac]
        ];
        expect(() => new Parser([]).struct(tokens as any, "Pair")).toThrow(BadStructError);
    });
});
