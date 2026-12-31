import "jasmine";
import Lexer from "../src/lexer";
import { Token } from "../src/token";

describe("lexer input ending in a word", () => {
    it("lexes a trailing identifier", () => {
        expect(new Lexer("qubit1").lex()).toEqual([[Token.Identifier, "qubit1"]]);
    });

    it("lexes a trailing variable reference", () => {
        expect(new Lexer("$name").lex()).toEqual([[Token.String, "$name"]]);
    });
});
