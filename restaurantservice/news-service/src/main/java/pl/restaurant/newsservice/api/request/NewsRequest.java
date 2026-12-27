package pl.restaurant.newsservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class NewsRequest {
    @NotNull(message = "errors.employee.required")
    private Long employeeId;

    private MultipartFile image;

    @NotBlank(message = "errors.news.titleRequired")
    @Size(max = 200, message = "errors.news.titleTooLong")
    private String title;

    @NotBlank(message = "errors.news.contentRequired")
    @Size(max = 2500, message = "errors.news.contentTooLong")
    private String content;
}
