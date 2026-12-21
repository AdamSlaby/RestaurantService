package pl.restaurant.employeeservice.api.response;

import lombok.*;
import pl.restaurant.logging.Sensitive;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserDto {
    private String userName;
    @Sensitive
    private String emailId;
    private String password;
    private String firstname;
    private String lastName;
}
