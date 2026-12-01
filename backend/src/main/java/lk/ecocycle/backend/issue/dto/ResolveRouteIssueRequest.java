package lk.ecocycle.backend.issue.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Council officer: what was done about it (the driver sees this note)
public record ResolveRouteIssueRequest(
        @NotBlank(message = "Write what was done")
        @Size(max = 500)
        String note
) {
}