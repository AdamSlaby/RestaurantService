package pl.restaurant.mailservice.api.request;

import pl.restaurant.logging.Sensitive;

public record Address(@Sensitive String city, @Sensitive String street, @Sensitive String houseNr,
                      @Sensitive String flatNr, @Sensitive String postcode) {
    @Override
    public String toString() {
        return city + " ul. " + street + " " + houseNr + "/" + flatNr + " " + postcode;
    }
}
