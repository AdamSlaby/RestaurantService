package pl.restaurant.mailservice.api.request;

import lombok.*;
import pl.restaurant.logging.Sensitive;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Address {
    @Sensitive
    private String city;
    @Sensitive
    private String street;
    @Sensitive
    private String houseNr;
    @Sensitive
    private String flatNr;
    @Sensitive
    private String postcode;

    @Override
    public String toString() {
        return city + " ul. " + street + " " + houseNr + "/" + flatNr + " " + postcode;
    }
}
