import "jasmine";
import { BadApplicationError } from "../src/errors";
import Lexer from "../src/lexer";
import Parser from "../src/parser";
import {
    AstNode, CCNOT, CNOT, CZ, Double, H, I, M, Qubit, R1, Reset, ResetAll, Rx, Rxx, Ry, Ryy, Rz, Rzz, S, SWAP, T, Use, Str, X, Y, Z
} from "../src/ast";

function parse(source: string): Array<AstNode> {
    return new Parser(new Lexer(source).lex()).parse();
}

const alloc = new Use(new Str("q"), new Qubit("q"));
const alloc2 = new Use(new Str("q2"), new Qubit("q2"));

describe("single-qubit gates", () => {
    [
        {source: "H", gate: () => new H(new Qubit("q"))},
        {source: "X", gate: () => new X(new Qubit("q"))},
        {source: "Y", gate: () => new Y(new Qubit("q"))},
        {source: "Z", gate: () => new Z(new Qubit("q"))},
        {source: "S", gate: () => new S(new Qubit("q"))},
        {source: "T", gate: () => new T(new Qubit("q"))},
        {source: "I", gate: () => new I(new Qubit("q"))},
        {source: "M", gate: () => new M(new Qubit("q"))},
        {source: "Reset", gate: () => new Reset(new Qubit("q"))},
        {source: "ResetAll", gate: () => new ResetAll(new Qubit("q"))},
    ].forEach(({source, gate}) => {
        it(`applies ${source} to an allocated qubit`, () => {
            expect(parse(`use q = Qubit();\n${source}(q);\n`)).toEqual([alloc, gate()]);
        });
    });

    it("maps Measure to the M gate", () => {
        expect(parse("use q = Qubit();\nMeasure(q);\n")).toEqual([alloc, new M(new Qubit("q"))]);
    });

    it("keeps gate applications on distinct qubits distinct", () => {
        expect(parse("use q = Qubit();\nuse q2 = Qubit();\nH(q);\nH(q2);\n")).toEqual([
            alloc, alloc2, new H(new Qubit("q")), new H(new Qubit("q2"))
        ]);
    });
});

describe("two-qubit gates", () => {
    it("applies SWAP in argument order", () => {
        expect(parse("use q = Qubit();\nuse q2 = Qubit();\nSWAP(q, q2);\n")).toEqual([
            alloc, alloc2, new SWAP(new Qubit("q"), new Qubit("q2"))
        ]);
    });

    it("applies CCNOT to three qubits", () => {
        const alloc3 = new Use(new Str("q3"), new Qubit("q3"));
        expect(parse("use q = Qubit();\nuse q2 = Qubit();\nuse q3 = Qubit();\nCCNOT(q, q2, q3);\n")).toEqual([
            alloc, alloc2, alloc3, new CCNOT(new Qubit("q"), new Qubit("q2"), new Qubit("q3"))
        ]);
    });

    it("rejects CCNOT with only two qubits", () => {
        expect(() => parse("use q = Qubit();\nuse q2 = Qubit();\nCCNOT(q, q2);\n")).toThrow(BadApplicationError);
    });

    it("reads Controlled X as CNOT", () => {
        expect(parse("use q = Qubit();\nuse q2 = Qubit();\nControlled X(q, q2);\n")).toEqual([
            alloc, alloc2, new CNOT(new Qubit("q"), new Qubit("q2"))
        ]);
    });

    it("reads Controlled Z as CZ", () => {
        expect(parse("use q = Qubit();\nuse q2 = Qubit();\nControlled Z(q, q2);\n")).toEqual([
            alloc, alloc2, new CZ(new Qubit("q"), new Qubit("q2"))
        ]);
    });
});

describe("rotation gates", () => {
    [
        {source: "Rx", gate: (rads: Double) => new Rx(rads, new Qubit("q"))},
        {source: "Ry", gate: (rads: Double) => new Ry(rads, new Qubit("q"))},
        {source: "Rz", gate: (rads: Double) => new Rz(rads, new Qubit("q"))},
        {source: "R1", gate: (rads: Double) => new R1(rads, new Qubit("q"))},
    ].forEach(({source, gate}) => {
        it(`keeps the angle and target of ${source}`, () => {
            expect(parse(`use q = Qubit();\n${source}(1.5, q);\n`)).toEqual([alloc, gate(new Double(1.5))]);
        });
    });

    [
        {source: "Rxx", gate: (rads: Double) => new Rxx(rads, new Qubit("q"), new Qubit("q2"))},
        {source: "Ryy", gate: (rads: Double) => new Ryy(rads, new Qubit("q"), new Qubit("q2"))},
        {source: "Rzz", gate: (rads: Double) => new Rzz(rads, new Qubit("q"), new Qubit("q2"))},
    ].forEach(({source, gate}) => {
        it(`keeps the angle and both targets of ${source}`, () => {
            expect(parse(`use q = Qubit();\nuse q2 = Qubit();\n${source}(0.25, q, q2);\n`)).toEqual([alloc, alloc2, gate(new Double(0.25))]);
        });
    });
});
