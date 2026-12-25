package pl.restaurant.security;

import org.springframework.security.core.Authentication;

public enum Role {
    MANAGER("manager"), ADMIN("admin"), WAITER("waiter"), COMPUTER("computer");

    private final String name;

    Role(String name) {
        this.name = name;
    }

    public boolean isHeldBy(Authentication caller) {
        return caller != null && caller.getAuthorities().stream()
                .anyMatch(authority -> ("ROLE_" + name).equals(authority.getAuthority()));
    }

    @Override
    public String toString() {
        return name;
    }
}
