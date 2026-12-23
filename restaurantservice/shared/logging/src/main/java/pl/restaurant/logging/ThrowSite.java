package pl.restaurant.logging;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

public final class ThrowSite {
    private final List<String> applicationPackages;
    private final List<String> skippedPackages;

    public ThrowSite(Collection<String> applicationPackages, Collection<String> skippedPackages) {
        this.applicationPackages = applicationPackages.stream().map(name -> name + ".").toList();
        this.skippedPackages = skippedPackages.stream().map(name -> name + ".").toList();
    }

    public String of(Throwable failure) {
        List<Throwable> chain = chain(failure);
        for (int i = chain.size() - 1; i >= 0; i--) {
            for (StackTraceElement frame : chain.get(i).getStackTrace()) {
                if (isApplication(frame.getClassName())) {
                    return format(frame);
                }
            }
        }
        StackTraceElement[] rootFrames = chain.getLast().getStackTrace();
        return rootFrames.length == 0 ? null : format(rootFrames[0]);
    }

    public String describe(Throwable failure) {
        String site = of(failure);
        return failure.getClass().getName() + (site == null ? "" : " at " + site);
    }

    private boolean isApplication(String className) {
        return applicationPackages.stream().anyMatch(className::startsWith)
                && skippedPackages.stream().noneMatch(className::startsWith);
    }

    private static List<Throwable> chain(Throwable failure) {
        List<Throwable> chain = new ArrayList<>();
        for (Throwable current = failure; current != null && !chain.contains(current); current = current.getCause()) {
            chain.add(current);
        }
        return chain;
    }

    private static String format(StackTraceElement frame) {
        return frame.getClassName() + "." + frame.getMethodName() + "(" + frame.getFileName() + ":" + frame.getLineNumber() + ")";
    }
}
