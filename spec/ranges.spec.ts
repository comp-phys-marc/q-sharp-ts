import "jasmine";
import { Continue, Expression, Int, Range } from "../src/ast";

function expr(...elements: Array<any>): Expression {
    return new Expression(elements);
}

describe("range representations", () => {
    it("renders a closed range", () => {
        expect(new Range(expr(new Int(1)), expr(new Int(5))).repr).toEqual("1..5");
    });

    it("renders a stepped range", () => {
        expect(new Range(expr(new Int(1)), expr(new Int(5)), expr(new Int(2))).repr).toEqual("1..2..5");
    });

    it("renders an open lower bound", () => {
        expect(new Range(new Continue(), expr(new Int(5))).repr).toEqual("...5");
    });

    it("renders an open upper bound", () => {
        expect(new Range(expr(new Int(1)), new Continue()).repr).toEqual("1...");
    });

    it("renders a fully open range", () => {
        expect(new Range(new Continue(), new Continue()).repr).toEqual("...1...");
    });
});
