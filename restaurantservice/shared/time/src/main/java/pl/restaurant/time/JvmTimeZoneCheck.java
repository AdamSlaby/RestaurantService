package pl.restaurant.time;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.ZoneId;
import java.time.ZoneOffset;

public class JvmTimeZoneCheck {
    private static final Logger log = LoggerFactory.getLogger(JvmTimeZoneCheck.class);

    private final ZoneId jvmZone;

    public JvmTimeZoneCheck(ZoneId jvmZone) {
        this.jvmZone = jvmZone;
    }

    public boolean isUtc() {
        return jvmZone.normalized().equals(ZoneOffset.UTC);
    }

    public void warnUnlessUtc() {
        if (!isUtc()) {
            log.warn("The JVM runs in time zone {}, not UTC; start it with -Duser.timezone=UTC", jvmZone);
        }
    }
}
