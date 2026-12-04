import "jasmine";
import Lexer from "../src/lexer";
import { Token } from "../src/token";

describe("lexer operators", () => {
    const cases: Array<[string, Token]> = [
        ["?", Token.IfTurnary],
        ["|", Token.ElseTurnary],
        ["->", Token.FunctionLambda],
        ["=>", Token.OperationLambda],
        ["w\\", Token.With],
        ["'", Token.SingleQuote],
        ["<-", Token.Assign],
        ["<=", Token.Leq],
        ["<", Token.Less],
        ["!=", Token.Neq],
        ["!", Token.Unwrap],
        ["==", Token.Eq],
    ];

    cases.forEach(([source, token]) => {
        it(`lexes ${JSON.stringify(source)}`, () => {
            expect(new Lexer(source).lex()[0][0]).toEqual(token);
        });
    });

    describe("lexer brackets", () => {
        it("lexes opening and closing parentheses as distinct tokens", () => {
            expect(new Lexer("(1)").lex().map(([token]) => token)).toEqual([
                Token.Lbrac,
                Token.Int,
                Token.Rbrac
            ]);
        });
    });
});
