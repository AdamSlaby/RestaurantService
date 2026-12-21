package pl.restaurant.logging.boundary;

import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import pl.restaurant.logging.Sensitive;

@SpringBootConfiguration
@EnableAutoConfiguration
@Import(TestApplication.ItemController.class)
class TestApplication {
    record Item(String name, @Sensitive String email, String pesel) {
    }

    record Order(int quantity) {
    }

    static class HandledFailure extends RuntimeException {
        HandledFailure(String message) {
            super(message);
        }
    }

    @RestController
    static class ItemController {
        @PostMapping("/items/{id}")
        Item save(@PathVariable Long id, @RequestBody Item item) {
            return item;
        }

        @GetMapping("/fail")
        String fail() {
            throw new IllegalStateException("Jan Kowalski, jan@example.com");
        }

        @PostMapping("/notes")
        void note(@RequestBody Item item) {
        }

        @GetMapping("/handled")
        String handled() {
            throw new HandledFailure("Jan Kowalski, jan@example.com");
        }

        @PostMapping("/orders")
        Order order(@RequestBody Order order) {
            return order;
        }

        @ExceptionHandler(HandledFailure.class)
        ResponseEntity<String> handle(HandledFailure failure) {
            return ResponseEntity.internalServerError().body("failed");
        }
    }
}
