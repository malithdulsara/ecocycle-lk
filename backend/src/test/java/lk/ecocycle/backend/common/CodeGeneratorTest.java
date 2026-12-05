package lk.ecocycle.backend.common;

import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class CodeGeneratorTest {

    @RepeatedTest(20)
    void codeHasPrefixAndEightReadableCharacters() {
        String code = CodeGenerator.generate("ECO");

        // No 0, O, 1, I or L: they are easy to mix up when read out at a centre
        assertThat(code).matches("ECO-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{8}");
    }

    @Test
    void codesAreRandom() {
        Set<String> codes = new HashSet<>();
        for (int i = 0; i < 1000; i++) {
            codes.add(CodeGenerator.generate("VCH"));
        }

        assertThat(codes).hasSize(1000);
    }
}