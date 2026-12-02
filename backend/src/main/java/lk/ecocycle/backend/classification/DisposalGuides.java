package lk.ecocycle.backend.classification;

import lk.ecocycle.backend.classification.dto.DisposalGuide;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

// What to do with each kind of waste (shown under the AI result)
public final class DisposalGuides {

    private static final Map<String, DisposalGuide> BY_WASTE_TYPE = Map.of(
            "ORGANIC", new DisposalGuide(
                    "Put it in the degradable (food and garden) waste bin.",
                    List.of(
                            "Keep it separate from plastic and polythene.",
                            "Drain liquids first. Wrap wet waste in newspaper, not in a polythene bag.",
                            "You can also make compost at home with a compost bin or pit.")),
            "PLASTIC", new DisposalGuide(
                    "Recyclable plastic. Keep it clean and dry for the recycling collection or a centre.",
                    List.of(
                            "Empty and rinse bottles and containers, then let them dry.",
                            "Take off the caps and flatten bottles to save space.",
                            "Put clean polythene bags and wrappers together in one bag.",
                            "Never burn plastic. The smoke is harmful to your family and neighbours.")),
            "PAPER", new DisposalGuide(
                    "Paper and cardboard can be recycled. Keep them dry.",
                    List.of(
                            "Flatten boxes and tie newspapers and books in bundles.",
                            "Wet, oily or food-stained paper (like used food boxes) goes in general waste.",
                            "Remove plastic tape and plastic windows if you can.")),
            "GLASS", new DisposalGuide(
                    "Glass bottles and jars can be recycled.",
                    List.of(
                            "Empty and rinse them. Labels can stay.",
                            "Do not break them. Whole bottles are safer for the collectors.",
                            "Wrap broken glass in thick paper and write \"broken glass\" on it.",
                            "Mirrors, window glass and bulbs are not bottle glass. Ask your council.")),
            "METAL", new DisposalGuide(
                    "Metal cans and tins can be recycled.",
                    List.of(
                            "Rinse cans and tins and squash them if you can.",
                            "Spray cans must be completely empty.",
                            "For large scrap metal, request a special pickup in the app.")),
            "E_WASTE", new DisposalGuide(
                    "E-waste. Never put it in the normal bin.",
                    List.of(
                            "Batteries, phones, chargers and electrical items contain harmful chemicals.",
                            "Bring them to a collection centre or an approved e-waste collection point.",
                            "Keep batteries dry and tape over the ends.",
                            "Delete your personal data from old phones and computers first.")),
            "GENERAL", new DisposalGuide(
                    "General waste. This cannot be recycled.",
                    List.of(
                            "Put it in the general (non-degradable) waste bin and tie the bag well.",
                            "Do not burn waste or throw it into canals or empty land."))
    );

    // Extra advice for some items the model knows, e.g. "battery" or "clothes"
    private static final Map<String, String> ITEM_TIPS = Map.of(
            "battery", "Swollen or leaking batteries can catch fire. Keep them away from heat and children.",
            "clothes", "Clothes that can still be worn can be given to people who need them.",
            "shoes", "Shoes that can still be worn can be given to people who need them.",
            "cardboard", "Large boxes: flatten them first so they take less space.",
            "polythene", "Shopping bags can be used again many times before you recycle them."
    );

    private static final DisposalGuide UNKNOWN = new DisposalGuide(
            "Ask your council how to throw this away.", List.of());

    private DisposalGuides() {
    }

    public static DisposalGuide forType(String wasteTypeCode, String itemLabel) {
        DisposalGuide guide = BY_WASTE_TYPE.getOrDefault(wasteTypeCode, UNKNOWN);
        String itemTip = itemLabel == null ? null : ITEM_TIPS.get(itemLabel.toLowerCase());
        if (itemTip == null) {
            return guide;
        }
        List<String> tips = new ArrayList<>();
        tips.add(itemTip);
        tips.addAll(guide.tips());
        return new DisposalGuide(guide.headline(), tips);
    }
}