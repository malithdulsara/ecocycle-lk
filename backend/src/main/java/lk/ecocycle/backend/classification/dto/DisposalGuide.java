package lk.ecocycle.backend.classification.dto;

import java.util.List;

// "Put it in the degradable bin" + a few tips
public record DisposalGuide(String headline, List<String> tips) {
}