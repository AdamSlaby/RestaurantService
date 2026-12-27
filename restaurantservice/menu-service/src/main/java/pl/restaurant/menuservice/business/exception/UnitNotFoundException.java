package pl.restaurant.menuservice.business.exception;

public class UnitNotFoundException extends RuntimeException {
    private final int index;

    public UnitNotFoundException(int index) {
        super("errors.unit.notFound");
        this.index = index;
    }

    public int getIndex() {
        return index;
    }
}
