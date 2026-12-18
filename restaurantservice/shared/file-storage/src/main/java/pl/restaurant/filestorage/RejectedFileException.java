package pl.restaurant.filestorage;

public class RejectedFileException extends RuntimeException {
    private final RejectionReason reason;

    public RejectedFileException(RejectionReason reason) {
        super("File rejected: " + reason);
        this.reason = reason;
    }

    public RejectionReason reason() {
        return reason;
    }
}
