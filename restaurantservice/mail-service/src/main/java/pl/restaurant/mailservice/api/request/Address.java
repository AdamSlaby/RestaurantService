package pl.restaurant.mailservice.api.request;

import lombok.*;
import pl.restaurant.logging.Sensitive;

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
