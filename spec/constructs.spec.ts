import "jasmine";
import Lexer from "../src/lexer";
import Parser from "../src/parser";
import {
    AstNode, Function, Operation
} from "../src/ast";
import { BadLoopError, BadUseError } from "../src/errors";

function parse(source: string): Array<AstNode> {
    return new Parser(new Lexer(source).lex()).parse();
}

describe("qubit allocation", () => {
    it("rejects a non-qubit allocation", () => {
        expect(() => parse("use q = 5;\n")).toThrow(BadUseError);
    });
});

describe("repeat-until-fixup loops", () => {
    it("rejects a repeat loop without an until clause", () => {
        expect(() => parse("use q = Qubit();\nrepeat { X(q); }\n")).toThrow(BadLoopError);
    });
});

describe("custom operations and functions", () => {
    it("parses an operation declaration and stores it as a callable", () => {
        const parser = new Parser(new Lexer("operation Bell() : Unit { use q = Qubit(); H(q); }\n").lex());
        const nodes = parser.parse();
        expect(nodes.length).toEqual(1);
        const op = nodes[0];
        expect(op).toBeInstanceOf(Operation);
        expect((op as Operation).name).toEqual("Bell");
        expect((op as Operation).nodes.length).toEqual(1);
        expect(parser.libraries).toContain("Bell");
    });

    it("parses a function declaration with a return type", () => {
        const nodes = parse("function Twice() : Int { return 4; }\n");
        expect(nodes.length).toEqual(1);
        const fn = nodes[0];
        expect(fn).toBeInstanceOf(Function);
        expect((fn as Function).name).toEqual("Twice");
    });
});
