package pl.restaurant.menuservice.business.service;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import pl.restaurant.filestorage.FileStorageException;
import pl.restaurant.filestorage.ImageStore;
import pl.restaurant.filestorage.RejectedFileException;
import pl.restaurant.menuservice.business.exception.image.CannotSaveImageException;
import pl.restaurant.menuservice.business.exception.image.IncorrectImageException;
import pl.restaurant.menuservice.business.exception.image.IncorrectImageExtensionException;
import pl.restaurant.menuservice.business.exception.image.InvalidImageSizeException;

import java.io.IOException;

@Service
@AllArgsConstructor
public class UploadedImagesImpl implements UploadedImages {
    private ImageStore imageStore;

    @Override
    public String store(MultipartFile image) {
        if (image == null) {
            throw new IncorrectImageException();
        }
        try {
            return imageStore.storeForTransaction(image.getInputStream());
        } catch (RejectedFileException ex) {
            throw switch (ex.reason()) {
                case EMPTY -> new IncorrectImageException();
                case TOO_LARGE -> new InvalidImageSizeException();
                case TYPE_NOT_ALLOWED -> new IncorrectImageExtensionException();
            };
        } catch (IOException | FileStorageException ex) {
            throw new CannotSaveImageException();
        }
    }
}
