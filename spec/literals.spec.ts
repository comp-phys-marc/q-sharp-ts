import "jasmine";
import Lexer from "../src/lexer";
import { Token } from "../src/token";

describe("lexer result and Pauli literals", () => {
    const literals: Array<[string, Token]> = [
        ["Zero", Token.Zero],
        ["One", Token.One],
        ["PauliX", Token.PauliX],
        ["PauliY", Token.PauliY],
        ["PauliZ", Token.PauliZ],
    ];
    literals.forEach(([source, token]) => {
        it(`lexes ${source} as a literal`, () => {
            expect(new Lexer(`${source};`).lex()).toEqual([[token], [Token.Semi]]);
        });
    });

    it("keeps other casings as identifiers", () => {
        expect(new Lexer("one;").lex()).toEqual([[Token.Identifier, "one"], [Token.Semi]]);
    });
});
