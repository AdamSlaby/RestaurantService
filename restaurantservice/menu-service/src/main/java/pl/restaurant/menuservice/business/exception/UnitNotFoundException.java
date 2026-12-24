package pl.restaurant.menuservice.business.exception;

public class UnitNotFoundException extends RuntimeException {
    private final int index;

    public UnitNotFoundException(int index) {
        super("Jednostka o podanym identyfikatorze nie istnieje");
        this.index = index;
    }

    public int getIndex() {
        return index;
    }
}
