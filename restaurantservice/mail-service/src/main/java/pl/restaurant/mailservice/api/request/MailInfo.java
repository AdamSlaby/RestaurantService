package pl.restaurant.mailservice.api.request;

import pl.restaurant.logging.Sensitive;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MailInfo(
        @NotBlank(message = "errors.name.required")
        @Pattern(regexp = "^(?=.{2,33}$)[\\p{L}\\p{M}]+([ '’-][\\p{L}\\p{M}]+)*$", message = "errors.name.invalid")
        String name,

        @Sensitive
        @NotBlank(message = "errors.email.required")
        @Email(message = "errors.email.invalid")
        @Size(max = 30, message = "errors.email.tooLong")
        String email,

        @Sensitive
        @NotBlank(message = "errors.phone.required")
        @Pattern(regexp = "^(?<!\\w)(\\(?(\\+|00)?48\\)?)?[ -]?\\d{3}[ -]?\\d{3}[ -]?\\d{3}(?!\\w)$",
                message = "errors.phone.invalid")
        String phoneNumber,

        @Sensitive
        @NotBlank(message = "errors.mail.subjectRequired")
        String subject,

        @Sensitive
        @NotBlank(message = "errors.mail.contentRequired")
        String content
) {
}
