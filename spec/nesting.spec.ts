import "jasmine";
import Lexer from "../src/lexer";
import Parser from "../src/parser";
import { AstNode, Condition, For, Function, H, Int, Plus, Return, Times, X } from "../src/ast";

function parse(source: string): Array<AstNode> {
    return new Parser(new Lexer(source).lex()).parse();
}

describe("nested control flow", () => {
    it("keeps an inner if inside the outer if clause", () => {
        const nodes = parse("use q = Qubit();\nif (1 == 1) {\nif (2 < 3) {\nX(q);\n}\n}\n");
        const outer = nodes[1] as Condition;
        expect(outer.ifClause.length).toEqual(1);
        const inner = outer.ifClause[0] as Condition;
        expect(inner.ifClause.length).toEqual(1);
        expect(inner.ifClause[0] instanceof X).toBeTrue();
    });

    it("keeps an inner for loop inside the outer for loop", () => {
        const nodes = parse("for i in [1, 2] {\nfor j in [3, 4] {\nH(q);\n}\n}\n");
        const outer = nodes[0] as For;
        expect(outer.inside.length).toEqual(1);
        const inner = outer.inside[0] as For;
        expect(inner.variable.name).toEqual("j");
        expect(inner.inside.length).toEqual(1);
        expect(inner.inside[0] instanceof H).toBeTrue();
    });
});

describe("nested function declarations", () => {
    it("keeps an inner function in the body of the outer one", () => {
        const nodes = parse("function Outer() : Unit {\nfunction Inner() : Unit {\nH(q);\n}\n}\n");
        expect(nodes.length).toEqual(1);
        const outer = nodes[0] as Function;
        expect(outer.name).toEqual("Outer");
        expect(outer.nodes.length).toEqual(1);
        const inner = outer.nodes[0] as Function;
        expect(inner instanceof Function).toBeTrue();
        expect(inner.name).toEqual("Inner");
        expect(inner.nodes.length).toEqual(1);
    });
});

describe("expression operand order", () => {
    it("keeps operands and operators in source order for mixed + and *", () => {
        const [ret] = parse("return 2 + 3 * 4;\n") as Array<Return>;
        const elements = (ret as any).expr.elements;
        expect(elements.length).toEqual(5);
        expect(elements[0]).toEqual(new Int(2));
        expect(elements[1]).toEqual(new Plus());
        expect(elements[2]).toEqual(new Int(3));
        expect(elements[3]).toEqual(new Times());
        expect(elements[4]).toEqual(new Int(4));
    });
});
