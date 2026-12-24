package pl.restaurant.employeeservice.api.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import jakarta.validation.constraints.NotBlank;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class Credentials {
    @NotBlank(message = "errors.login.usernameRequired")
    private String username;

    @NotBlank(message = "errors.login.passwordRequired")
    private String password;
}
