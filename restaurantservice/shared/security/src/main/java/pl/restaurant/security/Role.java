package pl.restaurant.security;

public enum Role {
    MANAGER("manager"), ADMIN("admin"), WAITER("waiter"), COMPUTER("computer");

    private final String name;

    Role(String name) {
        this.name = name;
    }

    @Override
    public String toString() {
        return name;
    }
}
