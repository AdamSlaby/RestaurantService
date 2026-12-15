package pl.restaurant.mailservice.api.request;

import lombok.*;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class Address {
    private String city;
    private String street;
    private String houseNr;
    private String flatNr;
    private String postcode;

    @Override
    public String toString() {
        return city + " ul. " + street + " " + houseNr + "/" + flatNr + " " + postcode;
    }
}
