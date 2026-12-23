package pl.restaurant.orderservice.component;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import pl.restaurant.orderservice.api.controller.PaymentController;
import pl.restaurant.orderservice.business.exception.PaypalErrorException;
import pl.restaurant.orderservice.business.service.SitePolicy;
import pl.restaurant.orderservice.business.service.payment.PaypalService;
import pl.restaurant.orderservice.business.service.payment.PayuService;

import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PaymentCallbackRedirectTest {
    private static final String FRONTEND = "https://shop.example.test/order";

    private PaypalService paypalService;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        paypalService = mock(PaypalService.class);
        SitePolicy site = new SitePolicy() {
            @Override
            public String orderServiceUrl() {
                return "https://shop.example.test/api/order";
            }

            @Override
            public String frontendUrl() {
                return FRONTEND;
            }
        };
        mvc = MockMvcBuilders.standaloneSetup(new PaymentController(paypalService, mock(PayuService.class), site))
                .build();
    }

    @Test
    void cancelPassesOrderAndKeyAndRedirectsToTheFrontend() throws Exception {
        mvc.perform(get("/pay/cancel").param("id", "5").param("key", "k-1"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND))
                .andExpect(content().string(""));
        verify(paypalService).cancelPayment(5L, "k-1");
    }

    @Test
    void successPassesOrderAndKeyAndRedirectsToTheFrontend() throws Exception {
        mvc.perform(get("/pay/success").param("id", "5").param("key", "k-1"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND));
        verify(paypalService).completePayment(5L, "k-1");
    }

    @Test
    void callbackWithoutKeyStillRedirects() throws Exception {
        mvc.perform(get("/pay/cancel").param("id", "5"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND));
        verify(paypalService).cancelPayment(5L, null);
    }

    @Test
    void paypalErrorStillRedirects() throws Exception {
        doThrow(new PaypalErrorException("refused")).when(paypalService).completePayment(5L, "k-1");

        mvc.perform(get("/pay/success").param("id", "5").param("key", "k-1"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONTEND));
    }
}
