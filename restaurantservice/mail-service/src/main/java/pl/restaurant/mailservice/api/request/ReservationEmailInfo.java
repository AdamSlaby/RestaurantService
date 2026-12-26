package pl.restaurant.mailservice.api.request;

import lombok.Builder;
import pl.restaurant.language.Language;
import pl.restaurant.logging.Sensitive;

import java.time.LocalDateTime;
import java.util.List;

@Builder
public record ReservationEmailInfo(Long id, Language language, String restaurantInfo, List<Long> tableIds,
                                   String name, String surname,
                                   @Sensitive String email, @Sensitive String phoneNr, LocalDateTime fromHour,
                                   LocalDateTime toHour) {
    public ReservationEmailInfo {
        language = language == null ? Language.DEFAULT : language;
    }
}
