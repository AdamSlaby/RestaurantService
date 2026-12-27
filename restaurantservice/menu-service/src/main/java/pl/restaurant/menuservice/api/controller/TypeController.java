package pl.restaurant.menuservice.api.controller;

import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import pl.restaurant.menuservice.api.request.TypeNames;
import pl.restaurant.menuservice.api.response.Type;
import pl.restaurant.menuservice.business.service.TypeService;

import jakarta.validation.Valid;
import java.util.List;

@RestController
@RequestMapping("/type")
@AllArgsConstructor
public class TypeController {
    private TypeService typeService;

    @GetMapping("/")
    public List<Type> getAllTypes() {
        return typeService.getAllTypes();
    }

    @PostMapping("/")
    public Type addType(@RequestBody @Valid TypeNames names) {
        return typeService.addType(names);
    }

    @PutMapping("/{id}")
    public Type updateType(@RequestBody @Valid TypeNames names, @PathVariable("id") Integer typeId) {
        return typeService.updateType(typeId, names);
    }

    @PutMapping("/{id}/image")
    public Type updateTypeImage(@RequestParam(required = false) MultipartFile image, @PathVariable("id") Integer typeId) {
        return typeService.updateTypeImage(typeId, image);
    }

    @PutMapping("/order")
    public List<Type> orderTypes(@RequestBody List<Integer> typeIds) {
        return typeService.orderTypes(typeIds);
    }
}
