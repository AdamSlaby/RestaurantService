package pl.restaurant.menuservice.business.service;

import org.springframework.web.multipart.MultipartFile;

public interface UploadedImages {
    /** Stores the image together with the transaction and gives its key. */
    String store(MultipartFile image);
}
