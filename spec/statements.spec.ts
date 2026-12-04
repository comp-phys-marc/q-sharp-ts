import "jasmine";
import Lexer from "../src/lexer";
import Parser from "../src/parser";
import { Token } from "../src/token";
import {
    Adjoint, ApplyOperator, Arr, AstNode, BigInt, Bool, Comment, Condition, Conjugation, Continue, Controlled,
    Double, Dummy, Exp, Expression, Fail, For, Function, Geq, GetParam, H, Id, Import, Int, IntType,
    Left, Leq, Less, Let, Mod, More, Mutable, Operation, Or, Pauli, Peq, Meq, Qubit, Range, Result,
    Return, Right, Str, Struct, UnitType, BigIntType, DoubleType, BoolType, StringType, QubitType,
    ResultType, PauliType, RangeType, ArrayType, TupleType, OperationType, FunctionType, Unwrap, Use,
    Variable, While, BitwiseAnd, BitwiseNot, BitwiseOr, BitwiseXor, X
} from "../src/ast";
import {
    BadApplicationError, BadBindingError, BadConditionStructureError, BadConjugationError, BadFunctionNameError,
    BadIteratorError, BadLoopError, BadOperationNameError, BadParameterError, BadUseError
} from "../src/errors";

function parse(source: string): Array<AstNode> {
    return new Parser(new Lexer(source).lex()).parse();
}

function expr(...elements: Array<any>): Expression {
    return new Expression(elements);
}

const hq = new H(new Id("q") as any);

describe("type keywords", () => {
    [
        {source: "Unit", ty: () => new UnitType()},
        {source: "Int", ty: () => new IntType()},
        {source: "BigInt", ty: () => new BigIntType()},
        {source: "Double", ty: () => new DoubleType()},
        {source: "Bool", ty: () => new BoolType()},
        {source: "String", ty: () => new StringType()},
        {source: "Qubit", ty: () => new QubitType()},
        {source: "Result", ty: () => new ResultType()},
        {source: "Pauli", ty: () => new PauliType()},
        {source: "Range", ty: () => new RangeType()},
        {source: "Array", ty: () => new ArrayType()},
        {source: "Tuple", ty: () => new TupleType()},
    ].forEach(({source, ty}) => {
        it(`parses ${source} as a type node`, () => {
            expect(parse(`${source};\n`)).toEqual([ty()]);
        });
    });

    it("parses the struct keyword as a string type node", () => {
        expect(parse("struct;\n")).toEqual([new StringType()]);
    });
});

describe("expressions", () => {
    [
        {source: "2 >= 1", op: () => new Geq()},
        {source: "2 <= 1", op: () => new Leq()},
        {source: "2 > 1", op: () => new More()},
        {source: "2 or 1", op: () => new Or()},
        {source: "2 ^ 3", op: () => new Exp()},
        {source: "5 % 2", op: () => new Mod()},
        {source: "1 <<< 2", op: () => new Left()},
        {source: "4 >>> 1", op: () => new Right()},
        {source: "6 &&& 3", op: () => new BitwiseAnd()},
        {source: "6 ||| 3", op: () => new BitwiseOr()},
        {source: "6 ^^^ 3", op: () => new BitwiseXor()},
        {source: "1 += 2", op: () => new Peq()},
        {source: "1 -= 2", op: () => new Meq()},
    ].forEach(({source, op}) => {
        const operands = source.split(" ");
        it(`keeps both operands of ${source}`, () => {
            expect(parse(`return ${source};\n`)).toEqual([
                new Return(expr(new Int(Number(operands[0])), op(), new Int(Number(operands[2]))))
            ]);
        });
    });

    it("keeps a prefix bitwise negation", () => {
        expect(parse("return ~~~6;\n")).toEqual([new Return(expr(new BitwiseNot(), new Int(6)))]);
    });

    it("keeps an unwrap marker", () => {
        expect(parse("return 1!;\n")).toEqual([new Return(expr(new Int(1), new Unwrap()))]);
    });

    it("keeps a dummy placeholder", () => {
        expect(parse("return _;\n")).toEqual([new Return(expr(new Dummy()))]);
    });

    it("stops an expression at a range token", () => {
        expect(parse("return 1 .. 3;\n")).toEqual([new Return(expr(new Int(1)))]);
    });

    it("keeps a big integer literal beyond the int range", () => {
        expect(parse("let big = 99999999999999999999;\n")).toEqual([
            new Let(expr(new BigInt(1e20)), new Variable("big"))
        ]);
    });

    it("keeps a string literal in a binding", () => {
        expect(parse("let str = \"hi\";\n")).toEqual([
            new Let(expr(new Str(new String("\"hi\"") as any)), new Variable("str"))
        ]);
    });

    it("keeps an array literal with its elements", () => {
        expect(parse("let xs = [1, 2];\n")).toEqual([
            new Let(expr(
                new Arr([expr(new Int(1)), expr(new Int(2))], 2),
                new Int(1)
            ), new Variable("xs"))
        ]);
    });

    it("rejects an unknown name in an expression", () => {
        expect(() => parse("return missing;\n")).toThrow();
    });
});

describe("fail and comments", () => {
    it("keeps the message of a fail statement", () => {
        const msgToken: any = [Token.String, new String("\"boom\"")];
        expect(parse("fail \"boom\";\n")).toEqual([new Fail(new Str(msgToken))]);
    });

    it("keeps comment text as a node", () => {
        expect(parse("// hello\nH(q);\n")).toEqual([new Comment(" hello"), hq]);
    });
});

describe("conditionals", () => {
    it("parses an if without else", () => {
        expect(parse("if 1 < 2 {\nH(q);\n}\n")).toEqual([
            new Condition(expr(new Int(1), new Less(), new Int(2)), [hq])
        ]);
    });

    it("parses an if with an else clause", () => {
        expect(parse("if 1 < 2 {\nH(q);\nelse {\nX(q);\n}\n")).toEqual([
            new Condition(expr(new Int(1), new Less(), new Int(2)), [hq], [new X(new Id("q") as any)])
        ]);
    });

    it("rejects an unterminated else clause", () => {
        expect(() => parse("if true {\nH(q);\nelse {\nX(q);\n")).toThrow(BadConditionStructureError);
    });
});

describe("loops", () => {
    it("iterates a range in a for loop", () => {
        const expected: any = new For([hq], new Range(expr(new Int(1)), expr(new Int(3))), new Variable("idx"));
        expect(parse("for idx in 1..3 {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("iterates a stepped range", () => {
        const expected: any = new For([hq], new Range(expr(new Int(1)), expr(new Int(5)), expr(new Int(2))), new Variable("idx"));
        expect(parse("for idx in 1..2..5 {\nH(q);\n}\nX(q);\n")).toEqual([expected, new X(new Id("q") as any)]);
    });

    it("iterates an open range", () => {
        const expected: any = new For([hq], new Range(expr(new Int(1)), new Continue()), new Variable("idx"));
        expect(parse("for idx in 1... {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("iterates a list of integers", () => {
        const expected: any = new For([hq], [new Int(1), new Int(2), new Int(3)], new Variable("idx"));
        expect(parse("for idx in [1, 2, 3\n] {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("allows blank lines before the closing bracket of an integer list", () => {
        const expected = new For([hq], [new Int(1), new Int(2)], new Variable("idx"));
        expect(parse("for idx in [1, 2\n\n\n] {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("iterates an integer list without a newline before the closing bracket", () => {
        const expected = new For([hq], [new Int(1), new Int(2)], new Variable("i"));
        expect(parse("for i in [1, 2] {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("iterates a range with a reserved gate letter iterator", () => {
        const expected = new For([hq], new Range(expr(new Int(0)), expr(new Int(2))), new Variable("i"));
        expect(parse("for i in 0..2 {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("iterates a list of symbols", () => {
        const expected: any = new For([hq], [new Id("qa"), new Id("qb")] as any, new Variable("idx"));
        expect(parse("import Std;\nfor idx in [qa, qb] {\nH(q);\n}\n")).toEqual([new Import(new Id("Std")), expected]);
    });

    it("supports a dummy iterator", () => {
        const expected: any = new For([hq], new Range(expr(new Int(1)), expr(new Int(2))), new Variable("_"));
        expect(parse("for _ in 1..2 {\nH(q);\n}\n")).toEqual([expected]);
    });

    it("rejects a for loop without an iterator", () => {
        expect(() => parse("for 1 in 1..3 {\n}\n")).toThrow(BadLoopError);
    });

    it("rejects an integer list without a closing bracket", () => {
        expect(() => parse("for idx in [1, 2, 3\n{\nH(q);\n}\n")).toThrow(BadIteratorError);
    });

    it("parses a while loop with its condition", () => {
        const cond = expr(new Bool(true));
        expect(parse("while (true) {\nH(q);\n}\nX(q);\n")).toEqual([
            new While([new Bool(true), hq], cond),
            new X(new Id("q") as any)
        ]);
    });

    it("rejects a while loop without a parenthesized condition", () => {
        expect(() => parse("while true {\nH(q);\n}\n")).toThrow(BadLoopError);
    });

    it("rejects a repeat loop in its current form", () => {
        expect(() => parse("repeat {\nH(q);\n} until true fixup {\nX(q);\n}\n")).toThrow(BadLoopError);
    });
});

describe("conjugations", () => {
    it("parses a within/apply conjugation", () => {
        expect(parse("within {\nH(q);\n} apply {\nX(q);\n}\nH(q);\n")).toEqual([
            new Conjugation([hq], [new X(new Id("q") as any)]),
            hq
        ]);
    });

    it("rejects a within block without apply", () => {
        expect(() => parse("within {\nH(q);\n}\n")).toThrow(BadConjugationError);
    });
});

describe("operations and functions", () => {
    it("parses an empty-parameter operation with a Unit return", () => {
        expect(parse("operation Foo() : Unit {\nH(q);\n}\nX(q);\n")).toEqual([
            new Operation("Foo", [hq], [], [], new UnitType()),
            new X(new Id("q") as any)
        ]);
    });

    it("parses an operation with a typed parameter", () => {
        expect(parse("import Std;\noperation Foo(qb : Qubit) : Unit {\nH(qb);\n}\n")).toEqual([
            new Import(new Id("Std")),
            new Operation("Foo", [new H(new Id("qb") as any)], [[expr(new Id("qb"))]], [], new UnitType())
        ]);
    });

    it("rejects an operation without a name", () => {
        expect(() => parse("operation 1() : Unit {\n}\n")).toThrow(BadOperationNameError);
    });

    it("parses a function with a return type", () => {
        expect(parse("function Bar() : Int {\nreturn 1;\n}\nX(q);\n")).toEqual([
            new Function("Bar", [new Return(expr(new Int(1)))], [], new IntType()),
            new X(new Id("q") as any)
        ]);
    });

    it("rejects a function without a name", () => {
        expect(() => parse("function 1() : Int {\n}\n")).toThrow(BadFunctionNameError);
    });

    it("applies a declared library symbol", () => {
        expect(parse("import Std;\nFoo(1);\n")).toEqual([
            new Import(new Id("Std")),
            new ApplyOperator("Foo", [[expr(new Int(1))]])
        ]);
    });

    it("rejects a non-parameter token in an argument list", () => {
        expect(() => parse("import Std;\nFoo(H);\n")).toThrow(BadParameterError);
    });
});

describe("imports", () => {
    it("imports the standard library by name", () => {
        expect(parse("import Std;\n")).toEqual([new Import(new Id("Std"))]);
    });

    it("imports the Microsoft namespace by name", () => {
        expect(parse("import Microsoft;\n")).toEqual([new Import(new Id("Microsoft"))]);
    });
});

describe("modifiers", () => {
    const alloc = new Use(new Str("q"), new Qubit("q"));

    it("keeps an Adjoint marker before the gate it precedes", () => {
        expect(parse("use q = Qubit();\nAdjoint X(q);\n")).toEqual([
            alloc, new Adjoint(), new X(new Qubit("q"))
        ]);
    });

    it("keeps a Controlled marker on a non-intrinsic target", () => {
        expect(parse("use q = Qubit();\nControlled H(q);\n")).toEqual([alloc, new Controlled()]);
    });
});

describe("qubit registers", () => {
    const regUse = new Use(new Str("reg"), new Qubit("reg", new Int(3)));

    it("indexes a register by integer", () => {
        expect(parse("use reg = Qubit[3];\nH(reg[0]);\n")).toEqual([
            regUse, new H(new GetParam("reg", expr(new Int(0))) as any)
        ]);
    });

    it("indexes a register by a declared variable", () => {
        expect(parse("let n = 2;\nuse reg = Qubit[3];\nH(reg[n]);\n")).toEqual([
            new Let(expr(new Int(2)), new Variable("n")),
            regUse,
            new H(new GetParam("reg", expr(new Variable("n"))) as any)
        ]);
    });

    it("slices a register by a range", () => {
        expect(parse("use reg = Qubit[3];\nH(reg[1..2]);\n")).toEqual([
            regUse, new H(new GetParam("reg", new Range(expr(new Int(1)), expr(new Int(2)))) as any)
        ]);
    });

    it("rejects a non-parameter register size", () => {
        expect(() => parse("use q = Qubit[H];\n")).toThrow(BadParameterError);
    });
});

describe("bindings", () => {
    it("rejects a mutable declaration in its current form", () => {
        expect(() => parse("mutable count = 1;\n")).toThrow(BadBindingError);
    });

    it("rejects a tuple allocation", () => {
        expect(() => parse("import Std;\nuse (qa, qb) = (Qubit(), Qubit[2]);\n")).toThrow();
    });
});
