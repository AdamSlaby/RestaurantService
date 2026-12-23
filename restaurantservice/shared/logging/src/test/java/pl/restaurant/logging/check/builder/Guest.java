package pl.restaurant.logging.check.builder;

import pl.restaurant.logging.Sensitive;

public class Guest {
    @Sensitive
    private final String email;

    private Guest(String email) {
        this.email = email;
    }

    public static GuestBuilder builder() {
        return new GuestBuilder();
    }

    public String getEmail() {
        return email;
    }

    public static class GuestBuilder {
        private String email;

        public GuestBuilder email(String email) {
            this.email = email;
            return this;
        }

        public Guest build() {
            return new Guest(email);
        }
    }

    public static class Contact {
        private String phoneNr;

        public String getPhoneNr() {
            return phoneNr;
        }
    }
}
