package pl.restaurant.orderservice.business.exception;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.validation.BindException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import pl.restaurant.serviceclients.SupplyErrorException;

import jakarta.validation.ConstraintViolationException;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@ControllerAdvice
public class IncorrectDataAdvice {

    @ResponseBody
    @ExceptionHandler(InvalidPayuNotificationException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> invalidPayuNotificationHandler(InvalidPayuNotificationException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("notification", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(InvalidPayuSignatureException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public Map<String, String> invalidPayuSignatureHandler(InvalidPayuSignatureException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("signature", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(InvalidOrderException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> invalidOrderHandler(InvalidOrderException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("orders", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> unreadableParameterHandler(MethodArgumentTypeMismatchException ex) {
        return Map.of(ex.getName(), "errors.request.parameterInvalid");
    }

    @ResponseBody
    @ExceptionHandler(NumberFormatException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> numberFormatHandler(NumberFormatException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("period", "errors.statistics.periodInvalid");
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(DateTimeParseException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> dateTimeParserHandler(DateTimeParseException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("period", "errors.statistics.periodInvalid");
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(CannotCompleteOrderException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> cannotCompleteOrderHandler(CannotCompleteOrderException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("orderId", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(OrderNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, String> orderNotFoundHandler(OrderNotFoundException ex) {
        return Map.of("orderId", ex.getMessage());
    }

    @ResponseBody
    @ExceptionHandler(CannotUpdateOrderException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> cannotUpdateOrderHandler(CannotUpdateOrderException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("orderId", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(RestaurantNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, String> restaurantNotFoundHandler(RestaurantNotFoundException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("restaurantId", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(SupplyErrorException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> mealAlreadyAddedToMenuHandler(SupplyErrorException ex) {
        return ex.getErrors();
    }

    @ResponseBody
    @ExceptionHandler(TableNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String, String> tableNotFoundHandler(TableNotFoundException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("tableId", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(ColumnNotFoundException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> columnNotFoundHandler(ColumnNotFoundException ex) {
        Map<String, String> errors = new HashMap<>();
        errors.put("column", ex.getMessage());
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(PayuErrorException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> payuErrorHandler(PayuErrorException ex) {
        log.warn("PayU payment failed: {}", ex.getMessage());
        Map<String, String> errors = new HashMap<>();
        errors.put("payu", "errors.payment.payuFailed");
        return errors;
    }

    @ResponseBody
    @ExceptionHandler(PaypalErrorException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> paypalErrorHandler(PaypalErrorException ex) {
        log.warn("PayPal payment failed: {}", ex.getMessage());
        Map<String, String> errors = new HashMap<>();
        errors.put("paypal", "errors.payment.paypalFailed");
        return errors;
    }

    @ResponseBody
    @ResponseStatus(code = HttpStatus.BAD_REQUEST)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public Map<String, String> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach((error) -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });
        return errors;
    }

    @ResponseBody
    @ResponseStatus(code = HttpStatus.BAD_REQUEST)
    @ExceptionHandler(BindException.class)
    public Map<String, String> handleValidationExceptions(BindException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getAllErrors().forEach((error) -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });
        return errors;
    }

    @ResponseBody
    @ResponseStatus(code = HttpStatus.BAD_REQUEST)
    @ExceptionHandler(ConstraintViolationException.class)
    public Map<String, String> handleValidationExceptions(ConstraintViolationException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getConstraintViolations().forEach((error) -> {
            String[] parts = error.getPropertyPath().toString().split("\\.");
            String fieldName;
            StringBuilder builder = new StringBuilder();
            if (parts.length > 1) {
                for (int i = 1; i < parts.length; i++)
                    builder.append(parts[i]).append(".");
                builder.deleteCharAt(builder.length() - 1);
                fieldName = builder.toString();
            } else
                fieldName = error.getPropertyPath().toString();
            String errorMessage = error.getMessage();
            errors.put(fieldName, errorMessage);
        });
        return errors;
    }
}
