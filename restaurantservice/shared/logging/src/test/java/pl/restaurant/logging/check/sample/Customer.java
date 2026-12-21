package pl.restaurant.logging.check.sample;

import pl.restaurant.logging.Sensitive;

public class Customer {
    private static final String TYPE = "customer";
    private String name;
    private String surname;
    private String mealName;
    private String description;
    @Sensitive
    private String email;
    private String phoneNr;
    private String customerIp;
    private String buyerNip;
    private String houseNr;
    private String userName;
}
