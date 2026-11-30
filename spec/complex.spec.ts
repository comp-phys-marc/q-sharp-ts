import "jasmine";
import { Complex, ComplexMatrix, parseComplex } from "../src/complex";

describe("Complex.toString", () => {
    it("renders real and positive imaginary parts", () => {
        expect(new Complex(3, 4).toString()).toEqual("3+4j");
    });

    it("renders a negative imaginary part", () => {
        expect(new Complex(3, -4).toString()).toEqual("3-4j");
    });

    it("renders a real-only number", () => {
        expect(new Complex(3).toString()).toEqual("3");
    });

    it("renders an imaginary-only number", () => {
        expect(new Complex(undefined, 4).toString()).toEqual("4j");
    });
});

describe("parseComplex", () => {
    it("parses real and positive imaginary parts", () => {
        const c = parseComplex("3+4j");
        expect(c.real).toEqual(3);
        expect(c.imaginary).toEqual(4);
    });

    it("parses a negative imaginary part", () => {
        const c = parseComplex("3-4j");
        expect(c.real).toEqual(3);
        expect(c.imaginary).toEqual(-4);
    });

    it("parses a negative real and negative imaginary part", () => {
        const c = parseComplex("-3-4j");
        expect(c.real).toEqual(-3);
        expect(c.imaginary).toEqual(-4);
    });

    it("parses a real-only string", () => {
        const c = parseComplex("3");
        expect(c.real).toEqual(3);
    });
});

describe("ComplexMatrix", () => {
    it("stores its rows", () => {
        const rows = [new Complex(1, 0), new Complex(0, 1)];
        expect(new ComplexMatrix(rows).rows).toEqual(rows);
    });
});

describe("Complex with no components", () => {
    it("has no string representation", () => {
        expect(new Complex().toString()).toBeUndefined();
    });
});
