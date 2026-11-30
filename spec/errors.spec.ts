import "jasmine";
import {
    BadArgumentError, BadParameterError, BadBindingError, WrongQuoteError, BadFunctionError,
    BadFunctionNameError, BadOperationNameError, BadConjugationError, BadIteratorError, BadIntError,
    BadArrayError, BadLoopError, BadConditionStructureError, BadIndexError, BadUseFunctionError,
    UndeclaredQubitError, UndeclaredVariableError, BadDeclarationError, BadChainError, BadPinError,
    BadEquivalenceError, BadImportError, BadFormatError, BadIdentifierError, UninitializedInstanceError,
    MixedTypesError, UninitializedVariableError, UnsupportedTypeError, BadStructError, BadUseError,
    BadApplicationError
} from "../src/errors";

describe("error classes", () => {
    const classes = [
        ["BadArgumentError", BadArgumentError],
        ["BadParameterError", BadParameterError],
        ["BadBindingError", BadBindingError],
        ["WrongQuoteError", WrongQuoteError],
        ["BadFunctionError", BadFunctionError],
        ["BadFunctionNameError", BadFunctionNameError],
        ["BadOperationNameError", BadOperationNameError],
        ["BadConjugationError", BadConjugationError],
        ["BadIteratorError", BadIteratorError],
        ["BadIntError", BadIntError],
        ["BadArrayError", BadArrayError],
        ["BadLoopError", BadLoopError],
        ["BadConditionStructureError", BadConditionStructureError],
        ["BadIndexError", BadIndexError],
        ["BadUseFunctionError", BadUseFunctionError],
        ["UndeclaredQubitError", UndeclaredQubitError],
        ["UndeclaredVariableError", UndeclaredVariableError],
        ["BadDeclarationError", BadDeclarationError],
        ["BadChainError", BadChainError],
        ["BadPinError", BadPinError],
        ["BadEquivalenceError", BadEquivalenceError],
        ["BadImportError", BadImportError],
        ["BadFormatError", BadFormatError],
        ["BadIdentifierError", BadIdentifierError],
        ["UninitializedInstanceError", UninitializedInstanceError],
        ["MixedTypesError", MixedTypesError],
        ["UninitializedVariableError", UninitializedVariableError],
        ["UnsupportedTypeError", UnsupportedTypeError],
        ["BadStructError", BadStructError],
        ["BadUseError", BadUseError],
        ["BadApplicationError", BadApplicationError],
    ];

    classes.forEach(([expectedName, ctor]) => {
        it(`${expectedName} is an Error with its own name`, () => {
            const err = new (ctor as any)("something went wrong");
            expect(err).toBeInstanceOf(Error);
            expect(err.name).toEqual(expectedName as string);
            expect(err.message).toEqual("something went wrong");
        });
    });

    it("error classes are distinguishable with instanceof", () => {
        expect(new BadUseError()).toBeInstanceOf(BadUseError);
        expect(new BadUseError()).not.toBeInstanceOf(BadIndexError);
    });
});
